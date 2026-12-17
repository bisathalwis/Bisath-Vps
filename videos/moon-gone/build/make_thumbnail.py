# python3 build/make_thumbnail.py -> ../thumbnail.jpg (1280x720) + ../thumbnail_grid.jpg (how it reads small)
# thumb_base.jpg: frame 1936, you on the night beach after the Moon is gone (CLEAN=1 STILL=1 node render.js render <dir> 1936 1)
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
H = Path(__file__).resolve().parent
BLK = str(H / "fonts" / "Inter-Black.otf")
W, HH = 1280, 720
YEL, WHITE, RED = "#FFD43B", "#FFFFFF", "#FF3B4E"
f = lambda s: ImageFont.truetype(BLK, s)

im = Image.open(H / "thumb_base.jpg").convert("RGB")
im = im.crop((0, 40, 1560, 918)).resize((W, HH), Image.LANCZOS)          # you on the right, the empty sky above
im = ImageEnhance.Brightness(im).enhance(1.25)
im = ImageEnhance.Color(im).enhance(1.2)
im = ImageEnhance.Contrast(im).enhance(1.12)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
m = Image.new("L", (W, HH), 0); d = ImageDraw.Draw(m)
for x in range(0, 640):
    d.line([(x, 0), (x, HH)], fill=int(170 * (1 - x / 640) ** 1.3))
im = Image.composite(Image.new("RGB", (W, HH), (8, 10, 26)), im, m)
# where the Moon was: a soft glow ring drawn with a dashed outline (the thing you can't stop looking at)
cx, cy, R = 1110, 140, 88
gl = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); gd = ImageDraw.Draw(gl)
gd.ellipse([cx - R - 30, cy - R - 30, cx + R + 30, cy + R + 30], fill=(200, 215, 255, 60)); gl = gl.filter(ImageFilter.GaussianBlur(26)); im.paste(gl, (0, 0), gl)
d = ImageDraw.Draw(im)
for k in range(24):
    a0 = k * 15; d.arc([cx - R, cy - R, cx + R, cy + R], a0, a0 + 9, fill=WHITE, width=7)
d.text((cx, cy + 4), "?", font=f(120), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))

def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 8), s, font=f(size), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=4, stroke_fill=(0, 0, 0))

text(im, (48, 300), "THE MOON", 120, WHITE)
text(im, (48, 425), "IS GONE.", 120, YEL)
d = ImageDraw.Draw(im)
pw = d.textlength("WHAT NOW?", font=f(56)) + 56
d.rounded_rectangle([48, 580, 48 + pw, 660], 22, fill=RED, outline=(0, 0, 0), width=4)
d.text((48 + 28, 620), "WHAT NOW?", font=f(56), fill=WHITE, anchor="lm")
im.save(H.parent / "thumbnail.jpg", quality=92)
g = Image.new("RGB", (1280, 720), (24, 24, 24)); sm = im.resize((320, 180), Image.LANCZOS)
for k in range(4): g.paste(sm, (k * 320, 270))
g.save(H.parent / "thumbnail_grid.jpg", quality=88)
print("ok")
