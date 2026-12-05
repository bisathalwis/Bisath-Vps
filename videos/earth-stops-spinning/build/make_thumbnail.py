# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: a clean still of you by the big red STOP button, your hand over it, the house behind. Rendered with
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(1.25, 59.35, 3.3), look: c.look.clone().set(-0.15, 59.55, 0.4), fov: 50, roll: 0 }))"
#   node render.js render <dir> 38 1   (frame 38 = just before the press)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('STOP THE', WHITE), ('EARTH?!', YEL), "YOU'D FLY 1,670 KM/H", (540, 1520), (300, 1080))
print('wrote', H.parent / 'thumbnail.jpg')
