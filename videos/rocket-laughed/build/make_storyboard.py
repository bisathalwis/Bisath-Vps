# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.05, 'FRAME 1 (no title)', 'Dusk farm field. The professor (generic, back to camera) points at the Moon beside his pipe rocket; you laugh in front. A faint rocket trail already climbs toward the Moon.'),
(2.4, '"...could fly to the Moon."', 'Slow push past you toward the professor and the Moon. Your shoulders shake with real laughter.'),
(5.7, 'Whip: you, the loudest', 'Close on you, laughing; your stack of newspapers grows beside you.'),
(7.3, '"No air? What does it push on?"', 'You push on empty air with both hands, then shrug.'),
(10.2, 'Whip: your newspaper', 'Eyes over the paper. Tag (lower half): "1920: A BIG NEWSPAPER / MOCKED THE ROCKET PROFESSOR".'),
(11.8, '"ladled out daily..."', 'Push in on the real quoted line, highlighted.'),
(13.6, 'Whip: the giant ladle', 'Wooden letter blocks H-I-G-H-S-C-H-O-O-L tumble from a steel ladle into a soup bowl.'),
(16.5, 'White flash: "But you see,"', 'A 1920s classroom: you hold a balloon; chalkboard "action = reaction". Tag: ROCKETS DON\'T PUSH ON AIR.'),
(19.3, 'Let go (slow-mo)', 'The balloon leaves your hand in slow motion; air wisps out the back.'),
(21.4, '"air one way, balloon the other"', 'The camera chases the balloon; AIR and BALLOON arrows.'),
(23.6, 'Whip: space', 'A rocket over a cloudy planet, stars and the galaxy band. Its flame pushes back; FIRE / ROCKET arrows.'),
(25.6, '"No air needed."', 'Tag: WORKS IN SPACE / NO AIR NEEDED.'),
(27.0, 'Whip: 16 March 1926 (day)', 'Tag: "16 MARCH 1926 / THE FIRST LIQUID-FUEL ROCKET". The professor at the stand; old snow in the grass.'),
(29.0, 'Ignition', 'The top-mounted motor lights (Goddard\'s real layout); smoke rolls off the frame.'),
(31.4, 'Lift-off: 2.5 seconds', 'The rocket arcs up; flight timer (lower half) counts 0.0 to 2.5 s.'),
(33.2, '...into the cabbages', 'It drops into the cabbage patch: puff of smoke. Timer turns red at 2.5 s.'),
(34.4, 'Whip: "A cabbage rocket!"', 'You hold up a cabbage, laughing harder; the paper stack grows.'),
(37.5, 'Whip: 1929, a bigger rocket', 'Tag: "1929: A BIGGER ROCKET". It roars off the stand.'),
(39.4, 'Whip: the neighbours', 'Farmhouse windows light up; a late-1920s police car rolls in on the dirt road, bell ringing.'),
(41.0, 'Whip: BANNED', 'The empty stand. A red BANNED stamp slams down.'),
(42.6, 'Whip: "Banned! Told you!"', 'You, fist up; the paper stack jumps again.'),
(45.4, 'White flash: the desert', 'Roswell, New Mexico (from 1930): a lattice tower, mesas. Tag: NEW MEXICO, FROM 1930.'),
(47.0, 'Higher, higher, higher', 'Three launches, each higher, smoke trails climbing.'),
(48.6, 'White flash: July 1969', 'A plain white three-stage rocket (no flags, no logos) on the pad. Tag: JULY 1969 / APOLLO 11 LIFTS OFF FOR THE MOON.'),
(51.0, 'Lift-off (slow-mo)', 'Fire and steam roll across the pad in slow motion.'),
(54.2, 'Whip: dusk, your stack', 'A printed slip flutters down from the sky toward your paper stack.'),
(55.9, '"A correction."', 'It lands: "A CORRECTION / JULY 17, 1969". Tag: 17 JULY 1969.'),
(59.6, '"...it is no longer in error."', 'You read it: the grin fades.'),
(61.0, '"Forty-nine years late."', 'Tag: 1920 to 1969: 49 YEARS. The paper stack tips over.'),
(62.6, '"Would you have laughed too?" LOOP', 'You look at the camera. Question card (lower half). Whip to frame 1.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 206, 6
fr_of = lambda t: min(round(t * 30), 1905)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "THEY LAUGHED AT HIS ROCKET  Stage 3 storyboard: ultra-realistic world, captions on top, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
