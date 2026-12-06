# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over you: you walk out of the lander door onto the porch, coffee in hand. The Earth hangs in the black sky.'),
(1.4, '"...onto the Moon..."', 'Down the two steps: your foot touches the grey dust and leaves a print.'),
(2.75, '"...with no spacesuit!"', 'Push in: you pat your shirt. "NO SPACESUIT!"'),
(4.2, '"You\'ve got 15 seconds!"', 'The timer pops up big: "TIME LEFT AWAKE 0:15", then it shrinks into the corner for the rest of the Moon scenes.'),
(6.3, '"So what gets you first?"', 'A swing across the front of you: "BOIL?", "FREEZE?", "???" pop around your head.'),
(7.8, '"Your coffee boils..."', 'Close on your mug: the coffee bubbles and steams. "IT BOILS!"'),
(9.1, '"...then freezes."', 'It turns to ice; crystals float up out of the mug. "...THEN FREEZES!" WHITE FLASH.'),
(10.0, '"But your blood?"', 'Inside you: we fly down a red blood vessel, the cells streaming past. "YOUR BLOOD".'),
(11.0, '"It won\'t boil."', '"BOIL?" gets crossed out.'),
(12.3, '"...under pressure."', 'A ring of blue arrows squeezes the vessel: "PRESSURE / KEEPS IT LIQUID". WHITE FLASH.'),
(13.0, '"The ground?"', 'Low by your feet: the dust glows orange; you hop from foot to foot.'),
(14.3, '"Hotter than boiling water."', 'A thermometer pops up and climbs: "+120 °C / HOTTER THAN BOILING WATER". DARK DIP.'),
(15.6, '"At night?"', 'The night side: blue Earthshine, frost spreading over the dust. "AT NIGHT?"'),
(17.0, '"Minus 130."', 'The thermometer falls to the bottom: "−130 °C / AT NIGHT". WHITE FLASH.'),
(18.8, '"But you won\'t freeze either."', 'Back on you, wagging a finger: "FREEZE?" gets crossed out.'),
(19.8, '"Space is empty..."', 'Wide: you, the lander, the black sky and the Earth.'),
(21.2, '"...heat leaks out slowly."', 'Little heat waves drift off you, very slowly: "HEAT LEAKS OUT / ...SLOWLY".'),
(22.6, '"Rule one:"', 'You raise one finger: "RULE 1: BREATHE OUT!"'),
(23.4, '"...breathe out."', 'Close on your face: you blow out a puff. WHITE FLASH.'),
(24.6, '"Hold your breath..."', 'Inside you again: your lungs swell bigger and bigger. "HOLD YOUR BREATH?"'),
(25.75, '"...your lungs could tear."', 'A red crack and a flash: "LUNGS COULD TEAR!"'),
(27.5, '"The real problem? No air."', 'The lungs go flat; we move in to a small blood vessel. "NO AIR".'),
(29.6, '"...pulls the oxygen out of your blood."', 'Little "O₂" bubbles leave the blood and float away: "O₂ LEAVES YOUR BLOOD". WHITE FLASH.'),
(31.2, '"Five... ten..."', 'Back on you: the timer moves to the middle and counts down: 0:10, 0:05.'),
(33.85, '"...fifteen. Lights out."', 'The timer hits 0:00 and reads "LIGHTS OUT"; your eyes close, the world tilts and the screen fades to black.'),
(35.0, '"And we know..."', 'Out of the dark: a 1960s test lab with mint walls, a lino floor and a big steel vacuum chamber, cut away so we can see in.'),
(35.9, '"...because it happened."', '"TRUE STORY". A suited tester stands inside (helmet on, no face shown).'),
(37.2, '"In the 60s, a NASA spacesuit..."', 'Push in on the tester: "1960s / SPACESUIT TEST".'),
(38.6, '"...sprang a leak..."', 'The hose pops off the suit and whips around; air hisses out. "LEAK!"'),
(40.3, '"...inside a vacuum chamber."', 'Pull back to the whole chamber: "VACUUM CHAMBER". The technician at the console reacts.'),
(42.4, '"...stayed awake about 15 seconds."', 'Close on the gold visor: "~15 SECONDS / STILL AWAKE". The tester sways.'),
(45.9, '"...on his tongue... bubbling."', 'The tester sinks to his knees. A card: "HIS LAST MEMORY": a cartoon tongue fizzing with bubbles.'),
(47.0, '"They pumped the air back in."', 'The technician pulls the red lever; the "SUIT PRESSURE" dial swings back up. "AIR BACK IN!"'),
(48.15, '"He was fine."', 'The tester stands up and gives a thumbs up: "HE WAS FINE!" WHITE FLASH.'),
(49.2, '"So before you step outside..."', 'Back on the Moon: you are safe in the lander doorway, waving, with a suited rescuer giving a thumbs up behind you.'),
(50.6, '"...check your suit."', 'You pat your shirt and shrug: "CHECK YOUR SUIT!" The comment prompt appears.'),
(51.8, '"Because..." LOOP', 'You walk out to the steps again, still with no suit: frame 1 again.'),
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
fr_of = lambda t: min(round(t * 30), 1561)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU STOOD ON THE MOON WITHOUT A SUIT?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
