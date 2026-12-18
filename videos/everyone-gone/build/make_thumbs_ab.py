# python3 make_thumbs_ab.py -> ../thumbs-ab/A-before-after.jpg, B-city-forest.jpg, C-last-human.jpg + grid.jpg
# Three thumbnails for YouTube "Test & Compare" (after the first analytics: 1.7 % CTR, 93 % of views from Suggested).
# Each one is bright, has ONE focal idea and 2-3 big words that read at sidebar size.
# Bases: CLEAN=1 STILL=1 node render.js render _work/th2 20,120,11100,11250 2
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
H = Path(__file__).resolve().parent
OUT = H.parent / "thumbs-ab"; OUT.mkdir(exist_ok=True)
BLK = str(H / "fonts" / "Inter-Black.otf")
W, HH = 1280, 720
YEL, WHITE, RED, NAVY = "#FFD43B", "#FFFFFF", "#FF3B4E", (30, 34, 48)
f = lambda s: ImageFont.truetype(BLK, s)
src = lambda n: Image.open(H / f"_work/th2/f{n:04d}.jpg").convert("RGB")


def grade(im, b, c, s):
    im = ImageEnhance.Brightness(im).enhance(b)
    im = ImageEnhance.Color(im).enhance(s)
    return ImageEnhance.Contrast(im).enhance(c).filter(ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2))


def band(im, y0, top=False):
    g = Image.new("L", (W, HH), 0); gd = ImageDraw.Draw(g)
    rng = range(0, y0) if top else range(y0, HH)
    for y in rng:
        k = (y0 - y) / y0 if top else (y - y0) / (HH - y0)
        gd.line([(0, y), (W, y)], fill=int(190 * k ** 1.2))
    return Image.composite(Image.new("RGB", (W, HH), (6, 8, 20)), im, g)


def pill(img, x, y, s, fill, size=46):
    d = ImageDraw.Draw(img)
    pw = d.textlength(s, font=f(size)) + 48
    d.rounded_rectangle([x, y, x + pw, y + size + 30], 20, fill=fill, outline=(0, 0, 0), width=4)
    d.text((x + 24, y + (size + 30) / 2), s, font=f(size), fill=WHITE, anchor="lm")
    return pw


def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 8), s, font=f(size), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=5, stroke_fill=(0, 0, 0))


# A: the same crossing a minute apart, busy on the left, empty with just you on the right
busy = grade(src(20).crop((60, 230, 1340, 950)).resize((W, HH), Image.LANCZOS), 1.12, 1.12, 1.3)
empty = grade(src(120).crop((60, 230, 1340, 950)).resize((W, HH), Image.LANCZOS), 1.12, 1.12, 1.3)
m = Image.new("L", (W, HH), 0); ImageDraw.Draw(m).polygon([(700, 0), (W, 0), (W, HH), (540, HH)], fill=255)
im = Image.composite(empty, busy, m.filter(ImageFilter.GaussianBlur(3)))
ImageDraw.Draw(im).line([(700, 0), (540, HH)], fill=WHITE, width=6)
im = band(im, 360)
pill(im, 36, 32, "8:00 AM", NAVY); pill(im, W - 230, 32, "8:01 AM", NAVY)
text(im, (40, 440), "EVERYONE", 116, WHITE); text(im, (40, 560), "VANISHED.", 116, YEL)
pill(im, 760, 590, "EXCEPT ME", RED, 50)
A = im; A.save(OUT / "A-before-after.jpg", quality=92)

# B: the city swallowed by forest: a flooded avenue with trees growing out of it
im = grade(src(11100).crop((0, 0, 1920, 1080)).resize((W, HH), Image.LANCZOS), 1.3, 1.15, 1.35)
im = band(im, 300, top=True)
text(im, (40, 30), "NO HUMANS.", 116, WHITE); text(im, (40, 150), "100 YEARS LATER", 84, YEL)
B = im; B.save(OUT / "B-city-forest.jpg", quality=92)

# C: you, alone in the forest that used to be the city
im = grade(src(11250).crop((480, 40, 1760, 760)).resize((W, HH), Image.LANCZOS), 1.08, 1.3, 1.35)
im = band(im, 330, top=True)
text(im, (40, 40), "THE LAST", 116, WHITE); text(im, (40, 160), "HUMAN?", 140, YEL)
C = im; C.save(OUT / "C-last-human.jpg", quality=92)

g = Image.new("RGB", (1280, 720), (24, 24, 24))
for k, t in enumerate([A, B, C]):
    g.paste(t.resize((400, 225), Image.LANCZOS), (20 + k * 420, 40))
    g.paste(t.resize((168, 94), Image.LANCZOS), (20 + k * 420, 300))   # about the size of a phone's Suggested thumbnail
g.save(OUT / "grid.jpg", quality=88)
print("ok")
