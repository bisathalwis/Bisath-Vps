"""Contact sheet of rendered frames, labelled with frame number and time.

    python tools/sheet.py <frames_dir> <out.jpg> [cols] [frames]

frames: comma list (e.g. 0,45,90) — default: every f####.jpg in the folder (at most 40, evenly spaced).
Open the result and LOOK at it.
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

d, out = Path(sys.argv[1]), sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8
if len(sys.argv) > 4:
    fr = [int(x) for x in sys.argv[4].split(",")]
else:
    allf = sorted(int(m.group(1)) for p in d.glob("f*.jpg") if (m := re.fullmatch(r"f(\d+)\.jpg", p.name)))
    step = max(1, -(-len(allf) // 40))
    fr = allf[::step]
    if allf and fr[-1] != allf[-1]:
        fr.append(allf[-1])
if not fr:
    sys.exit(f"no frames in {d}")
ims = [Image.open(d / f"f{n:04d}.jpg") for n in fr]
w, h = ims[0].size
s = 0.2
W, H = int(w * s), int(h * s)
rows = (len(ims) + cols - 1) // cols
o = Image.new("RGB", (W * cols, H * rows), "#111")
g = ImageDraw.Draw(o)
for i, (n, im) in enumerate(zip(fr, ims)):
    x, y = (i % cols) * W, (i // cols) * H
    o.paste(im.resize((W, H)), (x, y))
    g.rectangle([x, y, x + 92, y + 16], fill="#000")
    g.text((x + 4, y + 3), f"{n}  {n / 30:.2f}s", fill="#ff4040")
o.save(out, quality=88)
print(f"{len(fr)} frames -> {out}")
