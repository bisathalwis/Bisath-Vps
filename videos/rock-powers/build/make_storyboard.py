# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.1, 'FRAME 1 (already doing it)', 'Title over you on the empty plot, right knee up, fists at your hips, ready to stomp. Label: "CARTOON. ROCK POWERS NOT INCLUDED."'),
(1.6, '"I can move rock with my mind."', 'STOMP into a low wide stance: a grumpy boulder (with a face) cracks out of the ground. Your fists rise and it rises with them.'),
(4.0, '"I\'m building my house..."', 'Pull back: you punch left, right, left; each punch sends stone blocks flying out of the ground into the walls.'),
(5.6, '"...in five seconds."', 'Both palms press down: the roof slab slams on. The front door drops in... on the roof. Tag "BUILD TIME: 5 SECONDS".'),
(6.2, '"Genius."', 'Push in to your proud chin.'),
(7.9, '"Stacked stone is super strong."', 'Whip: four blocks stack, one per word. Red arrows press down. Tag "HALF RIGHT ✔ STACKED STONE IS VERY STRONG UNDER SQUEEZING".'),
(9.6, '"Pyramids..."', 'Whip to a generic stone pyramid in the desert.'),
(10.9, '"...castles... still standing."', 'Whip-pan to a castle on a green hill. Tag "STILL STANDING ✔ STONE PYRAMIDS: ~4,500 YEARS OLD".'),
(12.0, '"No bricks."', 'Whip back to you: a pile of bricks pops up; a red cross lands on it.'),
(13.0, '"No builders."', 'A builder\'s hard hat pops up; red cross.'),
(14.0, '"No bill."', 'The BILL pops up; red cross. Proud chin.'),
(15.0, '"Problem one..."', 'Whip down the street to a giant seesaw: two stacked cars on one end. Tag PROBLEM 1. The cube appears.'),
(16.6, '"...a block this big weighs as much..."', 'Low stance, fists up, then palms down: the 1 m granite cube drops on. The cars go up; it swings and settles level. Tag "1 m³ GRANITE ≈ 2.7 TONNES ≈ TWO SMALL CARS".'),
(17.8, '"...as two cars."', 'The cars bounce. The gnome rides on top.'),
(18.9, '"And every push..."', 'Whip: a front stance and a double palm push at the hovering cube. The boulder watches from the wall.'),
(20.2, '"...pushes me back."', 'YOU fly backwards into the hedge. Tag "NEWTON\'S THIRD LAW: EVERY PUSH PUSHES BACK".'),
(21.5, '"Problem two..."', 'Whip: low stance, palms up, fists up, again and again: slabs rip up out of the ground. Tag PROBLEM 2.'),
(22.8, '"...rock comes from somewhere."', 'Pull up: a giant hole, with soil and rock layers. The boulder sits in it, deadpan. Tag "THE ROCK CAME FROM HERE".'),
(24.2, '"I dug a hole..."', 'The gnome is left standing on its own little column in the hole.'),
(25.9, '"...next to my house. My house noticed."', 'The mint house slowly tilts toward the hole. The gnome stays perfectly upright.'),
(26.8, '"Problem three..."', 'Whip: you on the plot, smug. Tag PROBLEM 3.'),
(27.6, '"...I lifted the ground I was standing on."', 'Knee up, STOMP, fists up: a pillar of ground shoots up under you, past the rooftops. You\'re still pointing.'),
(29.9, '"Wait."', 'Push in at the top: the boulder floats up beside you and looks up.'),
(31.0, '"Does anything really move solid ground?"', 'Crane up into the clouds.'),
(33.3, '"Plot twist..."', 'White flash into space: the Earth. Tag PLOT TWIST.'),
(34.8, '"...the Moon. Twice a day."', 'The Moon slides in; the Earth\'s surface bulges toward it (hugely exaggerated). Tag "TRUE: THE GROUND HAS TIDES".'),
(36.5, '"It lifts the ground under your feet..."', 'Dark push back to your trainers on the pillar, a ruler in front. The ground climbs the ruler.'),
(38.6, '"...by up to a ruler\'s length."', 'The ground is up 30 cm, then falls back. Tag "UP TO ≈ 30 CM, TWICE A DAY · SOLID-EARTH TIDES · SPED UP HERE".'),
(40.3, '"You can\'t even feel it."', 'Tilt up to you: a shrug.'),
(41.5, '"And humans? With diggers..."', 'Whip to a giant quarry: terraces, diggers digging, dump trucks driving. You and the gnome on the rim.'),
(43.8, '"...we move more earth every year..."', 'The camera sweeps over the pit. Tag "≈ 30–45 BILLION TONNES A YEAR · ROCK & SOIL MOVED BY PEOPLE".'),
(45.6, '"...than all the rivers on Earth."', 'Pan to the river beside it. Tag "TRUE: HUMANS OUT-MOVE RIVERS".'),
(46.8, '"Still genius."', 'Whip home: the stone house stands. The front door is on the roof, with the gnome on top. Proud chin.'),
(48.2, '"Okay... watch this."', 'Fists to your hips, knee up for the next stomp; the boulder panics. Comment prompt "WHAT SHOULD I TRY NEXT?". Whip to frame 1 (the loop).'),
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
fr_of = lambda t: min(round(t * 30), 1463)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU COULD MOVE ROCK WITH YOUR MIND?  Stage 3 storyboard: realistic 3D world, whips + a white flash + a dark push (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
