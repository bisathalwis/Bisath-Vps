# python3 build/make_thumbnail.py -> ../covers/{a-slice,b-stadium,c-toolate}.jpg (+ *_grid.jpg): 3 test covers (house rule 13).
# Bases are clean stills from the real scene, in _work/th (see STAGES.md for the render line).
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C, O = H / '_work' / 'th', H.parent / 'covers'
O.mkdir(exist_ok=True)
make(C / 'a.jpg', O / 'a-slice.jpg', ("THEY'RE", WHITE), ('CLIMBING', YEL), 'UNDER 1 SECOND', (540, 1430), None)
make(C / 'b.jpg', O / 'b-stadium.jpg', ('NO SEATS', YEL), ('FOR GARY', WHITE), 'WRONG BODY', (540, 1530), None)
make(C / 'c.jpg', O / 'c-toolate.jpg', ('5 SECONDS?', WHITE), ('TOO LATE', YEL), 'GARY SAYS HI', (540, 1540), None)
