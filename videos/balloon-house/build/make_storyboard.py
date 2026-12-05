# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over a giant rainbow balloon cloud; your house is tearing loose from the street.'),
(1.5, '"Ten million balloons"', 'The camera rushes up the strings from street level.'),
(4.5, '"...someone actually tried it"', 'Rising beside the strings toward the cloud.'),
(5.9, 'Into the cloud', 'Rolling up into the balloons. WHITE FLASH.'),
(7.2, 'One balloon', 'Close on you holding one red balloon, tied to two sheets of paper.'),
(8.6, '"About ten grams"', 'The paper floats up; a "10 g" tag pops in.'),
(9.9, '"Two sheets of paper"', 'Follow the balloon and paper up past your face.'),
(11.0, 'Your house, x-ray', 'Whip to the house: walls go see-through, BRICKS light up.'),
(12.7, 'Fridge, bathtub...', 'ROOF, FRIDGE and BATHTUB light up one by one.'),
(14.6, '~100 TONNES', 'The house hops onto a giant scale; the readout slams to "~100 TONNES".'),
(17.0, 'Ten million balloons', 'Balloons stream out of every window; the counter rolls up.'),
(18.6, '10,000,000', 'Pull back: the cloud swells above the house.'),
(21.3, '75 m wide', 'A 75 m tape drops down the side of the cloud.'),
(23.8, 'Taller than 20 storeys', 'A 20-storey tower appears beside it, and the cloud is bigger. WHITE FLASH.'),
(25.8, 'One a minute, nonstop', 'On the porch bench, you puff on balloon after balloon.'),
(27.9, '19 YEARS', 'Calendar pages fly off; your beard grows long.'),
(30.4, 'Lift-off', 'You stand; the house tears free and rises over the town.'),
(31.9, '"You can\'t steer"', 'You crank the ship\'s wheel. Nothing happens.'),
(33.6, 'Wherever the wind wants', 'A gust swings the house past the church spire; birds scatter. DARK DIP.'),
(35.3, '2011: a TV crew', 'Desert airfield at dawn. Down from the sky to the crew in hard hats (no channel shown).'),
(36.9, 'They actually did it', 'Close on the crew tying ropes; the helium truck behind them.'),
(39.1, 'A tiny, super-light house', 'The small one-room house under its roof frame and ring.'),
(41.6, '~300 weather balloons', 'Look up: about 300 big pastel weather balloons pull the ropes tight.'),
(45.5, '10,000 FT', 'The little house rises through the clouds; the altimeter spins to 10,000 FT. WHITE FLASH.'),
(47.0, '"So yes, a house can fly"', 'Back on your street: the balloon party, cake and bunting.'),
(48.6, '"A really big party"', 'Party poppers and confetti burst.'),
(50.6, 'Rising to the cloud', 'The camera rises toward the balloon cloud.'),
(51.17, 'LOOP', 'The last frame IS frame 1: the video starts again on "Ten million balloons".'),
]
BLK = 'fonts/Inter-Black.otf'
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
cw, ch, cap, cols = 360, 640, 150, 7
fr_of = lambda t: min(round(t * 30), 1535)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "HOW MANY BALLOONS TO LIFT A HOUSE?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
W.save('../storyboard.jpg', quality=86)
