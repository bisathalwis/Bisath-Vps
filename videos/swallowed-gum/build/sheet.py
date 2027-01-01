"""python3 sheet.py out.jpg cols width f1.jpg f2.jpg ... : a contact sheet"""
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); im=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; h=round(w*im[0].height/im[0].width); S=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
for i,m in enumerate(im): S.paste(m.resize((w,h),Image.LANCZOS),(w*(i%c),h*(i//c)))
S.save(o,quality=90)
