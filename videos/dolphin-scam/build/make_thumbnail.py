# python3 build/make_thumbnail.py -> ../covers/{a-oneleft,b-axe,c-gone}.jpg (+ *_grid.jpg): 3 test covers (house rule 13).
# Bases are clean stills from the real scene, tilted up so the face sits under the words:
#   CAMMOD='(t,c)=>{const d=c.pos.distanceTo(c.look);const k=t<14?0.17:t<26?0.16:0.05;return {...c,look:c.look.clone().add({x:0,y:d*k,z:0}),pos:c.pos.clone()}}' \
#   CLEAN=1 STILL=1 node render.js render _work/th 391,745,994 3
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C, O = H / '_work' / 'th', H.parent / 'covers'
O.mkdir(exist_ok=True)
make(C / 'f0391.jpg', O / 'a-oneleft.jpg', ('ONE ROPE', WHITE), ('LEFT', YEL), 'SOMEONE IS UP THERE', (540, 1540), None)
make(C / 'f0994.jpg', O / 'b-axe.jpg', ('HE HAS', WHITE), ('AN AXE', YEL), 'ON MY ELEVATOR', (540, 1540), None)
make(C / 'f0745.jpg', O / 'c-gone.jpg', ('LAST ROPE', WHITE), ('GONE', YEL), 'NOW WHAT?', (540, 1540), None)
