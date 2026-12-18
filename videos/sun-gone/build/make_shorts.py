"""Cut the 4 vertical Shorts from the finished Sun video (no re-render, voice untouched).

Each Short is one continuous stretch of the long video, starting and ending on a shot edge, so every join
inside it is the long video's own flash or whip. Cuts follow the script's scissors marks:
  1 short1-nobody-noticed : 0:00.0-0:59.0  hook, teasers, remote, the 8-minute light trip, the sky goes black
  2 short2-ghost-planets  : 1:56.3-2:41.8  moonlight, Jupiter and Saturn still shining, solar 0 W, GPS, ISS
  3 short3-snows-air      : 5:59.4-6:49.0  air falls as snow, silence, rogue planet, 42,000 years, star goes out
  4 short4-who-survives   : 5:12.5-5:54.7  -73 C, Earth's heat, Iceland, shelters, ocean lid, deep-sea vents

Layout (1080x1920): a crop of the 16:9 frame chosen per shot (1080 wide, or wider for the diagrams), scaled
to 1080 wide and centred over the same frame blurred and darkened. The top 135 px are trimmed so the long
video's chapter badge never shows half-cut. Captions are the long video's burned-in ones. No title text on
frame 1. A red "FULL VIDEO ON THE CHANNEL" tag fades in for the last 30 s (house rule 12). The last 0.4 s
dips to black so the loop restarts cleanly. Loudness -16 LUFS, true peak <= -2 dBTP, measured on the MP4.
    python3 make_shorts.py 1   -> ../shorts/short1-nobody-noticed.mp4   (1-4)
"""
import re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

H = Path(__file__).resolve().parent
OUT = H.parent / "shorts"; OUT.mkdir(exist_ok=True)
FR = H / "_work" / "full"
MIX = H / "_work" / "mix_ln.wav"
FONT = ImageFont.truetype(str(H.parent.parent / "everyone-gone" / "build" / "fonts" / "Inter-Black.otf"), 44)
TOP = 135
C, WIDE = (420, 1080), (160, 1600)
# name, t0, t1, [(from s, crop)]
SHORTS = {
    1: ("short1-nobody-noticed", 0.0, 59.0,
        [(0, C), (3.13, WIDE), (5.86, C), (29.93, WIDE), (34.72, C), (42.17, WIDE), (50.22, C)]),
    2: ("short2-ghost-planets", 116.25, 161.8,
        [(0, C), (127.29, WIDE), (137.51, C)]),
    3: ("short3-snows-air", 359.4, 409.0,
        [(0, C), (371.54, WIDE), (377.1, C), (381.12, WIDE), (388.57, C), (391.09, WIDE)]),
    4: ("short4-who-survives", 312.5, 354.7,
        [(0, C), (324.37, (310, 1300)), (330.96, WIDE)]),
}
name, t0, t1, CROPS = SHORTS[int(sys.argv[1])]
out = OUT / f"{name}.mp4"
TAG_T = t1 - 30.0
DIP = 0.4


def crop_at(t):
    c = CROPS[0][1]
    for s, cc in CROPS:
        if t >= s: c = cc
    return c


def tag_layer():
    txt = "FULL VIDEO ON THE CHANNEL"
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    l, t, r, b = d.textbbox((0, 0), txt, font=FONT)
    w, h = r - l + 52, b - t + 36
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
    dd.rounded_rectangle([0, 0, w - 1, h - 1], radius=14, fill=(229, 57, 53, 245))
    dd.text((26 - l, 18 - t), txt, font=FONT, fill="white")
    return im


TAG = tag_layer()


def frame(i):
    t = i / 30
    src = Image.open(FR / f"f{i:04d}.jpg").convert("RGB")
    bg = src.resize((640, 360)).crop((160, 0, 480, 360)).resize((108, 192)).filter(ImageFilter.GaussianBlur(4))
    bg = bg.resize((1080, 1920), Image.BILINEAR).point(lambda v: int(v * 0.62))
    x, w = crop_at(t)
    fg = src.crop((x, TOP, x + w, 1080))
    if w != 1080: fg = fg.resize((1080, round(1080 * (1080 - TOP) / w)), Image.LANCZOS)
    bg.paste(fg, (0, 960 - fg.height // 2))
    if t >= TAG_T:
        a = min(1.0, (t - TAG_T) / 0.4)
        tg = TAG.copy(); tg.putalpha(tg.getchannel("A").point(lambda v: int(v * a)))
        bg.paste(tg, ((1080 - tg.width) // 2, 1590), tg)
    if t >= t1 - DIP:
        k = min(1.0, (t - (t1 - DIP)) / (DIP - 1 / 30)); k = k * k * (3 - 2 * k)
        bg = bg.point(lambda v: int(v * (1 - k)))
    return bg


def meter(mp4):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])


f0 = int(round(t0 * 30)); n = int(round((t1 - t0) * 30)); dur = n / 30
raw = OUT / f"_{name}_video.mp4"
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920",
                      "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", str(raw)],
                     stdin=subprocess.PIPE)
for i in range(f0, f0 + n):
    p.stdin.write(frame(i).tobytes())
p.stdin.close(); p.wait()


def enc(gain):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(raw), "-ss", f"{f0 / 30:.3f}", "-t", f"{dur:.3f}", "-i", str(MIX),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", f"volume={gain:.2f}dB,afade=t=in:d=0.02,afade=t=out:st={dur - 0.45:.3f}:d=0.45",
                    "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", str(out)], check=True)


g = 0.0
enc(g); li, pk = meter(out)
if abs(li + 16) > 0.4 or pk > -2:
    g += min(-16 - li, -2.3 - pk); enc(g); li, pk = meter(out)
raw.unlink()
print(f"{out.name}: {dur:.2f} s, {li} LUFS, true peak {pk} dBTP, {out.stat().st_size / 1e6:.1f} MB")
