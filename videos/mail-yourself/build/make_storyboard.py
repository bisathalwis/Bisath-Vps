# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.3, 'FRAME 1 (already doing it)', 'The title over you at a table: a laptop, a router, a pigeon on the open window sill. Corner label: "CARTOON PIGEON. REAL INTERNET MATH."'),
(1.2, '"I cancelled my internet."', 'You fling the router out of shot; the laptop flips to NO INTERNET.'),
(2.7, '"My pigeon delivers my data now."', 'Push in on the pigeon: she hops, coos, puffs her chest.'),
(3.96, '"Genius."', 'Whip to your face: proud chin.'),
(5.6, '"One tiny memory card..."', 'Whip to a memory card floating by the pigeon: it spins, turns x-ray, the chip layers fan out.'),
(6.9, '"...holds two terabytes."', 'Tag: "1 MEMORY CARD = 2 TB / a microSD card weighs ≈ 0.25 g".'),
(8.4, '"Tie it to her leg..."', 'Whip to you and the pigeon: the card flies over and SNAPS onto her leg band.'),
(9.0, '"...fly it across town..."', 'She turns and takes off out of the window.'),
(10.5, '"That\'s faster..."', 'Whip over the town: she flies past a HOME INTERNET progress bar that barely moves.'),
(11.3, '"...than most home internet."', 'Green tag: "HALF RIGHT ✔ / ≈ 3 gigabits/s across town (our estimate)".'),
(13.6, '"...an official internet standard for it."', 'Whip to you: a document pops up, smug nod. Tag: "RFC 1149: IP OVER AVIAN CARRIERS / a real internet document · an April Fools\' joke (1990)".'),
(15.2, '"Problem one:"', 'Whip to the laptop. Red tag: "PROBLEM 1".'),
(16.0, '"...every click..."', 'CLICK: BUFFERING, the ping counts up.'),
(17.1, '"...takes about an hour."', 'Pan to the wall clock: it spins a full hour. Red tag: "PING ≈ 50–100 MIN / a real pigeon test, Norway, 2001".'),
(18.4, '"Problem two: hawks."', 'Whip to the sky: the pigeon flying, a hawk dives in.'),
(18.9, '(swipe)', 'The hawk swipes the card; feathers fly.'),
(19.9, '"Half my packets never come back."', 'The hawk flies off; she flaps on, ruffled. Red tag: "ONLY 4 OF 9 CAME BACK / the 2001 test · the hawk is our cartoon".'),
(21.4, '"Problem three:"', 'Whip to the window: she flies back in. Red tag: "PROBLEM 3".'),
(22.3, '"...she only flies home."', 'She lands on the sill, smug. Tag: "HOMING = ONE WAY: HOME / to send, you carry her there first".'),
(23.8, '"To send anything, I drive her there first."', 'Whip to the street: your car, the pigeon in a cage on the roof, rolls in and stops at the kerb.'),
(25.5, '"Wait."', 'Whip to you at the kerb: finger up, you look at her.'),
(27.5, '"Has a pigeon ever actually beaten the internet?"', 'The cage opens; she flies up, crane up into the clouds.'),
(29.0, '"Plot twist: yes."', 'White flash into sunny green hills. Tag: "PLOT TWIST".'),
(30.8, '"South Africa, 2009."', 'An office building in the hills. Tag: "TRUE: SOUTH AFRICA, SEPT 2009 / a pigeon vs an office internet line".'),
(32.9, '"A pigeon named Winston..."', 'Push in on Winston on the roof, card on his leg. Tag: "WINSTON / a real homing pigeon".'),
(35.2, '"...four gigabytes about eighty kilometres."', 'He takes off; tracking him over the hills. Tag: "4 GB · ≈ 80 km / on a memory card · about 2 hours".'),
(37.0, '"In the same time, the internet..."', 'Pull back: a giant OFFICE INTERNET progress bar crawls, 1 %... 2 %...'),
(38.3, '"...sent four percent."', 'The bar stops at 4 %. Red tag: "THE LINE: 4 % / same 4 GB, same time".'),
(39.3, '"Still genius."', 'White flash back to the living room: proud chin. Comment prompt pill.'),
(40.4, '"So tomorrow..." LOOP', 'A sly look at the pigeon; she puffs her chest. Whip back to frame 1.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 206, 10
fr_of = lambda t: min(round(t * 30), 1230)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU REPLACED YOUR WIFI WITH A PIGEON?  Stage 3 storyboard: realistic 3D world, whips + two white flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
