"""The sound checker: names what a sound is heard as, and measures level, phone loss and hit times.

Run it through  node scripts/ears.mjs <command>  (bash scripts/setup-ears.sh once first):

  name  <file> ...                       what each recording sounds like (top names, 0 to 1)
  film  <film>                           every effect in sound/effects.json, alone, beside what it is meant to be
  mix   <mix.wav|film.mp4> [--cuts 3.6,7.8] [--step 2]
                                         stretch by stretch: level, what a phone speaker loses, what it sounds like
  why   <film> --from 3 --to 7 "Steam" ["Train"]
                                         which effect makes that stretch sound like steam: leaves one out at a time
  hits  <film> [--mix mix.wav]           does each effect's attack, and its loudest moment, fall on its "hit" time? (--mix: attack in the finished mix)
                                         It never sees the picture: whether "hit" is the contact frame, check in the frames
  index <folder> [--out sounds.npz]      score a folder of recordings once, so it can be searched by sound
  find  "Fire+Crackle-Rain" [--n 8] [--min 1] [--index sounds.npz]
                                         the recordings that sound most like that (names as in  names)
  names [word]                           the 521 names it knows

The recogniser is Google's YAMNet (Apache 2.0), run here in plain numpy from its official weights. It says what a
sound is taken for. It cannot say whether the sound is good: a person's ears decide (references/sound-check.md).
"""
import csv
import glob
import json
import os
import re
import signal
import subprocess
import sys

if len(sys.argv) < 2 and __name__ == '__main__':
    sys.exit(__doc__)

import h5py
import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt

HOME_DIR = os.environ.get('EARS_HOME') or os.path.join(os.path.expanduser('~'), '.cache', 'animation-studio', 'ears')
SR = 48000
AUDIO = ('.wav', '.ogg', '.mp3', '.flac', '.m4a', '.aac', '.opus', '.aif', '.aiff')
NAMES = []
_weights = {}


def load(path, sr=SR):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    if p.returncode or not p.stdout:
        raise SystemExit(f'cannot read any sound from {path}: {p.stderr.decode()[:200]}')
    return np.frombuffer(p.stdout, np.float32)


def names():
    with open(os.path.join(HOME_DIR, 'classes.csv'), newline='') as f:
        return [r[2] for r in list(csv.reader(f))[1:]]


# ---- YAMNet in numpy ------------------------------------------------------------------------------------------------
def weights():
    """The official Keras file, flattened to  layer/conv/kernel -> array."""
    if not _weights:
        def add(name, obj):
            if hasattr(obj, 'shape'):
                parts = name.split('/')
                layer = parts[0] if name.startswith(('layer1/conv/', 'logits')) else '/'.join(parts[:2])
                _weights[f"{layer}/{'bn/' if '/bn/' in name else ''}{parts[-1].split(':')[0]}"] = np.array(obj, np.float32)
        with h5py.File(os.path.join(HOME_DIR, 'yamnet.h5')) as f:
            f.visititems(add)
    return _weights


def mel_matrix():
    def mel(f):
        return 1127. * np.log(1 + f / 700.)
    bins = mel(np.arange(257) * 8000 / 256.)[1:]
    e = np.linspace(mel(125.), mel(7500.), 66)
    lo, mid, up = e[:-2], e[1:-1], e[2:]
    tri = np.maximum(0, np.minimum((bins[:, None] - lo) / (mid - lo), (up - bins[:, None]) / (up - mid)))
    return np.r_[np.zeros((1, 64)), tri].astype(np.float32)


def patches(x16, hop=.48):
    """0.96 s windows of log-mel frames, every `hop` seconds."""
    x = np.asarray(x16, np.float32)
    x = np.r_[x, np.zeros(max(0, 15600 - len(x)), np.float32)]
    win = (.5 - .5 * np.cos(2 * np.pi * np.arange(400) / 400)).astype(np.float32)
    k = 1 + (len(x) - 400) // 160
    spec = np.abs(np.fft.rfft(x[np.arange(400) + 160 * np.arange(k)[:, None]] * win, 512)).astype(np.float32)
    logmel = np.log(spec @ mel_matrix() + .001)
    return np.stack([logmel[i:i + 96] for i in range(0, k - 95, int(round(hop * 100)))])


def _pad(x, stride):
    pads = []
    for n in x.shape[1:3]:
        t = max(0, (-(-n // stride) - 1) * stride + 3 - n)
        pads.append((t // 2, t - t // 2))
    return np.pad(x, ((0, 0), *pads, (0, 0)))


def _bn(x, k):
    w = weights()
    return np.maximum(0, (x - w[k + 'bn/moving_mean']) / np.sqrt(w[k + 'bn/moving_variance'] + 1e-4) + w[k + 'bn/beta'])


def score(p):
    """windows -> 521 scores each"""
    w = weights()
    x = _pad(p[..., None], 2)
    k = w['layer1/kernel']
    h, v = (x.shape[1] - 1) // 2, (x.shape[2] - 1) // 2
    x = _bn(sum(x[:, i:i + 2 * h - 1:2, j:j + 2 * v - 1:2, :] @ k[i, j] for i in range(3) for j in range(3)), 'layer1/')
    for layer, s in zip(range(2, 15), (1, 2, 1, 2, 1, 2, 1, 1, 1, 1, 1, 2, 1)):
        name = f'layer{layer}/'
        q = _pad(x, s)
        k = w[name + 'depthwise_conv/depthwise_kernel'][..., 0]
        h, v = (q.shape[1] - 3) // s + 1, (q.shape[2] - 3) // s + 1
        x = _bn(sum(q[:, i:i + s * (h - 1) + 1:s, j:j + s * (v - 1) + 1:s, :] * k[i, j] for i in range(3) for j in range(3)), name + 'depthwise_conv/')
        x = _bn(x @ w[name + 'pointwise_conv/kernel'][0, 0], name + 'pointwise_conv/')
    return 1 / (1 + np.exp(-np.clip(x.mean((1, 2)) @ w['logits/kernel'] + w['logits/bias'], -50, 50)))


def hear(x, offsets=(0, .16, .32), level=True):
    """Sound at 48 kHz -> 521 scores (0 to 1): the best window for each name. A name can come and go with where the
    window falls, so it listens from several starts and averages them (a short sound gets silence in front, a long one
    starts later, because silence cut hard into a steady sound is itself heard as a bang)."""
    x = np.asarray(x, float)
    if level:
        x = x / max(1e-6, np.abs(x).max()) * .7
    out = []
    for o in offsets:
        n = int(o * SR)
        y = x[n:] if len(x) > 2 * SR else np.r_[np.zeros(n), x]
        p = patches(resample_poly(y, 1, 3))
        out.append(np.concatenate([score(p[i:i + 32]) for i in range(0, len(p), 32)]).max(0))
    return np.mean(out, 0)


def top(scores, n=5):
    return ', '.join(f'{NAMES[i]} {scores[i]:.2f}' for i in np.argsort(-scores)[:n])


def pick(wanted):
    """Names to numbers, with a hint when the spelling is off."""
    out = []
    for w in wanted:
        i = [k for k, n in enumerate(NAMES) if n.lower() == w.strip().lower()]
        if not i:
            near = [n for n in NAMES if w.strip().lower() in n.lower()][:8]
            raise SystemExit(f'"{w}" is not one of its names' + (f'; did you mean: {" | ".join(near)}' if near else ' (the list: ears.mjs names)'))
        out.append(i[0])
    return out


# ---- level, phone, effects.json ---------------------------------------------------------------------------------------
def number(v, name):
    try:
        return float(v)
    except ValueError:
        raise SystemExit(f'--{name} must be numbers (seconds), got "{v}"')


def rms_db(v):
    return 20 * np.log10(np.sqrt((np.asarray(v, float) ** 2).mean()) + 1e-9) if len(v) else -180.


def phone(x):
    """A phone speaker plays almost nothing under 200 Hz."""
    return sosfiltfilt(butter(4, 200, 'high', fs=SR, output='sos'), x)


def effects(film):
    """effects.json as the renderer places it (scripts/lib/effects.mjs): [(entry, start second, samples with gain and fades)]"""
    path = os.path.join(film, 'sound', 'effects.json')
    if not os.path.exists(path):
        raise SystemExit(f'no {path}')
    try:
        with open(path) as f:
            spec = json.load(f)
    except ValueError as err:
        raise SystemExit(f'{path} is not valid JSON: {err}')
    out, cache = [], {}
    for n, e in enumerate(spec.get('effects', []), 1):
        for k in ('file', 'hit'):
            if k not in e:
                raise SystemExit(f'{path} effect {n}: "{k}" is missing')
        p = os.path.join(film, 'sound', e['file'])
        if p not in cache:
            cache[p] = load(p)
        a, start = float(e.get('in', 0)), float(e['hit']) - float(e.get('lead', 0))
        if start < 0:
            a, start = a - start, 0.
        x = cache[p][int(a * SR):int(e['out'] * SR) if 'out' in e else None].astype(float)
        if not len(x):
            continue
        n = min(len(x), int(e.get('fadeIn', 0) * SR))
        x[:n] *= np.linspace(0, 1, n)
        n = min(len(x), int(e.get('fadeOut', 0) * SR)) if 'out' in e else 0
        x[len(x) - n:] *= np.linspace(1, 0, n)
        out.append((e, start, x * 10 ** (e.get('gain', 0) / 20)))
    if not out:
        raise SystemExit(f'{path} has no effects')
    return out


def together(fx, a, b, skip=None):
    """The effects between a and b seconds, summed, with one file left out if asked."""
    y = np.zeros(max(1, int((b - a) * SR)))
    for e, start, x in fx:
        if e['file'] == skip:
            continue
        i = int((start - a) * SR)
        if i < 0:
            x, i = x[-i:], 0
        x = x[:max(0, len(y) - i)]
        y[i:i + len(x)] += x
    return y


# ---- commands ---------------------------------------------------------------------------------------------------------
def cmd_name(o, files):
    for f in files:
        print(f'{os.path.basename(f):40s} {top(hear(load(f)[:SR * 10]))}')


# words that say nothing about the source, and would match names like "Inside, small room" or "Sound effect"
SMALL_WORDS = set('the and for with from into onto over under near off out its small large big little old new low high soft loud slow fast short long '
                  'room inside outside sound sounds noise effect one two'.split())


def cmd_film(o, films):
    seen = set()
    print('each effect alone, as heard. Give an entry "is": "a fire crackling" to get a verdict (ok = also named as that; LOOK = not, which happens to more than half of good recordings: listen or compare, do not swap it for that alone)')
    for e, start, x in sorted(effects(films[0]), key=lambda q: q[1]):
        key = (e['file'], e.get('in', 0), e.get('out'))
        if key in seen:
            continue
        seen.add(key)
        s = hear(x[:SR * 8])
        verdict = ''
        if e.get('is'):
            meant = [w[:5] for w in re.findall(r'[a-z]{3,}', e['is'].lower()) if w not in SMALL_WORDS]
            heard = [w for i in np.argsort(-s)[:6] if s[i] >= .1 for w in re.findall(r'[a-z]{3,}', NAMES[i].lower())]
            verdict = 'ok    ' if any(h.startswith(m) for m in meant for h in heard) else 'LOOK  '
        print(f"{verdict}{start:6.2f} s  {e['file'][:32]:32s} {('is ' + e['is'] + ',')[:30] + ' ' if e.get('is') else ''}heard as {top(s, 4)}")


def cmd_mix(o, files):
    x = load(files[0])
    end = len(x) / SR
    cuts = [0.] + sorted({c for c in (number(c, 'cuts') for c in o['cuts'].split(',')) if 0 < c < end}) if o.get('cuts') else list(np.arange(0, end, max(.1, number(o.get('step', 2), 'step'))))
    p = phone(x)
    for a, b in zip(cuts, cuts[1:] + [end]):
        s, q = x[int(a * SR):int(b * SR)], p[int(a * SR):int(b * SR)]
        if len(s) < SR * .05:
            continue
        lost = rms_db(s) - rms_db(q)
        print(f'{a:6.1f}-{b:5.1f} s  {rms_db(s):6.1f} dB  phone {-lost:5.1f}{" LOSES ITS WEIGHT" if lost > 6 else ""}  | {top(hear(s, level=False), 6)}')


def cmd_why(o, args):
    film, wanted = args[0], pick(args[1:])
    a, b = number(o['from'], 'from'), number(o['to'], 'to')
    fx = [q for q in effects(film) if q[1] < b and q[1] + len(q[2]) / SR > a]
    if not wanted or not fx:
        raise SystemExit('why needs a name, and a stretch that has effects in it')
    base = hear(together(fx, a, b))
    print(f'all of {a}-{b} s: {top(base)}')
    rows = [(f, hear(together(fx, a, b, skip=f))) for f in dict.fromkeys(q[0]['file'] for q in fx)]
    for f, s in sorted(rows, key=lambda r: r[1][wanted[0]]):
        print(f'  without {f[:32]:32s} ' + '  '.join(f'{NAMES[i]} {base[i]:.2f} > {s[i]:.2f}' for i in wanted) + f'  | then {top(s, 3)}')


def onset(x, at, reach=.25):
    """Where the level jumps up most within `reach` seconds of `at`: (second, dB of rise), or None."""
    h = SR // 200  # 5 ms steps, 10 ms windows, a rise over 20 ms
    i0 = max(0, int((at - reach) * SR))
    y = x[i0:int((at + reach) * SR) + 6 * h]
    e = np.array([rms_db(y[i:i + 2 * h]) for i in range(0, len(y) - 2 * h, h)])
    if len(e) < 8:
        return None
    rise = e[4:] - np.maximum(e[:-4], -70)
    k = int(rise.argmax())
    step = int(np.diff(e[k:k + 5]).argmax())  # the steepest step inside that rise
    return (i0 + (k + step + 2) * h) / SR, float(rise[k])


def loudest(y, at):
    """Where the loudest 10 ms of an effect is, and how much louder than its first 60 ms from `at`: (second, dB)."""
    h = SR // 200
    e = np.array([rms_db(y[i:i + 2 * h]) for i in range(0, max(1, len(y) - 2 * h), h)])
    i = min(len(e) - 1, max(0, int(at * SR) // h))
    k = int(e.argmax())
    return k * h / SR, float(e[k] - e[max(0, i - 2):i + 12].max())


def cmd_hits(o, films):
    """A recording can jump up twice: its background noise starts, and later comes the hit itself. The jump nearest to
    the "hit" time may be the wrong one, so the effect's loudest moment is always looked at too."""
    fx = effects(films[0])
    x = load(o['mix']) if o.get('mix') else None
    print('the "hit" time in effects.json (not the picture: check the frame itself too), and how far from it ' + ('the finished mix' if o.get('mix') else 'the effect alone') + ' jumps up (- early, + late)')
    pad = np.zeros(SR)  # alone, the effect starts one second in
    for e, start, y in sorted(fx, key=lambda q: float(q[0]['hit'])):
        at, y = float(e['hit']), np.r_[pad, y]
        own = at - start + 1  # the hit, inside y
        alone = onset(y, own)
        r = onset(x, at) if x is not None else alone
        notes, look = [], False
        if x is not None and at >= len(x) / SR:
            notes.append(f'not in this mix, which ends at {len(x) / SR:.1f} s')
            look = True
        elif r and r[1] >= 6:
            off = 1000 * (r[0] - (at if x is not None else own))
            notes.append(f'{off:+5.0f} ms, rises {r[1]:.0f} dB')
            look = abs(off) > 80
            own_off = 1000 * (alone[0] - own) if alone and alone[1] >= 6 else 0
            if x is not None and abs(own_off) > 80 and not look:  # the jump in the mix is a neighbour's
                notes.append(f'but the effect alone is {own_off:+.0f} ms off')
                look = True
        else:
            if x is not None and alone and alone[1] >= 6:
                notes.append('no clear attack within 0.25 s in the mix, though the effect alone has one: missing, or under something louder')
                look = True
            else:
                notes.append('no clear attack within 0.25 s (a bed or a swell)')
        if own * SR >= len(y):
            notes.append('but the effect is over before its hit: is "lead" too long?')
            look = True
        when, louder = loudest(y, alone[0] if alone and alone[1] >= 6 else own)  # always the effect alone: in a mix, neighbours are louder
        if abs(when - own) > .08 and louder >= 6:
            notes.append(f'but its loudest moment is at {1000 * (when - own):+.0f} ms, {louder:.0f} dB louder: is that the hit? (fine for a bed)')
            look = True
        print(f"{at:7.2f} s  {e['file'][:32]:32s} {', '.join(notes)}{'  LOOK' if look else ''}")


def _one(p):
    try:
        x = load(p)
        return (p, len(x) / SR, hear(x[:SR * 8], offsets=(0,)).astype(np.float16)) if len(x) >= SR * .03 else None
    except SystemExit:
        return None


def cmd_index(o, folders):
    from concurrent.futures import ProcessPoolExecutor
    files = sorted(p for p in glob.glob(os.path.join(os.path.abspath(folders[0]), '**', '*'), recursive=True) if p.lower().endswith(AUDIO))
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as ex:
        rows = [r for r in ex.map(_one, files, chunksize=8) if r]
    if not rows:
        raise SystemExit(f'no recordings under {folders[0]}')
    out = o.get('out', os.path.join(HOME_DIR, 'sounds.npz'))
    out += '' if out.endswith('.npz') else '.npz'
    np.savez(out, path=np.array([r[0] for r in rows]), seconds=np.array([r[1] for r in rows]), scores=np.stack([r[2] for r in rows]))
    print(f'{len(rows)} of {len(files)} recordings scored: {out}')


def cmd_find(o, queries):
    path = o.get('index', os.path.join(HOME_DIR, 'sounds.npz'))
    if not os.path.exists(path):
        raise SystemExit('score a folder of recordings first: ears.mjs index <folder>')
    z = np.load(path)
    files, seconds, scores = z['path'], z['seconds'], z['scores'].astype(float)
    low, n = number(o.get('min', 0), 'min'), int(number(o.get('n', 8), 'n'))
    for q in queries:
        rank = np.zeros(len(files))
        for sign, part in re.findall(r'(^|[+-](?=[A-Z]))(.+?)(?=[+-][A-Z]|$)', q):  # split before a capital only: "Hi-hat" is one name
            rank += (-1 if sign == '-' else 1) * scores[:, pick([part])[0]]
        print(f'## {q}')
        for i in [k for k in np.argsort(-rank) if seconds[k] >= low][:n]:
            print(f"  {rank[i]:5.2f} {seconds[i]:6.1f} s  {'/'.join(str(files[i]).split(os.sep)[-2:])}  | {top(scores[i], 3)}")


def cmd_names(o, words):
    print('\n'.join(n for n in NAMES if not words or words[0].lower() in n.lower()))


def main(argv):
    opts, rest, i = {}, [], 1
    while i < len(argv):
        if argv[i].startswith('--'):
            if i + 1 >= len(argv):
                raise SystemExit(f'{argv[i]} needs a value')
            opts[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            rest.append(argv[i])
            i += 1
    run = globals().get('cmd_' + argv[0])
    known = {'mix': ('cuts', 'step'), 'why': ('from', 'to'), 'hits': ('mix',), 'index': ('out',), 'find': ('n', 'min', 'index')}.get(argv[0], ())
    wrong = [k for k in opts if k not in known]
    if run and wrong:
        raise SystemExit(f'{argv[0]} has no --{wrong[0]}' + (f' (it has {", ".join("--" + k for k in known)})' if known else ''))
    if not run or (not rest and argv[0] != 'names') or (argv[0] == 'why' and not ('from' in opts and 'to' in opts)):
        raise SystemExit(__doc__)
    run(opts, rest)


if __name__ == '__main__':
    if hasattr(signal, 'SIGPIPE'):
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)  # so  | head  ends quietly
    if not all(os.path.exists(os.path.join(HOME_DIR, f)) for f in ('yamnet.h5', 'classes.csv')):
        sys.exit('The sound checker is not set up on this computer: run  bash scripts/setup-ears.sh  once.')
    NAMES = names()
    main(sys.argv[1:])
