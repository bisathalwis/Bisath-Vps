# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 331 (11.0 s): in the cargo hold, the box in x-ray, you inside with your arms spread.
# One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t,c)=>({pos:c.pos.clone().set(300.25,1.2,2.75),look:c.look.clone().set(300.2,1.32,0.2),fov:58,roll:0}))"
#   node render.js render <dir> 331 1  (then copy f0331.jpg to build/thumb_base.jpg)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('MAILING', WHITE), ('MYSELF?!', YEL), 'NO MIDDLE SEAT', (540, 1480), None)
print('wrote', H.parent / 'thumbnail.jpg')
