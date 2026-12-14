#!/usr/bin/env bash
# setup-local-timings.sh: once per computer, for free word timings on this computer (voice.mjs --align <file> --local).
#
#   bash scripts/setup-local-timings.sh
#
# Makes a Python environment in ~/.cache/animation-studio/timings/venv with sherpa-onnx, and downloads NVIDIA's
# Parakeet TDT 0.6B v3 recogniser (int8, a 465 MB download, about 640 MB unpacked, plus a ~100 MB Python environment; 25 European languages incl. English and Danish) from the
# sherpa-onnx releases on GitHub into ~/.cache/animation-studio/timings/models. Needs Python 3.10+ and ffmpeg.
# Safe to run again: it skips what is already there.
set -euo pipefail
HOME_DIR="$HOME/.cache/animation-studio/timings"
MODEL=sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8
URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$MODEL.tar.bz2"

PY=""
for c in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then PY=$(command -v "$c"); break; fi
done
[ -n "$PY" ] || { echo "Python 3.10 or newer is needed (Mac: brew install python@3.12)"; exit 1; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is needed (Mac: brew install ffmpeg)"; exit 1; }

mkdir -p "$HOME_DIR/models"
if [ ! -x "$HOME_DIR/venv/bin/python" ]; then
  echo "making $HOME_DIR/venv with $("$PY" --version)"
  "$PY" -m venv "$HOME_DIR/venv"
fi
"$HOME_DIR/venv/bin/python" -m pip install -q --upgrade pip
"$HOME_DIR/venv/bin/python" -m pip install -q sherpa-onnx numpy

if [ ! -s "$HOME_DIR/models/$MODEL/tokens.txt" ]; then
  echo "downloading the word-timing model (465 MB, once)"
  TMP=$(mktemp -d)
  trap 'rm -rf "$TMP"' EXIT
  curl -fL --retry 3 --connect-timeout 20 -o "$TMP/m.tar.bz2" "$URL"
  tar xjf "$TMP/m.tar.bz2" -C "$TMP"
  rm -rf "$HOME_DIR/models/$MODEL"
  mv "$TMP/$MODEL" "$HOME_DIR/models/$MODEL"
fi
"$HOME_DIR/venv/bin/python" -c 'import sherpa_onnx' && echo "ready: node scripts/voice.mjs <film> --align <recording> --local"
