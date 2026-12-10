# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.1, 'FRAME 1 (already doing it)', 'You at an open fridge packed with plain red "COLA" cans, one in your hand. Title on frame 1. Corner tag: "CARTOON KITCHEN. REAL BODY FACTS."'),
(1.0, '"...drinking cola..."', 'Slow-mo: the can cracks open and fizz sprays up.'),
(3.4, '"Genius."', 'Snap zoom onto your smug face.'),
(6.4, '"Look: energy!"', 'Pull back: you flex, and a battery fills on your chest.'),
(9.0, '"...thirty-five grams of sugar."', 'Whip to the counter: 9 sugar cubes stack up next to a can. Green tag: "≈ 35 g SUGAR PER CAN".'),
(11.8, '"...a whole day\'s ideal limit."', 'A day meter shoots past the line. Red tag: "WHO IDEAL LIMIT: ≈ 25 g A DAY".'),
(14.5, '"Cola is acidic."', 'Whip to a giant pH scale: the can drops onto pH 2.5. Tag: "COLA: pH ≈ 2.5".'),
(15.8, '"Like lemon juice."', 'A lemon drops right next to it.'),
(18.0, '"...twenty-minute acid attack."', 'Whip to a giant tooth: acid bubbles fizz on it; a 20-minute timer. Tag: "ABOUT 20–30 MIN AFTER EVERY SIP".'),
(21.0, '"My teeth: sad."', 'The tooth gets a sad little face.'),
(23.9, '"Zero protein. Zero vitamins."', 'Whip to a giant nutrition label: red rings stamp PROTEIN 0 and VITAMINS 0.'),
(25.5, '"...eating my muscles."', 'Whip back to you in x-ray blue, flexing. Tag: "NO PROTEIN → BODY BREAKS DOWN MUSCLE". A muscle bar.'),
(26.9, '"...muscles."', 'The flex goes floppy; the muscle bar drops into the red.'),
(28.0, '"Week four:"', 'Whip: a "COLA ONLY" calendar flips to WEEK 4, over an old sailing ship.'),
(29.9, '"Hello, pirate disease."', 'You on deck in a pirate hat, waving. Tag: "SCURVY: NO VITAMIN C".'),
(31.9, '"My gums bleed."', 'THE reaction: snap to your face, mouth wide; pink cartoon marks at your gums (no gore).'),
(33.0, '"Genius."', 'Fist up, proud anyway.'),
(35.0, '"Twist: diet cola..."', 'White flash: back to the pH scale. A silver "DIET COLA" can drops in.'),
(37.0, '"No sugar, but still acidic."', 'It lands right beside the regular can. Tag: "DIET COLA: pH ≈ 3, STILL ERODES ENAMEL".'),
(39.2, '"Teeth don\'t melt overnight."', 'Whip to a night table: a tooth in a glass of cola. Tag: "✘ TOOTH MELTS OVERNIGHT".'),
(40.0, '(the clock spins)', 'Tilt up: the wall clock spins through the night; the window turns to morning.'),
(40.8, '"That\'s a myth."', 'Morning: the tooth is still there. Sub-line: "DAMAGE IS SLOW, FROM SIPPING ALL DAY".'),
(42.0, '"Still genius."', 'Whip back to you at the fridge. Smug. Comment prompt: "WHAT SHOULD I EAT ONLY FOR A MONTH?"'),
(43.2, '"So tomorrow..." LOOP', 'Push out; whip to frame 1, and "I\'m only drinking cola for a month" starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1311)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF I ONLY DRANK COLA FOR A MONTH?  Stage 3 storyboard: 3D cartoon world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
