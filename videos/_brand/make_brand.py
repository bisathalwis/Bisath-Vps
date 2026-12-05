"""Channel branding in a plain, flat style (no 3D world, no characters): banner + profile logo + previews.

    python3 videos/_brand/make_brand.py

banner.jpg  2560x1440  everything important inside YouTube's safe area (1546x423, centred), shown on every device
logo.png    800x800    reads as a circle; a big "?" inside viewfinder corners = curious + frame
preview_*.jpg          how they look on a phone / desktop / at tiny avatar size
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
BLK = str(HERE.parent / "earth-stops-spinning" / "build" / "fonts" / "Inter-Black.otf")
NAVY, NAVY2 = (18, 20, 43), (30, 33, 72)
YEL, RED, WHITE, GREY = (255, 212, 59), (255, 59, 78), (255, 255, 255), (170, 176, 214)


def font(px):
    return ImageFont.truetype(BLK, px)


def plain_bg(w, h):
    """flat navy with a very soft lighter centre (no texture, no imagery)"""
    im = Image.new("RGB", (w, h), NAVY)
    glow = Image.new("L", (w, h), 0)
    g = ImageDraw.Draw(glow)
    for k in range(60):
        r = 1 - k / 60
        g.ellipse([w / 2 - r * w * 0.55, h / 2 - r * h * 0.55, w / 2 + r * w * 0.55, h / 2 + r * h * 0.55], fill=int(255 * (k / 60) ** 1.5))
    return Image.composite(Image.new("RGB", (w, h), NAVY2), im, glow)


def corners(d, x0, y0, x1, y1, ln, th, col):
    for (x, y, sx, sy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        d.rectangle([min(x, x + sx * ln), min(y, y + sy * th), max(x, x + sx * ln), max(y, y + sy * th)], fill=col)
        d.rectangle([min(x, x + sx * th), min(y, y + sy * ln), max(x, x + sx * th), max(y, y + sy * ln)], fill=col)


def text_w(d, s, f):
    return d.textlength(s, font=f)


def banner():
    W, H = 2560, 1440
    SW, SH = 1546, 423
    sx0, sy0 = (W - SW) // 2, (H - SH) // 2
    im = plain_bg(W, H)
    d = ImageDraw.Draw(im)
    boxes = []
    # wordmark: CURIOUS (white) FRAME (yellow), inside viewfinder corners
    f = font(118)
    a, b = "CURIOUS ", "FRAME"
    wa, wb = text_w(d, a, f), text_w(d, b, f)
    x = (W - wa - wb) / 2
    bb = d.textbbox((0, 0), a + b, font=f)
    y = sy0 + 34 + 30 - bb[1]                       # top of the letters 30 px under the corners' top
    d.text((x, y), a, font=f, fill=WHITE)
    d.text((x + wa, y), b, font=f, fill=YEL)
    top, bot = y + bb[1], y + bb[3]
    cb = (x - 50, top - 30, x + wa + wb + 50, bot + 30)
    corners(d, *cb, 60, 12, WHITE)
    boxes.append(cb)
    # tagline: red pill + white text
    ft = font(42)
    pill, rest = "WHAT IF...?", "   Wild science questions, answered in 45 seconds"
    wp, wr = text_w(d, pill, ft), text_w(d, rest, ft)
    tb = d.textbbox((0, 0), pill, font=ft)
    px = (W - (wp + 48 + wr)) / 2
    py = cb[3] + 40                                  # top of the pill
    ph = (tb[3] - tb[1]) + 36
    d.rounded_rectangle([px, py, px + wp + 48, py + ph], radius=ph // 2, fill=RED, outline=WHITE, width=4)
    ty = py + 18 - tb[1]
    d.text((px + 24, ty), pill, font=ft, fill=WHITE)
    d.text((px + wp + 48, ty), rest, font=ft, fill=WHITE)
    boxes.append((px, py, px + wp + 48 + wr, py + ph))
    # schedule
    fs = font(30)
    s = "NEW EPISODES  \u2022  MON  \u2022  WED  \u2022  FRI"
    sb = d.textbbox((0, 0), s, font=fs)
    sy = py + ph + 28 - sb[1]
    d.text(((W - text_w(d, s, fs)) / 2, sy), s, font=fs, fill=GREY)
    boxes.append(((W - text_w(d, s, fs)) / 2, sy + sb[1], (W + text_w(d, s, fs)) / 2, sy + sb[3]))
    for x0, y0, x1, y1 in boxes:                     # everything must sit inside the safe area, with a 20 px margin
        assert x0 >= sx0 + 20 and x1 <= sx0 + SW - 20 and y0 >= sy0 + 20 and y1 <= sy0 + SH - 20, (x0, y0, x1, y1)
    im.save(HERE / "banner.jpg", quality=95)
    # previews: phone (safe area only) and desktop (full width, safe height)
    im.crop((sx0, sy0, sx0 + SW, sy0 + SH)).save(HERE / "preview_banner_phone.jpg", quality=90)
    im.crop((0, sy0, W, sy0 + SH)).save(HERE / "preview_banner_desktop.jpg", quality=90)
    return im


def logo():
    S = 800
    im = plain_bg(S, S)
    d = ImageDraw.Draw(im)
    m = 190                                         # corners sit well inside the circle crop
    corners(d, m, m, S - m, S - m, 92, 26, WHITE)
    f = font(420)
    bb = d.textbbox((0, 0), "?", font=f)
    d.text(((S - (bb[2] - bb[0])) / 2 - bb[0], (S - (bb[3] - bb[1])) / 2 - bb[1]), "?", font=f, fill=YEL)
    im.save(HERE / "logo.png")
    # preview: circle crops at YouTube sizes
    prev = Image.new("RGB", (800 + 200 + 98 + 60, 820), (15, 15, 15))
    for size, x in ((800, 10), (200, 830), (98, 1050)):
        c = im.resize((size, size), Image.LANCZOS)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
        prev.paste(c, (x, 10), mask)
    prev.save(HERE / "preview_logo.jpg", quality=92)


if __name__ == "__main__":
    banner()
    logo()
    print("wrote", ", ".join(p.name for p in sorted(HERE.glob("*.jpg")) + sorted(HERE.glob("*.png"))))
