# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: you grinning in the waiting room, ticket up, endless rows of men behind you. One clean still:
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(3001.95, 1.45, 1.75), look: c.look.clone().set(3001.5, 1.25, -0.6), fov: 56, roll: 0 }))"
#   node render.js render <dir> 188 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('EVERY MAN', WHITE), ('GONE?!', YEL), '4 BILLION MEN... HERE?', (540, 700), (190, 880))
print('wrote', H.parent / 'thumbnail.jpg')
