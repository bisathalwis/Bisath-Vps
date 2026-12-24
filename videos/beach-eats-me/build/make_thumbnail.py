# python3 build/make_thumbnail.py -> ../covers/{a-robbing,b-secret,c-twelvedays}.jpg (+ *_grid.jpg): 3 test covers (house rule 13).
# Bases: clean stills from the real scene (CLEAN=1 STILL=1 SAMPLES=32 node render.js render _work/th<A|B|C> <frame> 1) with CAMMOD:
#   A f0002: (t,c)=>{const v=(x,y,z)=>c.pos.clone().set(x,y,z);return {...c,pos:v(-0.10,1.42,2.62),look:v(-0.20,1.42,0.05),fov:41,roll:0}}
#   B f0540: look raised by 0.16 of the distance      C f1190: look raised by 0.05 of the distance
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
W, O = H / '_work', H.parent / 'covers'
O.mkdir(exist_ok=True)
make(W / 'thA' / 'f0002.jpg', O / 'a-robbing.jpg', ("SHE'S", WHITE), ('ROBBING ME', YEL), 'FOR A FISH', (540, 1540), None)
make(W / 'thB' / 'f0540.jpg', O / 'b-secret.jpg', ('HER', WHITE), ('SECRET', YEL), 'UNDER A ROCK', (540, 1540), None)
make(W / 'thC' / 'f1190.jpg', O / 'c-twelvedays.jpg', ('12 DAYS', YEL), ('LATER', WHITE), 'TRUE STORY', (540, 1540), None)
