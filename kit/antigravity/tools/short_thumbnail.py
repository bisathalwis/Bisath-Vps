#!/usr/bin/env python3
"""Vertical Short cover (1080x1920) in the channel's thumbnail style, from a CLEAN 16:9 still of the long video.

    python3 short_thumbnail.py --base thumb_base.jpg --cx 1125 --l1 "THE MOON" --l2 "IS GONE." --pill "WHAT NOW?" \
        [--ring 0.55,0.30] [--arrow] --out ../shorts/short-thumb.jpg

--cx    the x (in the 1920-wide still) to centre the vertical crop on: put the host there.
--ring  optional dashed "?" ring at (fx, fy) as fractions of the cover (where the missing thing was).
--arrow optional yellow arrow from the pill to the host's face (--face fx,fy).
Layout: the words sit in the top third (the Shorts feed covers the bottom ~20 % with buttons and the title),
the pill under them, the host in the middle. Also writes <out>_grid.jpg to check how it reads small.
"""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

FONT = str(Path(__file__).resolve().parents[3] / "videos" / "everyone-gone" / "build" / "fonts" / "Inter-Black.otf")
W, H = 1080, 1920
YEL, WHITE, RED = "#FFD43B", "#FFFFFF", "#FF3B4E"
f = lambda s: ImageFont.truetype(FONT, s)

ap = argparse.ArgumentParser()
ap.add_argument("--base", required=True); ap.add_argument("--cx", type=float, required=True)
ap.add_argument("--l1", required=True); ap.add_argument("--l2", required=True); ap.add_argument("--pill", required=True)
ap.add_argument("--ring"); ap.add_argument("--arrow", action="store_true"); ap.add_argument("--face", default="0.5,0.55")
ap.add_argument("--zoom", type=float, default=1.0, help="crop tighter than full height (1.0 = full 1080 px tall)")
ap.add_argument("--cy", type=float, default=540, help="vertical centre of the crop when zoom > 1")
ap.add_argument("--out", required=True)
a = ap.parse_args()

src = Image.open(a.base).convert("RGB")
ch = 1080 / a.zoom; cw = ch * W / H
x0 = min(max(a.cx - cw / 2, 0), src.width - cw); y0 = min(max(a.cy - ch / 2, 0), src.height - ch)
im = src.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((W, H), Image.LANCZOS)
im = ImageEnhance.Brightness(im).enhance(1.2)
im = ImageEnhance.Color(im).enhance(1.2)
im = ImageEnhance.Contrast(im).enhance(1.12)
im = im.filter(ImageFilter.UnsharpMask(radius=3, percent=90, threshold=2))
# darken the top so the words pop
m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m)
for y in range(0, 900):
    d.line([(0, y), (W, y)], fill=int(175 * (1 - y / 900) ** 1.4))
im = Image.composite(Image.new("RGB", (W, H), (8, 10, 26)), im, m)

if a.ring:
    fx, fy = map(float, a.ring.split(",")); cx, cy, R = fx * W, fy * H, 105
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(gl)
    gd.ellipse([cx - R - 36, cy - R - 36, cx + R + 36, cy + R + 36], fill=(200, 215, 255, 70)); gl = gl.filter(ImageFilter.GaussianBlur(30)); im.paste(gl, (0, 0), gl)
    d = ImageDraw.Draw(im)
    for k in range(24):
        a0 = k * 15; d.arc([cx - R, cy - R, cx + R, cy + R], a0, a0 + 9, fill=WHITE, width=8)
    d.text((cx, cy + 5), "?", font=f(140), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))


def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 10), s, font=f(size), fill=(0, 0, 0, 180), anchor="mt")
    sh = sh.filter(ImageFilter.GaussianBlur(10)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=6, stroke_fill=(0, 0, 0), anchor="mt")


def fit(s, start, maxw=980):
    sz = start
    while ImageDraw.Draw(im).textlength(s, font=f(sz)) > maxw: sz -= 4
    return sz


s1 = fit(a.l1, 150); s2 = fit(a.l2, 150); s = min(s1, s2)
text(im, (W / 2, 150), a.l1, s, WHITE)
text(im, (W / 2, 150 + s + 20), a.l2, s, YEL)
d = ImageDraw.Draw(im)
py = 150 + 2 * s + 80
pw = d.textlength(a.pill, font=f(70)) + 70
d.rounded_rectangle([W / 2 - pw / 2, py, W / 2 + pw / 2, py + 104], 28, fill=RED, outline=(0, 0, 0), width=5)
d.text((W / 2, py + 52), a.pill, font=f(70), fill=WHITE, anchor="mm")
if a.arrow:
    fx, fy = map(float, a.face.split(",")); tx, ty = fx * W, fy * H
    sx, sy = W / 2 + pw / 2 - 40, py + 104 + 10
    d.line([(sx, sy), (tx - 30, ty - 40)], fill=YEL, width=14)
    import math
    ang = math.atan2((ty - 40) - sy, (tx - 30) - sx); L = 46
    p1 = (tx - 30 + L * math.cos(ang + 2.6), ty - 40 + L * math.sin(ang + 2.6)); p2 = (tx - 30 + L * math.cos(ang - 2.6), ty - 40 + L * math.sin(ang - 2.6))
    d.polygon([(tx - 30 + 16 * math.cos(ang), ty - 40 + 16 * math.sin(ang)), p1, p2], fill=YEL)

out = Path(a.out); im.save(out, quality=92)
g = Image.new("RGB", (1080, 640), (24, 24, 24)); sm = im.resize((270, 480), Image.LANCZOS)
for k in range(3): g.paste(sm, (60 + k * 340, 80))
g.save(out.with_name(out.stem + "_grid.jpg"), quality=88)
print("ok", out)
