#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
npm install --prefix . --no-save --ignore-scripts @napi-rs/canvas@0.1.80 playwright@1.56.1
npx playwright install chromium
node capture.cjs
g++ -O3 -ffast-math -std=c++17 -fopenmp steel.cpp -o steel
mkdir -p metal
ns=(144 192 240 288)
for s in 0 1 2 3; do
  ./steel "$s" 1600 900 "${ns[$s]}" | ffmpeg -v error -f rawvideo -pix_fmt rgb24 -s 1600x900 -r 24 -i - -q:v 2 -pix_fmt yuvj444p -start_number 0 -y "metal/$s-%04d.jpg"
done
REBUILD=1 node render.mjs
