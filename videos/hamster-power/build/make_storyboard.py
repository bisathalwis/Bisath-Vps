# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.3, 'FRAME 1 (already doing it)', 'The title over you, arms spread in front of the wide-open fridge. Cold mist rolls out, a fan spins. Corner label: "CARTOON KITCHEN. REAL FRIDGE PHYSICS."'),
(3.4, '"I\'m cooling my whole house with the fridge. Genius."', 'You point at the fridge, then a snap zoom to your smug face on "Genius."'),
(5.4, '"Fridges make cold."', 'Whip INSIDE the fridge: fridge-cam looking out past the food at you basking. Blue tag: "INSIDE ≈ 4 °C".'),
(6.7, '"Door open... free air-con."', 'Tag: "FREE AIR-CON?"'),
(8.2, '"And look, it works!"', 'Out to your face: your glasses fog up white. Green tag: "HALF RIGHT ✔ / cold air spills out... for a while".'),
(9.4, '"My face is freezing."', 'You hug yourself, shivering.'),
(11.3, '"Problem one: a fridge doesn\'t make cold."', 'Whip to the fridge\'s cartoon face: a guilty toothy grin, eyes sliding sideways, a sweat drop.'),
(12.4, '(the fridge shakes its head)', 'Red tag: "IT DOESN\'T MAKE COLD".'),
(13.9, '"It moves heat..."', 'X-ray heat vision: the fridge goes see-through; glowing heat dots flow out of the food, into the pipes.'),
(14.9, '"...from the inside out the back."', 'Tag: "A FRIDGE = A HEAT PUMP / it moves heat from inside to outside".'),
(16.6, '"So the back of my fridge..."', 'Orbit round behind the fridge (cutaway wall): the back coils glow, heat haze shimmers.'),
(17.7, '"...is a heater."', 'Push in on the coils. Red tag: "THE BACK = A HEATER".'),
(19.6, '"Door open, it\'s moving kitchen heat..."', 'Whip up to top-down: a ring of arrows spins round the kitchen and the fridge. Labels: HEAT IN, HEAT OUT, BACK TO THE KITCHEN.'),
(20.8, '"...into my kitchen."', 'Tag: "HEAT GOING IN CIRCLES / door open: kitchen → fridge → kitchen". The loop speeds up.'),
(22.8, '"Plus its motor runs nonstop."', 'Whip down into the compressor: x-ray, the motor spins inside, the whole thing hums and shakes.'),
(24.1, '"More heat."', 'A glow pulse. Red tag: "MOTOR WORK → HEAT / its electricity ends up as heat in the room".'),
(25.7, '"My kitchen isn\'t cooling down."', 'Whip to the wall thermometer: the red line climbs, a big arrow bobs up. Tag: "WARMER, NOT COOLER".'),
(26.6, '"It\'s warming up."', 'Whip to THE big reaction: you, mouth wide open, hands to your cheeks, sweat drops.'),
(28.6, '"Problem two: room air is full of water."', 'Water vision: the kitchen turns blue, the air full of droplets that stream into the open fridge. Tag: "AIR IS FULL OF WATER VAPOUR".'),
(30.4, '"So now my fridge..." (slow-mo)', 'Whip inside: in slow motion, frost crystals spread over the cold plate and shelves.'),
(31.5, '"...is growing a glacier."', 'Pull out: an ice slab and icicles; the fridge\'s face turns blue, teeth chattering. Tag: "FROST BUILD-UP".'),
(32.2, '"Wait."', 'Whip to your face: shock, then the idea.'),
(32.9, '"What if the hot side..."', 'Eureka finger up, a sly grin.'),
(34.2, '"...was outside?"', 'You look at the window; the camera pans to it.'),
(35.1, '"I just invented..."', 'Whip through the wall to outside: a window air-conditioner pops into your window, you behind the glass.'),
(35.9, '(proud)', 'Tag: "MY INVENTION!" Its outside grille glows warm, heat shimmers off it; cold air puffs inside.'),
(36.9, '"...the air-conditioner."', 'Green tag: "AIR-CON = A FRIDGE ✔ / with its hot side outside". Crane up.'),
(38.4, '"Plot twist..."', 'White flash into 1902, in sepia: a print shop, iron presses, workers from behind. Tag: "PLOT TWIST".'),
(39.9, '"...the first one wasn\'t for people."', 'A worker at the press, from behind; sheets hang drying.'),
(40.6, '"Nineteen-oh-two."', 'Big stamp: "1902 / A PRINT SHOP · BROOKLYN, NEW YORK". The hanging paper ripples and curls in the damp air.'),
(41.6, '"It kept a print shop\'s paper..."', 'Pan to the first modern air-conditioner: a cabinet of cooling coils, its fan spins up.'),
(42.4, '"...flat."', 'The damp air clears and the paper snaps flat. Tag: "1902: BUILT FOR PAPER / not people · the first modern air-conditioner".'),
(43.3, '"Still genius."', 'White flash back to the kitchen: proud chin. Comment prompt: "WHAT SHOULD I TRY NEXT?".'),
(44.1, '"So tomorrow..." LOOP', 'A sly look at the fridge, then a whip back to frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1336)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU COOLED YOUR HOUSE WITH AN OPEN FRIDGE?  Stage 3 storyboard: realistic 3D world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
