# python3 build/make_storyboard.py <stills_dir> [list]  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0.0, 'FRAME 1 (already doing it)', 'The title over you on the storm hill, a bolt already flashing behind. Your hand on the cable plug at the phone. Corner tag: "CARTOON. NEVER TRY THIS."'),
(0.6, '"I\'m charging my phone..."', 'Click: the plug goes in, the phone shows a charging bolt. Slow push in.'),
(3.2, '"...Genius."', 'Snap zoom to your smug face and a raised eureka finger.'),
(5.3, '"One bolt carries about a billion joules."', 'Whip up to the cloud: a far bolt flickers and restrikes. Green tag: "1 BOLT ≈ 1,000,000,000 J" with a tick.'),
(7.9, '"My phone holds about fifty thousand."', 'Snap down into the phone: an x-ray shows the battery inside. Tag: "PHONE BATTERY ≈ 50,000 J".'),
(11.7, '"That\'s 18,000 charges. Fifty years of battery!"', 'Pull back to you at a safe spot. A sum card: 1,000,000,000 ÷ 54,000, the counter rolls to "≈ 18,500 CHARGES", then "≈ 50 YEARS!" and you hop with both arms up.'),
(14.0, '"Safety first: rubber boots."', 'Whip down to your bright yellow boots; a proud heel tap. Tag: "MY SAFETY GEAR".'),
(15.1, '"Here it comes!" (slow-mo)', 'Wide and low: the bolt steps down from the cloud towards the rod while you point up, excited.'),
(16.6, '"Problem one: it\'s over in microseconds."', 'White flash on contact, then frozen time: a bullet-time orbit round the frozen bolt and the hanging rain. A stopwatch reads "0.00003 s".'),
(17.6, '(full speed again)', 'Tag: "MAIN SURGE: TENS OF MICROSECONDS". Snap back to full speed: the bolt is already gone. You, deadpan.'),
(19.5, '"My charger sips twenty watts."', 'Whip to a dark charger lab: a normal charger, a thin cable, a gentle trickle of glowing dots. Tag: "NORMAL CHARGER ≈ 20 W". Battery ticks to 42 %.'),
(22.6, '"Lightning shoves in up to a trillion."', 'Whip right: a fat hose blasts a torrent of dots at the same tiny phone. It shakes and sparks. Red tag: "LIGHTNING: UP TO ~1,000,000,000,000 W / FOR AN INSTANT".'),
(24.5, '"Problem two: most turns into heat..."', 'Whip back to the strike, frozen, "REPLAY". Tag: "MOST ENERGY NEVER REACHES THE GROUND". Heat shimmer on "heat".'),
(26.1, '"...light and thunder."', 'A glare burst on "light", then the thunder: shock rings burst out of the channel and the camera shakes.'),
(27.6, '"The air hits 50,000 degrees Fahrenheit."', 'Heat vision: the channel glows white-hot. Tag: "AIR ≈ 50,000 °F (≈ 28,000 °C)".'),
(30.6, '"Five times hotter than the Sun\'s surface."', 'Whip up to the Sun with a bolt in front of it. Thermometer bars: the Sun\'s surface ≈ 10,000 °F, the lightning bar shoots 5× higher. Tag: "5× HOTTER THAN THE SUN\'S SURFACE".'),
(32.6, '"Battery: zero percent."', 'Whip back to the phone on its stand: a smoking, toasted brick with a cracked "0%" screen. Tag: "BATTERY: 0%".'),
(33.7, '"Phone: crispy."', 'THE big reaction: your face, eyes wide, mouth an O, hands up. Embers pop off the phone.'),
(35.6, '"Problem three: lightning doesn\'t take appointments."', 'Time-lapse: clouds race, you wait with arms crossed. Bolts hit over there, far away, a lone tree, never your rod. A clock spins. Tag: "WHERE & WHEN: UNPREDICTABLE".'),
(38.2, '"And rubber boots?"', 'Snap to your boots: "RUBBER SOLE ≈ 1 cm / THE BOLT JUST CROSSED MILES OF AIR".'),
(38.8, '"Zero protection."', 'Red tag: "RUBBER SOLES: ZERO PROTECTION (US National Weather Service)".'),
(39.95, '"Oops."', 'Up to your face: nervous, then a sheepish shrug.'),
(40.45, '"Good news..."', 'The camera rises up and away from the hill into a white flash.'),
(42.4, '"...lightning flashes forty times every second."', 'The whole planet, flickering with storms. Green tag: "≈ 40 FLASHES EVERY SECOND" and a counter ticking up 40 a second.'),
(43.6, '(the counter)', 'Tag: "≈ 1.3 BILLION A YEAR".'),
(45.3, '"So I\'m charging indoors."', 'White flash into your living room: dry on the sofa (still in your boots). Green tag: "WHEN THUNDER ROARS, GO INDOORS".'),
(46.4, '"With a plug."', 'Snap to the wall socket: a normal charger, a white cable to your phone on the side table.'),
(47.2, '"Revolutionary."', 'Back to you: proud chin, presenting the plug like an invention.'),
(48.1, '"Still genius."', 'A sly glance over your shoulder at the storm in the window. Lightning flashes outside. Comment prompt: "WHAT SHOULD I TRY NEXT?".'),
(49.0, '"So tomorrow..." LOOP', 'Whip back to the hill: you at the phone again, reaching for the plug.'),
(49.95, '(the last frame = frame 1)', 'The title comes back; the loop lands on frame 1 and "I\'m charging my phone with lightning" starts again.'),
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
fr_of = lambda t: min(round(t * 30), 1499)
if len(sys.argv) > 2: print(','.join(str(fr_of(t)) for t, *_ in beats)); sys.exit()
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "WHAT IF YOU CHARGED YOUR PHONE WITH LIGHTNING?  Stage 3 storyboard: realistic 3D world, whips and flashes (no hard cuts), stills from the real render", font=fh, fill='#f2c94c')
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
