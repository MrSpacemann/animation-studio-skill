// Guards the renderer runs before and during a render: enough free disk and memory (a render once took the whole
// Mac down when it ran out of memory), and the video never written inside a git checkout (films are big binaries;
// they belong in ~/animation-films or ~/Desktop, never in a repo).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const GiB = 1024 ** 3;

function nearestExisting(p) {
  let cur = resolve(p);
  while (!existsSync(cur)) {
    const up = dirname(cur);
    if (up === cur) break;
    cur = up;
  }
  return cur;
}

/** Free disk space (GiB) on the volume holding `path`. */
export function freeDiskGB(path) {
  const out = execFileSync('df', ['-k', nearestExisting(path)], { encoding: 'utf8' });
  const lines = out.trim().split('\n');
  const available = Number(lines[lines.length - 1].trim().split(/\s+/)[3]);
  if (!Number.isFinite(available)) throw new Error(`Could not read the free disk space from df:\n${out}`);
  return (available * 1024) / GiB;
}

/** Memory (GiB) the system can hand out now. macOS: free + inactive + speculative pages; Linux: MemAvailable. */
export function freeMemGB() {
  if (process.platform === 'darwin') {
    const out = execFileSync('vm_stat', { encoding: 'utf8' });
    const pageSize = Number(out.match(/page size of (\d+) bytes/)?.[1]);
    const pages = (name) => Number(out.match(new RegExp(`^Pages ${name}:\\s+(\\d+)\\.`, 'm'))?.[1]);
    const total = pages('free') + pages('inactive') + pages('speculative');
    if (!Number.isFinite(pageSize) || !Number.isFinite(total)) throw new Error(`Could not read the free memory from vm_stat:\n${out}`);
    return (total * pageSize) / GiB;
  }
  const out = execFileSync('cat', ['/proc/meminfo'], { encoding: 'utf8' });
  const kb = Number(out.match(/^MemAvailable:\s+(\d+)/m)?.[1]);
  if (!Number.isFinite(kb)) throw new Error('Could not read MemAvailable from /proc/meminfo');
  return (kb * 1024) / GiB;
}

/** Stops with a plain message naming what is short. */
export function assertRoom({ path, diskGB = 3, memGB = 2 }) {
  const short = [];
  const disk = freeDiskGB(path);
  const mem = freeMemGB();
  if (disk < diskGB) short.push(`Only ${disk.toFixed(1)} GB of disk is free where the film goes (${path}); a render needs ${diskGB} GB. Free some space, then try again.`);
  if (mem < memGB) short.push(`Only ${mem.toFixed(1)} GB of memory is free; a render needs ${memGB} GB. Close some apps or other renders, then try again.`);
  if (short.length) throw new Error(short.join('\n'));
}

/** The output must never land inside a git checkout. */
export function assertOutsideGit(file) {
  const start = nearestExisting(dirname(resolve(file)));
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('GIT_')) delete env[k];
  let top = null;
  try {
    top = execFileSync('git', ['-C', start, 'rev-parse', '--show-toplevel'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('git is not installed, so the renderer cannot check where the film is written.');
    return; // not a checkout: fine
  }
  throw new Error(`Refusing to write ${resolve(file)} inside the git checkout ${top}: films are big files and stay out of repos. ` +
    'Write it under ~/animation-films/<film>/ (or ~/Desktop) instead.');
}

// One render per machine at a time: two WebGL renders on one GPU can give dark frames or lose the GPU context, and
// two Chromes double the memory (sources: inkbeat-shorts render-and-qa.md; the owner's Mac crashed once on a render).
// The lock is a file holding the owner process's pid; a lock whose process is gone is taken over.
import { openSync, closeSync, writeSync, readFileSync, unlinkSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as joinPath } from 'node:path';

export const LOCK_FILE = joinPath(tmpdir(), 'animation-studio-render.lock');

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

/** Waits up to waitS seconds for the lock; returns release(). Throws a plain message when it times out. */
export async function acquireRenderLock({ waitS = 900, file = LOCK_FILE, log = (m) => console.error(m) } = {}) {
  const until = Date.now() + waitS * 1000;
  let told = false;
  for (;;) {
    try {
      const fd = openSync(file, 'wx');
      writeSync(fd, String(process.pid));
      closeSync(fd);
      let released = false;
      const release = () => { if (released) return; released = true; try { if (readFileSync(file, 'utf8').trim() === String(process.pid)) unlinkSync(file); } catch {} };
      process.once('exit', release);
      return release;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    let holder = NaN;
    try { holder = Number(readFileSync(file, 'utf8').trim()); } catch {}
    if (!Number.isFinite(holder) || holder <= 0) {
      // Empty: another render created it a moment ago and has not written its pid yet. Only a lock that has stayed
      // empty for 5 s is abandoned.
      let age = 0;
      try { age = Date.now() - statSync(file).mtimeMs; } catch { continue; }
      if (age > 5000) { try { unlinkSync(file); } catch {} continue; }
      await new Promise((r) => setTimeout(r, 200));
      continue;
    }
    if (!alive(holder)) { try { unlinkSync(file); } catch {} continue; }
    if (Date.now() >= until) {
      throw new Error(`Another render (process ${holder}) is still running, and only one render runs at a time on this Mac ` +
        `(two on one GPU can give dark frames). Wait for it to finish, then run this again. Lock file: ${file}`);
    }
    if (!told) { log(`Waiting for another render (process ${holder}) to finish...`); told = true; }
    await new Promise((r) => setTimeout(r, 1000));
  }
}
