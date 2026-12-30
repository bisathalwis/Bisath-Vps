import sys, glob
from PIL import Image, ImageDraw
d=sys.argv[1]; cols=int(sys.argv[2]) if len(sys.argv)>2 else 5
fs=sorted(glob.glob(d+'/f*.jpg'))
w,h=270,480
rows=(len(fs)+cols-1)//cols
W=Image.new('RGB',(w*cols,h*rows))
for k,f in enumerate(fs):
    im=Image.open(f).resize((w,h)); dr=ImageDraw.Draw(im)
    n=int(f.split('/f')[-1][:4]); dr.text((6,6),f'{n} t={n/30:.2f}',fill=(255,255,0))
    W.paste(im,(w*(k%cols),h*(k//cols)))
W.save(d+'/sheet.jpg',quality=88)
