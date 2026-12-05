# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: you mid-sip on your street while Gran POOFs into sparkles beside you. Two clean stills with the same
#   camera, rendered with
#   CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(2.2, 1.5, 3.0), look: c.look.clone().set(0.04, 1.38, 0.92), fov: 54, roll: 0 }))"
#   node render.js render <dir> 37 1   (Gran mid-POOF)   and   ... 42 1   (your shocked face)
#   joined left/right with a soft 60 px seam at x = 560 (Gran from frame 37, you from frame 42).
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('EVERY WOMAN', WHITE), ('GONE?!', YEL), '4 BILLION... POOF!', (540, 1500), (345, 935))
print('wrote', H.parent / 'thumbnail.jpg')
