#!/bin/bash
# ./check.sh [step]: the whole contact / focus / framing check, split over 3 processes
cd "$(dirname "$0")"; S=${1:-6}; N=1426; P=$((N/3+1)); mkdir -p _work; for k in 0 1 2; do a=$((k*P)); b=$((a+P-1)); node render.js check _work/check$k.json $a-$((b>N-1?N-1:b)):$S 1 2>&1 | grep -v "GPU stall\|^[0-9]*/" > _work/check$k.txt & done; wait; cat _work/check[012].txt
