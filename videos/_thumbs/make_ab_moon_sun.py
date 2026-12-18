# python3 videos/_thumbs/make_ab_moon_sun.py
#   -> videos/moon-gone/thumbs-ab/{A-before-after,B-earth-tips,C-werewolves}.jpg + grid.jpg
#   -> videos/sun-gone/thumbs-ab/{A-noon-night,B-freezer,C-nobody-noticed}.jpg + grid.jpg
# Three bright thumbnails per long video for YouTube "Test & Compare" (house rule 13): one focal idea each,
# 2-3 huge words, high contrast, checked at phone size in grid.jpg.
# Bases (CLEAN=1 STILL=1 node render.js render _work/thab ...): moon 15,150,600,6300; sun 6450; sun _work/cov/f0690.
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
V = Path(__file__).resolve().parents[1]
BLK = str(V / "everyone-gone" / "build" / "fonts" / "Inter-Black.otf")
W, HH = 1280, 720
YEL, WHITE, RED, NAVY = "#FFD43B", "#FFFFFF", "#FF3B4E", (30, 34, 48)
f = lambda s: ImageFont.truetype(BLK, s)


def grade(im, b, c, s):
    im = ImageEnhance.Brightness(im).enhance(b)
    im = ImageEnhance.Color(im).enhance(s)
    return ImageEnhance.Contrast(im).enhance(c).filter(ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2))


def cut(path, box, b=1.1, c=1.12, s=1.3):
    return grade(Image.open(path).convert("RGB").crop(box).resize((W, HH), Image.LANCZOS), b, c, s)


def band(im, y0, top=False, a=190):
    g = Image.new("L", (W, HH), 0); gd = ImageDraw.Draw(g)
    for y in (range(0, y0) if top else range(y0, HH)):
        k = (y0 - y) / y0 if top else (y - y0) / (HH - y0)
        gd.line([(0, y), (W, y)], fill=int(a * k ** 1.2))
    return Image.composite(Image.new("RGB", (W, HH), (6, 8, 20)), im, g)


def pill(img, x, y, s, fill, size=46):
    d = ImageDraw.Draw(img); pw = d.textlength(s, font=f(size)) + 48
    d.rounded_rectangle([x, y, x + pw, y + size + 30], 20, fill=fill, outline=(0, 0, 0), width=4)
    d.text((x + 24, y + (size + 30) / 2), s, font=f(size), fill=WHITE, anchor="lm")


def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 8), s, font=f(size), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=5, stroke_fill=(0, 0, 0))


def split(left, right, top=700, bot=540):
    m = Image.new("L", (W, HH), 0); ImageDraw.Draw(m).polygon([(top, 0), (W, 0), (W, HH), (bot, HH)], fill=255)
    im = Image.composite(right, left, m.filter(ImageFilter.GaussianBlur(3)))
    ImageDraw.Draw(im).line([(top, 0), (bot, HH)], fill=WHITE, width=6)
    return im


def save(out, imgs):
    out.mkdir(exist_ok=True)
    for name, im in imgs.items(): im.save(out / f"{name}.jpg", quality=92)
    g = Image.new("RGB", (1280, 420), (24, 24, 24))
    for k, im in enumerate(imgs.values()):
        g.paste(im.resize((400, 225), Image.LANCZOS), (20 + k * 420, 20))
        g.paste(im.resize((168, 94), Image.LANCZOS), (20 + k * 420, 300))   # about a phone's Suggested thumbnail
    g.save(out / "grid.jpg", quality=88)


# ---- Moon ----
M = V / "moon-gone" / "build" / "_work" / "thab"
# A: the same beach a moment apart: the full Moon over the sea, then an empty sky
mir = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)
with_moon = mir(cut(M / "f0015.jpg", (0, 0, 1920, 1080), 1.9, 1.2, 1.3))
no_moon = mir(cut(M / "f0150.jpg", (0, 0, 1920, 1080), 1.15, 1.25, 1.15))
a = band(split(with_moon, no_moon, 760, 640), 400)
d = ImageDraw.Draw(a)
for k in range(24):   # a dashed ring in the empty sky
    a0 = k * 15; d.arc([1010, 110, 1170, 270], a0, a0 + 9, fill=WHITE, width=7)
d.text((1090, 194), "?", font=f(100), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
pill(a, 36, 32, "11:59 PM", NAVY); pill(a, W - 280, 32, "12:00 AM", NAVY)
text(a, (40, 450), "THE MOON", 116, WHITE); text(a, (40, 570), "VANISHED.", 116, YEL)
# B: Earth, tipped over, with its tilt axis drawn through it
e = Image.open(M / "f0600.jpg").convert("RGB").crop((280, 0, 1560, 1080)).rotate(-28, resample=Image.BICUBIC, fillcolor=(6, 6, 10))
b = grade(e.crop((0, 180, 1280, 900)).resize((W, HH), Image.LANCZOS), 1.25, 1.15, 1.35)
cx, cy = 900, 340; d = ImageDraw.Draw(b)
import math
ang = math.radians(28 + 90)
for s in range(-9, 10):   # dashed axis
    if s % 2: continue
    x0, y0 = cx + math.cos(ang) * s * 30, cy - math.sin(ang) * s * 30
    x1, y1 = cx + math.cos(ang) * (s + 1) * 30, cy - math.sin(ang) * (s + 1) * 30
    d.line([(x0, y0), (x1, y1)], fill=YEL, width=7)
b = band(b, 380)
text(b, (40, 450), "EARTH", 116, WHITE); text(b, (40, 570), "TIPS OVER?", 116, YEL)
pill(b, 40, 40, "NO MOON", RED, 50)
# C: you and the "werewolf" on the wall, in a bright room
c = cut(M / "f6300.jpg", (330, 0, 1650, 742), 1.12, 1.15, 1.3)
c = band(c, 330, top=True, a=150)
text(c, (40, 30), "NO MOON.", 110, WHITE); text(c, (40, 150), "NO WEREWOLVES?", 92, YEL)
save(V / "moon-gone" / "thumbs-ab", {"A-before-after": a, "B-earth-tips": b, "C-werewolves": c})

# ---- Sun ----
S = V / "sun-gone"
a = Image.open(S / "thumbnail.jpg").convert("RGB")
a = Image.composite(grade(a, 1.18, 1.05, 1.1), a, Image.new("L", (W, HH), 255))
# B: the frozen city, a week later
b = band(cut(S / "build/_work/thab/f6450.jpg", (320, 120, 1600, 840), 1.15, 1.2, 1.2), 380)
text(b, (40, 450), "AS COLD AS", 116, WHITE); text(b, (40, 570), "A FREEZER.", 116, YEL)
pill(b, 40, 40, "−18 °C IN 1 WEEK", RED, 50)
# C: you at noon, holding the remote, just before the light goes out
c = band(cut(S / "build/_work/cov/f0690.jpg", (560, 140, 1680, 770), 1.1, 1.12, 1.3), 330, top=True, a=150)
text(c, (40, 30), "SUN GONE.", 116, WHITE); text(c, (40, 150), "NOBODY NOTICED.", 92, YEL)
save(S / "thumbs-ab", {"A-noon-night": a, "B-freezer": b, "C-nobody-noticed": c})
print("ok")
