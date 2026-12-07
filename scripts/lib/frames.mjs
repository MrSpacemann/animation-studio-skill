// Shared by render.mjs, check.mjs, storyboard.mjs and critic-pack.mjs: open a film page ready to draw, seek and
// photograph a frame, and decode a PNG to pixels. One copy, so every tool sees the film exactly as the renderer does.
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { openFilmPage } from './browser.mjs';

/** Throws the page's own errors (page errors and console errors collected by openFilmPage). */
export function throwIfErrors(errors) {
  if (errors.length) throw new Error(`The film page reported ${errors.length === 1 ? 'an error' : 'errors'}:\n  ${errors.slice(0, 8).join('\n  ')}`);
}

/**
 * Waits until the page has called defineFilm() (polling, so a page that throws first stops at once with its error).
 * Returns what the film declares: { width, height, duration, fps, format, palette, marks }.
 */
export async function waitForFilm(page, waitS, errors) {
  const until = Date.now() + waitS * 1000;
  for (;;) {
    throwIfErrors(errors);
    if (await page.evaluate(() => !!(window.film && typeof window.film.seek === 'function')).catch(() => false)) break;
    if (Date.now() > until) {
      throw new Error(`The page never defined window.film within ${waitS} s. A film page must call defineFilm({ width, height, ` +
        'duration, fps, setup, draw }) from /lib/film.js (draw(t) paints the frame at time t). See the skill\'s references/render.md.');
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return page.evaluate(() => {
    const f = window.film;
    return { width: f.width, height: f.height, duration: f.duration, fps: f.fps, format: f.format ?? null,
      palette: f.palette ?? null, marks: Array.isArray(f.marks) ? f.marks : null, background: Array.isArray(f.background) ? f.background : null };
  });
}

async function markReady(session, waitS) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('late')), waitS * 1000); });
  try {
    await Promise.race([session.page.evaluate(() => window.film.ready), late]);
  } catch (e) {
    throwIfErrors(session.errors); // a missing file is usually why: say that first
    if (e.message === 'late') throw new Error(`The film's setup did not finish within ${waitS} s (a font, texture or file it waits for may be missing; --wait gives it longer).`);
    throw new Error(`The film's setup failed: ${e.message.split('\n')[0]}`);
  } finally { clearTimeout(timer); }
  throwIfErrors(session.errors);
}

/**
 * Opens the film ready to draw: at width×height when given, else at 1280×720 first and again at the film's own size.
 * `format` sets window.FILM_FORMAT before any script runs (a film with defineFilm({ formats }) draws that format).
 * Returns { session, info }; closes what it opened if anything fails.
 */
export async function openFilm({ filmRoot, entry = 'index.html', waitS = 30, format, width, height }) {
  let session = await openFilmPage({ filmRoot, entry, width: width ?? 1280, height: height ?? 720, format });
  try {
    let info = await waitForFilm(session.page, waitS, session.errors);
    if (!(info.width > 0 && info.height > 0 && info.duration > 0)) throw new Error(`window.film has a bad size or duration: ${JSON.stringify(info)}`);
    if (format && info.format !== format) {
      throw new Error(`--format ${format} was asked for, but the film draws ${info.format ? `"${info.format}"` : 'one format only'}. ` +
        'Declare it in defineFilm({ formats: { ' + format.replace(/[^\w]/g, '') + ': { width, height } } }).');
    }
    if (info.width !== (width ?? 1280) || info.height !== (height ?? 720)) {
      await session.close();
      session = await openFilmPage({ filmRoot, entry, width: info.width, height: info.height, format });
      info = await waitForFilm(session.page, waitS, session.errors);
    }
    await markReady(session, waitS);
    return { session, info };
  } catch (e) {
    await session.close();
    throw e;
  }
}

/** Seeks to t and photographs exactly the film's frame. */
export async function seekAndShoot(page, info, t, errors, type = 'png') {
  await page.evaluate((tt) => window.film.seek(tt), t).catch((e) => { throw new Error(`seek(${t.toFixed(3)}) failed: ${e.message.split('\n')[0]}`); });
  throwIfErrors(errors);
  return page.screenshot({ type, clip: { x: 0, y: 0, width: info.width, height: info.height }, animations: 'allow', caret: 'hide', ...(type === 'jpeg' ? { quality: 92 } : {}) });
}

/**
 * PNG bytes → { width, height, rgb } (rgb24, row by row). Chrome's screenshots (8-bit RGB or RGBA, not interlaced) are
 * decoded here in Node; anything else goes to ffmpeg with a 60 s limit. (A decode through ffmpeg once sat 6 minutes
 * waiting on its input while check.mjs held the machine's render lock, and another agent's render queued behind it.)
 */
export function decodePng(png) {
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  const bitDepth = png[24], colorType = png[25], interlace = png[28];
  if (bitDepth === 8 && (colorType === 2 || colorType === 6) && interlace === 0) {
    const idat = [];
    for (let pos = 8; pos + 8 <= png.length;) {
      const len = png.readUInt32BE(pos), type = png.toString('latin1', pos + 4, pos + 8);
      if (type === 'IDAT') idat.push(png.subarray(pos + 8, pos + 8 + len));
      if (type === 'IEND') break;
      pos += 12 + len;
    }
    const bpp = colorType === 6 ? 4 : 3, stride = width * bpp;
    const raw = inflateSync(Buffer.concat(idat));
    const rgb = Buffer.alloc(width * height * 3);
    let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
    for (let y = 0; y < height; y++) {
      const off = y * (stride + 1), filter = raw[off];
      for (let i = 0; i < stride; i++) {
        const x = raw[off + 1 + i], a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
        let v;
        if (filter === 0) v = x;
        else if (filter === 1) v = x + a;
        else if (filter === 2) v = x + b;
        else if (filter === 3) v = x + ((a + b) >> 1);
        else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
        else throw new Error(`PNG row ${y} has an unknown filter ${filter}`);
        cur[i] = v & 255;
      }
      for (let px = 0, o = y * width * 3; px < width; px++) { rgb[o++] = cur[px * bpp]; rgb[o++] = cur[px * bpp + 1]; rgb[o++] = cur[px * bpp + 2]; }
      [prev, cur] = [cur, prev];
    }
    return { width, height, rgb };
  }
  const rgb = execFileSync('ffmpeg', ['-v', 'error', '-f', 'png_pipe', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { input: png, maxBuffer: 1 << 28, timeout: 60_000 });
  return { width, height, rgb };
}

/** Where two PNG frames differ: " (N pixels differ, inside x a–b, y c–d)", or '' when they are equal. */
export function diffBox(pngA, pngB) {
  const A = decodePng(pngA), B = decodePng(pngB);
  const w = A.width;
  let n = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let i = 0; i < Math.min(A.rgb.length, B.rgb.length); i += 3) {
    if (A.rgb[i] !== B.rgb[i] || A.rgb[i + 1] !== B.rgb[i + 1] || A.rgb[i + 2] !== B.rgb[i + 2]) {
      const px = (i / 3) % w, py = Math.floor(i / 3 / w);
      n++; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
  }
  return n ? ` (${n} pixels differ, inside x ${x0}–${x1}, y ${y0}–${y1})` : '';
}
