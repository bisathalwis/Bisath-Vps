# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 1 (1.0 s) from a low side angle: you stand smug behind the side table, the hamster sprinting
# in its wheel in front, the wall power panel behind. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t,c)=>({pos:c.pos.clone().set(-0.9,1.4,0.9),look:c.look.clone().set(0.2,1.4,-0.9),fov:55,roll:0}))"
#   node render.js render <dir> 30 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('HAMSTER', WHITE), ('POWER?!', YEL), '0.5 WATTS', (330, 1500), (800, 1380))
print('wrote', H.parent / 'thumbnail.jpg')
