# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: frame 655 (21.8 s) from a low angle: you stand beside the floppy tower that has just hit the ceiling.
# One clean still:
#   CLEAN=1 STILL=1 CAMMOD="((t,c)=>({pos:c.pos.clone().set(0.95,0.6,1.9),look:c.look.clone().set(0.6,1.55,0.2),fov:62,roll:0}))"
#   node render.js render <dir> 655 1  (then copy f0655.jpg to build/thumb_base.jpg)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('FLOPPY', WHITE), ('PHOTOS?!', YEL), '≈ 6,000 DISKS', (300, 860), (770, 760))
print('wrote', H.parent / 'thumbnail.jpg')
