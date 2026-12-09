# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already sinking)', 'The title over you: you sit in a glass bubble just under the waves, sunlight rays all around, and wave at us.'),
(1.3, '"...11 kilometres..."', 'Bubbles rush up past the glass as the sub drops away from the surface.'),
(2.5, '"...to the bottom of the ocean..."', 'The DEPTH counter pops up big, then shrinks into the corner for the rest of the dive.'),
(3.9, '"...in a glass bubble."', 'A swing round the front of the sub: "GLASS BUBBLE!"'),
(5.0, '"So what\'s waiting down there?"', '"MONSTERS?" and "???" pop up as you look down past your feet.'),
(6.0, '(the camera tips over)', 'High over your head, looking straight down through the glass into the darker water.'),
(7.9, '"A hundred metres down, red light is gone."', 'Your red mug; the water turns blue. "RED LIGHT: GONE".'),
(9.6, '"Your red mug? Grey."', 'Close on the mug as it fades to grey in your hand: "...GREY!"'),
(11.85, '"A thousand metres: total darkness."', 'Wide: the last light fades away. "NO SUNLIGHT".'),
(13.3, '"The only lights?"', 'Into the dark: the first jellyfish glows beside the sub.'),
(14.2, '"Glowing animals."', 'More jellies and lantern fish light up all around: "GLOWING ANIMALS". The sub\'s lamps switch on.'),
(15.7, '"That foam cup tied outside?"', 'Close on the arm: a smiley foam cup hangs outside the glass. "FOAM CUP".'),
(18.6, '"The pressure squeezes it... smaller..."', '"SQUEEZED BY WATER": the cup shrinks, smaller and smaller.'),
(20.3, '"...and smaller."', 'The cup is a third of its size now.'),
(22.3, '"Past 8,400 metres..."', 'A pale pink snailfish swims up to the glass: "DEEPEST FISH EVER SEEN / 8,336 m".'),
(24.05, '"...nobody\'s ever seen a fish."', 'The snailfish swims up and away, out of the light.'),
(25.8, '"...the height of Mount Everest..."', 'Far out to the side: a whole mountain hangs upside down, its tip at your depth. "EVEREST / 8,849 m TALL".'),
(27.6, '"...still two kilometres to go!"', '"+2 KM TO GO!" The camera drops back down to the sub.'),
(29.6, '"The first crew down here, in 1960..."', 'A ghostly old sub sinks beside you: "TRUE STORY / 1960".'),
(31.9, '"...heard a BANG about now."', 'A flash on the ghost sub\'s window: "BANG!" You flinch.'),
(33.25, '"A window cracked!"', 'Close on you, hand on the glass: "A WINDOW CRACKED!"'),
(34.2, '"They kept going!"', '"THEY KEPT GOING!" The ghost sub sinks away below.'),
(35.1, '"The bottom!"', 'The sub thumps down in a puff of silt: "THE BOTTOM!" on the counter.'),
(36.0, '"A thousand times the pressure up top."', '"×1,000 PRESSURE / OF THE AIR UP TOP". Little amphipods crawl past.'),
(38.6, '"Like a car on your thumbnail."', 'A giant thumbs-up on the sea floor, with a toy car balanced on the thumbnail.'),
(40.4, '"What did scientists film down here?"', 'Over your shoulder: the lamp beams sweep the dark.'),
(41.8, '"Not a monster..."', 'Something white drifts in out of the dark: "MONSTER?"'),
(43.3, '"A plastic bag."', 'It is a plastic bag, waving against the glass: "PLASTIC BAG / FILMED AT 10,898 m". You facepalm.'),
(45.2, '"Our trash made it all the way down..."', 'Rise up and away from the sub; the comment prompt appears.'),
(46.4, '"...right where you\'re heading!" LOOP', 'White flash: back under the waves at frame 1, sinking again.'),
]
from pathlib import Path
HERE = Path(__file__).parent
BLK = str(HERE / 'fonts' / 'Inter-Black.otf')
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
try:
    fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
except OSError:                      # Windows / macOS: no DejaVu, use the house font
    fr = ImageFont.truetype(BLK, 19)
cw, ch, cap, cols = 360, 640, 180, 8
fr_of = lambda t: min(round(t * 30), 1421)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU SANK TO THE BOTTOM OF THE MARIANA TRENCH?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
    for k, l in enumerate(wrap(desc, fr, cw - 10)[:4]): d.text((x + 6, y + ch + 14 + 27 * len(tl) + k * 26), l, font=fr, fill='#e8e8e8')
W.save(HERE.parent / 'storyboard.jpg', quality=86)
