# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1: she takes the fish', 'Kelly lunges up. You look worried about your hand.'),
(1.2, '"...is robbing me"', 'You look at us. She keeps chewing.'),
(3.1, '"The deal was simple"', 'The sign says it: 1 TRASH = 1 FISH.'),
(4.9, 'Fish toss', 'You throw. She catches.'),
(6.1, 'Paper number one', 'She brings a page. You take it.'),
(6.95, 'Fish', 'Paid.'),
(7.9, 'Paper number two', 'Whip. Same trick again.'),
(8.6, 'Fish', 'Paid again. The bucket is emptier.'),
(10.4, 'A clean deck', '"But nobody dropped any paper today."'),
(12.6, '"So where is she getting it?"', 'Your empty hands: no trash anywhere.'),
(12.98, 'She winks', 'At us, not at you.'),
(13.8, 'We dive after her', 'White flash through the water.'),
(15.0, 'Under water', 'Down to the rock.'),
(16.1, 'The secret pile', 'Paper stuck under a rock.'),
(17.6, 'She picks one', 'Slowly. She is careful.'),
(18.9, 'She tears off a tiny piece', 'One page = many fish.'),
(20.3, 'Small piece', 'You look at the tiny scrap.'),
(21.4, 'Same fish', 'Paid in full.'),
(22.6, '"True story"', 'You, to us.'),
(23.8, 'KELLY', 'Tag: GULFPORT, MISSISSIPPI.'),
(24.8, '"I am just playing her trainer"', 'You tap the badge: A TRAINER* (not really).'),
(26.8, 'AUGUST 2005', 'Dark dip. The pool, empty. No jokes here.'),
(28.0, 'Hurricane Katrina', 'Rain, waves, wind.'),
(29.6, 'The pool goes', 'The fence flies, the sea comes in.'),
(31.4, 'Eight dolphins', 'Seen from above, in open sea.'),
(32.8, 'Washed out to sea', 'We rise. They get smaller.'),
(34.2, '12 DAYS LATER', 'A small boat, a trainer from behind.'),
(35.9, 'The whistle', 'One long note over the water.'),
(37.6, 'Fins', 'Far away, then closer.'),
(39.0, 'All eight came back', 'Tag: 8 OF 8.'),
(40.9, '"So did she miss him?"', 'Kelly by the edge, all smiles.'),
(42.4, '"Or the fish?"', 'The bucket. (The comment question.)'),
(44.0, '"Aww"', 'She brings you a present.'),
(45.4, 'You take it', 'Touched.'),
(46.8, '"Wait."', 'You start to read.'),
(47.6, 'MY SCRIPT', 'It is this video.'),
(49.05, 'LOOP', 'She already wants her fish: frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1473)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "THIS DOLPHIN IS ROBBING ME  Stage 3 storyboard: stills from the real render, no hard cuts (whips, white flashes and dark dips only)", font=fh, fill='#f2c94c')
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
