"""Long-form compilation: 10 finished "What if?" Shorts in one 16:9 video (1920x1080, 30 fps).
Each vertical Short sits in the centre over a blurred, darkened copy of itself. Side panels:
left = the number and the question, right = "UP NEXT". Joins are 0.5 s crossfades (no hard cuts).
python3 build/make_long.py  ->  ../what-if-long-1.mp4 + ../chapters.txt
"""
import json, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
H = Path(__file__).resolve().parent; V = H.parents[1]; W_ = H / "_work"; W_.mkdir(exist_ok=True)
BLK = str(V / "earth-stops-spinning" / "build" / "fonts" / "Inter-Black.otf")
EPS = [  # strongest hooks first (stayed-to-watch from Studio, 15 Dec 2026)
    ("men-disappear", "Every Man Disappeared"),
    ("hole-through-earth", "You Fell Through the Earth"),
    ("women-disappear", "Every Woman Disappeared"),
    ("moon-no-suit", "No Spacesuit on the Moon"),
    ("earth-stops-spinning", "Earth Stopped Spinning"),
    ("bees-disappear", "Every Bee Disappeared"),
    ("lightning-charger", "Phone Charged by Lightning"),
    ("black-hole-jump", "Jumping Into a Black Hole"),
    ("balloon-house", "Balloons Lifted Your House"),
    ("ant-taxi", "Ants Carried You to Work"),
]
X = 0.5   # crossfade seconds
YEL, WHITE, GREY = (255, 214, 0), (255, 255, 255), (200, 200, 200)
def f(px): return ImageFont.truetype(BLK, px)
def wrap(d, text, font, width):
    lines, cur = [], ""
    for w in text.upper().split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
def shadow_text(d, xy, s, font, fill, anchor="la"):
    x, y = xy
    for dx, dy in ((4, 4), (3, 3)): d.text((x + dx, y + dy), s, font=font, fill=(0, 0, 0, 200), anchor=anchor)
    d.text(xy, s, font=font, fill=fill, anchor=anchor, stroke_width=3, stroke_fill=(0, 0, 0, 255))
def panel(i):
    im = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    lx, pw = 70, 500  # left panel x and width (the Short fills x 656..1264)
    shadow_text(d, (lx, 250), f"#{i + 1}", f(170), YEL)
    shadow_text(d, (lx, 470), "WHAT IF…", f(46), GREY)
    y = 535
    for ln in wrap(d, EPS[i][1], f(62), pw):
        shadow_text(d, (lx, y), ln, f(62), WHITE); y += 74
    rx = 1350
    if i + 1 < len(EPS):
        shadow_text(d, (rx, 420), "UP NEXT", f(40), YEL)
        y = 480
        for ln in wrap(d, EPS[i + 1][1], f(48), 500):
            shadow_text(d, (rx, y), ln, f(48), WHITE); y += 58
    else:
        shadow_text(d, (rx, 420), "WHICH ONE", f(48), YEL)
        shadow_text(d, (rx, 480), "WAS THE CRAZIEST?", f(40), WHITE)
        shadow_text(d, (rx, 540), "TELL ME 👇".replace("👇", ""), f(48), WHITE)
    # progress dots along the bottom of the right panel
    for k in range(len(EPS)):
        cx = rx + 10 + k * 46
        d.ellipse((cx - 13, 900 - 13, cx + 13, 900 + 13), fill=YEL if k <= i else (255, 255, 255, 90))
    p = W_ / f"panel{i:02d}.png"; im.save(p); return p
def run(cmd): subprocess.run(cmd, check=True)
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))
segs = []
for i, (slug, _) in enumerate(EPS):
    src = V / slug / f"{slug}.mp4"; out = W_ / f"seg{i:02d}.mp4"
    if not out.exists():
        fc = ("[0:v]split[a][b];[a]scale=1920:-2,crop=1920:1080,gblur=sigma=40,eq=brightness=-0.18:saturation=1.1[bg];"
              "[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0[v1];[v1][1:v]overlay=0:0,fps=30,format=yuv420p[v]")
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-i", str(panel(i)), "-filter_complex", fc,
             "-map", "[v]", "-map", "0:a", "-c:v", "libx264", "-crf", "19", "-preset", "medium",
             "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(out)])
    segs.append(out); print("segment", i + 1, slug, round(dur(out), 2), flush=True)
# chain the crossfades
D = [dur(s) for s in segs]; inputs = sum((["-i", str(s)] for s in segs), [])
vf, af, off, starts = [], [], 0.0, [0.0]
lv, la = "[0:v]", "[0:a]"
for k in range(1, len(segs)):
    off += D[k - 1] - X; starts.append(off)
    vf.append(f"{lv}[{k}:v]xfade=transition=fade:duration={X}:offset={off:.3f}[v{k}]"); lv = f"[v{k}]"
    af.append(f"{la}[{k}:a]acrossfade=d={X}[a{k}]"); la = f"[a{k}]"
out = V / "what-if-long-1" / "what-if-long-1.mp4"
run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(vf + af),
     "-map", lv, "-map", la, "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", str(out)])
ch = []
for k, (s, (_, t)) in enumerate(zip(starts, EPS)):
    s = int(s); ch.append(f"{s // 60}:{s % 60:02d} What if… {t}?" if k else f"0:00 What if… {t}?")
(V / "what-if-long-1" / "chapters.txt").write_text("\n".join(ch) + "\n")
print("\n".join(ch)); print("total", round(dur(out), 2), "s,", round(out.stat().st_size / 1e6, 1), "MB")
