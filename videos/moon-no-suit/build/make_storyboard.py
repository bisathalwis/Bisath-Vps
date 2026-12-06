# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over your street: you sip your coffee; the jogger runs past, a neighbour reads his paper, Gran waves.'),
(1.9, '"...just vanished!"', 'POOF: every man bursts into sparkles. The newspaper flies up; Gran and the mail carrier stare.'),
(3.0, '"Four billion people..."', 'Swing wide over the street: "~4 BILLION / MEN + BOYS", then "GONE. POOF."'),
(4.9, '"Including me!"', 'Push in on you: "INCLUDING ME?!" You POOF too; the mug drops.'),
(5.6, '"Relax."', 'WHITE FLASH into an endless white waiting room. You sit holding a ticket card.'),
(7.6, '"...a waiting room."', 'The camera rises: rows and rows of seated men, "THE WAITING ROOM".'),
(9.2, '"But down there? Planes stop."', 'DARK DIP to a dusk airport: three planes parked at their stands. "DOWN THERE?"'),
(11.0, '"19 out of 20..."', 'Push in to the empty cockpit window; a pilot cap sits on the stairs.'),
(12.3, '"...airline pilots are men."', 'The departures board flips to "ALL FLIGHTS: CANCELLED".'),
(13.6, '"Prisons?"', 'Over a cutaway cell block: "~94% OF PRISONERS / ARE MEN".'),
(15.0, '"94% empty."', 'Cell doors swing open on empty cells: "EMPTY.", "OVERNIGHT".'),
(15.6, '"Overnight."', 'A mop bucket rolls across the empty corridor.'),
(16.6, '"Power cut?"', 'Rise over the city at dusk: the towers go dark block by block. "POWER CUT".'),
(19.5, '"97 out of 100 electricians"', 'Down to a pole with a ladder, a tool belt and a hard hat, nobody there: "97 IN 100 ELECTRICIANS / ARE MEN (IN THE US)".'),
(20.6, '"...gone."', 'A last spark from the pole: "GONE." WHITE FLASH.'),
(21.3, '"And babies?"', 'Back in the waiting room, close on you: "BABIES?"'),
(22.2, '"Impossible, right?"', '"IMPOSSIBLE?" You shrug.'),
(23.0, '"Wrong."', 'Close-up punch: "WRONG!"'),
(24.0, '"Nature already has..."', 'The camera rises behind you to the NOW SERVING screen: "PLAN B / NATURE HAS ONE".'),
(24.6, '"...a plan B."', '"NATURE\'S PLAN B". DARK DIP.'),
(25.8, '"In 2016, a shark..."', 'An aquarium tunnel: a zebra shark glides overhead. "TRUE STORY: 2016".'),
(27.4, '"...called Leonie"', 'A name tag "LEONIE" rides with her; a girl and a visitor point.'),
(28.3, '"had babies."', 'Three pups pop in beside her: "+3 PUPS!", then "0 DADS / NO MALE AT ALL". WHITE FLASH.'),
(30.6, '"In New Mexico..."', 'A red-rock desert: whiptail lizards on a rock. "NEW MEXICO".'),
(32.2, '"...a whole species..."', '"ALL FEMALE / A WHOLE SPECIES".'),
(33.6, '"None."', 'The lizards do push-ups: "0 MALES", "NONE." DARK DIP.'),
(34.6, '"In 2022, scientists..."', 'A bright lab: a scientist by a clear box. "2022 / A REAL EXPERIMENT", "GENE-EDITED IN A LAB".'),
(37.4, '"...from a single egg."', 'The screen shows one egg: "1 EGG. NO DAD."'),
(38.6, '"It grew up..."', 'The mouse grows to full size: "SHE GREW UP!"'),
(39.9, '"...and had babies."', 'Pups pop into the nest: "+ BABIES!" WHITE FLASH.'),
(41.0, '"But here\'s the twist"', 'A jungle island beach: a Komodo dragon by her nest. "THE TWIST", "KOMODO DRAGON".'),
(42.8, '"...does it..."', '"NO DAD NEEDED". The eggs crack.'),
(43.8, '"...all boys."', 'Hatchlings scurry out, each one tagged "BOY": "100% BOYS". WHITE FLASH.'),
(45.2, '"So hug your dad today."', 'Back in the waiting room: the screen dings "4,000,000,001", you stand up and wave: "HUG YOUR DAD!"'),
(46.3, '"Because tomorrow..."', 'You POOF out of the room. WHITE FLASH.'),
(46.9, 'LOOP', 'You pop back onto your street with your coffee: frame 1 again.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 150, 8
fr_of = lambda t: min(round(t * 30), 1415)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF EVERY MAN DISAPPEARED?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
    d.text((x + 6, y + ch + 8), f'{i + 1}. ' + title, font=ft, fill='#f2c94c')
    for k, l in enumerate(wrap(desc, fr, cw - 10)[:4]): d.text((x + 6, y + ch + 40 + k * 26), l, font=fr, fill='#e8e8e8')
W.save(HERE.parent / 'storyboard.jpg', quality=86)
