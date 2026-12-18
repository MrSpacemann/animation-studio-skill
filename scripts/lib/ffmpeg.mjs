// ffmpeg and ffprobe helpers: the encoder the renderer streams frames into, a probe, one-pixel reads for tests and
// checks, and contact sheets. Everything goes through execFile/spawn with argument arrays (no shell).
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { dipChain, effectChain } from './effects.mjs';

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
 *   draft: faster encode, lower quality; audio: optional file muxed in (cut to the video's length)
 * Returns { write(buffer) → Promise, finish() → Promise, abort() }.
 */
export function startEncoder({ out, fps, blur = 1, draft = false, audio, imageCodec = 'png', audioFrom = 0, audioFade = 0.5, audioLength, loudness = -14, voice, voiceOffset = 0, musicUnderVoiceDb = -14, sfx = null }) {
  const args = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', imageCodec, '-framerate', String(fps * blur), '-i', 'pipe:0'];
  // Music starts audioFrom s into the track; the voice starts where the rendered part starts (voiceOffset).
  let musicIn = -1, voiceIn = -1, n = 1;
  if (audio) { args.push('-ss', String(audioFrom), '-i', audio); musicIn = n++; }
  if (voice) { args.push('-ss', String(voiceOffset), '-i', voice); voiceIn = n++; }
  // Sound effects (scripts/lib/effects.mjs): each its own input, trimmed, delayed to its hit and mixed in.
  const effects = (sfx?.effects ?? []).map((e) => { args.push('-i', e.file); return { ...e, input: n++ }; });
  const v = [];
  if (blur > 1) {
    // Average each group of `blur` sub-frames: tmix keeps a running window; keep the frame that closes each group,
    // then renumber the timestamps at the output rate.
    v.push(`tmix=frames=${blur}`, `select=eq(mod(n+1\\,${blur})\\,0)`, `setpts=N/(${fps}*TB)`);
  }
  v.push('format=yuv420p');
  const graph = [`[0:v]${v.join(',')}[v]`];
  const hasAudio = musicIn > 0 || voiceIn > 0 || effects.length > 0;
  if (hasAudio) {
    // Voice over music: the music sits musicUnderVoiceDb below while there is a voice; then the mix is normalised to
    // the owner's loudness rule (-14 LUFS integrated, true peak at most -2 dBTP; references/music.md)
    // and fades out over the last audioFade s.
    // padded streams never end by themselves; -shortest stops them on newer ffmpeg, but ffmpeg 6.1 never finishes
    // (12 Dec 2026, Ubuntu 6.1.1), so the mix is cut at the film's length when that is known
    // (rounded UP to the millisecond: 3046 frames at 30 fps end at 101.5333 s, and a cut at "101.533" ended the mix
    // 0.3 ms before the last frame, which -shortest then dropped: "came out short: 3045 of 3046", 14 Dec 2026)
    const tail = [...(audioLength ? [`atrim=end=${(Math.ceil(audioLength * 1000 - 1e-6) / 1000).toFixed(3)}`] : []), `loudnorm=I=${loudness}:TP=-2:LRA=11`];
    if (audioLength && audioFade > 0) tail.push(`afade=t=out:st=${Math.max(0, audioLength - audioFade).toFixed(3)}:d=${audioFade}`);
    // loudnorm's TP is a target, not a guarantee: real music came out at -1.0 dBTP (2 Dec 2026). The limiter holds the
    // peak exactly, but the AAC encoder then adds 1.3-1.5 dB between samples (measured on a Mixkit track: -3.1 before,
    // -1.6 after at a 0.7 ceiling), so the ceiling is 0.6 (-4.4 dB): -3.1 dBTP after AAC, loudness still -14.2 LUFS.
    // level=0: no auto gain back up afterwards.
    tail.push('alimiter=limit=0.6:level=0:attack=1:release=50', 'aresample=48000');
    // Effects only (no music, no voice): loudnorm's dynamic mode lifts the quiet gaps and the limiter then flattens every
    // hit to the same -4.4 dB peak, so a lamp click came out as loud as a roof caving in (Alexandria film, 18 Dec 2026).
    // Keep the gains as written in effects.json: one fixed master gain (sfx.masterDb, default 0) and a limiter that only
    // catches stray peaks. Set the gains so the loudest hit peaks near -3 dB; scripts/sfx-preview.mjs measures it.
    if (musicIn < 0 && voiceIn < 0) {
      tail.splice(tail.findIndex((f) => f.startsWith('loudnorm')), 1, `volume=${sfx?.masterDb ?? 0}dB`);
      tail[tail.findIndex((f) => f.startsWith('alimiter'))] = 'alimiter=limit=0.7:level=0:attack=5:release=200';
    }
    // every stream padded: a track shorter than the film must not end the mix (and with it, through -shortest, the video)
    const streams = [];
    if (musicIn > 0) {
      // the music dips just before each impact (effects.json "impacts"), so the hit lands in a small gap
      const dips = sfx?.dips?.length ? `,${dipChain(sfx.dips, sfx.dipDb)}` : '';
      graph.push(`[${musicIn}:a]apad${voiceIn > 0 ? `,volume=${musicUnderVoiceDb}dB` : ''}${dips}[m]`);
      streams.push('[m]');
    }
    if (voiceIn > 0) { graph.push(`[${voiceIn}:a]apad[vo]`); streams.push('[vo]'); }
    effects.forEach((e, i) => { graph.push(`[${e.input}:a]${effectChain(e)}[fx${i}]`); streams.push(`[fx${i}]`); });
    graph.push(streams.length > 1
      ? `${streams.join('')}amix=inputs=${streams.length}:duration=first:normalize=0,${tail.join(',')}[a]`
      : `${streams[0]}${tail.join(',')}[a]`);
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
