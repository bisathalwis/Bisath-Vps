#!/bin/bash
# ./shoot.sh <outDir> <frames,comma> [samples] [cols] [width]: stills in 3 parallel jobs + a contact sheet
cd "$(dirname "$0")"; O=$1; IFS=, read -ra F <<< "$2"; export SAMPLES=${3:-4} STILL=1 CLEAN=${CLEAN-1}; mkdir -p $O
for k in 0 1 2; do L=""; for i in "${!F[@]}"; do [ $((i%3)) = $k ] && L="$L,${F[$i]}"; done; [ -n "$L" ] && timeout ${LIM:-560} node render.js render $O "${L#,}" 1 2>&1 | grep -v "GPU stall\|^[0-9]*/" | cut -c1-500 | head -20 & done; wait
A=(); for f in "${F[@]}"; do A+=("$O/f$(printf %04d $f).jpg"); done; python3 sheet.py $O/sheet.jpg ${4:-5} ${5:-640} "${A[@]}"
