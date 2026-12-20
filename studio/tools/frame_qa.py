#!/usr/bin/env python3
"""frame_qa.py: check EVERY rendered frame of a finished video for glitches before encoding.

House rule (16 Dec 2026, after the everyone-gone v1 glitches): spot-checking single frames is not enough,
because a bug can depend on render order (the v1 camera drifted into empty space only after earlier frames).
Run this on the full frame folder, in order, before any encode.

  python3 frame_qa.py <frames_dir> <shots.json> [--fps 30] [--out report.json]

frames_dir : f0000.jpg, f0001.jpg ... (the render.js output)
shots.json : [[start, end, set, chapter, ...], ...] from window.shots() (the joins are the shot starts)

Flags:
  BLACK / FLAT  : a nearly black or featureless frame away from a white/dark flash (empty space, missing set)
  JUMP          : a big frame-to-frame change away from any join (a hard cut or a camera glitch)
  HARD JOIN     : a join whose change is too abrupt for its kind (a whip with no blur, a flash that doesn't cover)
  FLICKER       : a frame much brighter or darker than both neighbours, which agree with each other (a strobe, noise pop or blink)

An optional 6th field in each shot names the join kind into that shot: 'whip' joins are not flagged as HARD JOIN.
  DEAD STRETCH  : more than 1.5 s of very low detail (fog, sky or a blank wall filling the frame)
Exit code 1 if anything is flagged.
"""
import json, os, sys
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor


def load(path):
    im = Image.open(path); im.draft('L', (240, 135)); im = im.convert('L').resize((160, 90))
    a = np.asarray(im, dtype=np.float32)
    body = a[8:66]   # below the chapter badge, above the captions
    detail = float(np.abs(np.diff(body, axis=1)).mean() + np.abs(np.diff(body, axis=0)).mean())
    return a, float(a.mean()), float(body.std()), detail


def chunk(args):
    d, idx = args
    out, prev = [], None
    for i in idx:
        p = os.path.join(d, f'f{i:04d}.jpg')
        if not os.path.exists(p):
            out.append((i, None)); prev = None; continue
        a, m, s, e = load(p)
        out.append((i, (float(np.abs(a - prev).mean()) if prev is not None else 0.0, m, s, e))); prev = a
    return out


def main():
    argv, args, opts = sys.argv[1:], [], {}
    while argv:
        x = argv.pop(0)
        if x.startswith('--'): opts[x] = argv.pop(0)
        else: args.append(x)
    fps = float(opts.get('--fps', 30)); out = opts.get('--out')
    d, shots = args[0], json.load(open(args[1]))
    n = len([f for f in os.listdir(d) if f.startswith('f') and f.endswith('.jpg')])
    joins = [s[0] for s in shots[1:]]
    kinds = {s[0]: (s[5] if len(s) > 5 else None) for s in shots[1:]}
    step = 400
    with ProcessPoolExecutor(3) as ex:
        res = [x for part in ex.map(chunk, [(d, range(max(0, k - 1), min(n, k + step))) for k in range(0, n, step)]) for x in part]
    M = {}
    for i, v in res: M[i] = v
    near = lambda t, w: any(abs(t - j) < w for j in joins)
    flags = []
    missing = [i for i in range(n) if M.get(i) is None]
    if missing: flags.append(('MISSING', 0, f'{len(missing)} frames missing, first {missing[:5]}'))
    diffs = [M[i][0] for i in range(1, n) if M.get(i)]
    med = float(np.median(diffs)) if diffs else 1.0
    jump_thr = max(25.0, med * 12)
    low_run = 0
    for i in range(n):
        v = M.get(i)
        if not v: continue
        dd, m, s, e = v; t = i / fps
        flash = near(t, 0.4)
        if (s < 4 or (m < 12 and e < 1.2)) and not flash: flags.append(('BLACK/FLAT', t, f'mean {m:.0f} std {s:.1f} detail {e:.1f}'))
        if i > 0 and dd > jump_thr and not near(t, 0.3): flags.append(('JUMP', t, f'diff {dd:.0f} (median {med:.1f})'))
        low_run = low_run + 1 if (e < 3.0 and not flash) else 0
        if low_run == int(1.5 * fps): flags.append(('DEAD STRETCH', t - 1.5, f'detail {e:.1f} for 1.5 s+'))
    fl_thr = float(opts.get('--flicker', 8))
    for i in range(1, n - 1):
        a, b, c = M.get(i - 1), M.get(i), M.get(i + 1)
        if not (a and b and c): continue
        up, dn = b[1] - a[1], b[1] - c[1]
        if abs(up) > fl_thr and abs(dn) > fl_thr and up * dn > 0 and abs(a[1] - c[1]) < fl_thr / 2 and not near(i / fps, 0.15):
            flags.append(('FLICKER', i / fps, f'brightness {a[1]:.0f} > {b[1]:.0f} > {c[1]:.0f}'))
    for j in joins:
        if kinds.get(j) == 'whip': continue
        f = int(round(j * fps))
        if M.get(f) and M[f][0] > jump_thr * 1.6 and M[f][1] < 235: flags.append(('HARD JOIN', j, f'diff {M[f][0]:.0f} at the join'))
    flags.sort(key=lambda x: x[1])
    for k, t, msg in flags: print(f'{k:13s} {int(t // 60)}:{t % 60:05.2f}  {msg}')
    print(f'{n} frames, median change {med:.2f}, {len(flags)} flags')
    if out: json.dump([dict(kind=k, t=t, msg=m) for k, t, m in flags], open(out, 'w'), indent=1)
    sys.exit(1 if flags else 0)


if __name__ == '__main__':
    main()
