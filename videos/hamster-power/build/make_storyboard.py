# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.3, 'FRAME 1 (already doing it)', 'The title over you, behind a tall table: a hamster sprints in a wheel, a tiny generator, a wire runs to the wall power panel. Night; the fire is lit. Corner label: "CARTOON HOUSE. REAL HAMSTER MATH."'),
(3.7, '"...with a hamster wheel."', 'Snap in to the wheel: the hamster running flat out, the wheel spinning.'),
(4.9, '"Genius."', 'Punch zoom to your smug face.'),
(6.3, '"Hamsters run all night."', 'Whip to the wheel up close. Night-blue tag: "UP TO ~9 KM A NIGHT".'),
(7.4, '"Free electricity."', 'Tag: "FREE ELECTRICITY?"'),
(9.1, '"And look, it works!"', 'Pan to a tiny LED on the table: it glows green.'),
(10.4, '"The light\'s on."', 'Pull back fast: one tiny LED in a big room. Green tag: "HALF RIGHT ✔ / enough for one tiny LED".'),
(11.4, '"Problem one..."', 'Whip to the generator; it turns x-ray: magnet spinning, copper coils glowing. Red tag: "PROBLEM 1".'),
(13.0, '"...less than one watt."', 'Tag: "1 HAMSTER ≈ 0.5 W / at best · less than one watt". The LED flickers on "watt".'),
(15.0, '"My house uses..."', 'Whip to the wall panel: HAMSTER 0.5 W vs HOUSE, the red bar climbing.'),
(16.3, '"...about twelve hundred."', 'Pan the room: the TV, the lamp, the fridge and the oven switch on. Tag: "AVERAGE HOME ≈ 1,200 W / about 28 kWh a day (US average)".'),
(17.6, '"Nonstop."', 'Red tag: "NONSTOP".'),
(18.9, '"So I just need..."', 'Whip to your face: scheming, finger up.'),
(20.4, '"...a few thousand hamsters."', 'Crane up through the ceiling: wheels pop up everywhere, stacked on the floor. Tag: "≈ 2,400 HAMSTERS / if every one ran nonstop".'),
(21.3, '"Problem two..."', 'Whip down to the hamster. Red tag: "PROBLEM 2".'),
(22.7, '"...hamsters don\'t run nonstop."', 'It slows down and yawns.'),
(24.5, '"They sprint a few hours..."', 'Pull back to the room and the window. Tag: "MOSTLY ACTIVE AT NIGHT".'),
(26.2, '"...then sleep all day."', 'Time-lapse: the moon goes, the sun comes up; every hamster curls up asleep, Zzz. The appliances go dark. Tag: "ASLEEP MOST OF THE DAY".'),
(27.7, '"So make that fifteen thousand..."', 'Whip outside: the house stuffed with wheels, the roof bulges, wheels roll out of the door. Red tag: "≈ 15,000 HAMSTERS / rough estimate · ~4 hours of running a day".'),
(28.7, '"...hamsters."', 'A wheel (with hamster) pops out of the chimney.'),
(30.6, '"Each one eats a spoonful of food a day."', 'Whip to the hamster at a spoon of seeds: it stuffs its cheeks huge. Tag: "≈ 10 g OF FOOD A DAY".'),
(32.2, '"That\'s a hundred and fifty kilos."', 'Whip to the driveway: a truck tips its bed and seeds pour into a mountain. Red tag: "150 KG OF FOOD / 15,000 × 10 g".'),
(32.7, '(THE big reaction)', 'Whip to your face: mouth wide, hands to your cheeks, sweat drops.'),
(34.1, '"Every day."', 'Whip out: the truck tips again, the mountain doubles. Tag: "EVERY. SINGLE. DAY."'),
(35.9, '"The hamster food costs more than the electricity."', 'Whip to a giant balance scale on the lawn: FOOD slams down, the POWER bulb flies up. Tag: "FOOD BILL ≫ POWER BILL / ≈ $300 of food vs ≈ $5 of power a day (estimates)".'),
(36.9, '"Wait."', 'Whip to you at the fireplace: shock.'),
(37.5, '"What if the animal..."', 'Eureka finger.'),
(38.6, '"...was bigger?"', 'You look at the fire; the camera pushes in. Tag: "PLOT TWIST".'),
(40.9, '"...people already tried that..."', 'Dark join THROUGH the flames into a 1700s kitchen, in sepia: a roast turning on a spit in front of a big hearth.'),
(42.2, '"...with dogs."', 'Pan to the wall: a short-legged dog running in a big wooden wheel.'),
(43.2, '"Turnspit dogs ran in kitchen wheels..."', 'The dog up close. Tag: "THE TURNSPIT DOG / 1500s–1800s · bred to run in kitchen wheels".'),
(45.2, '"...turning the roast."', 'Down the belt to the spit: the roast turns. Tag: "WHEEL → BELT → SPIT".'),
(46.4, '"Then a gadget took their job."', 'A brass clockwork roasting jack pops onto the mantel; a chain now turns the spit. Tag: "REPLACED BY A MACHINE / the clockwork roasting jack".'),
(47.7, '"Relatable."', 'The dog hops out of the wheel and curls up happy by the fire.'),
(48.5, '"Still genius."', 'White flash back to the living room (night): proud chin, the hamster running. Comment prompt: "WHAT SHOULD I TRY NEXT?"'),
(50.1, '"So tomorrow..." LOOP', 'A sly look at the hamster; it stops and side-eyes you. Whip back to frame 1.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 206, 9
fr_of = lambda t: min(round(t * 30), 1524)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU POWERED YOUR HOUSE WITH A HAMSTER WHEEL?  Stage 3 storyboard: realistic 3D world, whips + one dark join + one white flash (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
