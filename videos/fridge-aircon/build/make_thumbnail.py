# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: the frozen strike (15.5 s) from a low angle: the branching bolt hits the rod, your phone glows on its
# stand, and you point up at it in your yellow boots. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(2.0, 0.45, 4.6), look: c.look.clone().set(0.0, 5.2, -1.4), fov: 84, roll: 0 }))"
#   node render.js render <dir> 465 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('CHARGING WITH', WHITE), ('LIGHTNING?!', YEL), '1 BOLT = 50 YEARS?', (380, 1010), (520, 1470))
print('wrote', H.parent / 'thumbnail.jpg')
