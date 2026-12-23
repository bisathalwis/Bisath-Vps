# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1: SMACK', 'The slice hits the tiles, juice flying. You freeze.'),
(0.6, 'It flops flat', 'The puddle spreads as we rise to your face.'),
(1.6, 'You look left', 'Did anyone see?'),
(2.3, 'You look right', 'Nobody.'),
(2.95, 'Guilty face', 'The five-second rule. You are safe.'),
(3.55, 'Dive at the slice', 'The camera drops to the floor.'),
(4.5, 'White flash: germ size', 'The slice is a red cliff. Germs climb it on ropes.'),
(5.6, 'One looks back at us', 'They were already waiting.'),
(7.2, 'The stopwatch', 'It stops at 0.8 seconds.'),
(8.1, 'Tag: UNDER 1 SECOND', 'Source on screen: Rutgers study, 2016.'),
(9.0, 'The juice wave', 'Wet food moves the most. Germs surf on the seeds.'),
(10.6, 'The gummy sweet', 'Tag: WORST / BEST, of the four foods they tested.'),
(11.6, 'Gary turns round', 'Blue hoodie, bad moustache, suitcase.'),
(12.3, '"This is Gary."', 'He waves.'),
(13.35, 'Whip: you lift the slice', 'Gary is on board.'),
(13.9, 'Bite', 'He waves at us as he goes in.'),
(14.6, 'Dark dip: the mouth', 'Gary and his friends arrive.'),
(15.6, 'The spit falls', 'Friends pop like balloons.'),
(16.9, 'The umbrella', 'Gary is ready.'),
(17.5, 'The flood', 'It carries him down.'),
(18.2, 'Whip: the stomach', 'Down the slide into a pool of acid.'),
(19.5, 'Gary goes in', 'Suitcase and all.'),
(20.8, 'Only empty hoodies', 'Almost nobody gets out.'),
(22.4, 'Gary gets out', 'He pulls himself up on the edge.'),
(23.6, 'Dark dip: the gut', 'The doors open on golden light.'),
(25.7, '"Perfect."', 'Warm, dark, full of food.'),
(27.2, 'Lights on', 'A packed stadium.'),
(28.8, 'SEATS LEFT 0', 'His arms sink.'),
(30.4, 'A bag on the seat', 'Tag: trillions live in your gut, sourced.'),
(31.9, 'He tries the next one', 'Another bag. Heads shake.'),
(33.4, 'His sandwich', 'He sits on his suitcase.'),
(33.9, 'Gone', 'One bite. Only crumbs.'),
(34.6, 'A fizzing cup', 'The locals give him a drink.'),
(35.15, 'He drinks it', 'He starts to turn purple.'),
(36.6, 'Whip: the slide out', '"So Gary leaves."'),
(37.6, 'White flash: the bathroom', '"Everything leaves."'),
(38.3, 'Slam, flush', 'One toilet roll escapes.'),
(40.8, 'Dark dip: your belly', 'A window opens. Your germs cheer.'),
(43.4, 'Gary finds a seat', 'Gurgle. Your face drops.'),
(44.2, 'The honest line', 'Tag: SOME GERMS DO GET THROUGH.'),
(45.6, 'Whip: a second slice', '"So be honest..."'),
(47.4, 'The comment prompt', 'Tag: YOUR RULE: ___ SECONDS.'),
(48.85, 'It slips', 'It squirts out of your hands.'),
(49.2, 'LOOP', 'It lands exactly on frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1476)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "I DROPPED MY WATERMELON  Stage 3 storyboard: stills from the real render, no hard cuts (whips, white flashes and dark dips only)", font=fh, fill='#f2c94c')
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
