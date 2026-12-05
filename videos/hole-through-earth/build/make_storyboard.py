# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over your backyard: you stand at a glowing hole on a tiny planet, your mint-and-coral house behind.'),
(1.3, '"Jump in here"', 'You leap into the hole; a "38 MIN" tag pops in as you drop.'),
(3.8, '"...the other side of the Earth"', 'Whip out to the whole planet with a quarter cut away: crust, mantle, core. Dots trace the path; "OTHER SIDE" pins the far pole.'),
(5.4, '"Why hasn\'t anyone done it?"', 'Push straight into the cut-away, onto you falling.'),
(7.0, '"Faster and faster"', 'Fly beside you down the glowing tunnel; live tags: minutes falling and speed.'),
(8.6, '"8 km a second"', 'The speed tag climbs as the layers rush past; it hits 8.0 KM/S at the centre.'),
(9.6, 'The centre', 'You flip through the white-hot centre; the camera rolls with you.'),
(11.0, '"Gravity pulls you back"', 'A GRAVITY arrow points back to the centre; you slow down.'),
(14.2, '"...the surface on the other side"', 'Swing round under the planet: you pop out on a little island. 38 MIN, 0.0 KM/S.'),
(16.9, '"The core is ~6,000 degrees"', 'Back into the cut-away: the core glows; "~6,000 °C" pops in.'),
(19.8, '"As hot as the Sun\'s surface"', 'A little Sun pops up beside the core: "= SUN\'S SURFACE".'),
(21.9, '"How deep have we dug?"', 'Rise up the cut face to a tiny drill rig on the crust: "HOW DEEP?". DARK DIP.'),
(22.9, '1970', 'An Arctic drill site at night under the aurora, on a floating cut-out block of ground.'),
(24.6, '"Soviet scientists started drilling"', 'Close on the made-up crew cheering as the drill starts turning (no flags or logos).'),
(26.3, '"19 years later"', 'The year rolls to 1989 as the camera drops down the cut face after the drill bit.'),
(27.4, '"12 kilometres down"', 'The depth counter climbs past the km marks to 12.2 KM.'),
(29.8, '"180 degrees"', 'At the bottom the rock glows: "180 °C". The drill stops turning. WHITE FLASH.'),
(32.2, '"Just 0.2 percent"', 'Back on the tiny planet: the rig\'s 12 km is a red dot; a white line runs 6,371 km to the centre.'),
(33.6, '"...of the way to the centre"', 'Pull out to the whole planet: "0.2 %". DARK DIP.'),
(35.6, '"A rusty metal cap"', 'The site today: ruins in the snow and the sealed, rusty cap ("SEALED"). WHITE FLASH.'),
(37.6, '"If you want to make this jump"', 'Your backyard: you dig the hole yourself. The comment prompt "WHAT SHOULD WE TRY NEXT?" appears.'),
(39.2, '"...dig it yourself"', 'You plant the shovel and grin; the hole lights up.'),
(39.62, 'LOOP', 'The last frame IS frame 1: the video starts again on "Jump in here".'),
]
BLK = 'fonts/Inter-Black.otf'
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
cw, ch, cap, cols = 360, 640, 150, 7
fr_of = lambda t: min(round(t * 30), 1188)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU FELL THROUGH THE EARTH?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
