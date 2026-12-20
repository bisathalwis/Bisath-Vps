"""The "What if?" series thumbnail template (1080x1920): one look for every episode, grid-safe by construction.

    from whatif_thumb import make
    make(base, out, l1=('10 MILLION', YEL), l2=('BALLOONS?!', WHITE), pill='YOUR HOUSE', pill_at=(x, y), tip=(x, y))

Safe zones (the channel grid shows tiles edge to edge, crops ~3 % top and bottom, and puts "1.2K views" bottom-left):
  - headline: two lines, the SAME size, inside the middle 82 % of the width, starting at y = 150
  - pill + arrow: inside x 9-91 %, y 640-1560 (never in the bottom strip where YouTube draws its overlay)
  - nothing important below y = 1600
Also writes <out>_grid.jpg: the thumbnail between two copies of itself as they sit in the channel grid, to check the
edges never merge.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
BLK = str(HERE.parent / "earth-stops-spinning" / "build" / "fonts" / "Inter-Black.otf")
W, H = 1080, 1920
YEL, WHITE, RED, INK = "#FFD43B", "#FFFFFF", "#FF3B4E", (14, 14, 30)
SAFE_X = (0.09 * W, 0.91 * W)
SAFE_Y = (640, 1560)


def _f(px):
    return ImageFont.truetype(BLK, px)


def _wash(im, y0, y1, a0, a1, col=(10, 10, 28)):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for y in range(y0, y1):
        u = (y - y0) / max(1, y1 - y0)
        d.line([(0, y), (W, y)], fill=int(a0 + (a1 - a0) * u ** 1.4 if a1 > a0 else a0 * (1 - u) ** 1.6))
    return Image.composite(Image.new("RGB", (W, H), col), im, m)


def _shadowed(im, draw_fn, blur=10, off=(0, 12), alpha=150):
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(sh), off, (0, 0, 0, alpha))
    im.paste(sh.filter(ImageFilter.GaussianBlur(blur)), (0, 0), sh.filter(ImageFilter.GaussianBlur(blur)))
    draw_fn(ImageDraw.Draw(im), (0, 0), None)


def make(base, out, l1, l2, pill, pill_at, tip=None, crop=None, grade=(1.14, 1.06)):
    """tip=None: no arrow (when the pill already sits right under the subject)"""
    im = Image.open(base).convert("RGB")
    if crop:                                    # optional (x0, y0, x1, y1) crop of the base, scaled back to 1080x1920
        im = im.crop(crop)
    im = im.resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(grade[0])
    im = ImageEnhance.Contrast(im).enhance(grade[1])
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    im = _wash(im, 0, 780, 175, 0)                                   # dark top: the headline always reads
    im = _wash(im, 1640, H, 0, 110)                                  # soft bottom: YouTube's overlay reads
    d = ImageDraw.Draw(im)

    # headline: both lines the same size, fitted to 82 % of the width
    size = 220
    while max(d.textlength(l1[0], font=_f(size)), d.textlength(l2[0], font=_f(size))) > 0.82 * W - 36:
        size -= 4
    f = _f(size)
    y = 150
    boxes = []
    for txt, col in (l1, l2):
        bb = d.textbbox((0, 0), txt, font=f, stroke_width=18)
        x = (W - (bb[2] - bb[0])) / 2 - bb[0]
        yy = y - bb[1]
        _shadowed(im, lambda dd, o, c, x=x, yy=yy, txt=txt, col=col: dd.text((x + o[0], yy + o[1]), txt, font=f, fill=c or col, stroke_width=18, stroke_fill=c or INK))
        boxes.append((x + bb[0], y, x + bb[2], y + bb[3] - bb[1]))
        y += (bb[3] - bb[1]) + int(size * 0.06)

    # pill (auto-fitted) and the arrow from the pill to the hero object
    ps = 84
    while d.textlength(pill, font=_f(ps)) > 0.74 * W:
        ps -= 2
    fp = _f(ps)
    tb = d.textbbox((0, 0), pill, font=fp)
    pw, ph = (tb[2] - tb[0]) + 2 * 44, (tb[3] - tb[1]) + 2 * 30
    cx = min(max(pill_at[0], SAFE_X[0] + pw / 2), SAFE_X[1] - pw / 2)
    cy = min(max(pill_at[1], SAFE_Y[0] + ph / 2), SAFE_Y[1] - ph / 2)
    px0, py0, px1, py1 = cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2
    # arrow: starts at the pill edge facing the tip, stops 30 px short of the tip
    no_arrow = tip is None
    tip = tip if tip is not None else (cx, cy + 1)
    ang = math.atan2(tip[1] - cy, tip[0] - cx)
    sx = cx + math.cos(ang) * (pw / 2 if abs(math.cos(ang)) * ph > abs(math.sin(ang)) * pw else ph / 2 / max(1e-6, abs(math.sin(ang))) * abs(math.cos(ang)))
    sy = cy + math.sin(ang) * (ph / 2 + 6 if abs(math.sin(ang)) * pw >= abs(math.cos(ang)) * ph else pw / 2 * abs(math.tan(ang)))
    L = math.hypot(tip[0] - sx, tip[1] - sy) - 30
    ex, ey = sx + math.cos(ang) * L, sy + math.sin(ang) * L
    hx, hy = ex - math.cos(ang) * 64, ey - math.sin(ang) * 64
    nx, ny = -math.sin(ang), math.cos(ang)
    head = [(ex, ey), (hx + nx * 46, hy + ny * 46), (hx - nx * 46, hy - ny * 46)]

    def arrow(dd, o, c):
        ox, oy = o
        dd.line([(sx + ox, sy + oy), (hx + ox, hy + oy)], fill=c or WHITE, width=34)
        dd.polygon([(a + ox, b + oy) for a, b in head], fill=c or WHITE)
        if not c:
            dd.line([(sx, sy), (hx, hy)], fill=RED, width=18)
            dd.polygon([(ex - math.cos(ang) * 12, ey - math.sin(ang) * 12),
                        (hx + nx * 30 + math.cos(ang) * 6, hy + ny * 30 + math.sin(ang) * 6),
                        (hx - nx * 30 + math.cos(ang) * 6, hy - ny * 30 + math.sin(ang) * 6)], fill=RED)
    if not no_arrow and L > 110:
        _shadowed(im, arrow, blur=8, off=(0, 8), alpha=120)

    def pill_draw(dd, o, c):
        ox, oy = o
        dd.rounded_rectangle([px0 + ox, py0 + oy, px1 + ox, py1 + oy], radius=ph / 2, fill=c or RED, outline=c or WHITE, width=8)
        if not c:
            dd.text((cx - (tb[2] - tb[0]) / 2 - tb[0], cy - (tb[3] - tb[1]) / 2 - tb[1]), pill, font=fp, fill=WHITE)
    _shadowed(im, pill_draw, blur=10, off=(0, 10), alpha=140)
    boxes.append((px0, py0, px1, py1))

    # the layout contract
    for x0, y0, x1, y1 in boxes[:2]:
        assert x0 >= 0.09 * W - 20 and x1 <= 0.91 * W + 20 and y0 >= 140, ("headline outside the safe area", x0, x1, y0)
    assert SAFE_X[0] - 1 <= px0 and px1 <= SAFE_X[1] + 1 and SAFE_Y[0] - 1 <= py0 and py1 <= SAFE_Y[1] + 1, "pill outside the safe area"
    im.save(out, quality=93)

    # grid preview: three tiles edge to edge, cropped like the channel grid, with the views overlay
    tw, th = 300, 500
    tile = im.resize((tw, int(H * tw / W)), Image.LANCZOS)
    cut = (tile.height - th) // 2
    tile = tile.crop((0, cut, tw, cut + th))
    g = Image.new("RGB", (tw * 3, th), "#000")
    for k in range(3):
        g.paste(tile, (k * tw, 0))
        ImageDraw.Draw(g).text((k * tw + 10, th - 22), "1.3K views", font=ImageFont.truetype(BLK, 14), fill=WHITE)
    g.save(str(out).replace(".jpg", "_grid.jpg"), quality=90)
    return out
