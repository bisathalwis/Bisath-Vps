# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: the "wasps are still here" reaction (29.47 s) pulled back 1.35x: your "oh no" face, the wasp hovering
# at your toast. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(1.35)), look: c.look.clone().add(new c.look.constructor(0, -0.08, 0)), fov: 40, roll: 0 }))"
#   node render.js render <dir> 884 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('I DELETED', WHITE), ('EVERY BEE?!', YEL), "WASPS: STILL HERE", (540, 1150), (600, 545))
print('wrote', H.parent / 'thumbnail.jpg')
