#!/bin/sh
# Build, take stills and put them on one sheet: tools/try.sh <times> <columns> <cell width> [shot.mjs options]
cd "$(dirname "$0")/.." && T=$1 C=$2 W=$3 && shift 3 && MV_OFFLINE=1 npx vite build --logLevel error && rm -f out/shot/try*.jpg out/shot/sheet.jpg && node tools/shot.mjs "$T" --out out/shot/try "$@" && python3 tools/sheet.py out/shot/sheet.jpg "$C" "$W" $(ls -v out/shot/try*.jpg)
