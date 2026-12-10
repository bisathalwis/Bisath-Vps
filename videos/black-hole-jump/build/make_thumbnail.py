# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: THE noodle reaction (22.5 s) pulled back 1.35x: your long noodle face, eyes wide. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(1.35)), look: c.look.clone().add(new c.look.constructor(0, -0.15, 0)), fov: 40, roll: 0 }))"
#   node render.js render <dir> 675 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('BLACK HOLE', WHITE), ('NOODLE?!', YEL), "SPAGHETTIFICATION", (540, 1560), (700, 1100))
print('wrote', H.parent / 'thumbnail.jpg')
