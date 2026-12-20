# python3 build/make_thumbnail.py -> ../thumbnail_A.jpg, _B.jpg, _C.jpg (+ *_grid.jpg previews): 3 test covers (house rule 13),
# on the series template videos/_thumbs/whatif_thumb.py. Bases are clean stills from the real render:
#   CLEAN=1 STILL=1 node render.js render _work/th 30,1290,1395 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C = H / '_work' / 'th'
make(C / 'f0030.jpg', H.parent / 'thumbnail_A.jpg', ('IT REFUSED', WHITE), ('TO BITE', YEL), 'NO BLOOD', (330, 1180), (500, 700))
make(C / 'f1395.jpg', H.parent / 'thumbnail_B.jpg', ('REWIRE', WHITE), ('OR ERASE?', YEL), 'YOUR VOTE', (540, 1230), (340, 860))
make(C / 'f1290.jpg', H.parent / 'thumbnail_C.jpg', ('THIS ONE', YEL), ('NEVER BITES', WHITE), 'IT EATS MOSQUITOES', (540, 1200), (520, 760))
print('wrote 3 covers')
