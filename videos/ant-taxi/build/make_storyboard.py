# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already doing it)', 'You lie on the pavement hugging your briefcase on a carpet of ants. Title on frame 1. Corner tag: "CARTOON MATHS. REAL ANT FACTS."'),
(2.4, '"...carry me to work."', 'You point down the street, the swarm seething around you.'),
(3.1, '"Genius."', 'Snap zoom over your smug face.'),
(4.2, '(whip down to ant size)', 'Whip into the ant world: one ant on giant concrete under a wall of grass.'),
(4.9, '"Some ants lift 50 times their weight."', 'It hoists a leaf like a sail. Green tag: "UP TO 50× ITS WEIGHT (SOME ANT SPECIES)".'),
(6.8, '"One ant: three milligrams."', 'An ant on a jeweller\'s scale: the screen ticks 0.000 g to 0.003 g. Tag: "1 ANT ≈ 3 mg".'),
(8.4, '"Me: about 70 kilos."', 'Whip to you on a bathroom scale: "70.0 kg". Tag: "ME ≈ 70 kg".'),
(10.4, '"Simple maths: half a million ants."', 'Sum card: 70 kg ÷ 150 mg (1 ant lifts 3 mg × 50). A counter rolls to 466,667.'),
(11.8, '"Easy."', 'Arms crossed, smug. Card: "HALF A MILLION · BEST CASE".'),
(13.4, '"Okay, two million."', 'Whip back to ant size: a tiny weightlifter ant under a barbell. Red tag: "AT 10×: ≈ 2,300,000 ANTS".'),
(14.8, '"Not every ant\'s a weightlifter."', 'It strains and wobbles. Sub-line: "MOST ANTS LIFT 10–50× THEIR WEIGHT".'),
(15.7, '"Lift-off!" (slow-mo)', 'Back on the street in slow motion: you rise one whole centimetre, both fists up. Tag: "+1 cm".'),
(17.6, '"Problem one: most ants pull different ways."', 'Top-down: six gangs of ants pull outwards, arrows on each. Tag: "TUG OF WAR".'),
(19.4, '"I\'m not going to work. I\'m spinning."', 'You spin round and round on the carpet. A counter: "SPINS: 3".'),
(21.3, '"Problem two: they don\'t read maps."', 'You hold up your phone: a map with a "WORK" pin. The ants ignore it.'),
(23.0, '"They follow smells."', 'Smell vision: the street darkens and a glowing green scent trail lights up. Tag: "ANTS FOLLOW SCENT TRAILS".'),
(24.6, '"And this smell trail goes..."', 'The camera rides low along the trail, ants marching both ways.'),
(26.3, '"...to their nest."', 'It ends at an anthill. Tag: "THEIR NEST".'),
(27.7, '"Wait."', 'Whip to your face: worried.'),
(28.9, '"Ants carry food to the nest."', 'Whip into a cross-section of the nest: tunnels, chambers, a pantry full of seeds. Tag: "ANTS CARRY FOOD HOME".'),
(30.4, '"I\'m not the passenger."', 'The whole swarm marches you feet first towards the anthill.'),
(31.4, '"I\'m the lunch."', 'THE big reaction: hands on cheeks, eyes wide. Red tag: "YOU = FOOD?"'),
(33.2, '"Good news: 20 quadrillion ants live on Earth."', 'White flash to the whole planet, glittering with ants. Tag: "≈ 20,000,000,000,000,000 ANTS (20 QUADRILLION · PNAS 2022)".'),
(34.9, '"That\'s two and a half million..."', 'White flash: you stand in the road. Ants swarm over your shoes.'),
(35.9, '"...for every human."', 'Crane up: the whole street is carpeted with ants. Tag: "≈ 2.5 MILLION ANTS PER PERSON". You present yourself.'),
(37.4, '"So my ants already exist."', 'Whip: you sit outside the anthill, the briefcase beside you, ants streaming in behind.'),
(38.6, '(the tag)', 'Proud chin. Red tag: "(THEY\'RE NOT YOURS)".'),
(39.4, '"Still genius."', 'Smug. Comment prompt: "WHAT SHOULD I TRY NEXT?"'),
(40.2, '"So tomorrow..." LOOP', 'You lie back down; whip to frame 1 and "I\'m getting ants to carry me to work" starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1227)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "HOW MANY ANTS WOULD IT TAKE TO CARRY YOU?  Stage 3 storyboard: realistic 3D world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
