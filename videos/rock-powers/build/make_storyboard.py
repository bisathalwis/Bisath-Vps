# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.3, 'FRAME 1 (already doing it)', 'Title over you on the lawn beside a big cardboard box, a plane ticket in your hand. Corner label: "CARTOON. DON\'T MAIL YOURSELF."'),
(1.0, '"I\'m not flying to Grandma\'s."', 'You fling the plane ticket away; it flutters off screen-left.'),
(2.6, '"I\'m mailing myself."', 'SLAP: a big stamp on the box. The box gets a face and smiles.'),
(3.8, '"Genius."', 'Push in to your proud chin.'),
(5.8, '"A stamp costs way less than a plane ticket."', 'Whip to a tiny stamp beside a plane ticket that keeps unrolling: SEAT FEE, BAG FEE, FEE FOR FEES...'),
(6.3, 'Tag', '"STAMP ≪ PLANE TICKET / POSTAGE COSTS FAR LESS THAN AIRFARE".'),
(7.6, '"Parcels even fly..."', 'Whip up to the sky: a plain white plane passes overhead.'),
(8.5, '"...in the cargo hold."', 'X-ray: parcels in its belly. Tag "HALF RIGHT ✔ AIR MAIL REALLY RIDES IN CARGO HOLDS". Snap zoom into the belly.'),
(9.6, '"No security line."', 'Dark push-through into the cargo hold: your box among parcels and cargo nets, smiling.'),
(10.8, '"No middle seat."', 'X-ray: you inside on a cushion, arms spread, then thumbs-up.'),
(12.0, '"Problem one: the weight limit..."', 'Whip to a post office: you on a parcel scale. Tag PROBLEM 1.'),
(13.3, '"...is seventy pounds."', 'The needle climbs to the red MAX 70 lb. Tag "US PARCEL LIMIT: 70 lb ≈ 32 kg".'),
(14.1, '"I\'m..."', 'The needle spins past MAX, the glass cracks, the needle flies off.'),
(14.9, '"...not."', 'Push in: you, sheepish.'),
(15.9, '"Problem two: the sorting centre."', 'Vertical whip to a huge sorting hall from above: criss-crossing belts, parcels everywhere. Tag PROBLEM 2.'),
(17.6, '"Conveyor belts..."', 'Follow your box along the top belt.'),
(18.6, '"...chutes..."', 'Down the chute: the box tumbles, face wide-eyed, and lands upside down.'),
(19.9, '"...and nobody reads THIS SIDE UP."', 'X-ray: you upside down, still smug. The arrow points down. The box sweats.'),
(21.0, '"Problem three: it\'s not express."', 'Whip to the end of the belt, the box worried. Tag PROBLEM 3. A wall calendar: DAY 1.'),
(22.6, '"Two to five days."', 'The skylights go day, night, day, night; the calendar counts. Tag "GROUND PARCELS: 2–5 DAYS".'),
(23.9, '"In a box."', 'X-ray: snack wrappers piled up around you.'),
(25.7, '"People aren\'t on the list of mailable things."', 'Whip up to a giant rulebook page: BEES ✔ DAY-OLD CHICKS ✔ SOME BIRDS ✔ ...'),
(26.4, '"...PEOPLE (X)"', 'The red cross lands on PEOPLE.'),
(27.3, '"I checked."', 'Tilt down: x-ray, you upside down, deadpan.'),
(28.3, '"Wait. Has anyone ever actually..."', 'Whip to the box: its eyes go wide; it looks up.'),
(29.6, '"...mailed a person?"', 'Crane up through an open skylight into the sky.'),
(30.8, '"Plot twist: yes."', 'White flash into 1913, in sepia: diving down over a country road and farmhouse. Tag PLOT TWIST.'),
(33.4, '"America, 1913."', 'A mail carrier (made-up figure) walks up the road with a swaddled baby. Tag "TRUE: US PARCEL POST BEGAN IN 1913".'),
(35.9, '"Parents mailed their baby to Grandma. Fifteen cents."', 'Front view: the baby bundle with a stamp tag; the farmhouse ahead. Tag "1913: 15¢ POSTAGE · OHIO".'),
(37.5, '"A year later, a little girl rode the mail train..."', 'Whip to a steam mail train: a little girl and a mail clerk at the mail car door.'),
(39.8, '"...with stamps on her coat."', 'Push in: stamps on her coat. Tag "1914: 53¢ IN STAMPS · IDAHO".'),
(41.6, '"Then the post office banned it."', 'A notice pops up; a rubber stamp THUMPS "NO CHILDREN BY PARCEL POST".'),
(42.6, '"Still genius."', 'Whip home: you beside the box, proud chin. The comment prompt "WHAT SHOULD I TRY NEXT?".'),
(43.7, '"So, Grandma\'s..."', 'A sly look at the box; the box winks. Whip to frame 1 (the loop).'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 206, 12
fr_of = lambda t: min(round(t * 30), 1327)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU MAILED YOURSELF INSTEAD OF FLYING?  Stage 3 storyboard: realistic 3D world, whips + a dark push + a white flash (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
