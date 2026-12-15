# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 1's scene (1.0 s): you laughing, the professor pointing at the Moon, his little rocket on its stand,
# the 1969 trail heading for the Moon. Pulled back 1.15x and tilted up 0.5 m so the Moon sits under the headline:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(1.15)).add(new c.look.constructor(0, 0.15, 0)), look: c.look.clone().add(new c.look.constructor(0, 0.5, 0)), fov: c.fov, roll: 0 }))"
#   node render.js render <dir> 30 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('THEY LAUGHED', WHITE), ('AT HIS ROCKET', YEL), "TO THE MOON?!", (330, 900), (720, 720))
print('wrote', H.parent / 'thumbnail.jpg')
