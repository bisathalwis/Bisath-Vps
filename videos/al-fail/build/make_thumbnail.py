# python3 build/make_thumbnail.py -> ../thumbnail_A.jpg, _B.jpg, _C.jpg (+ *_grid.jpg previews): 3 test covers (house rule 13),
# on the series template videos/_thumbs/whatif_thumb.py. Bases are clean stills from the real render:
#   CLEAN=1 STILL=1 node render.js render _work/clean 177,510,1083 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C = H / '_work' / 'clean'
make(C / 'f0177.jpg', H.parent / 'thumbnail_A.jpg', ('FAILED MY', WHITE), ('A/L EXAM', YEL), "AMMA'S SLIPPER", (720, 1580), (965, 885))
make(C / 'f0510.jpg', H.parent / 'thumbnail_B.jpg', ('HER SON', WHITE), ("GOT 3 A'S", YEL), 'THE AUNTY NEXT DOOR', (540, 1260), None)
make(C / 'f1083.jpg', H.parent / 'thumbnail_C.jpg', ('1 IN 3', YEL), ("DON'T QUALIFY", WHITE), 'THE 2023 A/L', (540, 1350), None)
print('wrote 3 covers')
