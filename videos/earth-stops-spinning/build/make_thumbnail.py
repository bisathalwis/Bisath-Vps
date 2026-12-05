# python3 build/make_thumbnail.py -> thumbnail.jpg (1080x1920) from build/thumb_base.jpg
# thumb_base.jpg: a clean still (no title, captions, tags or comment prompt) of you by the big red STOP button,
#   your hand over it, the house behind. Rendered with
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(1.25, 59.35, 3.3), look: c.look.clone().set(-0.15, 59.55, 0.4), fov: 50, roll: 0 }))"
#   node render.js render <dir> 38 1   (frame 38 = just before the press)
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path
H = Path(__file__).parent
im = Image.open(H / 'thumb_base.jpg').convert('RGB')
im = ImageEnhance.Color(im).enhance(1.12)
im = ImageEnhance.Contrast(im).enhance(1.06)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
W, Hh = im.size
# a soft dark wash behind the headline so it reads over the roof
wash = Image.new('L', (W, Hh), 0)
dw = ImageDraw.Draw(wash)
for y in range(0, 560):
    dw.line([(0, y), (W, y)], fill=int(140 * (1 - y / 560) ** 1.6))
im = Image.composite(Image.new('RGB', (W, Hh), (12, 8, 30)), im, wash)
BLK = str(H / 'fonts' / 'Inter-Black.otf')
d = ImageDraw.Draw(im)


def text_c(y, txt, size, fill, stroke=16, shadow=10):
    f = ImageFont.truetype(BLK, size)
    while d.textlength(txt, font=f) > W * 0.82:      # grid-safe: 9 % margin each side so neighbouring tiles never merge
        size -= 6; f = ImageFont.truetype(BLK, size)
    x = (W - d.textlength(txt, font=f)) / 2
    sh = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((x + shadow, y + shadow), txt, font=f, fill=(0, 0, 0, 170), stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
    im.paste(sh.filter(ImageFilter.GaussianBlur(8)), (0, 0), sh.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(im).text((x, y), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill='#111111')
    return size


text_c(95, 'STOP THE', 170, '#FFFFFF')
text_c(285, 'EARTH?!', 230, '#FFD43B')


def pill(cx, py, txt, size=80, fill='#FF3B4E'):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(BLK, size)
    tw = d.textlength(txt, font=f)
    pad = 36
    box = [cx - tw / 2 - pad, py, cx + tw / 2 + pad, py + size + 42]
    sh = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([b + 10 for b in box], 60, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(10)); im.paste(sh, (0, 0), sh)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box, 60, fill=fill, outline='#FFFFFF', width=8)
    d.text((cx - tw / 2, py + 14), txt, font=f, fill='#FFFFFF')
    return box


# the speed you'd fly at, as a pill at the bottom
pill(540, 1650, "YOU'D FLY 1,670 KM/H", 78)
im.save(H.parent / 'thumbnail.jpg', quality=92)
print('wrote', H.parent / 'thumbnail.jpg', im.size)
