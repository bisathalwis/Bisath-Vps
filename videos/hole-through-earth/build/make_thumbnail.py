# python3 build/make_thumbnail.py -> thumbnail.jpg (1080x1920) from build/thumb_base.jpg
# thumb_base.jpg: a clean still (no title, captions or comment prompt) of the whole planet cut open, with the tunnel
#   straight through it and your house on top. Rendered with
#   CLEAN=1 CAMMOD="(t, c) => ({ pos: c.pos.clone().set(205, 58, 210), look: c.look.clone().set(0, 0, 0), fov: 50, roll: 0 })"
#   node render.js render <dir> 152 1   (frame 152 = after the "OTHER SIDE" tag has gone, with the 3.8 s camera)
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path
H = Path(__file__).parent
im = Image.open(H / 'thumb_base.jpg').convert('RGB')
im = ImageEnhance.Color(im).enhance(1.12)
im = ImageEnhance.Contrast(im).enhance(1.06)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
W, Hh = im.size
# a soft dark wash behind the headline so it reads over the stars
wash = Image.new('L', (W, Hh), 0)
dw = ImageDraw.Draw(wash)
for y in range(0, 560):
    dw.line([(0, y), (W, y)], fill=int(140 * (1 - y / 560) ** 1.6))
im = Image.composite(Image.new('RGB', (W, Hh), (12, 8, 30)), im, wash)
BLK = str(H / 'fonts' / 'Inter-Black.otf')
d = ImageDraw.Draw(im)


def text_c(y, txt, size, fill, stroke=16, shadow=10):
    f = ImageFont.truetype(BLK, size)
    while d.textlength(txt, font=f) > W - 70:
        size -= 6; f = ImageFont.truetype(BLK, size)
    x = (W - d.textlength(txt, font=f)) / 2
    sh = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((x + shadow, y + shadow), txt, font=f, fill=(0, 0, 0, 170), stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
    im.paste(sh.filter(ImageFilter.GaussianBlur(8)), (0, 0), sh.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(im).text((x, y), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill='#111111')
    return size


text_c(95, 'JUMP THROUGH', 150, '#FFFFFF')
text_c(265, 'THE EARTH?!', 190, '#FFD43B')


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


# "38 MINUTES" pill at the bottom, with an arrow pointing up at the far end of the tunnel
box = pill(540, 1660, '38 MINUTES', 92)
d = ImageDraw.Draw(im)
ax, ay0, ay1 = 540, box[1] - 18, 1420
d.line([(ax, ay0), (ax, ay1 + 40)], fill='#FFFFFF', width=34)
d.polygon([(ax - 52, ay1 + 48), (ax + 52, ay1 + 48), (ax, ay1 - 20)], fill='#FFFFFF')
d.line([(ax, ay0 - 4), (ax, ay1 + 44)], fill='#FF3B4E', width=18)
d.polygon([(ax - 34, ay1 + 40), (ax + 34, ay1 + 40), (ax, ay1 - 4)], fill='#FF3B4E')
im.save(H.parent / 'thumbnail.jpg', quality=92)
print('wrote', H.parent / 'thumbnail.jpg', im.size)
