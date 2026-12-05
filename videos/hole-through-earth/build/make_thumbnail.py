# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py. thumb_base.jpg: you falling down the glowing tunnel through the hot core, rendered with
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(0.7)),
#     look: c.look.clone(), fov: c.fov, roll: c.roll || 0 }))"  node render.js render <dir> 258 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('FALL THROUGH', WHITE), ('THE EARTH?!', YEL), '38 MINUTES', (540, 1530))
print('wrote', H.parent / 'thumbnail.jpg')
