# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1: a rope snaps', 'Five ropes, a man in an elevator, a shadow with an axe.'),
(1.1, 'You grab the rail', 'The lamp swings. The groceries jump.'),
(3.4, 'You point up', '"One just snapped." The counter says 4 LEFT.'),
(4.9, 'You straighten your shirt', '"Relax."'),
(5.7, 'One finger up', '"One rope could hold it all."'),
(6.95, 'A red axe slides in', 'Tag: MY ELEVATOR. OTHERS DIFFER.'),
(7.95, 'TWANG: two', 'An orange rolls out of the bag.'),
(8.8, 'TWANG: three', 'Every cut takes a voice out of the music.'),
(9.35, 'You catch a bit of rope', 'It fell past the open front.'),
(10.5, 'A clean, shiny cut', 'Tag: NOT WORN. CUT.'),
(12.1, 'Footsteps on the roof', 'Dust falls. Your eyes follow it.'),
(13.0, 'TWANG: four', '1 LEFT.'),
(14.4, 'Up the last rope', 'Past the floor numbers.'),
(15.4, 'The big wheel at the top', '"Now one rope is carrying me."'),
(16.4, 'You point down', '"So I drop?"'),
(18.0, 'Your finger turns up', 'Tag: IF THE BRAKE SLIPS.'),
(19.6, 'The iron weight comes down', 'It is heavier than you and the car.'),
(20.8, 'You are the light side', 'Green arrow up, red arrow down.'),
(22.35, 'The last rope', 'The shadow swings. The music stops dead.'),
(23.5, 'Silence', 'You stare at us.'),
(24.9, 'You float', '"Now I drop." So do the oranges.'),
(26.4, 'A wheel feels it', 'Its red arms fly outward.'),
(27.3, 'TOO FAST!', 'Click.'),
(28.5, 'Under the floor', 'Steel jaws, open.'),
(29.02, 'They bite the rail', 'Sparks.'),
(30.45, 'You land', 'Orange. Orange. Orange.'),
(31.6, 'This far', 'Tag: KNEE HIGH. SLOW ELEVATOR, OUR ESTIMATE.'),
(33.15, "Who's up there?", 'The hatch opens. Hello.'),
(34.4, '1854', 'Tag: REAL EVENT, MADE-UP MOUSTACHE.'),
(36.2, 'He ordered it', 'His helper lifts the axe.'),
(37.0, 'Chop', 'It falls a few inches. The hall gasps.'),
(37.8, 'He lifts his hat', '"With him on it."'),
(39.1, 'The roof', '"He was not trying to kill me."'),
(40.7, 'He was selling it', 'SAFETY BRAKE, $99, TESTED ON YOU.'),
(41.75, 'Five new ropes', 'With bows.'),
(42.4, 'You, to us', 'Stairs or elevator? (The comment question.)'),
(43.15, 'He winks', 'The axe goes up again.'),
(44.3, 'LOOP', 'The shadow swings: frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1334)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "SOMEONE IS CUTTING MY ELEVATOR ROPES  Stage 3 storyboard: stills from the real render, no hard cuts (whips, white flashes and dark dips only)", font=fh, fill='#f2c94c')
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
