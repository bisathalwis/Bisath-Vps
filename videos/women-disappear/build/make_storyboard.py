# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already moving)', 'The title over your street: you sip your coffee by the mint-and-coral house; Gran waves, a jogger runs past.'),
(1.45, '"...just vanished!"', 'POOF: every woman bursts into sparkles. Your mug freezes at your lips; the neighbour drops his paper.'),
(2.8, '"Four billion people..."', 'Swing wide over the empty street: "~4 BILLION / GONE. POOF." A watering can drops.'),
(5.6, '"...one lifetime left"', 'Push in on your worried face: "1 LIFETIME LEFT".'),
(7.4, '"More pizza for you"', 'You grin, a pizza box pops onto your palm: "MORE PIZZA!"'),
(8.5, '"Wrong."', '"WRONG!" The pizza drops. WHITE FLASH.'),
(9.6, '"Hospitals"', 'A hospital corridor: the nurses\' station is empty, call lights blinking.'),
(10.8, '"nine in ten nurses"', 'One lone nurse sprints past with clipboards: "~9 IN 10 ARE WOMEN".'),
(12.8, '"Your family chat?"', 'You check your phone: FAMILY, "Mum left / Sis left / Gran left".'),
(13.9, '"Dead. Silent."', '"0 online", "0 typing..." and a "*crickets*" tag.'),
(15.6, '"No more babies"', 'You walk to the nursery window: rows of empty cots under "BABIES BORN PER DAY 360,000".'),
(17.5, '"...zero."', 'The counter rolls down to a red 0. Whip down the corridor.'),
(19.2, '"Science\'s backup plan?"', 'Glass doors slide open into a lab: "PLAN B?" on a whiteboard.'),
(20.9, '"a lamb..."', 'A lamb asleep in a clear fluid bag on a bench: "REAL! 2017 EXPERIMENT".'),
(22.6, '"Record: four weeks"', 'You lean in, amazed: "4 WEEKS / THE RECORD".'),
(24.0, '"Impossible, right?"', 'You turn to camera and shrug: "IMPOSSIBLE?" The camera lifts. WHITE FLASH.'),
(25.3, '"But here\'s the twist"', 'Falling through clouds over a snowy island (our own made-up island): a giant "ICELAND" label.'),
(27.0, '"...tried it"', '"TRUE STORY". The town comes up below.'),
(28.4, '"For one day"', '"FOR ONE DAY", dive toward the square.'),
(29.0, '"October 1975"', '"24 OCT 1975": the square is packed.'),
(30.2, '"90% of women"', 'Over the crowd: "~90% OF ALL WOMEN".'),
(31.6, '"...just stopped"', 'Orbit to the front row with their placards: "25,000 IN ONE SQUARE".'),
(33.0, '"No jobs, no cooking..."', 'A checklist ticks off: NO JOBS, NO COOKING, NO CHILDCARE.'),
(35.0, '"Dads dragged kids to work"', 'Into the office: you at the typewriter, a kid drawing on your papers.'),
(36.2, '"sweets"', 'A kid on the filing cabinet with a lollipop; the other dad panics: "SWEETS + CRAYONS".'),
(36.8, '"and crayons"', 'Crayon drawings all over the wall.'),
(38.0, '"...ran out of sausages"', 'The shop: the middle tray in the chilled case is empty: "SAUSAGES / SOLD OUT!"'),
(40.9, '"...an equal rights law"', 'Up the steps: the stamp slams down: "EQUAL RIGHTS / THE LAW, 1976".'),
(42.6, '"...first woman president"', 'Ballots drop into the box: "1980 / FIRST ELECTED WOMAN PRESIDENT". Confetti, cheering. WHITE FLASH.'),
(44.3, '"So text your mum..."', 'Back on your street: you type "thank you" to Mum.'),
(45.1, '"Because tomorrow..."', '"Mum is typing...". The women sparkle back in; the comment prompt "WHAT SHOULD WE TRY NEXT?" appears.'),
(45.9, 'LOOP', 'The camera settles into frame 1: you with your coffee, Gran waving. It starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1377)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF EVERY WOMAN DISAPPEARED?  Stage 3 storyboard: one continuous camera, stills from the real 3D world", font=fh, fill='#f2c94c')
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
