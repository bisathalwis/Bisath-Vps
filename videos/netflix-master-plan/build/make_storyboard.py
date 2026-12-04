# python3 build/make_storyboard.py <stills_dir>  -> storyboard.jpg (one captioned still per beat)
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
CO = 5.22  # the cold open; story beats below are in story time and shift by CO
cold = [
(0.0, 'COLD OPEN (frame 1)', 'Title "THEY COULD\'VE BOUGHT NETFLIX FOR $50M". Already moving: the $50M folder slides across the boardroom table.'),
(1.9, '"...for $50 million"', 'The camera rides the folder to the Blockbuster boss.'),
(4.4, '"They tried not to laugh."', 'Dutch-tilted push into the boss holding back a laugh. WHITE FLASH.'),
]
beats = [
(1.2, 'You\'re Reed Hastings', 'Arc in on Reed holding up the mint envelope like a card.'),
(4.6, 'The giant', 'Whip up to the purple "VIDEO GIANT" megastore; 9,000 pins pop on the map. WHITE FLASH.'),
(6.3, '1997: one test CD', 'A seaside town at golden hour. Reed holds up a CD; co-founder Marc looks worried.'),
(9.6, 'Into the mailbox', 'Into an envelope, into the blue mailbox.'),
(11.0, 'A few streets away', 'Follow the envelope as it flies over the rooftops.'),
(12.5, 'It arrives', 'It lands on the HELLO doormat. They open it...'),
(13.8, 'In one piece!', 'The CD shines; high-five. Push into the shine: WHITE FLASH.'),
(15.3, '1998: the website', '"MOVIES BY MAIL" on a chunky CRT (made-up film posters).'),
(17.8, 'DVDs by mail', 'Pull back over the small team; envelopes fly out of the window like birds. DARK DIP.'),
(19.8, '"Late fees?! Again?!"', 'A video store: an angry customer unrolls a long late-fee receipt.'),
(23.3, 'Kill them', 'Reed slams a giant stamp: the LATE FEES sign shatters.'),
(24.4, 'One monthly price', 'A mint ONE MONTHLY PRICE sign pops in its place.'),
(25.8, 'No due dates', 'Due-date pages fly off the calendar. DARK DIP.'),
(27.5, '2000: Dallas', 'Fly between glass towers to the boardroom on the 60th floor.'),
(31.2, 'The $50M offer', 'Reed slides a "$50M" folder across the table to the boss (a stylised look-alike).'),
(33.6, 'Trying not to laugh', 'Close on the boss holding back a laugh (no words, just the face).'),
(35.5, 'They say no', 'The folder slides back.'),
(37.6, 'The dot-com crash', 'Out through the glass: a giant DOT-COM STOCKS line rises then crashes. DARK DIP.'),
(39.6, '2001: a third leave', 'The office goes grey; two of six pack boxes and walk out.'),
(41.5, 'He spotted something', 'Reed at a slow "Loading video... 2%" bar. Push into the screen: WHITE FLASH.'),
(43.4, 'Faster every year', 'A light tunnel: data rushes through 1999, 2003, 2006 gates. WHITE FLASH.'),
(45.3, '2007: out of the TV', 'Out of the screen into a cosy living room; a family on the sofa.'),
(46.9, 'Streaming', 'Press play: the TV light washes over happy faces.'),
(49.0, 'No envelope, no store, no waiting', 'Three floating icons get crossed out one by one. DARK DIP.'),
(51.2, '2010: lights out', 'The megastore at dusk; the windows go dark one by one.'),
(52.7, 'Bankrupt', 'A STORE CLOSING banner drops; the 9,000 pins blink out. WHITE FLASH.'),
(56.9, '2013: stop buying', 'A film studio: a wall of other people\'s shows switches off.'),
(58.2, 'Make your own', 'The clapper snaps on a made-up thriller set; cameras dolly in. WHITE FLASH.'),
(60.5, 'Today', 'A night rooftop: someone watches a show on her phone.'),
(62.5, '325 million', 'Rise over the city: a giant counter rolls to 325,000,000+ ACCOUNTS.'),
(65.6, 'The $50M "no"', '"$50,000,000: what they wouldn\'t pay".'),
(67.6, 'Hundreds of billions', 'It rolls up to "$ HUNDREDS OF BILLIONS". DARK DIP.'),
(69.5, 'The last one', 'A pine-forest town in Oregon at dusk; one little video store left.'),
(72.0, 'OPEN', 'Push to the flickering OPEN sign. WHITE FLASH.'),
(73.6, '"...a CD in an envelope"', 'Out of the flash: the boardroom again, past Reed\'s mint CD envelope on the table.'),
(75.6, 'LOOP', 'Reed starts sliding the $50M folder: the last frame IS frame 1.'),
]
beats = cold + [(t + CO, a, b) for t, a, b in beats]
BLK = 'fonts/Inter-Black.otf'
fb, ft, fh = ImageFont.truetype(BLK, 30), ImageFont.truetype(BLK, 22), ImageFont.truetype(BLK, 30)
fr = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
cw, ch, cap, cols = 360, 640, 150, 5
rows = (len(beats) + cols - 1) // cols
W = Image.new('RGB', (cols * cw + (cols + 1) * 12, rows * (ch + cap) + (rows + 1) * 12 + 90), '#141414')
d = ImageDraw.Draw(W)
d.text((16, 24), "NETFLIX'S MASTER PLAN: v2 storyboard: cold open + energetic camera (stills from the real 3D world)", font=fh, fill='#f2c94c')
def wrap(text, font, w):
    out, line = [], ''
    for word in text.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=font) <= w: line = t
        else: out.append(line); line = word
    out.append(line); return out
if len(sys.argv) > 2: print(','.join(str(round(t * 30)) for t, *_ in beats)); sys.exit()
for i, (t, title, desc) in enumerate(beats):
    f = round(t * 30); r, c = divmod(i, cols); x = 12 + c * (cw + 12); y = 102 + r * (ch + cap + 12)
    W.paste(Image.open(f'{D}/f{f:04d}.jpg').resize((cw, ch), Image.LANCZOS), (x, y))
    d.rectangle([x, y, x + 86, y + 36], fill='#000'); d.text((x + 8, y + 3), f'{t:04.1f}s', font=fb, fill='#fff')
    d.text((x + 6, y + ch + 8), f'{i + 1}. ' + title, font=ft, fill='#f2c94c')
    for k, l in enumerate(wrap(desc, fr, cw - 10)[:4]): d.text((x + 6, y + ch + 40 + k * 26), l, font=fr, fill='#e8e8e8')
W.save('../storyboard.jpg', quality=88)
