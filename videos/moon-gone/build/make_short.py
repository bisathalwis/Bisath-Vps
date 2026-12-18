"""Cut the vertical Short from the finished Moon video (no re-render, voice untouched).

The opening 46 s: the hook, the three teasers, the remote, +1.3 seconds and moonlight's 1.3 s trip,
ending on "Then... lights out." with a dip to black (cut just before the next white flash). Every join inside is the
long video's own flash or whip.

Layout (1080x1920): a crop of the 16:9 frame chosen per shot (the host stands far left in the first
shot; the light-trip diagram needs Earth and Moon both in), scaled to 1080 wide and centred, with the same
frame blurred and darkened behind it. The top 135 px are trimmed so the long video's
chapter badges never show half-cut. Captions are the long video's burned-in ones. A red
"FULL VIDEO ON THE CHANNEL" tag fades in for the last 30 s. No title text on frame 1.
Loudness -16 LUFS, true peak <= -2 dBTP, measured on the MP4.
    python3 make_short.py   -> ../shorts/short-moon-gone.mp4
"""
import json, re, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

H = Path(__file__).resolve().parent
OUT = H.parent / "shorts"; OUT.mkdir(exist_ok=True)
E = json.loads((H / "events.json").read_text())["vo"]
L = json.loads((H / "audio" / "vo" / "lines.json").read_text())
FR = H / "_work" / "full"
MIX = H / "_work" / "mix_ln.wav"
FONT = ImageFont.truetype(str(H.parent.parent / "everyone-gone" / "build" / "fonts" / "Inter-Black.otf"), 44)
out = OUT / "short-moon-gone.mp4"

t0, t1 = 0.0, 46.0                       # the next shot's white flash starts on frame 1380
vo_end = E["n10"] + L["n10"]["duration"]  # "...Then... lights out." ends here
# (start s, crop x, crop width): the crop is scaled to 1080 wide
CROPS = [(0.0, 230, 1080), (5.37, 420, 1080), (34.29, 160, 1600), (44.49, 420, 1080)]
TAG_T = t1 - 30.0   # house rule: the tag shows for the last 30 s
TOP = 135
BLACK_T = 45.55


def crop_at(t):
    c = CROPS[0]
    for x in CROPS:
        if t >= x[0]: c = x
    return c[1], c[2]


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
    fg = src.crop((x, TOP, x + w, 1080))   # the top strip holds the long video's chapter badge, which a crop would cut in half
    if w != 1080: fg = fg.resize((1080, round(1080 * (1080 - TOP) / w)), Image.LANCZOS)
    bg.paste(fg, (0, 960 - fg.height // 2))
    if t >= TAG_T:
        a = min(1.0, (t - TAG_T) / 0.4)
        tg = TAG.copy(); tg.putalpha(tg.getchannel("A").point(lambda v: int(v * a)))
        bg.paste(tg, ((1080 - tg.width) // 2, 1590), tg)
    if t >= BLACK_T:   # "lights out": an eased dip to black, which also hands over to the dark first frame of the loop
        k = min(1.0, (t - BLACK_T) / (t1 - 1 / 30 - BLACK_T)); k = k * k * (3 - 2 * k)
        bg = bg.point(lambda v: int(v * (1 - k)))
    return bg


def meter(mp4):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])


n = int(round((t1 - t0) * 30)); dur = n / 30
raw = OUT / "_moon_short_video.mp4"
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920",
                      "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", str(raw)],
                     stdin=subprocess.PIPE)
for i in range(int(t0 * 30), int(t0 * 30) + n):
    p.stdin.write(frame(i).tobytes())
p.stdin.close(); p.wait()


def enc(gain):
    fo = max(0.06, dur - vo_end - 0.01)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(raw), "-ss", f"{t0:.3f}", "-t", f"{dur:.3f}", "-i", str(MIX),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", f"volume={gain:.2f}dB,afade=t=in:d=0.1,afade=t=out:st={dur - fo:.3f}:d={fo:.3f}",
                    "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", str(out)], check=True)


g = 0.0
enc(g); li, pk = meter(out)
if abs(li + 16) > 0.4 or pk > -2:
    g += min(-16 - li, -2.3 - pk); enc(g); li, pk = meter(out)
raw.unlink()
print(f"{out.name}: {dur:.2f} s, {li} LUFS, true peak {pk} dBTP, {out.stat().st_size / 1e6:.1f} MB")
