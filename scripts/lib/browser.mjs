// Opens Chrome headless and serves a film to it from a made-up host, with no network server and no internet.
//
//   http://film.invalid/...        files under the film's folder (paths cannot climb above it)
//   http://film.invalid/lib/...    this skill's lib/ (film.js and the style kits), unless the film has its own lib/
//   http://film.invalid/three/...  this skill's pinned three.js package (import map: "three" → /three/build/three.module.js)
//   anything else                  refused, so a film never depends on a CDN, a web font or an API that can change
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const HOST = 'http://film.invalid';

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.exr': 'application/octet-stream',
  '.ktx2': 'image/ktx2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.txt': 'text/plain',
};

const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };

/** Maps a request path to a file, or null. Never escapes the folder it maps into. */
export function resolveAsset(filmRoot, urlPath) {
  const p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const under = (root, rest) => {
    const r = real(root);
    const f = normalize(join(r, rest));
    if (f !== r && !f.startsWith(r + sep)) return null;
    return f;
  };
  const candidates = [];
  if (p.startsWith('/three/')) candidates.push(under(join(SKILL, 'node_modules', 'three'), p.slice('/three/'.length)));
  else if (p.startsWith('/lib/')) {
    candidates.push(under(filmRoot, p.slice(1)));
    candidates.push(under(join(SKILL, 'lib'), p.slice('/lib/'.length)));
  } else candidates.push(under(filmRoot, p === '/' ? 'index.html' : p.slice(1)));
  for (const f of candidates) {
    if (!f || !existsSync(f)) continue;
    const st = statSync(f);
    if (st.isFile()) return f;
    if (st.isDirectory() && existsSync(join(f, 'index.html'))) return join(f, 'index.html');
  }
  return null;
}

export function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const found = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error(`Google Chrome is not installed (looked in ${CHROME_CANDIDATES.join(', ')}). Install it, then try again.`);
  return found;
}

/**
 * Launches Chrome and opens a page at width×height (device scale 1) that serves the film from filmRoot.
 * Returns { browser, page, errors, close() }. `errors` collects page errors and console errors as they happen.
 * `format` (e.g. '1x1') is set as window.FILM_FORMAT before any page script runs (see defineFilm's `formats`).
 */
export async function openFilmPage({ filmRoot, entry = 'index.html', width, height, format }) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    // GPU rasterization drew the same SVG frame three different ways over 12 fresh loads (anti-aliasing at the edges of a
    // 190 px word, 6-10 pixels apart), so a render failed its two-loads check about half the time; CPU rasterization drew
    // it the same 12 times out of 12, at the same speed (90 frames in 4.5 s both ways; 14 Dec 2026). WebGL (three.js)
    // still runs on the GPU through ANGLE: this flag only moves the page's own painting.
    args: [
      '--ignore-gpu-blocklist', '--disable-gpu-rasterization',
      // Metal is Apple-only: elsewhere (Linux, cloud machines) WebGL runs on SwiftShader, Chrome's software GPU.
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage']),
      '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    ],
  });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: 'light' });
  // Math.random is seeded the same on every load, so props scattered at load time land in the same places in stills,
  // drafts and the final. Inside draw(t) it still differs call to call, which the determinism check refuses.
  if (format) await context.addInitScript((f) => { window.FILM_FORMAT = f; }, format);
  await context.addInitScript(() => {
    let s = 0x2f6b3c1d;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  const errors = [];
  const reportedInternet = new Set();
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== HOST) {
      // A film that reaches for the internet (a web font, a CDN library, a texture URL) renders differently
      // offline or when that file changes; a missing web font silently falls back to a default face. Refuse it loudly.
      if (!reportedInternet.has(url.href)) {
        reportedInternet.add(url.href);
        errors.push(`the film tried to load ${url.href} from the internet. Films render offline so every render is the ` +
          'same: copy that file (font, texture, library) into the film\'s folder and load it from there.');
      }
      return route.abort('blockedbyclient');
    }
    if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204, body: '' }); // Chrome asks on its own
    const file = resolveAsset(filmRoot, url.pathname);
    if (!file) return route.fulfill({ status: 404, contentType: 'text/plain', body: `not found: ${url.pathname}` });
    return route.fulfill({ status: 200, contentType: TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', body: readFileSync(file) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (/ERR_BLOCKED_BY_CLIENT/.test(text)) return; // the echo of an internet request, already reported by name above
    errors.push(`console error: ${text}`);
  });
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (!u.startsWith(HOST)) return; // the internet is blocked on purpose; the film decides what to do about it
    errors.push(`request failed: ${u}`);
  });
  page.on('response', (r) => { if (r.status() === 404) errors.push(`missing file: ${r.url().replace(HOST, '')}`); });
  await page.goto(`${HOST}/${entry}`, { waitUntil: 'load' });
  return {
    browser, page, errors,
    async close() { try { await browser.close(); } catch {} },
  };
}
