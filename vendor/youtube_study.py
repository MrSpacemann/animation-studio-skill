#!/usr/bin/env python3
"""youtube-study: turn one YouTube video (or a local video file) into a study pack.

    python3 youtube_study.py <youtube-url-or-id> [--out DIR] [--keep-video] [--dense N|MM:SS-MM:SS ...]
    python3 youtube_study.py --from-file <video.mp4> [--subs <file.vtt>] [--out DIR]
    python3 youtube_study.py --compare <pack-dir> <pack-dir> [...]

Standard library only, plus yt-dlp (URL mode) and ffmpeg/ffprobe. No accounts, keys or models.

State diagram (the source of truth; each step skips itself when its output is already there):

  ARGS ──bad / tool missing──▶ EXIT 2
    │
    ▼
  META ── url: meta.json there? ─yes─▶ skip
    │          └no─▶ yt-dlp --dump-json ──fail──▶ EXIT 1
    │     file: ffprobe + <stem>.info.json beside the file (never the network)
    ▼
  TRANSCRIPT ── transcript.vtt there? ─yes─▶ skip
    │  url:  no English subtitles listed ─▶ UNAVAILABLE
    │        subtitle request ─ok─▶ HAVE
    │          └HTTP 429─▶ wait --sub-wait s ─▶ the SAME request ─ok─▶ HAVE
    │                                            └429 / other failure─▶ UNAVAILABLE (the pack goes on)
    │  file: --subs FILE, or <stem>*.vtt beside the file ─▶ HAVE; none ─▶ UNAVAILABLE
    ▼
  NEED VIDEO? (analysis missing, a shot frame missing, a dense sheet missing)
    │ no ─▶ SHOTS
    ▼ yes
  VIDEO ── --from-file, a kept <id>.mp4, or .work/video.* from an interrupted run ─▶ use it
    │      else yt-dlp download (resumes a .part) ──fail──▶ EXIT 1 (everything written so far stays)
    ▼
  ANALYSE (cached in analysis/) ─▶ SHOTS (cuts ≥ threshold; no cut ─▶ fixed grid)
    ─▶ FRAMES + SHEETS + DENSE ─▶ WRITE study.md (keeps a filled "How this video is built")
    ─▶ CLEANUP (.work deleted; the video too unless --keep-video) ─▶ EXIT 0
"""
from __future__ import annotations

import argparse
import bisect
import csv
import glob
import html
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

ANALYSIS_VERSION = 1
PRIVATE_NOTE = ("Private study material. Never use this creator's footage, frames or music in our own "
                "films; cite what was learned, not the pixels.")
BUILT_START = "<!-- youtube-study:built:start -->"
BUILT_END = "<!-- youtube-study:built:end -->"
BUILT_PLACEHOLDER = ("_Not written yet. The agent fills this in after looking at `sheets/` and the numbers "
                     "below (references/study.md, Step 3)._")
BIN_S = 0.1           # motion is summed over fixed 0.1 s steps, so frame rate and duplicate frames do not change it
STILL_PER_S = 9.0     # a step "stands still" below this luma change per second (= 0.3 per frame at 30 fps)
QUIET_LUFS = -40.0    # momentary loudness below this counts as quiet
TINY_W, TINY_H, TINY_FPS = 32, 18, 2
THUMB_W = 320
PAGE_COLS, PAGE_ROWS = 6, 5
OVERVIEW_COLS, OVERVIEW_W = 10, 192
LABEL_H, SWATCH_H = 18, 8
SENSITIVITY = [0.10, 0.15, 0.20, 0.25, 0.35]  # thresholds reported next to the shot count


class Fail(Exception):
    """A step failed in a way the caller must see; carries the exit code."""

    def __init__(self, message, code=1):
        super().__init__(message)
        self.code = code


def say(msg):
    print(msg, flush=True)


# ---------------------------------------------------------------- small helpers

def run(cmd, cwd=None, input_bytes=None, check=True):
    p = subprocess.run(cmd, cwd=cwd, input=input_bytes, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if check and p.returncode != 0:
        tail = p.stderr.decode("utf-8", "replace").strip().splitlines()[-5:]
        raise Fail("{} failed (exit {}):\n  {}".format(os.path.basename(cmd[0]), p.returncode, "\n  ".join(tail)))
    return p


def need_tool(name):
    path = shutil.which(name)
    if not path:
        raise Fail("{} is not installed (brew install {}).".format(name, "ffmpeg" if name.startswith("ff") else name), 2)
    return path


def tc(t, decimals=0):
    """Seconds -> mm:ss (or h:mm:ss), optionally with tenths."""
    text = "{:.{}f}".format(max(0.0, float(t)), decimals)
    whole_s, _, frac = text.partition(".")
    whole = int(whole_s)
    h, rem = divmod(whole, 3600)
    m, s = divmod(rem, 60)
    return ("{}:{:02d}:{:02d}".format(h, m, s) if h else "{:02d}:{:02d}".format(m, s)) + ("." + frac if frac else "")


def parse_time(text):
    """'4:10.5', '01:02:03', '250' -> seconds."""
    parts = text.strip().split(":")
    if not 1 <= len(parts) <= 3:
        raise ValueError(text)
    total = 0.0
    for p in parts:
        total = total * 60 + float(p)
    return total


def parse_video_id(source):
    """A YouTube URL or a bare 11-character id -> the id, else None."""
    s = source.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", s):
        return s
    m = re.search(r"(?:v=|youtu\.be/|/shorts/|/embed/|/live/|/v/)([A-Za-z0-9_-]{11})", s)
    return m.group(1) if m else None


def safe_name(text):
    return re.sub(r"[^A-Za-z0-9_.-]+", "-", text).strip("-") or "video"


def pct(values, q):
    if not values:
        return None
    v = sorted(values)
    i = (len(v) - 1) * q
    lo, hi = int(math.floor(i)), int(math.ceil(i))
    return v[lo] + (v[hi] - v[lo]) * (i - lo)


def energy_mean_db(values, floor=-70.0):
    """Mean of loudness values in the energy domain (dB averaged as power)."""
    vals = [max(floor, v) for v in values]
    if not vals:
        return None
    p = sum(10 ** (v / 10.0) for v in vals) / len(vals)
    return 10 * math.log10(p) if p > 0 else floor


def fmt(v, digits=1, unit=""):
    if v is None:
        return "–"
    return "{:.{}f}{}".format(v, digits, unit)


def write_json(path, data):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
    os.replace(tmp, path)


def read_json(path, default=None):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


# ---------------------------------------------------------------- metadata

def trim_info(info):
    """Keep what a study needs from yt-dlp's 10 MB info json (no signed URLs)."""
    keep = ["id", "title", "channel", "uploader", "channel_url", "webpage_url", "duration", "upload_date",
            "view_count", "like_count", "description", "chapters", "heatmap", "tags", "language"]
    meta = {k: info.get(k) for k in keep if info.get(k) is not None}
    meta["subs_manual"] = sorted((info.get("subtitles") or {}).keys())
    meta["subs_auto"] = sorted(k for k in (info.get("automatic_captions") or {}).keys())
    return meta


def choose_subtitle(meta):
    """-> (lang, kind, label) or None. Manual English first, then the original-language auto captions."""
    manual = [k for k in meta.get("subs_manual", []) if k.lower().startswith("en") and "live_chat" not in k]
    if manual:
        order = sorted(manual, key=lambda k: (k != "en", k not in ("en-US", "en-GB"), k))
        return order[0], "manual", "the creator's own subtitles ({})".format(order[0])
    auto = meta.get("subs_auto", [])
    if "en-orig" in auto:
        return "en-orig", "auto", "YouTube's auto-captions (en-orig)"
    if "en" in auto:
        origs = [k[:-5] for k in auto if k.endswith("-orig") and k != "en-orig"]
        if origs:
            return "en", "auto", "YouTube's auto-captions machine-translated to English from {}".format(origs[0])
        return "en", "auto", "YouTube's auto-captions (en)"
    return None


def ffprobe(path):
    p = run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", path])
    return json.loads(p.stdout.decode("utf-8", "replace"))


def probe_summary(probe):
    streams = probe.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), None)
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not v:
        raise Fail("The file has no video stream.")

    def rate(r):
        try:
            n, d = r.split("/")
            return float(n) / float(d) if float(d) else None
        except (ValueError, AttributeError):
            return None

    fmt_ = probe.get("format", {})
    dur = float(fmt_.get("duration") or v.get("duration") or 0)
    vbit = v.get("bit_rate")
    if not vbit and dur:  # mp4 from yt-dlp often lacks a per-stream rate; estimate from size
        abit = float(a.get("bit_rate") or 0) if a else 0.0
        vbit = max(0.0, float(fmt_.get("size", 0)) * 8 / dur - abit) or None
    return {
        "duration": dur,
        "width": int(v.get("width") or 0),
        "height": int(v.get("height") or 0),
        "fps": rate(v.get("avg_frame_rate")) or rate(v.get("r_frame_rate")),
        "vcodec": v.get("codec_name"),
        "vbitrate": float(vbit) if vbit else None,
        "acodec": a.get("codec_name") if a else None,
        "abitrate": float(a["bit_rate"]) if a and a.get("bit_rate") else None,
        "has_audio": a is not None,
        "size_bytes": int(fmt_.get("size") or 0),
    }


# ---------------------------------------------------------------- transcript

TAG_TIME = re.compile(r"<(\d+:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})>")
CUE_LINE = re.compile(r"^\s*(\S+)\s+-->\s+(\S+)")


def vtt_time(s):
    return parse_time(s)


def clean_text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def parse_vtt(text):
    """-> list of (start_seconds, word). Handles YouTube's rolling auto-captions and plain cues."""
    cues = []
    lines = text.replace("\r", "").split("\n")
    i = 0
    while i < len(lines):
        m = CUE_LINE.match(lines[i])
        if m:
            start, end = vtt_time(m.group(1)), vtt_time(m.group(2))
            body = []
            i += 1
            while i < len(lines) and lines[i] != "":  # a cue ends at an EMPTY line; YouTube puts " " lines inside cues
                body.append(lines[i])
                i += 1
            cues.append((start, end, body))
        i += 1
    rolling = any(TAG_TIME.search(line) for _, _, body in cues for line in body)
    words = []
    if rolling:
        last_line = None
        for start, end, body in cues:
            body = [b for b in body if b.strip()]
            if end - start < 0.05 or not body:
                continue  # the 10 ms "hold" cues only repeat text
            new = body[-1]
            plain = clean_text(new)
            if not plain or plain == last_line:
                continue
            last_line = plain
            # split on inline timestamps: text before the first tag starts at the cue start
            pieces = TAG_TIME.split(new)
            t = start
            for k, piece in enumerate(pieces):
                if k % 2 == 1:
                    t = vtt_time(piece)
                    continue
                for w in clean_text(piece).split():
                    words.append((t, w))
    else:
        prev = None
        for start, end, body in cues:
            textline = clean_text(" ".join(b.strip() for b in body))
            if not textline or textline == prev:
                continue
            prev = textline
            ws = textline.split()
            step = (end - start) / max(1, len(ws))
            for k, w in enumerate(ws):
                words.append((start + k * step, w))
    words.sort(key=lambda x: x[0])
    return words


def is_spoken(word):
    return not (word.startswith("[") or word.startswith("(") or word.startswith("♪"))


def phrases(words, max_gap=1.2, max_words=22, soft_words=8):
    """Group words into readable lines: break on pauses, sentence ends and length."""
    out, cur = [], []
    for k, (t, w) in enumerate(words):
        if cur and (t - words[k - 1][0] > max_gap or len(cur) >= max_words):
            out.append(cur)
            cur = []
        cur.append((t, w))
        if len(cur) >= soft_words and re.search(r"[.?!]$", w):
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return [(p[0][0], " ".join(w for _, w in p)) for p in out]


# ---------------------------------------------------------------- shots

def detect_cuts(times, scores, threshold, min_gap, duration):
    """Cut times where the scene score is a local peak at or above threshold, at least min_gap apart."""
    cuts = []
    n = len(scores)
    for i in range(1, n):
        s = scores[i]
        if s < threshold:
            continue
        if s < max(scores[max(1, i - 3):min(n, i + 4)]):
            continue
        prev = cuts[-1] if cuts else times[0]
        if times[i] - prev < min_gap:
            continue
        cuts.append(times[i])
    while cuts and duration - cuts[-1] < min_gap:
        cuts.pop()
    return cuts


def make_shots(cuts, duration, grid):
    """-> (shots as [(start, end)], method). No cut at all -> a fixed grid, labelled as such."""
    if cuts:
        edges = [0.0] + cuts + [duration]
        return [(edges[k], edges[k + 1]) for k in range(len(edges) - 1)], "cuts"
    shots, t = [], 0.0
    while t < duration - 1e-6:
        shots.append((t, min(duration, t + grid)))
        t += grid
    return shots or [(0.0, duration)], "grid"


# ---------------------------------------------------------------- motion (frame-rate independent)

def motion_stats(times, ydifs, start, end):
    """-> (luma change per second, share of 0.1 s steps standing still).

    Frame-to-frame changes are SUMMED per 0.1 s step: a duplicate frame adds 0, so 30 fps content in a 60 fps
    file, or a 24 fps film in a 30 fps file, measures the same as the clean file. A per-frame mean would not.
    """
    span = max(BIN_S, end - start)
    nb = max(1, int(math.ceil(span / BIN_S - 1e-9)))
    bins = [0.0] * nb
    for t, d in zip(times, ydifs):
        k = int((t - start) / BIN_S)
        if 0 <= k < nb:
            bins[k] += d
    last = span - (nb - 1) * BIN_S
    per_s = [b / (BIN_S if k < nb - 1 else max(last, 1e-3)) for k, b in enumerate(bins)]
    return statistics.mean(per_s), sum(1 for v in per_s if v < STILL_PER_S) / float(nb)


# ---------------------------------------------------------------- palette (pure Python k-means)

def kmeans_palette(pixels, k=5, iters=8, max_pixels=1500):
    """pixels: list of (r, g, b). -> [(hex, share)] sorted by share, near-duplicates merged."""
    if not pixels:
        return []
    if len(pixels) > max_pixels:
        step = len(pixels) / float(max_pixels)
        pixels = [pixels[int(i * step)] for i in range(max_pixels)]
    by_light = sorted(pixels, key=lambda p: 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2])
    k = min(k, len(by_light))
    centers = [list(by_light[int((j + 0.5) * len(by_light) / k)]) for j in range(k)]
    assign = [0] * len(pixels)
    for _ in range(iters):
        sums = [[0, 0, 0, 0] for _ in centers]
        for idx, p in enumerate(pixels):
            best, bd = 0, 1e18
            for j, c in enumerate(centers):
                d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2
                if d < bd:
                    best, bd = j, d
            assign[idx] = best
            s = sums[best]
            s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3] += 1
        centers = [[s[0] / s[3], s[1] / s[3], s[2] / s[3]] if s[3] else c for s, c in zip(sums, centers)]
    counts = [0] * len(centers)
    for a in assign:
        counts[a] += 1
    groups = []  # merge centres closer than ~12 levels: they read as one colour
    for c, n in sorted(zip(centers, counts), key=lambda x: -x[1]):
        if n == 0:
            continue
        for g in groups:
            if sum((c[i] - g[0][i]) ** 2 for i in range(3)) < 144:
                g[1] += n
                break
        else:
            groups.append([c, n])
    total = float(len(pixels))
    return [("#{:02x}{:02x}{:02x}".format(*(int(round(x)) for x in c)), n / total) for c, n in groups]


def tiny_pixels(tiny, frame_indexes):
    w3 = TINY_W * TINY_H * 3
    px = []
    for fi in frame_indexes:
        chunk = tiny[fi * w3:(fi + 1) * w3]
        px.extend(zip(chunk[0::3], chunk[1::3], chunk[2::3]))
    return px


# ---------------------------------------------------------------- images (raw RGB composed in Python, encoded by ffmpeg)

GLYPHS = {  # 5x7 bitmap glyphs, enough for "#12 04:10.5 3.2s"
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
    ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
    "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
    "s": [".....", ".....", ".###.", "#....", ".###.", "....#", "####."],
    "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
    " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
}
FONT = {ch: "".join(rows) for ch, rows in GLYPHS.items()}


def draw_text(buf, width, x0, y0, text, scale=2, color=(255, 255, 255)):
    cx = x0
    for ch in text:
        glyph = FONT.get(ch, FONT[" "])
        for gy in range(7):
            for gx in range(5):
                if glyph[gy * 5 + gx] == "#":
                    for sy in range(scale):
                        row = (y0 + gy * scale + sy) * width
                        for sx in range(scale):
                            o = (row + cx + gx * scale + sx) * 3
                            buf[o:o + 3] = bytes(color)
        cx += 6 * scale


def hex_rgb(h):
    return bytes(int(h[i:i + 2], 16) for i in (1, 3, 5))


def compose_sheet(tiles, tile_w, tile_h, cols, labels, palettes, out_path):
    """tiles: list of raw rgb24 bytes (tile_w x tile_h). Writes a JPEG grid with a label and palette strip under each."""
    rows = int(math.ceil(len(tiles) / float(cols)))
    cell_h = tile_h + LABEL_H + (SWATCH_H if palettes else 0)
    gap = 4
    width = cols * tile_w + (cols + 1) * gap
    height = rows * cell_h + (rows + 1) * gap
    buf = bytearray(b"\x16" * (width * height * 3))
    scale = 2 if tile_w >= 240 else 1
    for n, tile in enumerate(tiles):
        r, c = divmod(n, cols)
        x0 = gap + c * (tile_w + gap)
        y0 = gap + r * (cell_h + gap)
        for y in range(tile_h):
            o = ((y0 + y) * width + x0) * 3
            buf[o:o + tile_w * 3] = tile[y * tile_w * 3:(y + 1) * tile_w * 3]
        fit = max(1, (tile_w - 6) // (6 * scale))
        draw_text(buf, width, x0 + 3, y0 + tile_h + (LABEL_H - 7 * scale) // 2, labels[n][:fit], scale=scale)
        if palettes and palettes[n]:
            x = x0
            y_top = y0 + tile_h + LABEL_H
            for k, (hx, share) in enumerate(palettes[n]):
                wpx = tile_w - (x - x0) if k == len(palettes[n]) - 1 else int(round(share * tile_w))
                col = hex_rgb(hx)
                for y in range(y_top, y_top + SWATCH_H - 2):
                    o = (y * width + x) * 3
                    buf[o:o + wpx * 3] = col * wpx
                x += wpx
    run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "{}x{}".format(width, height),
         "-i", "-", "-q:v", "3", out_path], input_bytes=bytes(buf))


def decode_images(pattern, start, count, w, h):
    p = run(["ffmpeg", "-v", "error", "-f", "image2", "-start_number", str(start), "-i", pattern,
             "-frames:v", str(count), "-vf", "scale={}:{}:flags=area".format(w, h),
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    size = w * h * 3
    raw = p.stdout
    return [raw[i * size:(i + 1) * size] for i in range(len(raw) // size)]


# ---------------------------------------------------------------- the pack

class Pack:
    def __init__(self, args):
        self.args = args
        self.video = None          # path of the video file in use
        self.downloaded = False

    # ---- paths
    def p(self, *parts):
        return os.path.join(self.out, *parts)

    # ---- step: resolve source and output folder
    def resolve(self):
        a = self.args
        need_tool("ffmpeg")
        need_tool("ffprobe")
        if a.from_file:
            path = os.path.abspath(os.path.expanduser(a.from_file))
            if not os.path.isfile(path):
                raise Fail("No such file: {}".format(path), 2)
            self.file = path
            stem = os.path.splitext(os.path.basename(path))[0]
            sidecar = read_json(os.path.join(os.path.dirname(path), stem + ".info.json"))
            self.sidecar = sidecar
            self.vid = safe_name((sidecar or {}).get("id") or stem)
        else:
            self.file = None
            self.sidecar = None
            self.vid = parse_video_id(a.source)
        if a.out:
            self.out = os.path.abspath(os.path.expanduser(a.out))
        elif self.vid:
            self.out = os.path.expanduser("~/animation-films/reference/{}".format(self.vid))
        else:
            self.out = None  # known after META
        if self.out:
            self.claim_out()

    def claim_out(self):
        """Write only into a new or empty folder, or one that is already a study pack: a re-run with other
        shots deletes frames/, thumbs/, sheets/ and dense/ in it, which must never be someone else's."""
        if os.path.isdir(self.out):
            entries = [e for e in os.listdir(self.out) if e != ".DS_Store"]
            if entries and not (os.path.exists(os.path.join(self.out, "meta.json")) or
                                os.path.isdir(os.path.join(self.out, "analysis"))):
                raise Fail("{} is not empty and is not a study pack; give --out a new folder.".format(self.out), 2)
        os.makedirs(self.out, exist_ok=True)

    # ---- step: META
    def meta_step(self):
        a = self.args
        if self.file:
            probe = ffprobe(self.file)
            meta = trim_info(self.sidecar) if self.sidecar else {}
            meta.setdefault("id", self.vid)
            meta.setdefault("title", os.path.basename(self.file))
            meta.setdefault("duration", probe_summary(probe)["duration"])
            meta["source"] = "file"
            meta["file"] = self.file
            self.meta = meta
            write_json(self.p("meta.json"), meta)
            return
        cached = read_json(self.p("meta.json")) if self.out else None
        if cached and cached.get("id"):
            say("1/6 Details: already there (meta.json).")
            self.meta = cached
            return
        need_tool("yt-dlp")
        say("1/6 Reading the video's details from YouTube ...")
        p = run(["yt-dlp", "--dump-json", "--no-playlist", "--no-warnings", a.source], check=False)
        if p.returncode != 0 or not p.stdout.strip():
            tail = p.stderr.decode("utf-8", "replace").strip().splitlines()[-3:]
            raise Fail("yt-dlp could not read {}:\n  {}".format(a.source, "\n  ".join(tail)))
        info = json.loads(p.stdout.decode("utf-8", "replace").strip().splitlines()[-1])
        if not self.out:
            self.vid = safe_name(info.get("id") or "video")
            self.out = os.path.expanduser("~/animation-films/reference/{}".format(self.vid))
            self.claim_out()
        os.makedirs(self.p(".work"), exist_ok=True)
        with open(self.p(".work", "info.json"), "wb") as f:
            f.write(p.stdout)
        meta = trim_info(info)
        meta["source"] = "url"
        meta["url"] = a.source
        self.meta = meta
        write_json(self.p("meta.json"), meta)

    # ---- step: TRANSCRIPT
    def transcript_step(self):
        a = self.args
        dest = self.p("transcript.vtt")
        state = read_json(self.p("analysis", "transcript.json"), {})
        if a.subs:
            shutil.copyfile(os.path.expanduser(a.subs), dest)
            state = {"status": "have", "label": "subtitles from {}".format(os.path.basename(a.subs))}
        elif os.path.exists(dest) and state.get("status") == "have":
            say("2/6 Transcript: already there.")
        elif self.file:
            stem = os.path.splitext(self.file)[0]
            found = sorted(glob.glob(glob.escape(stem) + "*.vtt"),
                           key=lambda f: (".en-orig." not in f, ".en." not in f, f))
            if found:
                shutil.copyfile(found[0], dest)
                state = {"status": "have", "label": "subtitles from {}".format(os.path.basename(found[0]))}
            else:
                state = {"status": "unavailable", "reason": "no .vtt beside the file and no --subs"}
        else:
            state = self.fetch_subtitles(dest)
        os.makedirs(self.p("analysis"), exist_ok=True)
        write_json(self.p("analysis", "transcript.json"), state)
        self.words = []
        if state.get("status") == "have" and os.path.exists(dest):
            with open(dest, encoding="utf-8", errors="replace") as f:
                self.words = parse_vtt(f.read())
        self.transcript_state = state
        if state.get("status") != "have":
            say("   Transcript unavailable: {}".format(state.get("reason")))

    def fetch_subtitles(self, dest):
        choice = choose_subtitle(self.meta)
        if not choice:
            return {"status": "unavailable", "reason": "YouTube lists no English subtitles for this video"}
        lang, kind, label = choice
        need_tool("yt-dlp")
        work = self.p(".work")
        os.makedirs(work, exist_ok=True)
        for f in glob.glob(os.path.join(glob.escape(work), "subs.*.vtt")):
            os.remove(f)
        info = self.p(".work", "info.json")
        fresh = os.path.exists(info) and time.time() - os.path.getmtime(info) < 3600
        src = ["--load-info-json", info] if fresh else [self.args.source]
        cmd = (["yt-dlp", "--skip-download", "--no-warnings", "--no-playlist",
                "--write-subs" if kind == "manual" else "--write-auto-subs",
                "--sub-langs", lang, "--sub-format", "vtt",
                "-o", os.path.join(work.replace("%", "%%"), "subs.%(ext)s")] + src)
        waits = [self.args.sub_wait]
        attempt = 0
        while True:
            attempt += 1
            say("2/6 Transcript: asking YouTube for {} (try {}) ...".format(label, attempt))
            p = run(cmd, check=False)
            got = glob.glob(os.path.join(glob.escape(work), "subs.*.vtt"))
            if got:
                shutil.move(got[0], dest)
                return {"status": "have", "label": label, "lang": lang, "kind": kind}
            err = (p.stdout + p.stderr).decode("utf-8", "replace")
            if "429" in err and waits:
                w = waits.pop(0)
                say("   YouTube answered HTTP 429 (too many requests). Waiting {} s, then the same request again.".format(w))
                time.sleep(w)
                continue
            reason = "HTTP 429 twice" if "429" in err else (err.strip().splitlines() or ["no file written"])[-1][:200]
            return {"status": "unavailable", "reason": reason, "label": label}

    # ---- step: VIDEO
    def find_video(self):
        if self.file:
            return self.file
        kept = self.p("{}.mp4".format(self.vid))
        if os.path.exists(kept):
            return kept
        for f in sorted(glob.glob(os.path.join(glob.escape(self.p(".work")), "video.*"))):
            if not re.search(r"\.(part|ytdl|json|vtt|log)$|\.f\d+\.", f):
                return f
        return None

    def get_video(self):
        if self.video:
            return self.video
        v = self.find_video()
        if v:
            self.video = v
            return v
        need_tool("yt-dlp")
        h = self.args.max_height
        work = self.p(".work")
        os.makedirs(work, exist_ok=True)
        say("3/6 Downloading the video (best ≤{}p; often a minute or two) ...".format(h))
        cmd = ["yt-dlp", "--no-playlist", "--no-warnings", "--quiet", "--no-progress",
               "-f", "bv*[height<={0}]+ba/b[height<={0}]/bv*+ba/b".format(h),
               "--merge-output-format", "mp4",
               "-o", os.path.join(work.replace("%", "%%"), "video.%(ext)s"), self.args.source]
        p = run(cmd, check=False)
        v = self.find_video()
        if p.returncode != 0 or not v:
            tail = (p.stdout + p.stderr).decode("utf-8", "replace").strip().splitlines()[-4:]
            raise Fail("The download failed (run again to resume it):\n  " + "\n  ".join(tail))
        self.video = v
        self.downloaded = True
        return v

    # ---- step: ANALYSE
    def analysis_ok(self):
        st = read_json(self.p("analysis", "state.json"), {})
        files = ["frames.tsv", "tiny.rgb", "probe.json", "audio.json"]
        if self.file and st.get("video_bytes") != os.path.getsize(self.file):
            return False
        return (st.get("version") == ANALYSIS_VERSION and st.get("id") == self.vid
                and all(os.path.exists(self.p("analysis", f)) for f in files))

    def analyse(self):
        adir = self.p("analysis")
        os.makedirs(adir, exist_ok=True)
        video = self.get_video()
        work = self.p(".work")
        os.makedirs(work, exist_ok=True)
        probe = probe_summary(ffprobe(video))
        write_json(os.path.join(adir, "probe.json"), probe)
        say("4/6 Measuring every frame (cuts, light, colour, motion; about 1/20 of the video's length) ...")
        graph = ("[0:v]scale=320:-2:flags=area,format=yuv420p,split=2[s][t];"
                 "[s]select='gte(scene\\,0)',signalstats,metadata=print:file=frames.txt[so];"
                 "[t]fps={},scale={}:{}:flags=area,format=rgb24[to]").format(TINY_FPS, TINY_W, TINY_H)
        run(["ffmpeg", "-v", "error", "-nostats", "-y", "-i", video, "-an", "-sn", "-dn", "-filter_complex", graph,
             "-map", "[so]", "-f", "null", "-", "-map", "[to]", "-f", "rawvideo", "tiny.rgb"], cwd=work)
        keys = {"lavfi.scene_score": "scene", "lavfi.signalstats.YAVG": "yavg", "lavfi.signalstats.YLOW": "ylow",
                "lavfi.signalstats.YHIGH": "yhigh", "lavfi.signalstats.SATAVG": "sat",
                "lavfi.signalstats.UAVG": "uavg", "lavfi.signalstats.VAVG": "vavg", "lavfi.signalstats.YDIF": "ydif"}
        cols = ["t", "scene", "yavg", "ylow", "yhigh", "sat", "uavg", "vavg", "ydif"]
        with open(os.path.join(work, "frames.txt")) as src, open(os.path.join(adir, "frames.tsv.tmp"), "w") as dst:
            dst.write("\t".join(cols) + "\n")
            cur = None
            first = True
            for line in src:
                if line.startswith("frame:"):
                    if cur is not None:
                        if first:
                            cur["ydif"] = "0"  # no previous frame
                            first = False
                        dst.write("\t".join(cur.get(c, "0") for c in cols) + "\n")
                    m = re.search(r"pts_time:(\S+)", line)
                    cur = {"t": m.group(1) if m else "0"}
                else:
                    k, _, val = line.strip().partition("=")
                    if k in keys:
                        cur[keys[k]] = val
            if cur is not None:
                dst.write("\t".join(cur.get(c, "0") for c in cols) + "\n")
        os.replace(os.path.join(adir, "frames.tsv.tmp"), os.path.join(adir, "frames.tsv"))
        shutil.move(os.path.join(work, "tiny.rgb"), os.path.join(adir, "tiny.rgb"))
        os.remove(os.path.join(work, "frames.txt"))
        audio = {"has_audio": probe["has_audio"]}
        if probe["has_audio"]:
            say("   Measuring loudness (EBU R128) ...")
            p = run(["ffmpeg", "-v", "info", "-nostats", "-y", "-i", video, "-vn", "-sn", "-dn", "-af",
                     "ebur128=peak=true:metadata=1,ametadata=print:key=lavfi.r128.M:file=momentary.txt",
                     "-f", "null", "-"], cwd=work)
            err = p.stderr.decode("utf-8", "replace")
            summary = err[err.rfind("Summary:"):] if "Summary:" in err else err

            def grab(pattern):
                m = re.search(pattern, summary)
                if not m:
                    return None
                return None if m.group(1) in ("-inf", "inf", "nan") else float(m.group(1))
            audio.update({"integrated_lufs": grab(r"I:\s+(-?[\d.]+|-inf) LUFS"),
                          "lra_lu": grab(r"LRA:\s+(-?[\d.]+) LU"),
                          "true_peak_dbtp": grab(r"Peak:\s+(-?[\d.]+|-inf) dBFS")})
            with open(os.path.join(work, "momentary.txt")) as src, open(os.path.join(adir, "momentary.tsv"), "w") as dst:
                t = None
                for line in src:
                    if line.startswith("frame:"):
                        m = re.search(r"pts_time:(\S+)", line)
                        t = m.group(1) if m else None
                    elif line.startswith("lavfi.r128.M=") and t is not None:
                        dst.write("{}\t{}\n".format(t, line.strip().split("=", 1)[1]))
            os.remove(os.path.join(work, "momentary.txt"))
        write_json(os.path.join(adir, "audio.json"), audio)
        write_json(os.path.join(adir, "state.json"), {"version": ANALYSIS_VERSION, "id": self.vid,
                                                       "video_bytes": os.path.getsize(video)})

    def load_analysis(self):
        adir = self.p("analysis")
        self.probe = read_json(os.path.join(adir, "probe.json"))
        self.audio = read_json(os.path.join(adir, "audio.json"), {})
        rows = []
        with open(os.path.join(adir, "frames.tsv")) as f:
            next(f)
            for line in f:
                rows.append([float(x) for x in line.split("\t")])
        self.frames = rows
        self.ftimes = [r[0] for r in rows]
        with open(os.path.join(adir, "tiny.rgb"), "rb") as f:
            self.tiny = f.read()
        self.tiny_count = len(self.tiny) // (TINY_W * TINY_H * 3)
        self.mom = []
        mp = os.path.join(adir, "momentary.tsv")
        if os.path.exists(mp):
            with open(mp) as f:
                for line in f:
                    t, v = line.split("\t")
                    self.mom.append((float(t), float(v)))
        self.mtimes = [t for t, _ in self.mom]
        self.duration = self.probe["duration"] or (self.ftimes[-1] if self.ftimes else 0.0)

    # ---- step: SHOTS
    def shots_step(self):
        a = self.args
        scores = [r[1] for r in self.frames]
        cuts = detect_cuts(self.ftimes, scores, a.threshold, a.min_shot, self.duration)
        shots, method = make_shots(cuts, self.duration, a.grid)
        # how fragile is the count? the same detector at other thresholds (no video needed)
        self.sensitivity = [[th, len(detect_cuts(self.ftimes, scores, th, a.min_shot, self.duration))]
                            for th in SENSITIVITY]
        sig = {"threshold": a.threshold, "min_shot": a.min_shot, "grid": a.grid, "method": method,
               "shots": [[round(s, 3), round(e, 3)] for s, e in shots]}
        old = read_json(self.p("analysis", "shots.json"))
        self.shots_changed = bool(old) and old.get("shots") != sig["shots"]
        if self.shots_changed:
            for d in ("frames", "thumbs", "sheets", "dense"):
                shutil.rmtree(self.p(d), ignore_errors=True)
            if os.path.exists(self.p("sheet.jpg")):
                os.remove(self.p("sheet.jpg"))
        write_json(self.p("analysis", "shots.json"), sig)
        self.method = method
        self.shots = [self.shot_stats(n + 1, s, e) for n, (s, e) in enumerate(shots)]

    def shot_stats(self, n, s, e):
        i0 = bisect.bisect_left(self.ftimes, s)
        i1 = bisect.bisect_left(self.ftimes, e)
        fr = self.frames[i0:i1] or [self.frames[min(i0, len(self.frames) - 1)]]
        inner = self.frames[i0 + 1:i1]  # leave out the cut frame itself for motion
        motion, still = motion_stats([r[0] for r in inner], [r[8] for r in inner], s, e)
        m0 = bisect.bisect_left(self.mtimes, s)
        m1 = bisect.bisect_left(self.mtimes, e)
        loud = energy_mean_db([v for _, v in self.mom[m0:m1]]) if self.mom else None
        k0 = int(math.ceil(s * TINY_FPS))
        k1 = min(self.tiny_count, int(math.ceil(e * TINY_FPS)))
        idx = list(range(k0, k1)) or [min(self.tiny_count - 1, int(round((s + e) / 2 * TINY_FPS)))]
        palette = kmeans_palette(tiny_pixels(self.tiny, [i for i in idx if 0 <= i < self.tiny_count]))
        words = [w for t, w in self.words if s <= t < e and is_spoken(w)]
        return {
            "n": n, "start": s, "end": e, "length": e - s,
            "brightness": statistics.mean(r[2] for r in fr),
            "contrast": statistics.mean(r[4] - r[3] for r in fr),
            "saturation": statistics.mean(r[5] for r in fr),
            "warmth": statistics.mean(r[7] - r[6] for r in fr),
            "motion": motion,
            "still": still,
            "loudness": loud,
            "words": len(words),
            "palette": [[h, round(sh, 3)] for h, sh in palette],
        }

    # ---- step: FRAMES + SHEETS + DENSE
    def digits(self):
        return max(3, len(str(len(self.shots))))

    def frame_name(self, n):
        return "shot-{:0{}d}.jpg".format(n, self.digits())

    def dense_jobs(self):
        """-> list of (filename, start, end, count, title)."""
        jobs = []
        for spec in self.args.dense or []:
            spec = spec.strip()
            if re.fullmatch(r"\d+", spec):
                n = int(spec)
                if not 1 <= n <= len(self.shots):
                    say("   --dense {}: there are only {} shots; skipped.".format(n, len(self.shots)))
                    continue
                sh = self.shots[n - 1]
                jobs.append((self.frame_name(n), sh["start"], sh["end"], 36, "#{}".format(n)))
            else:
                try:
                    a_, b_ = spec.split("-", 1)
                    s, e = parse_time(a_), parse_time(b_)
                except ValueError:
                    say("   --dense {}: not a shot number or MM:SS-MM:SS; skipped.".format(spec))
                    continue
                if e <= s:
                    say("   --dense {}: the end is not after the start; skipped.".format(spec))
                    continue
                name = "t{}-{}.jpg".format(tc(s).replace(":", ""), tc(e).replace(":", ""))
                jobs.append((name, s, min(e, self.duration), 36, spec))
        if self.args.auto_dense > 0:
            for sh in self.shots:
                if sh["length"] >= self.args.auto_dense:
                    count = int(min(24, max(8, round(sh["length"] / 4.0))))
                    name = self.frame_name(sh["n"]).replace(".jpg", "-long.jpg")
                    jobs.append((name, sh["start"], sh["end"], count, "#{}".format(sh["n"])))
        return jobs

    def missing_outputs(self):
        if not all(os.path.exists(self.p("frames", self.frame_name(s["n"]))) and
                   os.path.exists(self.p("thumbs", self.frame_name(s["n"]))) for s in self.shots):
            return True
        return any(not os.path.exists(self.p("dense", j[0])) for j in self.dense_jobs())

    def frames_step(self):
        os.makedirs(self.p("frames"), exist_ok=True)
        os.makedirs(self.p("thumbs"), exist_ok=True)
        todo = [s for s in self.shots if not (os.path.exists(self.p("frames", self.frame_name(s["n"]))) and
                                              os.path.exists(self.p("thumbs", self.frame_name(s["n"]))))]
        if todo:
            video = self.get_video()
            say("5/6 Saving one frame per shot ({} shots) ...".format(len(todo)))

            def grab(sh):
                mid = (sh["start"] + sh["end"]) / 2.0
                name = self.frame_name(sh["n"])
                run(["ffmpeg", "-v", "error", "-y", "-ss", "{:.3f}".format(mid), "-i", video,
                     "-filter_complex", "[0:v]split=2[a][b];[b]scale={}:-2:flags=area[c]".format(THUMB_W),
                     "-map", "[a]", "-frames:v", "1", "-q:v", "3", self.p("frames", name),
                     "-map", "[c]", "-frames:v", "1", "-q:v", "4", self.p("thumbs", name)])
            with ThreadPoolExecutor(max_workers=4) as pool:
                list(pool.map(grab, todo))
        for j in self.dense_jobs():
            if not os.path.exists(self.p("dense", j[0])):
                self.dense_sheet(*j)

    def thumb_size(self):
        w, h = self.probe["width"] or 16, self.probe["height"] or 9
        th = int(round(THUMB_W * h / float(w) / 2)) * 2
        return THUMB_W, max(2, th)

    def sheets_step(self):
        n = len(self.shots)
        dg = self.digits()
        pattern = self.p("thumbs", "shot-%0{}d.jpg".format(dg))
        labels = ["#{} {} {}s".format(s["n"], tc(s["start"]), fmt(s["length"], 1)) for s in self.shots]
        palettes = [s["palette"] for s in self.shots]
        tw, th = self.thumb_size()
        os.makedirs(self.p("sheets"), exist_ok=True)
        for old in glob.glob(os.path.join(glob.escape(self.p("sheets")), "page-*.jpg")):
            os.remove(old)
        per = PAGE_COLS * PAGE_ROWS
        for page in range(int(math.ceil(n / float(per)))):
            first = page * per
            count = min(per, n - first)
            tiles = decode_images(pattern, first + 1, count, tw, th)
            compose_sheet(tiles, tw, th, PAGE_COLS, labels[first:first + count], palettes[first:first + count],
                          self.p("sheets", "page-{:02d}.jpg".format(page + 1)))
        ow = OVERVIEW_W
        oh = max(2, int(round(ow * th / float(tw) / 2)) * 2)
        tiles = decode_images(pattern, 1, n, ow, oh)
        small = ["#{} {}".format(s["n"], tc(s["start"])) for s in self.shots]
        compose_sheet(tiles, ow, oh, OVERVIEW_COLS, small, palettes, self.p("sheet.jpg"))

    def dense_sheet(self, name, s, e, count, title):
        video = self.get_video()
        os.makedirs(self.p("dense"), exist_ok=True)
        fps_src = self.probe.get("fps") or 30.0
        dur = max(0.04, e - s)
        count = int(max(1, min(count, round(dur * fps_src))))
        tw, th = self.thumb_size()
        p = run(["ffmpeg", "-v", "error", "-ss", "{:.3f}".format(s), "-t", "{:.3f}".format(dur), "-i", video,
                 "-vf", "fps={:.6f},scale={}:{}:flags=area".format(count / dur, tw, th),
                 "-frames:v", str(count), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
        size = tw * th * 3
        tiles = [p.stdout[i * size:(i + 1) * size] for i in range(len(p.stdout) // size)]
        labels = ["{} {}".format(title if k == 0 else "", tc(s + k * dur / count, 1)).strip() for k in range(len(tiles))]
        if tiles:
            compose_sheet(tiles, tw, th, 6, labels, None, self.p("dense", name))
            say("   Dense sheet: dense/{} ({} frames, {}–{})".format(name, len(tiles), tc(s, 1), tc(e, 1)))

    # ---- step: WRITE
    def video_stats(self):
        shots = self.shots
        lengths = [s["length"] for s in shots]
        dur = self.duration or sum(lengths)

        def wmean(key):
            vals = [(s[key], s["length"]) for s in shots if s[key] is not None]
            tot = sum(w for _, w in vals)
            return sum(v * w for v, w in vals) / tot if tot else None
        spoken = [(t, w) for t, w in self.words if is_spoken(w)]
        opening = [s for s in shots if s["start"] < 30.0]
        quiet = (sum(1 for _, v in self.mom if v < QUIET_LUFS) / float(len(self.mom))) if self.mom else None
        step = max(1, self.tiny_count // 400)
        pooled = tiny_pixels(self.tiny, range(0, self.tiny_count, step))
        stats = {
            "duration": dur,
            "shot_count": len(shots),
            "method": self.method,
            "threshold": self.args.threshold,
            "grid": self.args.grid,
            "cuts_per_min": (len(shots) - 1) / (dur / 60.0) if self.method == "cuts" and dur else None,
            "shot_median": statistics.median(lengths) if lengths else None,
            "shot_mean": statistics.mean(lengths) if lengths else None,
            "shot_min": min(lengths) if lengths else None,
            "shot_max": max(lengths) if lengths else None,
            "shot_p10": pct(lengths, 0.1),
            "shot_p90": pct(lengths, 0.9),
            "share_under_2s": sum(1 for x in lengths if x < 2.0) / float(len(lengths)) if lengths else None,
            "cut_sensitivity": self.sensitivity,
            "opening_shots": len(opening) if self.method == "cuts" else None,
            "opening_words": sum(1 for t, _ in spoken if t < 30.0),
            "brightness": wmean("brightness"),
            "contrast": wmean("contrast"),
            "saturation": wmean("saturation"),
            "warmth": wmean("warmth"),
            "motion": wmean("motion"),
            "still": wmean("still"),
            "palette": [[h, round(sh, 3)] for h, sh in kmeans_palette(pooled, k=6, max_pixels=4000)],
            "words": len(spoken),
            "wpm": len(spoken) / (dur / 60.0) if spoken and dur else None,
            "quiet_share": quiet,
        }
        stats.update({k: self.audio.get(k) for k in ("integrated_lufs", "lra_lu", "true_peak_dbtp", "has_audio")})
        return stats

    def per_minute(self):
        rows = []
        mins = int(math.ceil(self.duration / 60.0)) if self.duration else 0
        cut_times = [s["start"] for s in self.shots[1:]] if self.method == "cuts" else []
        for m in range(mins):
            s, e = m * 60.0, min(self.duration, (m + 1) * 60.0)
            i0, i1 = bisect.bisect_left(self.ftimes, s), bisect.bisect_left(self.ftimes, e)
            fr = self.frames[i0:i1]
            rows.append({
                "minute": m, "cuts": sum(1 for t in cut_times if s <= t < e),
                "words": sum(1 for t, w in self.words if s <= t < e and is_spoken(w)),
                "motion": sum(r[8] for r in fr) / (e - s) if fr and e > s else None,
                "brightness": statistics.mean(r[2] for r in fr) if fr else None,
            })
        return rows

    def shot_at(self, t):
        starts = [s["start"] for s in self.shots]
        return max(1, bisect.bisect_right(starts, t))

    def replayed(self):
        hm = self.meta.get("heatmap") or []
        peaks = []
        for k, seg in enumerate(hm):
            v = seg.get("value", 0)
            left = hm[k - 1]["value"] if k else -1
            right = hm[k + 1]["value"] if k + 1 < len(hm) else -1
            if v >= left and v >= right and seg.get("start_time", 0) >= 10:
                peaks.append((v, seg["start_time"], seg["end_time"]))
        out = []
        for v, s, e in sorted(peaks, reverse=True):
            if all(abs(s - o[1]) >= 30 for o in out):
                out.append((v, s, e))
            if len(out) == 3:
                break
        return out

    def write_outputs(self):
        vs = self.video_stats()
        pm = self.per_minute()
        write_json(self.p("measurements.json"), {"video": vs, "per_minute": pm, "shots": self.shots,
                                                 "probe": self.probe, "title": self.meta.get("title"),
                                                 "id": self.vid})
        with open(self.p("shots.csv"), "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["shot", "start_s", "end_s", "length_s", "brightness", "contrast", "saturation", "warmth",
                        "motion", "still_share", "loudness_lufs", "words", "palette"])
            for s in self.shots:
                w.writerow([s["n"], round(s["start"], 3), round(s["end"], 3), round(s["length"], 3),
                            round(s["brightness"], 1), round(s["contrast"], 1), round(s["saturation"], 1),
                            round(s["warmth"], 1), round(s["motion"], 1), round(s["still"], 3),
                            "" if s["loudness"] is None else round(s["loudness"], 1), s["words"],
                            " ".join("{}:{:.0%}".format(h, sh) for h, sh in s["palette"])])
        lines = phrases(self.words)
        with open(self.p("transcript.txt"), "w") as f:
            for t, text in lines:
                f.write("{}  #{}  {}\n".format(tc(t, 1), self.shot_at(t), text))
        self.write_study(vs, pm, lines)

    def write_study(self, vs, pm, lines):
        m, pr = self.meta, self.probe
        built = BUILT_PLACEHOLDER
        old_path = self.p("study.md")
        if os.path.exists(old_path):
            with open(old_path, encoding="utf-8") as f:
                old = f.read()
            if BUILT_START in old and BUILT_END in old:
                kept = old.split(BUILT_START, 1)[1].split(BUILT_END, 1)[0].strip()
                if kept and kept != BUILT_PLACEHOLDER:
                    built = kept
                    if self.shots_changed:
                        say("   NOTE: the shot list changed; shot numbers in 'How this video is built' may be stale.")
        self.built_filled = built != BUILT_PLACEHOLDER
        L = []
        L.append("# Study: {}".format(m.get("title") or self.vid))
        L.append("")
        bits = [m.get("channel") or m.get("uploader"), m.get("webpage_url") or m.get("url") or m.get("file")]
        if m.get("upload_date"):
            d = m["upload_date"]
            bits.append("uploaded {}-{}-{}".format(d[:4], d[4:6], d[6:]))
        bits.append(tc(vs["duration"]))
        bits.append("{} shots".format(vs["shot_count"]))
        if m.get("view_count"):
            bits.append("{:,} views".format(m["view_count"]))
        L.append(" · ".join(str(b) for b in bits if b))
        L.append("")
        L.append("> " + PRIVATE_NOTE)
        L.append("")
        L.append("## How this video is built")
        L.append("")
        L.append(BUILT_START)
        L.append(built)
        L.append(BUILT_END)
        L.append("")
        L.append("## Measurements")
        L.append("")
        L.append("| | |")
        L.append("|---|---|")
        L.append("| Duration | {} |".format(tc(vs["duration"])))
        vb = pr.get("vbitrate")
        fps_txt = fmt(pr.get("fps"), 2).rstrip("0").rstrip(".")
        L.append("| Picture | {}×{}, {} fps, {}{}{} |".format(
            pr.get("width"), pr.get("height"), fps_txt, pr.get("vcodec"),
            " at {:.1f} Mbit/s".format(vb / 1e6) if vb else "",
            " (YouTube's re-encode, not the creator's export)" if m.get("source") == "url" else ""))
        if vs.get("has_audio"):
            ab = pr.get("abitrate")
            L.append("| Sound | {}{}; integrated {} LUFS, loudness range {} LU, true peak {} dBTP; quiet (< {:.0f} LUFS) {} of the time |".format(
                pr.get("acodec"), " {:.0f} kbit/s".format(ab / 1e3) if ab else "",
                fmt(vs.get("integrated_lufs")), fmt(vs.get("lra_lu")), fmt(vs.get("true_peak_dbtp")),
                QUIET_LUFS, "{:.0%}".format(vs["quiet_share"]) if vs.get("quiet_share") is not None else "–"))
        else:
            L.append("| Sound | no audio track in this file |")
        sens = " / ".join(str(n) for _, n in vs["cut_sensitivity"])
        sens_th = " / ".join("{:.2f}".format(th) for th, _ in vs["cut_sensitivity"])
        if vs["method"] == "cuts":
            L.append("| Shots | {} (hard cuts: the whole picture changes, scene score ≥ {}) · {} cuts per minute |".format(
                vs["shot_count"], vs["threshold"], fmt(vs["cuts_per_min"])))
            L.append("| Shot length | median {} s · mean {} s · 10–90 % {}–{} s · shortest {} s · longest {} s · {} of shots under 2 s |".format(
                fmt(vs["shot_median"]), fmt(vs["shot_mean"]), fmt(vs["shot_p10"]), fmt(vs["shot_p90"]),
                fmt(vs["shot_min"]), fmt(vs["shot_max"]), "{:.0%}".format(vs["share_under_2s"])))
        else:
            L.append("| Shots | NO CUT FOUND at scene change ≥ {}: the \"shots\" are a fixed {} s grid, so shot lengths say nothing about the edit |".format(
                vs["threshold"], vs["grid"]))
        L.append("| Cut sensitivity | cuts at scene score ≥ {}: {}. A big rise below {} means softer changes "
                 "(dark-on-dark cuts, jump cuts, scrolls, animations inside a screen): check the dense sheets |".format(
                     sens_th, sens, vs["threshold"]))
        L.append("| Opening (first 30 s) | {} · {} spoken words |".format(
            "{} shots".format(vs["opening_shots"]) if vs["method"] == "cuts" else "no cut", vs["opening_words"]))
        L.append("| Picture, time-weighted | brightness {} · contrast {} · saturation {} · warmth {} · motion {} · still {} |".format(
            fmt(vs["brightness"], 0), fmt(vs["contrast"], 0), fmt(vs["saturation"], 0), fmt(vs["warmth"], 1),
            fmt(vs["motion"], 0), "{:.0%}".format(vs["still"]) if vs["still"] is not None else "–"))
        L.append("| Palette, whole video | {} |".format(" · ".join("`{}` {:.0%}".format(h, sh) for h, sh in vs["palette"])))
        ts = self.transcript_state
        if ts.get("status") == "have":
            L.append("| Speech | {:,} words · {} words per minute over the whole video · source: {} |".format(
                vs["words"], fmt(vs["wpm"], 0), ts.get("label")))
        else:
            L.append("| Speech | transcript unavailable ({}) |".format(ts.get("reason")))
        rp = self.replayed()
        if rp:
            L.append("| Most replayed (YouTube heatmap) | {} |".format(" · ".join(
                "{} (shot {})".format(tc(s), self.shot_at(s)) for _, s, _ in rp)))
        L.append("")
        L.append("How to read the picture numbers (all measured by this script at 320 px, so they compare across packs): "
                 "**brightness** = mean luma (16 black, 235 white); **contrast** = luma 90th minus 10th percentile; "
                 "**saturation** = mean colour strength (0 = grey); **warmth** = red-minus-blue chroma (+ warm/orange, − cool/blue); "
                 "**motion** = luma change per second, frame differences summed over 0.1 s steps so frame rate and "
                 "duplicate frames do not change it (0 = frozen; measured examples: a static page 1–5, a white card with small "
                 "builds 5–20, a talking head 20–60, a 3D animation 60–300, a page scroll 250+); **still** = share of 0.1 s steps changing less than "
                 "{:.0f} per second. **Loud** = mean momentary loudness of the shot in LUFS.".format(STILL_PER_S))
        L.append("")
        if pm:
            L.append("## Pacing by minute")
            L.append("")
            L.append("| Minute | Cuts | Words | Motion | Brightness |")
            L.append("|---|---|---|---|---|")
            for r in pm:
                L.append("| {}–{} | {} | {} | {} | {} |".format(r["minute"], r["minute"] + 1, r["cuts"], r["words"],
                                                             fmt(r["motion"], 0), fmt(r["brightness"], 0)))
            L.append("")
        L.append("## Shot list" if self.method == "cuts" else
                 "## Shot list (NO CUT FOUND: a fixed {} s grid, not shots)".format(self.args.grid))
        L.append("")
        L.append("Contact sheets: `sheet.jpg` (all shots) and `sheets/page-NN.jpg` (30 per page, larger). Full frames: `frames/`.")
        dense = sorted(os.listdir(self.p("dense"))) if os.path.isdir(self.p("dense")) else []
        if dense:
            L.append("Dense sheets (many frames across one shot or time range): " + ", ".join("`dense/{}`".format(d) for d in dense) + ".")
        L.append("")
        L.append("| # | Start | Length | Frame | Bright | Contrast | Sat | Warmth | Motion | Still | Loud | Words | Palette |")
        L.append("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
        for s in self.shots:
            L.append("| {} | {} | {} s | ![shot {}](thumbs/{}) | {} | {} | {} | {} | {} | {:.0%} | {} | {} | {} |".format(
                s["n"], tc(s["start"], 1), fmt(s["length"]), s["n"], self.frame_name(s["n"]),
                fmt(s["brightness"], 0), fmt(s["contrast"], 0), fmt(s["saturation"], 0), fmt(s["warmth"], 1),
                fmt(s["motion"], 0), s["still"], fmt(s["loudness"], 0), s["words"],
                " ".join("`{}` {:.0%}".format(h, sh) for h, sh in s["palette"][:3])))
        L.append("")
        L.append("## Transcript")
        L.append("")
        if ts.get("status") == "have":
            L.append("Source: {}. Each line: start time · shot number · what is said. Auto-captions mishear names "
                     "and have no speaker labels.".format(ts.get("label")))
            L.append("")
            chapters = sorted(m.get("chapters") or [], key=lambda c: c.get("start_time", 0))
            ci = 0
            for t, text in lines:
                while ci < len(chapters) and chapters[ci].get("start_time", 0) <= t:
                    L.append("")
                    L.append("**Chapter: {} ({})**".format(chapters[ci].get("title"), tc(chapters[ci].get("start_time", 0))))
                    L.append("")
                    ci += 1
                L.append("`{}` #{} {}  ".format(tc(t, 1), self.shot_at(t), text))
        else:
            L.append("Unavailable: {}. Re-run later to try again (the rest of the pack is kept).".format(ts.get("reason")))
        L.append("")
        if m.get("chapters"):
            L.append("## Chapters")
            L.append("")
            for c in m["chapters"]:
                L.append("- {} {} (shot {})".format(tc(c.get("start_time", 0)), c.get("title"), self.shot_at(c.get("start_time", 0))))
            L.append("")
        if m.get("description"):
            L.append("## Description (as published)")
            L.append("")
            L.append("```text")
            L.append(m["description"].replace("```", "'''"))
            L.append("```")
            L.append("")
        L.append("## Files")
        L.append("")
        L.append("`measurements.json` and `shots.csv` (every number above), `transcript.txt` and `transcript.vtt`, "
                 "`meta.json` (title, chapters, description, heatmap), `analysis/` (cached measurements: a re-run "
                 "needs no video unless frames or sheets are missing).")
        L.append("")
        with open(old_path + ".tmp", "w", encoding="utf-8") as f:
            f.write("\n".join(L))
        os.replace(old_path + ".tmp", old_path)

    # ---- step: CLEANUP
    def cleanup(self):
        work = self.p(".work")
        if self.file:
            shutil.rmtree(work, ignore_errors=True)
            return
        video = self.find_video()
        if self.args.keep_video and video and os.path.dirname(video) == work:
            shutil.move(video, self.p("{}.mp4".format(self.vid)))
        shutil.rmtree(work, ignore_errors=True)

    # ---- the whole run
    def run(self):
        t0 = time.time()
        self.resolve()
        self.meta_step()
        self.transcript_step()
        if not self.analysis_ok():
            self.analyse()
        else:
            say("4/6 Measurements: already there (analysis/).")
        self.load_analysis()
        self.shots_step()
        if self.missing_outputs():
            self.frames_step()
        else:
            say("5/6 Frames: already there.")
        say("6/6 Writing the contact sheets and study.md ...")
        self.sheets_step()
        self.write_outputs()
        self.cleanup()
        kept = os.path.exists(self.p("{}.mp4".format(self.vid))) and not self.file
        say("")
        say("Done in {:.0f} s: {}".format(time.time() - t0, self.p("study.md")))
        say("  {} shots ({}), transcript {}, video {}.".format(
            len(self.shots), "cuts" if self.method == "cuts" else "fixed grid: no cut found",
            "yes" if self.transcript_state.get("status") == "have" else "UNAVAILABLE",
            "kept" if kept else ("not touched" if self.file else "deleted")))
        if not self.built_filled:
            say("  Next: look at sheets/page-*.jpg (and dense/), read the numbers, then fill in "
                "'How this video is built' in study.md.")


# ---------------------------------------------------------------- compare

def compare(dirs):
    packs = []
    for d in dirs:
        m = read_json(os.path.join(os.path.expanduser(d), "measurements.json"))
        if not m:
            raise Fail("No measurements.json in {} (run the study first).".format(d), 2)
        packs.append(m)
    rows = [
        ("Duration", lambda v: tc(v["duration"])),
        ("Shots", lambda v: str(v["shot_count"]) + ("" if v["method"] == "cuts" else " (grid, no cuts)")),
        ("Cuts per minute", lambda v: fmt(v.get("cuts_per_min"))),
        ("Median shot (s)", lambda v: fmt(v["shot_median"]) if v["method"] == "cuts" else "–"),
        ("Mean shot (s)", lambda v: fmt(v["shot_mean"]) if v["method"] == "cuts" else "–"),
        ("Shots under 2 s", lambda v: "{:.0%}".format(v["share_under_2s"]) if v["method"] == "cuts" else "–"),
        ("Cuts at 0.10 / 0.15 / 0.20 / 0.25 / 0.35", lambda v: " / ".join(str(n) for _, n in v.get("cut_sensitivity", []))),
        ("Opening 30 s: shots / words", lambda v: "{} / {}".format(
            v["opening_shots"] if v["opening_shots"] is not None else "no cut", v["opening_words"])),
        ("Brightness", lambda v: fmt(v["brightness"], 0)),
        ("Contrast", lambda v: fmt(v["contrast"], 0)),
        ("Saturation", lambda v: fmt(v["saturation"], 0)),
        ("Warmth", lambda v: fmt(v["warmth"], 1)),
        ("Motion (luma change per second)", lambda v: fmt(v["motion"], 0)),
        ("Still", lambda v: "{:.0%}".format(v["still"]) if v["still"] is not None else "–"),
        ("Loudness (LUFS) / range (LU)", lambda v: "{} / {}".format(fmt(v.get("integrated_lufs")), fmt(v.get("lra_lu")))
         if v.get("has_audio") else "no audio"),
        ("Words per minute", lambda v: fmt(v.get("wpm"), 0)),
        ("Top colours", lambda v: " ".join("`{}`".format(h) for h, _ in v["palette"][:3])),
    ]
    head = ["| |"] + [" {} |".format((p.get("title") or p.get("id") or "?")[:40].replace("|", "/")) for p in packs]
    print("".join(head))
    print("|---|" + "---|" * len(packs))
    for label, f in rows:
        print("| {} |".format(label) + "".join(" {} |".format(f(p["video"])) for p in packs))


# ---------------------------------------------------------------- main

def main(argv=None):
    ap = argparse.ArgumentParser(prog="youtube_study.py", description="Turn one video into a study pack.")
    ap.add_argument("source", nargs="?", help="YouTube URL or 11-character video id")
    ap.add_argument("--from-file", help="study a local video file instead (no network)")
    ap.add_argument("--subs", help="a .vtt subtitle file to use as the transcript")
    ap.add_argument("--out", help="output folder (default ~/animation-films/reference/<video-id>/)")
    ap.add_argument("--keep-video", action="store_true", help="keep the downloaded video as <out>/<id>.mp4")
    ap.add_argument("--dense", action="append", metavar="N|MM:SS-MM:SS",
                    help="a dense sheet of shot N or of a time range (repeatable)")
    ap.add_argument("--auto-dense", type=float, default=30.0, metavar="SECONDS",
                    help="dense sheet of every shot at least this long (default 30; 0 = off)")
    ap.add_argument("--threshold", type=float, default=0.25, help="scene-change score that counts as a cut (default 0.25)")
    ap.add_argument("--min-shot", type=float, default=0.25, help="shortest shot in seconds (default 0.25)")
    ap.add_argument("--grid", type=float, default=10.0, help="seconds per 'shot' when no cut is found (default 10)")
    ap.add_argument("--max-height", type=int, default=1080, help="download quality limit (default 1080)")
    ap.add_argument("--sub-wait", type=int, default=90, help="seconds to wait after a subtitle HTTP 429 (default 90)")
    ap.add_argument("--compare", nargs="+", metavar="PACK_DIR", help="print a side-by-side table of finished packs")
    args = ap.parse_args(argv)
    try:
        if args.compare:
            compare(args.compare)
            return 0
        if bool(args.source) == bool(args.from_file):
            raise Fail("Give either a YouTube URL/id or --from-file <video>, not both or neither.", 2)
        if not 0 < args.threshold < 1:
            raise Fail("--threshold must be between 0 and 1.", 2)
        Pack(args).run()
        return 0
    except Fail as e:
        print("youtube-study: " + str(e), file=sys.stderr)
        return e.code
    except KeyboardInterrupt:
        print("youtube-study: stopped. Run the same command again to resume.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main())
