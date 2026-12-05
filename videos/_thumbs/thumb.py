"""House thumbnail style (same as the balloon thumbnail): a clean 3D still, a bold two-line headline with thick
outlines and a soft shadow, and a red pointer pill with an arrow to the hero object.
Usage: python3 thumb.py <name>   (configs below; base stills are rendered with CLEAN=1 CAMMOD=... node render.js)
"""
import math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

V = Path(__file__).resolve().parent.parent
BLK = str(V / 'balloon-house' / 'build' / 'fonts' / 'Inter-Black.otf')
CFG = {
    'exploding-rats': dict(base='thumb_base.jpg', l1=('THIS RAT', '#FFD43B'), l2=('WAS A BOMB', '#FFFFFF'),
                           pill='EXPLOSIVES INSIDE', pill_at=(540, 1520), tip=(450, 1120)),
    'bat-bombs': dict(base='thumb_base.jpg', l1=('BOMBS', '#FFD43B'), l2=('ON BATS?!', '#FFFFFF'),
                      pill='REAL BOMB', pill_at=(800, 1440), tip=(590, 1000)),
    'jensen-master-plan': dict(base='thumb_base.jpg', l1=('GAME CHIPS', '#FFD43B'), l2=('= $5 TRILLION', '#FFFFFF'),
                               pill='THIS CHIP', pill_at=(800, 1640), tip=(800, 1330)),
    'netflix-master-plan': dict(base='thumb_base.jpg', l1=('NETFLIX: $50M?', '#FFFFFF'), l2=('THEY SAID NO.', '#FFD43B'),
                                pill='BLOCKBUSTER', pill_at=(700, 690), tip=(560, 860)),
}


def make(name):
    c = CFG[name]
    D = V / name
    im = Image.open(D / 'build' / c['base']).convert('RGB')
    im = ImageEnhance.Color(im).enhance(1.15)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    W, H = im.size
    wash = Image.new('L', (W, H), 0)
    dw = ImageDraw.Draw(wash)
    for y in range(0, 640):
        dw.line([(0, y), (W, y)], fill=int(150 * (1 - y / 640) ** 1.6))
    im = Image.composite(Image.new('RGB', (W, H), (10, 10, 30)), im, wash)

    def shadowed(draw_fn, blur=8, off=10):
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        draw_fn(ImageDraw.Draw(sh), off, (0, 0, 0, 170))
        sh = sh.filter(ImageFilter.GaussianBlur(blur))
        im.paste(sh, (0, 0), sh)
        draw_fn(ImageDraw.Draw(im), 0, None)

    def fit(txt, size=200):
        d = ImageDraw.Draw(im)
        while d.textlength(txt, font=ImageFont.truetype(BLK, size)) > W * 0.82:  # grid-safe margins
            size -= 6
        return size
    SZ = min(fit(c['l1'][0]), fit(c['l2'][0]))   # both lines the same size

    def headline(y, txt, fill, size=None):
        d = ImageDraw.Draw(im)
        f = ImageFont.truetype(BLK, size or SZ)
        x = (W - d.textlength(txt, font=f)) / 2
        shadowed(lambda dd, o, col: dd.text((x + o, y + o), txt, font=f, fill=col or fill, stroke_width=16, stroke_fill=col or '#111111'))

    headline(120, *c['l1'])
    headline(345, *c['l2'])
    # the arrow: from the pill towards the hero object
    (px, py), (tx, ty) = c['pill_at'], c['tip']
    ang = math.atan2(ty - py, tx - px)
    ux, uy = math.cos(ang), math.sin(ang)
    sx, sy = px + ux * 80, py + uy * 80        # start just outside the pill
    def head(cx, cy, s):
        return [(cx + ux * s, cy + uy * s), (cx - uy * s * 0.75 - ux * s * 0.6, cy + ux * s * 0.75 - uy * s * 0.6),
                (cx + uy * s * 0.75 - ux * s * 0.6, cy - ux * s * 0.75 - uy * s * 0.6)]
    bx, by = tx - ux * 40, ty - uy * 40
    def arrow(dd, o, col):
        dd.line([(sx + o, sy + o), (bx + o, by + o)], fill=col or '#FFFFFF', width=34)
        dd.polygon([(a + o, b + o) for a, b in head(bx, by, 62)], fill=col or '#FFFFFF')
        if col is None:
            dd.line([(sx, sy), (bx, by)], fill='#FF3B4E', width=18)
            dd.polygon(head(bx, by, 40), fill='#FF3B4E')
    shadowed(arrow)
    # the pill
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(BLK, 74)
    tw = d.textlength(c['pill'], font=f)
    px = min(max(px, tw / 2 + 34 + 24), W - tw / 2 - 34 - 24)   # keep the whole pill inside the frame
    box = [px - tw / 2 - 34, py - 56, px + tw / 2 + 34, py + 56]
    def pill(dd, o, col):
        if col is not None:
            dd.rounded_rectangle([b + o for b in box], 56, fill=col)
        else:
            dd.rounded_rectangle(box, 56, fill='#FF3B4E', outline='#FFFFFF', width=8)
            dd.text(((box[0] + box[2]) / 2 - tw / 2, py - 42), c['pill'], font=f, fill='#FFFFFF')
    shadowed(pill, blur=10)
    im.save(D / 'thumbnail.jpg', quality=92)
    print('wrote', D / 'thumbnail.jpg')


for n in (sys.argv[1:] or CFG):
    make(n)
