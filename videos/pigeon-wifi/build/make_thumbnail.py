# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 258 (8.6 s): you beside the open window; the pigeon on the sill, the 2 TB card on her leg.
# One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t,c)=>({pos:c.pos.clone().set(1.0,1.1,0.05),look:c.look.clone().set(1.0,1.42,-1.75),fov:66,roll:0}))"
#   node render.js render <dir> 258 1  (then copy f0258.jpg to build/thumb_base.jpg)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('PIGEON', WHITE), ('WIFI?!', YEL), '2 TB ON HER LEG', (560, 1520), (835, 1320))
print('wrote', H.parent / 'thumbnail.jpg')
