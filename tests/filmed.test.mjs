// The filmed look's runner (styles/filmed/kit/render3d.py): short batches, saved frames, checks, MP4. A stand-in film
// without Blender keeps this quick; the real demo renders one tiny frame when Blender's Python module is installed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..');
const py = (args) => spawnSync('python3', args, { encoding: 'utf8', timeout: 240_000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
const R = (film, ...args) => py([join(SKILL, 'styles/filmed/kit/render3d.py'), film, ...args]);
const can = (mods) => py(['-c', `import ${mods}`]).status === 0;
const skip = can('numpy, PIL') ? false : 'needs numpy and pillow';
let tmp, film;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'animation-studio-filmed-')); film = join(tmp, 'film'); mkdirSync(film);
  writeFileSync(join(film, 'film.py'), `import time
from PIL import Image, ImageDraw
FPS=24; FRAMES=12
def setup(work): pass
def frame(t,w,h,spp,work,threads=0):
    time.sleep(.5); im=Image.new('RGB',(w,h),(60,90,120)); x=int(t*w); ImageDraw.Draw(im).rectangle([x,20,x+30,60],fill=(230,190,90)); im.save(work+'/clean.png'); im.save(work+'/frame.png')
`);
});
after(() => rmSync(tmp, { recursive: true, force: true }));

test('a batch stops at its time limit and the next one carries on without redoing frames', { skip }, () => {
  const a = R(film, '--final', '--w', '180', '--minutes', '0.03');
  assert.equal(a.status, 0, a.stderr); const left = Number(a.stdout.match(/left (\d+)/)[1]);
  assert.ok(left > 0 && left < 12, a.stdout);
  const first = join(film, 'final/0000.png'), time = statSync(first).mtimeMs;
  assert.match(R(film, '--final', '--w', '180').stdout, /left 0/);
  assert.equal(statSync(first).mtimeMs, time, 'frame 0 was not rendered again');
  assert.ok(existsSync(join(film, 'final/clean/0011.png')));
});

test('check passes a whole film, names a frame that jumps and fails a missing one; encode refuses it', { skip }, () => {
  assert.match(R(film, '--check', '--w', '180').stdout, /12\/12; missing none; wrong size none; black none; jumps none/);
  const f = join(film, 'final/0006.png'), good = readFileSync(f);
  py(['-c', `from PIL import Image; Image.new('RGB',(180,320),(200,40,40)).save(${JSON.stringify(f)})`]);
  assert.match(R(film, '--check', '--w', '180').stdout, /jumps \['6 /);
  unlinkSync(f);
  const c = R(film, '--check', '--w', '180'); assert.equal(c.status, 1); assert.match(c.stdout, /missing \[6\]/);
  assert.notEqual(R(film, '--encode', join(tmp, 'no.mp4')).status, 0); assert.ok(!existsSync(join(tmp, 'no.mp4')));
  writeFileSync(f, good);
  const e = R(film, '--encode', join(tmp, 'yes.mp4')); assert.equal(e.status, 0, e.stderr); assert.ok(existsSync(join(tmp, 'yes-phone.mp4')));
});

test('the filmed demo renders a frame', { skip: can('bpy, OpenEXR, scipy, numpy, PIL') ? false : 'needs Blender\'s Python module (pip install bpy OpenEXR scipy)' }, () => {
  const r = R(join(SKILL, 'styles/filmed/demo'), '--final', '--frames', '108', '--w', '180', '--spp', '2', '--out', join(tmp, 'demo'));
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /left 0/); assert.ok(statSync(join(tmp, 'demo/0108.png')).size > 20_000);
});
