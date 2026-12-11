# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 72 (2.4 s): you in a low stance, fists up; the grumpy boulder hovers beside you.
# One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t,c)=>({pos:c.pos.clone().set(11.4,0.85,11.2),look:c.look.clone().set(11.4,1.45,6.1),fov:54,roll:0}))"
#   node render.js render <dir> 72 1  (then copy f0072.jpg to build/thumb_base.jpg)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('ROCK', WHITE), ('POWERS?!', YEL), 'HOUSE IN 5 SECONDS', (540, 1480), None)
print('wrote', H.parent / 'thumbnail.jpg')
