# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already doing it)', 'Golden-hour orchard. Your finger hovers over a big red DELETE: BEES button, bees buzzing round you. Title on frame 1. Corner tag: "CARTOON BUTTON. REAL BEE FACTS."'),
(1.5, '"...every bee" (slow-mo press)', 'Slow motion: your finger presses the dome. Camera shake.'),
(2.0, '"...on Earth."', 'Still slow-mo: the bees pop one by one into sparkles.'),
(3.3, '"No more stings."', 'Back to full speed: the orchard is empty. You look smug.'),
(4.63, '"Genius."', 'Snap zoom onto your face.'),
(5.4, '"Bread? Fine."', 'Whip to a loaf on a fence post in a wheat field.'),
(6.5, '"Wheat, rice and corn..."', 'Rise over the wheat. Green tag: "WHEAT · RICE · CORN, NO BEES NEEDED (WIND / SELF-POLLINATED)".'),
(7.4, '"...don\'t need bees."', 'Pan to the row of corn, the field moving in the wind.'),
(8.4, '"Most of our food..."', 'Whip into a market barn: a giant brass balance, grain against fruit.'),
(9.3, '"...by weight: safe."', 'The grain pan slams down. Green tag: "≈ 60 % OF FOOD BY WEIGHT".'),
(10.0, '"Easy."', 'Snap in on the heavy grain pan.'),
(10.7, '"Problem one:"', 'Whip to a shelf of four crates: wheat, apples, blueberries, almonds.'),
(11.85, '"three in four..."', 'A bee badge pops on 3 of the 4 crates. Counter: "3 IN 4".'),
(13.0, '"...do better with pollinators."', 'Red tag: "87 OF 115 TOP FOOD CROPS DO BETTER WITH ANIMAL POLLINATORS · KLEIN 2007".'),
(15.2, '"Apples..."', 'Push in: the apple crate shrinks to a few apples.'),
(16.4, '"...blueberries, almonds..."', 'The blueberries and almonds shrink too.'),
(16.95, '"...crash."', 'Pull back: three near-empty crates. Red tag: "HARVESTS DROP 40–90 %".'),
(18.2, '"My breakfast is now..."', 'Whip down onto your breakfast: fruit bowl, jam, smoothie.'),
(18.9, '"...beige."', 'All the colour drains out. Everything is beige.'),
(19.6, '"Worth it."', 'You bite your plain toast...'),
(20.3, '"No more stings."', '...and punch the air.'),
(21.2, '"Problem two:"', 'Dark dip to an x-ray family tree. At the root: a hunting wasp.'),
(22.9, '"Bees evolved from..."', 'The tree grows. Wasp branches; one glowing gold branch.'),
(23.5, '"...hunting wasps."', 'The gold branch turns into a bee. Green tag: "BEES EVOLVED FROM HUNTING WASPS".'),
(25.8, '"Basically wasps that went vegetarian."', 'The bee gets a tiny salad. Tag: "WASPS THAT SWITCHED TO POLLEN".'),
(26.8, '"I deleted the vegetarians."', 'Whip back to you at the table, proud, toast in hand.'),
(28.6, '(a buzz)', 'A wasp flies in towards your toast.'),
(29.5, '"The wasps are still here."', 'THE reaction: it hovers at your toast, staring at you. Red tag: "WASPS: NOT DELETED".'),
(30.9, '"Good news:"', 'Whip to a cacao tree. Pods grow straight off the trunk.'),
(31.7, '"...chocolate\'s safe."', 'Push in to the tiny flowers on the bark.'),
(32.9, '"Tiny flies pollinate it."', 'Macro: a midge lands on a flower. Green tag: "CACAO: POLLINATED BY TINY MIDGES".'),
(34.2, '"Twist:"', 'White flash: one bee.'),
(36.0, '"...over 20,000 kinds of bee."', 'Pull back: hundreds of different bees. Tag: "20,000+ BEE SPECIES".'),
(38.3, '"Most live alone."', 'Whip to a bee hotel: one mason bee peeks out. Green tag: "90 %+ OF BEE SPECIES LIVE ALONE".'),
(39.6, '"Male bees can\'t even sting."', 'A male bee hovers in. X-ray circle: "NO STINGER". Tag: "MALE BEES: NO STINGER".'),
(40.9, '"Still genius."', 'Whip back to you at the button. Smug. Comment prompt: "WHAT SHOULD I DELETE NEXT?" (pointing down)'),
(42.1, '"So tomorrow..." LOOP', 'Your finger goes back over the button; whip to frame 1 and "I\'m deleting every bee on Earth" starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1284)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF EVERY BEE DISAPPEARED?  Stage 3 storyboard: realistic 3D world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
