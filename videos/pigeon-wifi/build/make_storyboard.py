# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.3, 'FRAME 1 (already doing it)', 'The title over you, behind a tall table: a floppy drive with cartoon eyes, your phone on a stand, a box of floppies labelled PHOTOS. Corner label: "CARTOON HOUSE. REAL STORAGE MATH."'),
(2.8, '"...on floppy disks."', 'Snap in to the drive: the floppy "PHOTOS 1" slides into the slot; the light goes green.'),
(4.3, '"Genius."', 'Punch zoom to your proud chin.'),
(5.1, '"No cloud."', 'Whip to a cloud over the table; a red X slams across it.'),
(6.2, '"No monthly fee."', 'Pan down to a bill, MONTHLY FEE $$$: it tears in half.'),
(7.3, '"Nobody can hack it."', 'Pan to the box of disks: a gold padlock snaps on. Green tag: "HALF RIGHT ✔ / offline = no online hacking".'),
(9.6, '"Each disk holds 1.44 megabytes."', 'Whip to the drive: it turns x-ray, the thin magnetic disk spinning inside. Tag: "1 FLOPPY = 1.44 MB".'),
(11.5, '"Problem one."', 'Whip to the phone. Red tag: "PROBLEM 1".'),
(12.4, '"One phone photo..."', 'A beach photo pops out of the phone and grows far too big.'),
(13.2, '"...is three megabytes."', 'It flies at the slot and SQUASHES against it. Tag: "1 PHONE PHOTO ≈ 2–5 MB / we use ~3 MB".'),
(15.1, '"One photo doesn\'t even fit on one disk."', 'Whip to the drive: the photo splits in two, BEACH 1/2 and BEACH 2/2 floppies pop out. The drive sweats.'),
(17.4, '"I have three thousand photos."', 'Whip to the phone gallery: hundreds of photos stream out into the room. Tag: "≈ 2,800 PHOTOS / average US camera roll (2023 survey)".'),
(19.9, '"That\'s six thousand floppies."', 'Every photo turns into floppies that rain onto the table and floor. Red tag: "≈ 6,000 FLOPPIES / estimate".'),
(21.6, '"Stacked up..."', 'Whip low: every disk flies into one stack that shoots up to the ceiling.'),
(22.4, '"...that\'s as tall as..."', 'Whip outside: the stack punches out of the roof.'),
(23.2, '"...a six-storey building."', 'Crane up the stack to ~19 m. Red tag: "≈ 19 m TALL / 5,800 × 3.3 mm · about a 6-storey building".'),
(24.0, '(THE big reaction)', 'Whip to your face: mouth open, hands up to your cheeks, sweat drops.'),
(24.7, '"Problem two:"', 'Whip to the drive, grinding, worried eyebrows. Red tag: "PROBLEM 2".'),
(26.8, '"...each disk takes forty seconds to read."', 'Pan to the phone: READING DISK 1 OF 5,800, the bar crawls. Tag: "≈ 40 s PER DISK".'),
(29.4, '"Finding one selfie could take three days."', 'Whip wide: time-lapse, the window flips day/night, you swap disks over and over, coffee mugs pile up. Tag: "6,000 × 40 s ≈ 3 DAYS / worst case".'),
(31.9, '"My phone doesn\'t even have a floppy slot."', 'Whip to the phone: a floppy flies in and BONKS off its side.'),
(32.6, '"Wait."', 'Whip to your face: shock, then finger up.'),
(34.0, '"Who still uses floppies anyway?"', 'You look down: the phone shows the SAVE icon, a floppy disk. Dive into it.'),
(35.0, '"Plot twist..."', 'White flash into a 1970s computer room (warm vintage tint): cabinets of blinking lights, tape reels. Tag: "PLOT TWIST".'),
(36.6, '"...America\'s nuclear command system did."', 'Pan along the cabinets. Tag: "TRUE: US NUCLEAR COMMAND SYSTEM / SACCS · sends emergency messages to US nuclear forces".'),
(38.35, '"On eight-inch floppies..."', 'Push to the console: a big 8-inch floppy slides into a beige drive, next to your little 3.5-inch one.'),
(39.8, '"...until 2019."', 'The two floppies side by side. Tag: "8-INCH FLOPPIES UNTIL 2019 / then solid-state storage (June 2019)".'),
(41.9, '"Their reason? \\"It still works.\\""', 'Pan to a cabinet: a plaque pops on, IT STILL WORKS. Tag: "\\"IT STILL WORKS.\\" / a Pentagon spokesperson, 2016".'),
(42.9, '"Still genius."', 'White flash back to the living room: proud chin. Comment prompt: "WHAT SHOULD I TRY NEXT?"'),
(43.8, '"So tomorrow..." LOOP', 'A sly look at the drive; its eyes go wide. Whip back to frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1332)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU SAVED ALL YOUR PHOTOS ON FLOPPY DISKS?  Stage 3 storyboard: realistic 3D world, whips + two white flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
