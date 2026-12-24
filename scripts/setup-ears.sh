#!/usr/bin/env bash
# setup-ears.sh: once per computer, for the sound checker (scripts/ears.mjs).
#
#   bash scripts/setup-ears.sh
#
# Makes a Python environment in ~/.cache/animation-studio/ears/venv (numpy, scipy, h5py; about 250 MB) and downloads
# Google's YAMNet sound recogniser (Apache 2.0, a 15 MB weights file and its list of 521 sound names). No account, no key;
# the film's sound never leaves the computer. Needs Python 3.10+, ffmpeg and curl. Safe to run again.
set -euo pipefail
HOME_DIR="${EARS_HOME:-$HOME/.cache/animation-studio/ears}"
mkdir -p "$HOME_DIR"

PY=""
for c in python3.13 python3.12 python3.11 python3.10 python3; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then PY=$(command -v "$c"); break; fi
done
[ -n "$PY" ] || { echo "Python 3.10 or newer is needed (Mac: brew install python@3.12)"; exit 1; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is needed (Mac: brew install ffmpeg)"; exit 1; }

# made again when an earlier try left it half made (no working pip in it); only a folder that is a Python environment is cleared
CLEAR=""; [ -f "$HOME_DIR/venv/pyvenv.cfg" ] && CLEAR="--clear"
"$HOME_DIR/venv/bin/python" -m pip --version >/dev/null 2>&1 || "$PY" -m venv $CLEAR "$HOME_DIR/venv" ||
  { echo "Python could not make its environment (Ubuntu or Debian: sudo apt install python3-venv, then run this again)"; exit 1; }
"$HOME_DIR/venv/bin/python" -m pip install -q numpy scipy h5py

# is <file> <sha256>: is this the expected file?
is() { [ -s "$1" ] && "$PY" -c 'import hashlib, sys; sys.exit(hashlib.sha256(open(sys.argv[1], "rb").read()).hexdigest() != sys.argv[2])' "$1" "$2"; }
# get <file> <sha256> <url>: downloads under a temporary name and puts it in place only when it is the expected file
get() {
  if is "$HOME_DIR/$1" "$2"; then return; fi
  echo "downloading $1"
  curl -fsSL --retry 3 --connect-timeout 20 -o "$HOME_DIR/$1.part" "$3"
  is "$HOME_DIR/$1.part" "$2" || { echo "$1 is not the expected file (it may have changed at its source); not used"; exit 1; }
  mv "$HOME_DIR/$1.part" "$HOME_DIR/$1"
}
get yamnet.h5 13c3308955bbfaef262f175ac9c40e47b134573a93984f009220dd7cc12a1744 https://storage.googleapis.com/audioset/yamnet.h5
get classes.csv cdf24d193e196d9e95912a2667051ae203e92a2ba09449218ccb40ef787c6df2 https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/yamnet_class_map.csv
echo "ready: node scripts/ears.mjs name <sound file>"
