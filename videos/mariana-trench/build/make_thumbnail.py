# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: you on the Moon in your shirt, coffee in hand, shocked, the lander and the black sky behind you. One clean still:
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(0.75, 1.3, 2.05), look: c.look.clone().set(0.05, 1.95, 0.0), fov: 56, roll: 0 }))"
#   node render.js render <dir> 98 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('15 SECONDS', WHITE), ('ON THE MOON?!', YEL), 'NO SPACESUIT!', (720, 950), (560, 1440))
print('wrote', H.parent / 'thumbnail.jpg')
