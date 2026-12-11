# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.1, 'FRAME 1 (already doing it)', 'You at your standing desk at night, holding up the bed-lamp plug. Title on frame 1. Corner tag: "CARTOON HOUSE. REAL BRAIN FACTS."'),
(1.2, '"...never sleeping again."', 'You yank the plug: the desk lamp goes out, and the bed slides away out of shot.'),
(3.2, '"Genius."', 'Snap zoom onto your smug face.'),
(5.6, '"Eight extra hours a day."', 'Pull back: an "AWAKE A DAY" dial climbs from 16 h to 24 h.'),
(6.6, '"Look: productive!"', 'You type at blur speed.'),
(8.2, '"Night one:"', 'The camera drifts to the window: the moon crosses. Chip: "NIGHT 1".'),
(9.6, '"...coffee, to-do list..."', 'Mug 1 lands; push to your "24-HOUR DAY" list on the wall.'),
(10.9, '"...unstoppable."', 'Back to you: fist up.'),
(12.2, '"Next morning:"', 'Whip: morning by the window. A ruler hangs over your open hand. Chip: "NEXT MORNING".'),
(13.3, '"...my reactions..."', 'Slow-mo: the ruler drops straight through your hand.'),
(14.6, '"...are slower. Like I\'m..."', 'The ruler is already on the floor; you close your hand on... air.'),
(15.6, '"...over the drink-drive limit."', 'A REACTIONS meter swings into the red. Tag: "≈ 24 h AWAKE = REACTIONS LIKE 0.10 % ALCOHOL".'),
(17.9, '"...my brain takes naps..."', 'Whip into your head: a cartoon brain office. The switchboard worker nods off; ZZZ.'),
(19.6, '"Microsleeps."', 'Dark blink: back at the desk, eyes shut; the list now says ZZZZZ. Tag: "MICROSLEEP: A FEW SECONDS".'),
(20.9, '"Eyes open."', 'A second quick blink to black while your eyes stay wide open.'),
(22.9, '"Day two: why did I walk in here?"', 'Whip: you in a doorway with a mug, blank. Chip: "DAY 2".'),
(25.4, '"...saves memories while I sleep."', 'Whip into the brain: the "TODAY" filing cabinet overflows with papers. Tag: "SLEEP HELPS STORE MEMORIES".'),
(26.8, '"No sleep, no saving."', 'The big SAVE button greys out...'),
(27.8, '(papers fly)', '...and the papers blow away.'),
(30.4, '"...the wallpaper is waving at me."', 'Whip: day three. The wallpaper ripples; one flower waves at you. THE reaction. Chip: "DAY 3".'),
(32.2, '"...Genius."', 'You wave back. The mug tower now reaches the ceiling. Tag: "HALLUCINATIONS: COMMON AFTER ~2-3 DAYS AWAKE".'),
(34.6, '"Twist: the record is about eleven days."', 'White flash: a 1964 science-fair board, "264 HOURS AWAKE". Tag: "264 HOURS ≈ 11 DAYS (1964)".'),
(37.8, '"Set by a teenager. For a science fair."', 'A first-place ribbon spins; a trophy pops up. (No person shown.)'),
(40.6, '"...It\'s maintenance."', 'Whip into the brain: a little cleaning crew sweeps up as the lights dim. Tag: "SLEEP CLEARS BRAIN WASTE (SEEN IN MICE)".'),
(42.6, '"Still genius. So tonight..." LOOP', 'Whip back to you at the desk at night, plug in hand. Comment prompt; whip to frame 1.'),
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
fr_of = lambda t: min(round(t * 30), 1294)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF I STOPPED SLEEPING TO GET MORE DONE?  Stage 3 storyboard: 3D cartoon world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
