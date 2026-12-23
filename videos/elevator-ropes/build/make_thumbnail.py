# python3 build/make_thumbnail.py -> ../covers/{a-stop,b-tryit,c-whoisthat}.jpg (+ *_grid.jpg): 3 test covers (house rule 13).
# Bases are clean stills from the real scene: CLEAN=1 STILL=1 node render.js render _work/th 36,215,1016 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C, O = H / '_work' / 'th', H.parent / 'covers'
O.mkdir(exist_ok=True)
make(C / 'f0036.jpg', O / 'a-stop.jpg', ('MAKE IT', WHITE), ('STOP', YEL), 'NO OFF SWITCH', (540, 1510), None)
make(C / 'f0215.jpg', O / 'b-tryit.jpg', ('TRY IT', YEL), ('RIGHT NOW', WHITE), 'FEEL ANYTHING?', (540, 1530), None)
make(C / 'f1016.jpg', O / 'c-whoisthat.jpg', ('WHO IS', WHITE), ('THAT?', YEL), 'INSIDE YOUR BRAIN', (540, 1540), None)
