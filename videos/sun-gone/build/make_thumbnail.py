# python3 build/make_thumbnail.py -> ../thumbnail.jpg (1280x720) + ../thumbnail_grid.jpg (how it reads small)
# Two moments of the same noon, split on a diagonal: 12:00 with the Sun in a blue sky (frame 1540) and 12:08 with a
# black, starry sky and you looking up (frame 1685). Bases: CLEAN=1 STILL=1 node render.js render _work/th 1540,1685 1
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
H = Path(__file__).resolve().parent
BLK = str(H / "fonts" / "Inter-Black.otf")
W, HH = 1280, 720
YEL, WHITE, RED = "#FFD43B", "#FFFFFF", "#FF3B4E"
f = lambda s: ImageFont.truetype(BLK, s)


def grade(im, b, c, s):
    im = ImageEnhance.Brightness(im).enhance(b)
    im = ImageEnhance.Color(im).enhance(s)
    return ImageEnhance.Contrast(im).enhance(c).filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))


day = Image.open(H / "_work/th/f1540.jpg").convert("RGB")
night = Image.open(H / "_work/th/f1685.jpg").convert("RGB")
day = grade(day.crop((450, 180, 1730, 900)).resize((W, HH), Image.LANCZOS), 1.08, 1.12, 1.3)
night = grade(night.crop((640, 0, 1920, 720)).resize((W, HH), Image.LANCZOS), 1.35, 1.15, 1.15)
# the diagonal split: day on the left, night on the right
m = Image.new("L", (W, HH), 0)
ImageDraw.Draw(m).polygon([(640, 0), (W, 0), (W, HH), (470, HH)], fill=255)
m = m.filter(ImageFilter.GaussianBlur(3))
im = Image.composite(night, day, m)
d = ImageDraw.Draw(im)
d.line([(640, 0), (470, HH)], fill=WHITE, width=6)
# where the Sun was: a soft glow ring with a dashed outline and a "?"
cx, cy, R = 1060, 250, 84
gl = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); gdd = ImageDraw.Draw(gl)
gdd.ellipse([cx - R - 30, cy - R - 30, cx + R + 30, cy + R + 30], fill=(255, 220, 160, 55)); gl = gl.filter(ImageFilter.GaussianBlur(26)); im.paste(gl, (0, 0), gl)
d = ImageDraw.Draw(im)
for k in range(24):
    a0 = k * 15; d.arc([cx - R, cy - R, cx + R, cy + R], a0, a0 + 9, fill=WHITE, width=7)
d.text((cx, cy + 4), "?", font=f(120), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
# a dark band at the bottom for the words
g = Image.new("L", (W, HH), 0); gd = ImageDraw.Draw(g)
for y in range(330, HH):
    gd.line([(0, y), (W, y)], fill=int(200 * ((y - 330) / (HH - 330)) ** 1.2))
im = Image.composite(Image.new("RGB", (W, HH), (6, 8, 20)), im, g)


def pill(img, x, y, s, fill, size=46):
    d = ImageDraw.Draw(img)
    pw = d.textlength(s, font=f(size)) + 48
    d.rounded_rectangle([x, y, x + pw, y + size + 30], 20, fill=fill, outline=(0, 0, 0), width=4)
    d.text((x + 24, y + (size + 30) / 2), s, font=f(size), fill=WHITE, anchor="lm")
    return pw


def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 8), s, font=f(size), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=4, stroke_fill=(0, 0, 0))


pill(im, 36, 32, "12:00", (30, 34, 48))
pill(im, W - 200, 32, "12:08", (30, 34, 48))
text(im, (40, 430), "THE SUN", 112, WHITE)
text(im, (40, 545), "IS GONE.", 112, YEL)
pill(im, 640, 572, "WHAT NOW?", RED, 52)
im.save(H.parent / "thumbnail.jpg", quality=92)
g = Image.new("RGB", (1280, 720), (24, 24, 24)); sm = im.resize((320, 180), Image.LANCZOS)
for k in range(4): g.paste(sm, (k * 320, 270))
g.save(H.parent / "thumbnail_grid.jpg", quality=88)
print("ok")
