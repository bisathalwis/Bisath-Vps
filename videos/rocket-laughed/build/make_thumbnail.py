# python3 build/make_thumbnail.py -> ../thumbnail.jpg (+ ../thumbnail_grid.jpg preview), with the series template
# videos/_thumbs/whatif_thumb.py (grid-safe headline, pill and arrow; see its docstring).
# thumb_base.jpg: you, worried, beside the newspaper pile with the correction slip on top (59.5 s). One clean still:
#   CLEAN=1 STILL=1 CAMMOD="(window.__noTags = true, null)" node render.js render <dir> 1786 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
make(H / 'thumb_base.jpg', H.parent / 'thumbnail.jpg', ('SORRY...', WHITE), ('49 YEARS LATE', YEL), "THE CORRECTION", (700, 1420), (880, 1070))
print('wrote', H.parent / 'thumbnail.jpg')
