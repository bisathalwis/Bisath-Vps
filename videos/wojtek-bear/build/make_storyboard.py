# python3 build/make_storyboard.py <stills_dir>  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
beats = [
(0, 0.0, 'HOOK: eye contact + salute snap', 'Title "THIS BEAR HAD AN ARMY RANK". He looks into the lens, snaps a salute at 0.2 s. "This bear was a real corporal..."'),
(153, 5.1, 'Pull back', 'Over the wall: old soldiers salute him. "...and the reason he joined is ridiculous."'),
(222, 7.4, 'WHITE FLASH: Iran, 1942', 'Down from above the road: soldiers, a boy, a tiny cub.'),
(294, 9.8, 'The deal', 'Coins for the cub. "...bought an orphaned bear cub from a young boy."'),
(387, 12.9, 'Vodka-bottle milk', '"They named him Wojtek and fed him milk from a vodka bottle."'),
(459, 15.3, 'Grew, grew, grew', 'Three growth pops as the camera rises with him.'),
(528, 17.6, 'Camp life', 'Orbit round: he wrestles a laughing soldier.'),
(549, 18.3, 'Beer', '"...drank their beer..." Tents and the ship far behind.'),
(585, 19.5, 'Cigarettes', '"...and even ate their cigarettes."'),
(672, 22.4, 'WHIP: the harbour', 'Whip pan and fly to the troop ship. "Then the army was sent to Italy."'),
(720, 24.0, 'One big problem', 'Push in to the gangplank: a British officer with a clipboard.'),
(792, 26.4, '"Sorry, chaps."', '"Absolutely no animals on this ship." Wojtek\'s face drops.'),
(888, 29.6, 'The idea', 'Push into the sergeant\'s sly grin. "So the soldiers had an idea..."'),
(933, 31.1, 'STAMP', 'The stamp slams onto the papers. "...they made him a soldier too."'),
(987, 32.9, '"Private Wojtek!"', 'Beret on, salute; the officer\'s clipboard drops. Rise up the funnel: DARK DIP through the smoke.'),
(1068, 35.6, 'Monte Cassino', 'Out of the smoke: guns, haze, the ruined monastery on the mountain. A gun fires.'),
(1158, 38.6, 'Carrying shells', 'Tracking Wojtek as he carries a crate of shells past amazed gunners.'),
(1242, 41.4, 'Middle of the battle', 'Guns firing, smoke drifting; he keeps walking, calm.'),
(1305, 43.5, 'Corporal', 'Crate down, the sergeant gives him his stripe. "So they promoted him to corporal..."'),
(1398, 46.6, 'The badge', 'Round the truck onto the door: a bear carrying a shell. WHITE FLASH.'),
(1497, 49.9, 'Edinburgh Zoo', 'Down from above the trees to his enclosure. "After the war..."'),
(1554, 51.8, 'Old army friends', 'Veterans at the wall wave.'),
(1611, 53.7, '"Just like old times"', 'A tossed cigarette, caught. Happy huff.'),
(1737, 57.9, 'The beret', 'A veteran tosses a beret onto his head; he salutes, they salute.'),
(1783, 59.4, 'LOOP', 'Push in to the close-up = frame 1. "...just to catch a boat."'),
]
BLK = 'build/fonts/Inter-Black.otf'
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
cw, ch, cap, cols = 360, 640, 150, 5
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), 'WOJTEK, THE SOLDIER BEAR: Stage 3 storyboard (stills from the real 3D world, final camera and voice timing)', font=fh, fill='#f2c94c')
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
