#!/usr/bin/env python3
"""Word timings for a voice recording, worked out on this computer (no account, no key, nothing sent anywhere).

    <venv python> vendor/local_words.py <recording.wav|mp3|m4a> [--model-dir DIR]

Prints JSON to stdout: [{"text": word, "start": s, "end": s}, ...] as heard, in order. voice.mjs --align ... --local
runs it and matches the heard words back to the script's lines (as it does for the paid services).

The recogniser is NVIDIA's Parakeet TDT 0.6B v3 (25 European languages, Danish and English among them) run through
sherpa-onnx. Set up once with scripts/setup-local-timings.sh. Adapted from kit/words.py in Artem Novitckii's
claude-animation-skills (MIT licence, https://github.com/artemnovitckii/claude-animation-skills).
"""
import glob
import json
import os
import subprocess
import sys

SR = 16000
HOME_DIR = os.path.join(os.path.expanduser('~'), '.cache', 'animation-studio', 'timings')
MAX_WORD_S = 1.2  # a word's end is the next word's start, capped, so a pause after a line is not part of its last word


def model_dir(given=None):
    if given:
        return given
    found = sorted(glob.glob(os.path.join(HOME_DIR, 'models', 'sherpa-onnx-nemo-parakeet-tdt-*')))
    if not found:
        sys.exit('The word-timing model is missing: run  bash scripts/setup-local-timings.sh  once.')
    return found[-1]


def load(path):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def heard_words(tokens, timestamps, duration):
    """Parakeet's sub-word tokens and their start times -> [{text, start, end}]. A token starting with a space or '▁'
    begins a new word; the rest join the word before."""
    words = []
    for tok, ts in zip(tokens, timestamps):
        if tok.startswith((' ', '▁')) or not words:
            words.append([tok.strip(' ▁'), float(ts)])
        else:
            words[-1][0] += tok
    words = [w for w in words if w[0]]
    out = []
    for i, (w, t) in enumerate(words):
        nxt = words[i + 1][1] if i + 1 < len(words) else duration
        out.append({'text': w, 'start': round(t, 3), 'end': round(min(nxt, t + MAX_WORD_S), 3)})
    return out


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    given = None
    if '--model-dir' in args:
        i = args.index('--model-dir')
        given = args[i + 1]
        del args[i:i + 2]
    import sherpa_onnx
    d = model_dir(given)
    rec = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=f'{d}/encoder.int8.onnx', decoder=f'{d}/decoder.int8.onnx', joiner=f'{d}/joiner.int8.onnx',
        tokens=f'{d}/tokens.txt', model_type='nemo_transducer')
    audio = load(args[0])
    s = rec.create_stream()
    s.accept_waveform(SR, audio)
    rec.decode_stream(s)
    json.dump(heard_words(s.result.tokens, s.result.timestamps, len(audio) / SR), sys.stdout)


if __name__ == '__main__':
    main()
