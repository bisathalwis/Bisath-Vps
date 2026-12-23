# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1: already laughing', 'You are on the workshop rug. Foam hands at your ribs.'),
(0.95, 'A fourth hand dives in', '"By my own hand."'),
(1.7, 'The yellow hand rises', 'Right in front of the lens.'),
(2.5, 'It waves at us', 'Who owns these hands? Not told yet.'),
(4.3, 'Whip: you, hands up', '"Which should be impossible."'),
(5.4, 'You point at us', '"Try it."'),
(6.4, 'Down to your palm', 'It fills the frame.'),
(7.2, 'A finger draws a circle', 'The viewer does it too.'),
(8.9, 'Bored face', 'Tag: TICKLE: ALMOST 0.'),
(10.3, 'You hold up the palm', '"Same skin."'),
(11.2, 'You wiggle the fingers', '"Same fingers."'),
(13.0, 'You tap your head', '"So who turned it down?"'),
(13.55, 'Dive past your ear', 'White flash.'),
(14.4, 'Inside: a tiny office', 'Pink walls, a round door, a TICKLE dial.'),
(15.3, 'The guard is asleep', 'He has one job.'),
(16.5, 'The bell', 'He jerks awake.'),
(17.7, 'The memo', 'OUR HAND. MOVING NOW.'),
(19.2, 'He waves it off', '"Relax. It is only us."'),
(20.0, 'A huge yawn', 'He reaches for the knob.'),
(21.2, 'He turns it down', 'The needle drops to LOW.'),
(22.6, 'Whip: the lab, 1999', 'Tag: REAL EXPERIMENT.'),
(24.3, 'Foam on your palm', '"You move one hand."'),
(25.3, 'You push the handle', '"It strokes the other."'),
(27.7, 'Whip: the guard', 'Copy it instantly? He sips his tea.'),
(28.6, 'A tiny shrug', '"Boring."'),
(29.9, 'Whip: slow motion', 'Tag: DELAY 0.2 s.'),
(30.7, 'The foam moves late', 'The handle has already gone.'),
(32.7, 'White flash: a second memo', 'TOUCH. 0.2 s LATE.'),
(33.85, 'He spits out his tea', '"The memo does not match."'),
(34.6, 'The needle slams to HIGH', '"And it tickles more."'),
(36.3, 'Dark dip: two eyes', '"So I built my own."'),
(37.0, 'The lamp clunks on', 'It is right behind you.'),
(38.3, 'Eight hands, waving', 'Tag: NOT SCIENCE. JUST ME.'),
(39.2, 'You pat it all over', 'Looking for the switch.'),
(40.1, 'All the hands turn to you', '"It does not have an off switch."'),
(41.2, 'Whip: you scoot back', 'Foam fingers creep along the rug.'),
(42.7, 'You point at us', '"Where are YOU ticklish?"'),
(43.55, 'Got your foot', 'You fall back laughing.'),
(44.7, 'LOOP', 'The last frame is frame 1.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 206, 8
fr_of = lambda t: min(round(t * 30), 1341)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "I GOT TICKLED BY MY OWN HAND  Stage 3 storyboard: stills from the real render, no hard cuts (whips, white flashes and dark dips only)", font=fh, fill='#f2c94c')
def wrap(text, font, w):
    out, line = [], ''
    for word in text.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=font) <= w: line = t
        else: out.append(line); line = word
    out.append(line); return out
for i, (t, title, desc) in enumerate(beats):
    f = fr_of(t); r, c = divmod(i, cols); x = 12 + c * (cw + 12); y = 102 + r * (ch + cap + 12)
    W.paste(Image.open(f'{D}/f{f:04d}.jpg').resize((cw, ch), Image.LANCZOS), (x, y))
    d.rectangle([x, y, x + 96, y + 36], fill='#000'); d.text((x + 8, y + 3), f'{t:04.1f}s', font=fb, fill='#fff')
    tl = wrap(f'{i + 1}. ' + title, ft, cw - 10)[:2]
    for k, l in enumerate(tl): d.text((x + 6, y + ch + 8 + k * 27), l, font=ft, fill='#f2c94c')
    for k, l in enumerate(wrap(desc, fr, cw - 10)[:5]): d.text((x + 6, y + ch + 14 + 27 * len(tl) + k * 26), l, font=fr, fill='#e8e8e8')
W.save(HERE.parent / 'storyboard.jpg', quality=86)
