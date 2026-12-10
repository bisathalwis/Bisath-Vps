# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already doing it)', 'You on a diving board in space, goggles up, a glowing black hole far below. Title on frame 1. Corner tag: "CARTOON PHYSICS. REAL SPACE FACTS."'),
(2.0, '"...a black hole."', 'Crane up and tilt down: the black hole and its orange disk below the board.'),
(3.6, '"Free time travel."', 'Slow-mo: a confident backward dive off the board, arms up.'),
(4.3, '"Genius."', 'Snap zoom onto your face, mid-air.'),
(6.4, '"Near a black hole..."', 'Whip to a giant floating wristwatch.'),
(8.4, '"...time really slows down."', 'The second hand crawls. Green tag: "GRAVITY SLOWS TIME".'),
(10.5, '"One hour for me..."', 'Pull back: the watch turns one hour. Tag "ME: 1 HOUR".'),
(12.0, '"...years for everyone else."', 'A calendar beside it flies through the years. Red tag + sub-line: "ONLY IF YOU HOVER VERY CLOSE... AND GET BACK OUT".'),
(13.4, '"Problem one:"', 'Whip to a small black hole. You fall in, feet first.'),
(14.6, '"...a small black hole."', 'Tag: "SMALL BLACK HOLE, A FEW TIMES THE SUN\'S MASS".'),
(16.5, '"It pulls my feet..."', 'A big red arrow on your feet.'),
(17.6, '"...harder than my head."', 'A small yellow arrow on your head. Red tag: "TIDAL FORCE".'),
(19.6, '"...spaghettification."', 'You stretch long and thin like taffy. Tag: "SPAGHETTIFICATION (A REAL SCIENCE WORD)".'),
(21.0, '(the stretch settles)', 'Pull back: the whole noodle, still talking.'),
(22.4, '"I\'m a noodle."', 'THE reaction: your long noodle face, eyes wide.'),
(23.9, '"A genius noodle."', 'Proud: a fist up from a very long arm.'),
(25.3, '"Problem two:"', 'Whip to a space station. Two friends at the round window.'),
(26.8, '"...I never get in."', 'Push in on your friends watching.'),
(28.4, '"My friends see me freeze..."', 'Whip into their telescope view: you hang at the edge, stopped. Tag: "FROM OUTSIDE, YOU SEEM TO STOP".'),
(30.8, '"Slowly going red."', 'You turn red. Tag: "YOUR LIGHT STRETCHES TO RED".'),
(32.5, '"Then gone." (the photo)', 'You fade out. A friend snaps a photo: it\'s just red. "MY FRIEND. PROBABLY."'),
(33.6, '"Good news:"', 'Whip to a giant black hole. You drift down above its edge.'),
(34.6, '"...won\'t stretch me there."', 'Still in one piece. Green tag: "GIANT BLACK HOLE, GENTLE STRETCH AT THE EDGE".'),
(36.2, '"Bad news:"', 'You switch on a torch.'),
(37.6, '"Not even light."', 'The beam goes up, bends over and falls back in. Red tag: "NOT EVEN LIGHT ESCAPES".'),
(39.5, '"Twist:"', 'White flash: the Sun, with Earth on its orbit.'),
(40.6, '"If the Sun became..."', 'Tag: "IF... (THE SUN IS TOO SMALL TO EVER DO THIS)".'),
(41.5, '"...a black hole..."', 'The Sun shrinks into a tiny black hole.'),
(43.2, '"Earth would keep orbiting."', 'Earth keeps circling on the same path. Green tag: "SAME MASS = SAME ORBIT".'),
(44.9, '"Just dark."', 'No sunlight. Earth goes on round, in the dark.'),
(45.9, '"Still genius."', 'Whip back to you on the diving board. Smug. Comment prompt: "WHERE SHOULD I JUMP NEXT?"'),
(47.0, '"So tomorrow..." LOOP', 'Push in; whip to frame 1, and "I\'m jumping into a black hole" starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1424)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF I JUMPED INTO A BLACK HOLE?  Stage 3 storyboard: 3D space world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
