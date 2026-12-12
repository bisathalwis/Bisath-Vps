# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.1, 'FRAME 1 (already doing it)', 'You at the CLONE-O-MATIC console, cheek swab over the funnel. Title on frame 1. Corner tag: "CARTOON LAB. REAL CLONE FACTS."'),
(1.0, '"I\'m cloning myself..."', 'The swab drops into the funnel and lands: the pod lights up.'),
(3.6, '"Genius."', 'Snap zoom onto your smug face.'),
(4.6, '"Two of me."', 'Whip: a see-through second you fades in beside you.'),
(5.7, '"Half the work."', 'Whip: the homework tower splits neatly in half.'),
(6.7, '"Simple maths."', 'Whip: you, smug. Chip: "2 × ME = ½ WORK".'),
(8.2, '"Sheep did it in 1996."', 'Whip to a farm: a fluffy sheep with a "1996" ear tag. Tag: "1996: A CLONED SHEEP, FROM AN ADULT CELL".'),
(9.0, '"Easy."', 'The sheep does a happy hop.'),
(9.8, '"Pod\'s ready."', 'Whip: the console. The CLONE PROGRESS bar fills...'),
(10.5, '"Ding!"', '...Ding! The light goes green. Stamp: "+9 MONTHS".'),
(12.3, '"My clone is..."', 'Whip to the pod. Slow-mo: the glass door slides up, a little steam.'),
(13.5, '"...a baby."', 'Baby you: tiny beard, tiny glasses, tiny black polo, nappy. It waves.'),
(14.0, '(THE reaction)', 'Whip to you: jaw drop, hands to your head. Your one big reaction.'),
(15.9, '"Clones start as embryos."', 'Whip inside: one cell divides 1 → 2 → 4 → 8. Tag: "A CLONE STARTS AS AN EMBRYO".'),
(17.8, '"Nine months, then a baby."', 'The bubble pops: baby you floats there.'),
(19.6, '"...always younger than me."', 'Whip: the height chart, you and baby you. Age bars: ME / BABY ME, "AGE GAP: FOREVER".'),
(22.0, '"I\'ll just teach it my maths."', 'Whip: the desk. Baby you stands on the desk by the maths book; you point at it.'),
(24.6, '"Nope. Memories aren\'t in DNA."', 'Whip inside: the DNA helix and a MEMORIES box. The lid flips open: "EMPTY". Tag: "DNA ≠ MEMORIES".'),
(27.2, '"And baby me eats the homework."', 'Whip: baby you chews a homework page.'),
(29.0, '"...Genius."', 'You, deadpan, chin up: "...Genius."'),
(31.5, '"Twist: a clone doesn\'t even look exactly like you."', 'White flash: a garden, two cats side by side.'),
(34.2, '"...had a different coat."', 'Signs pop: "ORIGINAL / CALICO" and "CLONE / NOT CALICO". The clone cat looks smug. Tag: "2001: THE FIRST CLONED CAT".'),
(36.2, '"Even its fingerprints..."', 'Whip: the FINGERPRINT SCAN monitor, ME ≠ BABY ME, "NO MATCH". Tag: "LIKE IDENTICAL TWINS: SIMILAR, NOT IDENTICAL".'),
(38.7, '"It\'s a twin, born late."', 'Whip: you and baby you side by side in matching glasses, both shrugging. Chip: "TWIN (DELAYED)".'),
(41.3, '"Still genius. So, round two..." LOOP', 'Whip back to the console with a fresh swab. Comment prompt; whip to frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1260)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF I CLONED MYSELF TO DO MY HOMEWORK?  Stage 3 storyboard: 3D cartoon world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
