# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py. thumb_base.jpg: your house flying under the balloon cloud (you on the porch), rendered with
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => { const d = c.pos.clone().sub(c.look).normalize(); const look = c.look.clone();
#     look.y += 6; const pos = c.look.clone().addScaledVector(d, 30); pos.y -= 2; return { pos, look, fov: 60, roll: -3 * Math.PI / 180 }; })"
#   node render.js render <dir> 1008 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('10 MILLION', YEL), ('BALLOONS?!', WHITE), 'YOUR HOUSE', (720, 1500), (470, 1250))
print('wrote', H.parent / 'thumbnail.jpg')
