# python3 build/make_thumbnail.py -> ../thumbnail_A.jpg, _B.jpg, _C.jpg (+ *_grid.jpg previews): 3 test covers (house rule 13),
# on the series template videos/_thumbs/whatif_thumb.py. Bases are clean stills from the real render:
#   CLEAN=1 STILL=1 node render.js render _work/clean 4,1500,350 1
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
C = H / '_work' / 'clean'
make(C / 'f0004.jpg', H.parent / 'thumbnail_A.jpg', ('EVERY MOSQUITO', WHITE), ('GONE?', YEL), 'POP!', (300, 1350), (520, 1020))
make(C / 'f1500.jpg', H.parent / 'thumbnail_B.jpg', ('WOULD YOU', WHITE), ('PRESS IT?', YEL), 'DELETE ALL MOSQUITOES', (540, 1150), (470, 1530))
make(C / 'f0350.jpg', H.parent / 'thumbnail_C.jpg', ('DEADLIEST', YEL), ('ANIMAL', WHITE), '#1 KILLER', (330, 1300), (690, 900))
print('wrote 3 covers')
