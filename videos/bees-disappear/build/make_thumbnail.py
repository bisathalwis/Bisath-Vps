# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: the "I'm the lunch" moment (31.5 s) pulled back 1.8x from straight above: hands on cheeks, eyes wide,
# the ant carpet all around you. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(1.8)), look: c.look.clone(), fov: 40, roll: 0 }))"
#   node render.js render <dir> 945 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('HOW MANY ANTS', WHITE), ('TO CARRY ME?!', YEL), "I'M THE LUNCH?!", (540, 1400), (560, 1040))
print('wrote', H.parent / 'thumbnail.jpg')
