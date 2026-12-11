# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: THE reaction to the waving wallpaper (31.0 s) pulled back 1.3x: both hands up, mouth open, the flower behind. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(1.3)), look: c.look.clone().add(new c.look.constructor(0, -0.05, 0)), fov: 40, roll: 0 }))"
#   node render.js render <dir> 930 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('NO SLEEP', WHITE), ('3 DAYS?!', YEL), "HALLUCINATING", (540, 1500), (120, 790))
print('wrote', H.parent / 'thumbnail.jpg')
