# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over your backyard on the tiny planet: your fist is raised over a big red STOP button.'),
(1.43, '"Stop the Earth..."', 'You slam the button: a red flash, a shake and a "STOP!" tag.'),
(2.5, '"...for one second"', 'The ground halts. You shoot east out of the yard, and the camera chases you.'),
(3.9, '"over 1,600 km an hour"', 'Alongside you in the sky: "1,670 KM/H AT THE EQUATOR", with speed streaks.'),
(6.2, '"Faster than sound!"', 'A vapour cone and a shock ring burst round you. WHITE FLASH.'),
(7.9, '"Standing still... right?"', 'Back on the lawn, you shrug: "STANDING STILL?". The camera rides along with the yard.'),
(9.1, '"Wrong."', '"WRONG!" pops up and the camera starts to pull out.'),
(10.9, '"...already spinning"', 'The planet turning in space: your house rides on its rim, clouds stream past, a spin arrow, "1,670 KM/H".'),
(13.6, '"...you\'re spinning too"', 'Swoop back down into the yard as it turns. You wave.'),
(14.9, '"Stop the planet"', '"STOP!" and a shake. You grab the button post.'),
(16.0, '"...not bolted down"', 'Chairs, table, ball and plant pots fly east. Wind starts.'),
(18.45, '"you"', 'You lose your grip and fly off east.'),
(19.2, '"cars"', 'Your car launches off the drive and flies past the camera.'),
(20.45, '"even the oceans"', 'Turn west: a wall of ocean water rolls in over the horizon.'),
(21.6, '"The air keeps going too"', 'Whip round: trees bend, wind streaks and leaves fly.'),
(22.7, '"three times faster"', 'A chart: STOPPED EARTH WINDS 1,670 KM/H, then a "x3" sticker.'),
(24.7, '"...strongest tornado"', 'The tornado bar fills to ~500 KM/H.'),
(26.1, '"Could that really happen?"', 'A "?" over the empty lawn.'),
(27.1, '"No."', '"NO." Everything drops back into place; you land with a bump.'),
(28.2, '"...here\'s the twist"', 'Whip out to space.'),
(29.8, '"...slowing down for real"', 'The planet spins again: "SLOWING DOWN / DAYS GET LONGER".'),
(31.6, '"The Moon tugs..."', 'The Moon above the planet: the ocean bulges towards it along a dotted pull line.'),
(32.85, '"...like a brake"', '"BRAKE". DARK DIP.'),
(33.7, '"70 million years ago"', 'A warm, shallow sea: a reef of tall fossil-type clams, fish and light shafts. "70 MILLION YEARS AGO".'),
(36.3, '"23 and a half hours"', '"23.5 HOURS / ONE DAY" as the camera pushes in on one clam.'),
(38.3, '"...a fossil clam"', 'Close on the clam\'s ribbed, layered shell.'),
(39.7, '"...grew a new layer"', 'The shell splits: the cut face shows fine growth layers. "1 LAYER = 1 DAY".'),
(40.8, '"every day"', 'A glow counts up the layers: "372 DAYS IN A YEAR". WHITE FLASH.'),
(41.8, '"It\'ll never stop..."', 'Your backyard again. The comment prompt "WHAT SHOULD WE TRY NEXT?" appears.'),
(43.3, 'LOOP: "But if it did..."', 'Your fist rises over the button: the last frame IS frame 1, and it starts again on "Stop the Earth".'),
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
fr_of = lambda t: min(round(t * 30), 1300)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF THE EARTH STOPPED SPINNING?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
