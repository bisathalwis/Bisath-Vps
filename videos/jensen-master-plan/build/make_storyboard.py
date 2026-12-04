# python3 build/make_storyboard.py <stills_dir>  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(6, 0.2, 'HOOK: the card, eye to eye', 'Title "HOW GAME CHIPS WON THE AI RACE". Jensen holds up a glowing graphics card at sunset. "You\'re Jensen Huang..."'),
(141, 4.7, 'The AI race', 'Pull back: robots race on a track; the gold-chested one runs on his chips. "...about to win the AI race." WHITE FLASH.'),
(210, 7.0, '1993, blue hour', 'A neon diner at dusk (no real logos). Glide toward the window booth.'),
(276, 9.2, 'The booth', 'Three founders; he sketches a chip on a napkin. JAN 1993 calendar, CASH gauge full.'),
(327, 10.9, 'Chip flops', 'The first chip sparks, smokes and literally flips over.'),
(366, 12.2, 'Almost broke', 'The CASH gauge drains to red; he sweats.'),
(435, 14.5, '$5M lifeline', 'An orange "$5M" lifebuoy flies in and drops over him. He cheers.'),
(516, 17.2, 'Bet everything', 'Every poker-chip stack slides onto one glowing chip.'),
(612, 20.4, 'A million sold', 'Out the window: the rooftop counter rolls to 1,000,000 while CHIPS boxes stack up.'),
(669, 22.3, '"Whoa! It\'s so smooth!"', 'Across the street, a kid on a bean bag plays a racing game on a CRT. Push into the TV: WHITE FLASH.'),
(747, 24.9, 'Inside the chip', 'A purple circuit-board city. Jensen notices something weird...'),
(798, 26.6, 'Thousands of tiny sums', 'Low sweep over ~900 tiny workers, each pops a glowing "+" at the same moment. DARK DIP.'),
(912, 30.4, 'CUDA, 2006', 'Bright office: the CUDA launch screen lights up gold. NOV 2006 on the wall.'),
(972, 32.4, 'Scientists too', 'A scientist lifts a teal card; molecule and weather screens spin behind.'),
(1020, 34.0, 'A fortune', 'Banknotes fly off the money pile.'),
(1110, 37.0, '"Game chips? For science?"', 'Through the glass to the boardroom: a red falling chart; the investor speaks. DARK DIP.'),
(1224, 40.8, '2012: the student', 'A bedroom at night: "training..." then CAT / DOG / BOAT get ticked.'),
(1257, 41.9, 'Two gaming cards', 'Push to the PC: two glowing cards behind the glass side.'),
(1338, 44.6, 'Crushes the contest', 'The leaderboard bar shoots to #1, a gold trophy pops up. Into the monitor: WHITE FLASH.'),
(1410, 47.0, '2016: the coast road', 'Aerial: a little teal car on a sunny coast road, a red bridge across the bay.'),
(1482, 49.4, 'He drives it himself', 'Alongside the car: Jensen at the wheel, the gold box riding behind him.'),
(1500, 50.0, 'The first AI supercomputer', 'Close on the gold box glinting in the sun.'),
(1581, 52.7, 'A tiny lab', 'The car stops at a small lab; the team cheers at the door.'),
(1596, 53.2, '"...yourself."', 'Jensen proudly carries the box. Push through the dark doorway: DARK DIP.'),
(1677, 55.9, 'ChatGPT, 2022', 'An endless server hall; a chat bubble pops: typing dots, then "Hello, world!"'),
(1788, 59.6, 'Tens of thousands of chips', 'Rise over endless glowing racks; they all pulse gold. WHITE FLASH.'),
(1830, 61.0, 'The gold rush', 'Back at the sunset valley: crowds of miners stream to the hills.'),
(1908, 63.6, '"Don\'t dig for gold..."', 'Diggers sweat at the mine, dirt flying.'),
(1950, 65.0, '"...sell the shovels."', 'At his SHOVELS stand Jensen hands a miner a shovel with a chip for a blade; the queue pays in gold.'),
(2052, 68.4, '$5 trillion', 'The value board climbs $1T 2023 > $2T > $3T 2024 > $4T > $5T 2025.'),
(2124, 70.8, 'Fireworks', 'Fireworks over the valley; miners cheer and march off with their shovels.'),
(2214, 73.8, 'LOOP', 'Back to the card in his hand = frame 1. "...chips for video games."'),
]
BLK = 'build/fonts/Inter-Black.otf'
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
cw, ch, cap, cols = 360, 640, 150, 5
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "JENSEN'S MASTER PLAN: Stage 3 storyboard (stills from the real 3D world, final camera and voice timing)", font=fh, fill='#f2c94c')
def wrap(text, font, w):
    out, line = [], ''
    for word in text.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=font) <= w: line = t
        else: out.append(line); line = word
    out.append(line); return out
for i, (f, t, title, desc) in enumerate(beats):
    r, c = divmod(i, cols); x = 12 + c * (cw + 12); y = 102 + r * (ch + cap + 12)
    W.paste(Image.open(f'{D}/f{f:04d}.jpg').resize((cw, ch), Image.LANCZOS), (x, y))
    d.rectangle([x, y, x + 86, y + 36], fill='#000'); d.text((x + 8, y + 3), f'{t:04.1f}s', font=fb, fill='#fff')
    d.text((x + 6, y + ch + 8), f'{i + 1}. ' + title, font=ft, fill='#f2c94c')
    for k, l in enumerate(wrap(desc, fr, cw - 10)[:4]): d.text((x + 6, y + ch + 40 + k * 26), l, font=fr, fill='#e8e8e8')
W.save('storyboard.jpg', quality=88)
print(W.size)
