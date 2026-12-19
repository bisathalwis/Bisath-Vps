# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.13, 'FRAME 1 (no title): the slipper', 'Slow motion: a flip-flop tumbles at the lens; you duck, the F F F sheet over your head.'),
(1.6, '"...failed my Advanced Level exam."', 'It grows in the frame, accelerating at us.'),
(2.4, 'It whooshes past the lens', 'You come up for air, nervous.'),
(3.4, '"And Amma just found out."', 'Push past you to Amma in the doorway, the other slipper raised.'),
(4.5, 'She aims', 'Close on Amma, annoyed.'),
(5.1, '"Her slipper..."', 'Wide: it flies out of the door, left, round the white pillar.'),
(5.75, '"...can turn corners."', 'It curves back in at your head.'),
(5.97, 'BONK', 'Spark, shake, a bump pops up. Amma looks smug.'),
(6.6, 'Whip: Thaththa', 'In his armchair on the veranda, hidden behind DAILY NEWS: TOP RESULTS.'),
(8.0, '"Thaththa says nothing."', 'Slow push in on the newspaper.'),
(9.4, '"He just folds the newspaper."', 'He folds it. Slowly.'),
(11.0, '"Slowly."', 'The paper drops: his face, deadpan, staring at us.'),
(11.95, 'Whip: you. "That\'s worse."', 'Close-up: you, the bump, worried.'),
(13.2, 'Whip: the boundary wall', 'Tag: 10 MINUTES LATER. You by the wall.'),
(14.5, '"...the aunty next door knows."', 'She pops up over the wall with binoculars.'),
(16.0, '"Before me."', 'You turn: shocked.'),
(17.0, '"Her son got three A\'s."', 'She holds up a framed A A A result, proud.'),
(18.6, 'Push in', 'Proud chin.'),
(19.6, '"He also got a car, apparently."', 'A silver car rolls into her drive, with a sparkle. Tag: + A CAR.'),
(20.4, 'Whip: the front door', 'A pillow flies out of the door.'),
(20.75, 'The bag', 'Then your school bag.'),
(21.1, '"Then I\'m banished."', 'Amma points at the kennel. Tag: BANISHED.'),
(22.4, 'Dark dip: night. "The dog house."', 'You sit in the kennel, with your pillow and bag.'),
(24.1, 'Whip: "The dog got my room."', 'Your bed: the dog asleep on your pillow.'),
(25.8, '"But here\'s the twist."', 'The dog opens one eye.'),
(26.55, 'White flash: the exam hall', 'You stand in the aisle of a giant hall: 792 desks.'),
(28.0, '"In the 2023 exam..."', 'Crane up over the rows; the counter climbs.'),
(30.2, '"...almost 270,000 sat it."', 'Counter: 269,613 SAT THE 2023 A/L.'),
(32.3, '"Around 96,000 didn\'t qualify..."', 'Red desks. Tag: ~96,000 DIDN\'T QUALIFY FOR UNIVERSITY.'),
(35.0, '"That\'s one in three."', 'Tag: ~1 IN 3.'),
(36.6, '"And even when you pass..."', 'The rest glow green.'),
(38.0, '"...one in four gets a seat."', 'Most green dims; the seats glow gold. Tag: ~1 IN 4.'),
(40.0, '"So most people don\'t get in..."', 'Crane back down to you.'),
(41.2, '"...anyway."', 'Shrug. Tag (the one like nudge): thumbs-up IF YOU\'D SIT IT AGAIN.'),
(43.4, '"Up to three times."', 'One finger up, excited. Tag: UP TO 3 TRIES.'),
(44.5, 'Dark dip: night, the kennel', 'Dinner slides in on a steel plate. You look smug.'),
(45.5, '"Amma heard that too."', 'Amma in the lit doorway, the other slipper raised.'),
(46.3, '"She still threw the other slipper."', 'It flies out, wide right, then curves into the kennel.'),
(46.8, 'BONK', 'Bump number two.'),
(47.6, '"What would your Amma do?"', 'You rub your head and look at us. Tag: TELL US (pointing down).'),
(48.9, 'White flash: LOOP', 'Back to frame 1: the slipper flying at the lens.'),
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
fr_of = lambda t: min(round(t * 30), 1483)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF I FAILED MY A/L EXAM?  Stage 3 storyboard: photo textures, captions on top, whips/flashes/dips (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
