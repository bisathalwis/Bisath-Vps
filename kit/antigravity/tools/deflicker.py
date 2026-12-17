#!/usr/bin/env python3
"""Repair one-frame flicker (a bloom pop, a blinking sprite) in a rendered frame folder.

Usage: python3 deflicker.py <frames_dir> <qa_report.json> [--fps 30] [--backup <dir>]

Reads the FLICKER flags that frame_qa.py wrote (--out report.json) and replaces each flagged
frame with the average of the frames before and after it. The original goes to --backup
(default <frames_dir>/../deflicker_backup). Re-run frame_qa.py afterwards: zero FLICKER flags.
"""
import json, os, shutil, sys
import numpy as np
from PIL import Image

argv, args, opts = sys.argv[1:], [], {}
while argv:
    x = argv.pop(0)
    if x.startswith('--'): opts[x] = argv.pop(0)
    else: args.append(x)
d, rep = args[0], json.load(open(args[1]))
fps = float(opts.get('--fps', 30))
bk = opts.get('--backup', os.path.join(os.path.dirname(os.path.abspath(d)), 'deflicker_backup'))
os.makedirs(bk, exist_ok=True)
p = lambda i: os.path.join(d, f'f{i:04d}.jpg')
n = 0
for f in rep:
    if f['kind'] != 'FLICKER': continue
    i = int(round(f['t'] * fps))
    a, b = np.asarray(Image.open(p(i - 1)), float), np.asarray(Image.open(p(i + 1)), float)
    if not os.path.exists(os.path.join(bk, os.path.basename(p(i)))): shutil.copy(p(i), bk)
    Image.fromarray(((a + b) / 2).round().astype(np.uint8)).save(p(i), quality=95)
    n += 1; print(f'repaired f{i:04d} ({f["msg"]})')
print(f'{n} frames repaired, originals in {bk}')
