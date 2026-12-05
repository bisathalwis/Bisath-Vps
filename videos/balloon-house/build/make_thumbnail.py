# python3 build/make_thumbnail.py -> thumbnail.jpg (1080x1920) from build/thumb_base.jpg
# thumb_base.jpg: a clean still (no captions), the house flying under the whole balloon cloud. Rendered with
#   CLEAN=1 CAMMOD="(t, c) => { const d = c.pos.clone().sub(c.look).normalize(); const look = c.look.clone(); look.y += 22;
#     const pos = look.clone().addScaledVector(d, 60); pos.y -= 20; return { pos, look, fov: 72, roll: -3 * Math.PI / 180 }; }"
#   node render.js render <dir> 930 1
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from pathlib import Path
H = Path(__file__).parent
im = Image.open(H / 'thumb_base.jpg').convert('RGB')
im = ImageEnhance.Color(im).enhance(1.15)
im = ImageEnhance.Contrast(im).enhance(1.06)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
W, Hh = im.size
# a soft dark wash behind the headline so it reads over the busy cloud
wash = Image.new('L', (W, Hh), 0)
dw = ImageDraw.Draw(wash)
for y in range(0, 640):
    dw.line([(0, y), (W, y)], fill=int(150 * (1 - y / 640) ** 1.6))
im = Image.composite(Image.new('RGB', (W, Hh), (10, 10, 30)), im, wash)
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


text_c(120, '10 MILLION', 200, '#FFD43B')
text_c(345, 'BALLOONS?!', 200, '#FFFFFF')
d = ImageDraw.Draw(im)
# "YOUR HOUSE" pill under the house, with an arrow pointing up at it
f = ImageFont.truetype(BLK, 74)
txt = 'YOUR HOUSE'
tw = d.textlength(txt, font=f)
cx, py = 552, 1690
pad = 34
box = [cx - tw / 2 - pad, py, cx + tw / 2 + pad, py + 112]
sh = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
ImageDraw.Draw(sh).rounded_rectangle([b + 10 for b in box], 56, fill=(0, 0, 0, 150))
sh = sh.filter(ImageFilter.GaussianBlur(10)); im.paste(sh, (0, 0), sh)
d = ImageDraw.Draw(im)
d.rounded_rectangle(box, 56, fill='#FF3B4E', outline='#FFFFFF', width=8)
d.text((cx - tw / 2, py + 14), txt, font=f, fill='#FFFFFF')
# arrow: from the pill up to the bottom of the house
ax, ay0, ay1 = cx, py - 18, 1545
d.line([(ax, ay0), (ax, ay1 + 40)], fill='#FFFFFF', width=34)
d.polygon([(ax - 52, ay1 + 48), (ax + 52, ay1 + 48), (ax, ay1 - 20)], fill='#FFFFFF')
d.line([(ax, ay0 - 4), (ax, ay1 + 44)], fill='#FF3B4E', width=18)
d.polygon([(ax - 34, ay1 + 40), (ax + 34, ay1 + 40), (ax, ay1 - 4)], fill='#FF3B4E')
im.save(H.parent / 'thumbnail.jpg', quality=92)
print('wrote', H.parent / 'thumbnail.jpg', im.size)
