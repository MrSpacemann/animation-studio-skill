#!/usr/bin/env node
// The sound checker: runs scripts/lib/ears.py in the Python environment scripts/setup-ears.sh made.
//   node scripts/ears.mjs name|film|mix|why|hits|index|find|names ...   (no arguments: what each one does)
// What it is good for and how far to trust it: references/sound-check.md.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const python = process.env.EARS_PYTHON ?? join(process.env.EARS_HOME || join(homedir(), '.cache/animation-studio/ears'), 'venv/bin/python');
// one thread for the matrix work: with one per core the threads wait for each other (77 sounds: 7 minutes instead of 11 s)
const threads = Object.fromEntries(['OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS'].map((k) => [k, process.env[k] ?? '1']));
if (!existsSync(python)) { console.error('The sound checker is not set up on this computer: run  bash scripts/setup-ears.sh  once.'); process.exit(1); }
const r = spawnSync(python, [join(here, 'lib/ears.py'), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, ...threads, PYTHONDONTWRITEBYTECODE: '1' } });
process.exit(r.status ?? 1);
