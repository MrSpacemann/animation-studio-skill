#!/usr/bin/env bash
# Makes the tee texture for MakeHuman's male_casualsuit06 (white tee + jeans): black tee, dark jeans, the design on the chest.
# Usage: make_tee.sh <mpfb data dir> <design image, art on black> <out.png>
# The front of the tee is the left panel of the 2048px texture; the chest centre is about x=390, y=375.
set -euo pipefail
src="$1/clothes/male_casualsuit06/male_casualsuit06_diffuse.png"; design="$2"; out="$3"
convert "$src" \( -size 2048x870 xc:'#0e0e0e' +noise Gaussian -attenuate 0.04 \) -geometry +0+0 -compose over -composite \
  \( "$src" -crop 2048x1178+0+870 +repage -colorspace gray -evaluate multiply 0.32 -colorspace sRGB \) -geometry +0+870 -compose over -composite \
  \( "$design" -resize 500x \) -geometry +140+250 -compose screen -composite "$out"
