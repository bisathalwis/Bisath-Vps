# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 1 (1.0 s) from a low side angle: you stand arms wide in front of the wide-open fridge, its
# cartoon face grinning beside yours, the wall thermometer just behind you. One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t, c) => ({ pos: c.pos.clone().set(-0.5, 1.2, 1.55), look: c.look.clone().set(0.32, 1.68, -0.9), fov: 60, roll: 0 }))"
#   node render.js render <dir> 30 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('OPEN FRIDGE', WHITE), ('= AIR-CON?!', YEL), 'FREE AIR-CON?', (600, 1500), (250, 1300))
print('wrote', H.parent / 'thumbnail.jpg')
