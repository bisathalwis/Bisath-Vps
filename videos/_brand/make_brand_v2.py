"""Brand kit v2: the host and the red button on yellow. The old plain set (make_brand.py, banner.jpg, logo.png) is untouched.

    node videos/_brand/scene/shoot.cjs videos/_brand/scene/shots.json videos/_brand/scene/out   # the 3D stills
    python3 videos/_brand/make_brand_v2.py                                                     # -> videos/_brand/v2/

avatar.png 800x800 (YouTube, Instagram)   banner_<name>.jpg 2560x1440, everything inside the 1546x423 safe area   preview.jpg
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

H = Path(__file__).parent
OUT = H / "v2"
OUT.mkdir(exist_ok=True)
BLK = str(H.parent / "earth-stops-spinning" / "build" / "fonts" / "Inter-Black.otf")
YEL, NAVY, RED, WHITE = (255, 212, 59), (18, 20, 43), (255, 59, 78), (255, 255, 255)
F = lambda px: ImageFont.truetype(BLK, px)  # noqa: E731


def stripes(d, x0, y0, x1, y1, w=46):
    d.rectangle([x0, y0, x1, y1], fill=YEL)
    h = y1 - y0
    for x in range(int(x0) - h, int(x1) + w, w * 2):
        d.polygon([(x, y1), (x + w, y1), (x + w + h, y0), (x + h, y0)], fill=NAVY)


def avatar():
    a = Image.open(H / "scene/out/avatar.png").convert("RGBA")
    im = Image.new("RGBA", a.size, YEL + (255,))
    im.alpha_composite(a)
    im = im.convert("RGB").resize((800, 800), Image.LANCZOS)
    im.save(OUT / "avatar.png")
    return im


def banner(words, line, slug):
    W, HH, SW, SH = 2560, 1440, 1546, 423
    x0, y0 = (W - SW) // 2, (HH - SH) // 2
    im = Image.new("RGBA", (W, HH), YEL + (255,))
    host = Image.open(H / "scene/out/banner.png").convert("RGBA")
    k = 0.5
    host = host.resize((int(host.width * k), int(host.height * k)), Image.LANCZOS)
    counter = y0 + SH - 26                                             # the counter the button stands on, full width on TV
    im.alpha_composite(host, (x0 + SW - host.width + 60, counter - host.height + 96))
    d = ImageDraw.Draw(im)
    d.rectangle([0, counter, W, HH], fill=NAVY)
    stripes(d, 0, counter, W, counter + 84)
    size = 138
    while max(d.textlength(w, font=F(size)) for w, _ in words) > 880:
        size -= 2
    f, y = F(size), y0 + 26
    for w, col in words:
        d.text((x0 + 40, y), w, font=f, fill=col)
        y += int(size * 0.98)
    d.text((x0 + 44, y + 18), line, font=F(36), fill=NAVY)
    assert y + 18 + 44 < counter, "text runs into the counter"
    im = im.convert("RGB")
    im.save(OUT / f"banner_{slug}.jpg", quality=94)
    return im, im.crop((x0, y0, x0 + SW, y0 + SH))


if __name__ == "__main__":
    av = avatar()
    line = "One button. One thing gone. Would you press it?"
    _, p1 = banner([("CURIOUS", NAVY), ("FRAME", RED)], line, "curious-frame")
    full, p2 = banner([("ONE BIG", NAVY), ("BUTTON", RED)], line, "one-big-button")
    sheet = Image.new("RGB", (1546, 423 * 2 + 30 + 250), (15, 15, 15))
    sheet.paste(p1, (0, 0))
    sheet.paste(p2, (0, 438))
    x = 20
    for s in (200, 98, 48):
        m = Image.new("L", (s * 4, s * 4), 0)
        ImageDraw.Draw(m).ellipse([0, 0, s * 4 - 1, s * 4 - 1], fill=255)
        sheet.paste(av.resize((s, s), Image.LANCZOS), (x, 888), m.resize((s, s), Image.LANCZOS))
        x += s + 30
    old = Image.open(H / "logo.png").convert("RGB")
    for s in (200, 98, 48):
        m = Image.new("L", (s * 4, s * 4), 0)
        ImageDraw.Draw(m).ellipse([0, 0, s * 4 - 1, s * 4 - 1], fill=255)
        sheet.paste(old.resize((s, s), Image.LANCZOS), (x + 300, 888), m.resize((s, s), Image.LANCZOS))
        x += s + 30
    sheet.save(OUT / "preview.jpg", quality=92)
