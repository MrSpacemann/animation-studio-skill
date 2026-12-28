// ffmpeg and ffprobe helpers: the encoder the renderer streams frames into, a probe, one-pixel reads for tests and
// checks, and contact sheets. Everything goes through execFile/spawn with argument arrays (no shell).
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { effectChain, effectsBus } from './effects.mjs';
import { buildMix } from './mix.mjs';

const run = promisify(execFile);

/** Width, height, duration (s), frame count, pixel format and frame rate of a video (or a still). */
export async function probe(file) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=width,height,nb_read_frames,pix_fmt,r_frame_rate:format=duration',
    '-of', 'json', file,
  ]);
  const j = JSON.parse(stdout);
  const s = j.streams?.[0] ?? {};
  const [num, den] = String(s.r_frame_rate ?? '0/1').split('/').map(Number);
  return {
    width: s.width, height: s.height, pixFmt: s.pix_fmt,
    frames: Number(s.nb_read_frames), fps: den ? num / den : 0,
    duration: Number(j.format?.duration ?? 0),
  };
}

/** [r, g, b] of one pixel. For a video, `frame` is the 0-based frame index. */
export async function pixelAt(file, x, y, frame = 0) {
  // Convert to RGB before cropping: a 1×1 crop is not allowed on 4:2:0 video (chroma comes in 2×2 blocks).
  const vf = `select=eq(n\\,${frame}),format=rgb24,crop=1:1:${x}:${y}`;
  const res = await new Promise((resolveP, reject) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vf', vf, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
    const chunks = [];
    let err = '';
    p.stdout.on('data', (c) => chunks.push(c));
    p.stderr.on('data', (c) => { err += c; });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolveP(Buffer.concat(chunks)) : reject(new Error(`ffmpeg pixel read failed: ${err}`))));
  });
  if (res.length < 3) throw new Error(`No pixel at (${x}, ${y}) frame ${frame} in ${file}`);
  return [res[0], res[1], res[2]];
}

/**
 * Starts ffmpeg reading PNG or JPEG frames from stdin.
 *   inFps: frames per second arriving (fps × blur sub-frames); blur: sub-frames averaged into one output frame
 *   draft: faster encode, lower quality; audio (music) and voice: optional files, mixed first (lib/mix.mjs) and muxed in,
 *   cut to the video's length (audioLength, s: needed for both)
 * Returns { write(buffer) → Promise, finish() → Promise, abort(), sound }: sound is the mix's numbers, null without one.
 */
export function startEncoder({ out, fps, blur = 1, draft = false, audio, imageCodec = 'png', audioFrom = 0, audioFade = 0.5, audioLength, loudness = -14, voice, voiceOffset = 0, sfx = null }) {
  const args = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', imageCodec, '-framerate', String(fps * blur), '-i', 'pipe:0'];
  // Music or a voice: the whole sound track is made first, as one file at the owner's loudness (lib/mix.mjs), so a bad
  // audio file stops the render before the picture is drawn. Music starts audioFrom s into the track; the voice starts
  // where the rendered part starts (voiceOffset).
  const mix = audio || voice ? buildMix({ audio, audioFrom, voice, voiceOffset, sfx, length: audioLength, fade: audioFade, loudness }) : null;
  // Effects only (scripts/lib/effects.mjs): each its own input, trimmed, delayed to its hit and mixed in.
  let n = 1;
  if (mix) args.push('-i', mix.file);
  const effects = mix ? [] : (sfx?.effects ?? []).map((e) => { args.push('-i', e.file); return { ...e, input: n++ }; });
  const v = [];
  if (blur > 1) {
    // Average each group of `blur` sub-frames: tmix keeps a running window; keep the frame that closes each group,
    // then renumber the timestamps at the output rate.
    v.push(`tmix=frames=${blur}`, `select=eq(mod(n+1\\,${blur})\\,0)`, `setpts=N/(${fps}*TB)`);
  }
  v.push('format=yuv420p');
  const graph = [`[0:v]${v.join(',')}[v]`];
  const hasAudio = mix !== null || effects.length > 0;
  if (mix) graph.push('[1:a]anull[a]');
  else if (hasAudio) {
    // padded streams never end by themselves; -shortest stops them on newer ffmpeg, but ffmpeg 6.1 never finishes
    // (12 Dec 2026, Ubuntu 6.1.1), so the mix is cut at the film's length when that is known
    // (rounded UP to the millisecond: 3046 frames at 30 fps end at 101.5333 s, and a cut at "101.533" ended the mix
    // 0.3 ms before the last frame, which -shortest then dropped: "came out short: 3045 of 3046", 14 Dec 2026)
    const cut = audioLength ? [`atrim=end=${(Math.ceil(audioLength * 1000 - 1e-6) / 1000).toFixed(3)}`] : [];
    // no loudness normalising: effectsBus (lib/effects.mjs) keeps the gains as written in effects.json, with one fixed
    // master gain and a limiter at -3 dB.
    const tail = [...cut, ...effectsBus(sfx, { length: audioLength, fade: audioFade }), 'aresample=48000'];
    // a silent track first, because ffmpeg 6.1 never ends when the first effect was already over at --from
    graph.push('anullsrc=r=48000:cl=stereo[base]');
    effects.forEach((e, i) => graph.push(`[${e.input}:a]${effectChain(e)}[fx${i}]`));
    graph.push(`[base]${effects.map((_, i) => `[fx${i}]`).join('')}amix=inputs=${effects.length + 1}:duration=first:normalize=0,${tail.join(',')}[a]`);
  }
  args.push('-filter_complex', graph.join(';'), '-map', '[v]');
  if (hasAudio) args.push('-map', '[a]', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000');
  args.push('-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', draft ? '23' : '16');
  args.push('-r', String(fps), '-movflags', '+faststart');
  if (hasAudio) args.push('-shortest');
  args.push(out);

  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  let exited = null;
  p.stderr.on('data', (c) => { err += c; });
  p.on('close', () => mix?.cleanup());
  p.on('error', () => mix?.cleanup());
  p.stdin.on('error', () => {}); // EPIPE when ffmpeg dies mid-write: the write callback rejects with ffmpeg's own message
  const done = new Promise((resolveP, reject) => {
    p.on('error', (e) => reject(new Error(`ffmpeg could not start: ${e.message}`)));
    p.on('close', (code) => {
      exited = code;
      if (code === 0) resolveP();
      else reject(new Error(`ffmpeg failed (exit ${code}): ${err.trim()}`));
    });
  });
  done.catch(() => {}); // surfaced by finish() or the next write
  return {
    sound: mix?.report ?? null,
    write(buf) {
      if (exited !== null) return done;
      return new Promise((resolveP, reject) => {
        p.stdin.write(buf, (e) => (e ? reject(new Error(`ffmpeg stopped taking frames: ${err.trim() || e.message}`)) : resolveP()));
      });
    },
    async finish() {
      p.stdin.end();
      await done;
    },
    abort() {
      try { p.stdin.destroy(); } catch {}
      try { p.kill('SIGKILL'); } catch {}
    },
  };
}

/** One frame per `every` seconds, tiled `cols` wide, each cell `cellWidth` px wide. Writes a JPEG. */
export async function contactSheet(video, out, { every = 1, cols = 6, cellWidth = 240, duration } = {}) {
  const n = Math.max(1, Math.ceil((duration ?? (await probe(video)).duration) / every));
  const rows = Math.max(1, Math.ceil(n / cols));
  await run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=1/${every},scale=${cellWidth}:-2,tile=${cols}x${rows}`,
    '-frames:v', '1', '-q:v', '3', out]);
  return out;
}
