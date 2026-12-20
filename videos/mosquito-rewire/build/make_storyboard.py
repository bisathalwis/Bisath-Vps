# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.13, 'FRAME 1 (no title): macro', 'A striped Aedes mosquito on your forearm, proboscis in. Shallow focus; skin texture.'),
(1.03, '"Every mosquito on Earth"', 'Slow push in on her; the wings twitch.'),
(1.83, 'Your hand comes down', 'The camera pulls back as your right hand swings in.'),
(1.97, 'SLAP + POP', 'She pops into a spark just before your palm lands. Small shake.'),
(2.23, '"...just vanished."', 'Pull back to the dusk pond: the swarm over the water pops, a hundred sparks.'),
(3.07, '"Sounds great, right?"', 'You grin, hand on hip, by the pond.'),
(4.27, '"But wait..."', 'The grin freezes.'),
(5.37, '"Who misses them?"', 'Worried face. Tag: WHO MISSES THEM? + eyes emoji'),
(6.23, 'Whip: 3 a.m., the bedroom', 'You sit up in bed, moonlit; you slap your cheek.'),
(6.86, '"No more bites."', 'Slap; you listen in the dark.'),
(7.52, '"No whine in your ear"', 'Eyes scan the room.'),
(8.42, '"...at 3 a.m."', 'Smile, eyes shut, lean back.'),
(9.02, 'The clock: 3:00', 'Push past you onto the red 3:00 alarm clock.'),
(10.23, 'Whip: macro studio', 'The mosquito, giant, amber bokeh.'),
(11.43, '"...deadliest animal"', 'Push in. Tag: #1 DEADLIEST ANIMAL / TO HUMANS.'),
(12.43, 'Orbit to the front', 'Her eyes and proboscis.'),
(13.2, 'White flash: inside the skin', 'Cutaway: skin layers and a blood vessel; the proboscis goes in.'),
(13.63, 'Parasites', 'Malaria parasites (purple) leave the proboscis. Label: MALARIA PARASITES.'),
(14.57, '"Malaria alone..."', 'Counter starts: DEATHS A YEAR (WHO).'),
(15.43, 'They ride the blood', 'Red cells flow; the counter climbs.'),
(16.17, '600,000', 'Counter lands on 600,000 (red).'),
(16.6, 'Dark dip: a village at dawn', 'A clay hut, light shafts, a child asleep under a bed net.'),
(17.33, '"...most of them young"', 'Slow push toward the net.'),
(18.73, 'Dark dip: the pond, you', '"So, easy choice, right?"'),
(18.93, 'Shrug', 'Open shrug.'),
(20.23, 'Open palms', '"Gone. Done."'),
(21.77, '"Not so fast."', 'One finger up, sly look.'),
(22.97, 'Dark dip: the leaf studio', 'A female and a male on a giant leaf.'),
(23.5, '"Only females bite."', 'Tags: ♀ BITES / ♂ NEVER BITES. A blood drop at her tip.'),
(24.87, '"...blood to make eggs"', 'Her abdomen fills red.'),
(25.73, 'Eggs', 'Black eggs pop out on the leaf. Label: BLOOD → EGGS.'),
(26.2, 'Whip: the orchid', 'A male at a blunt-leaf orchid at sunrise.'),
(27.0, '"...drink nectar"', 'He drinks from the flower.'),
(28.8, '"...pollinate flowers."', 'A yellow pollen sac sticks to his head. Tag: MOSQUITO POLLINATOR.'),
(29.53, 'He flies off', 'Pollen on board, to the next flower.'),
(30.17, 'Whip: over the pond', 'The camera dives through the surface.'),
(30.53, 'Under the water', 'Larvae hang under the surface ("their babies").'),
(30.73, 'A fish', 'A fish swims in.'),
(31.27, 'GULP', '"...feed fish." It eats a larva. Tag: FOOD / FOR FISH.'),
(32.5, 'Whip: the Arctic', 'Summer tundra, cotton grass, melt ponds; a dark swarm cloud.'),
(33.33, 'Birds cross', '"Giant swarms feed..."'),
(34.17, 'A bird swoops close', '"...birds." Tag: FOOD / FOR MIGRATING BIRDS.'),
(35.77, 'Whip: the pond, other insects', 'Dragonflies over the water.'),
(36.77, '"Scientists think..."', 'Tag: SCIENTISTS THINK / NATURE WOULD COPE (MANY, NOT ALL).'),
(37.63, 'A dragonfly up close', 'It hovers in front of the lens.'),
(38.73, 'Moths at the lantern', '"Other insects would fill the gap."'),
(39.93, 'You turn to camera', '"And here\'s the twist..."'),
(41.63, '"We might actually do it."', 'Push in.'),
(42.73, 'Closer', 'Sly look.'),
(43.73, 'White flash: a sunny street', 'A release box on a table at the kerb: LAB-BRED MALES.'),
(44.13, 'FLORIDA, 2021', 'Tag: FLORIDA, 2021 / REAL RELEASES.'),
(44.87, '"...release..."', 'The lid opens; males stream out.'),
(45.73, '"...only one species"', 'Tag: ONLY ONE SPECIES / AEDES AEGYPTI.'),
(46.53, 'They fly off', '"...their daughters never grow up."'),
(47.93, 'Whip: you, the button', 'A big red button on the stump.'),
(48.8, '"So you get the button."', 'You present it.'),
(49.67, '"Like = press it"', 'Tag: thumbs-up = PRESS IT.'),
(50.97, '"Comment NO = don\'t"', 'Tag: speech-bubble NO = DON\'T.'),
(51.73, 'Your thumb hovers', 'Teasing over the button.'),
(52.87, 'PRESS: POP', 'Press, pop, shake.'),
(53.57, 'White flash: LOOP', 'Back to frame 1: the mosquito on your arm.'),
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
fr_of = lambda t: min(round(t * 30), 1610)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF EVERY MOSQUITO DISAPPEARED?  Stage 3 storyboard: photo textures, detailed props, captions on top, whips/flashes/dips (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
