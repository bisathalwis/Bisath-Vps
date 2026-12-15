# python3 build/make_thumbnail.py -> ../thumbnail.jpg (1280x720) + ../thumbnail_grid.jpg (how it reads small)
# thumb_base.jpg: frame 175, the empty crossing right after the blink (CLEAN=1 STILL=1 node render.js render <dir> 175 1)
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
H = Path(__file__).resolve().parent
BLK = str(H.parents[1] / "earth-stops-spinning" / "build" / "fonts" / "Inter-Black.otf")
W, HH = 1280, 720
YEL, WHITE, RED = "#FFD43B", "#FFFFFF", "#FF3B4E"
f = lambda s: ImageFont.truetype(BLK, s)

im = Image.open(H / "thumb_base.jpg").convert("RGB")
im = im.crop((0, 140, 1400, 927)).resize((W, HH), Image.LANCZOS)          # host on the right third, clothes piles in view
im = ImageEnhance.Color(im).enhance(1.18)
im = ImageEnhance.Contrast(im).enhance(1.08)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
m = Image.new("L", (W, HH), 0); d = ImageDraw.Draw(m)
for x in range(0, 700):                                                     # dark left side: the headline always reads
    d.line([(x, 0), (x, HH)], fill=int(190 * (1 - x / 700) ** 1.3))
im = Image.composite(Image.new("RGB", (W, HH), (10, 10, 28)), im, m)

def text(img, xy, s, size, col):
    sh = Image.new("RGBA", (W, HH), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 8), s, font=f(size), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0, 0), sh)
    ImageDraw.Draw(img).text(xy, s, font=f(size), fill=col, stroke_width=4, stroke_fill=(0, 0, 0))

text(im, (48, 70), "EVERYONE", 128, WHITE)
text(im, (48, 205), "VANISHED.", 128, YEL)
# pill under the headline: the twist that makes you click
d = ImageDraw.Draw(im)
pw = d.textlength("EXCEPT ME", font=f(58)) + 56
d.rounded_rectangle((52, 360, 52 + pw, 450), 22, fill=RED, outline="white", width=5)
d.text((80, 368), "EXCEPT ME", font=f(58), fill="white")
# arrow from the pill to the host
d.line([(52 + pw + 20, 405), (740, 405), (800, 380)], fill=YEL, width=14, joint="curve")
d.polygon([(845, 362), (790, 352), (810, 406)], fill=YEL)
im.save(H.parent / "thumbnail.jpg", quality=92)
# grid check: 3 small tiles side by side
g = Image.new("RGB", (3 * 320 + 40, 180 + 20), (15, 15, 15))
for i in range(3):
    g.paste(im.resize((320, 180), Image.LANCZOS), (10 + i * 330, 10))
g.save(H.parent / "thumbnail_grid.jpg", quality=90)
print("wrote", H.parent / "thumbnail.jpg")
