# python3 build/make_thumbnail.py -> ../covers/{a-eating,b-grains,c-sea}.jpg (+ *_grid.jpg): 3 test covers (house rule 13).
# Bases: clean stills from the real scene (CLEAN=1 STILL=1 node render.js render _work/th<A|B|C> <frame> 1)
#   A: frame 12 (on the beach, leg trapped, hands up, cliffs & pilings behind)
#   B: frame 720 (underground between giant quartz sand grains holding the shoe)
#   C: frame 1005 (sea rushing in, hat floating, helper calling for help)
import sys
from pathlib import Path
H = Path(__file__).resolve().parent
sys.path.insert(0, str(H.parents[1] / '_thumbs'))
from whatif_thumb import make, YEL, WHITE  # noqa: E402
W, O = H / '_work', H.parent / 'covers'
O.mkdir(exist_ok=True)
make(W / 'thA' / 'f0012.jpg', O / 'a-eating.jpg', ("IT'S", WHITE), ('EATING ME', YEL), 'QUICKSAND', (540, 1540), None)
make(W / 'thB' / 'f0720.jpg', O / 'b-grains.jpg', ("WHAT'S", WHITE), ('HOLDING ME?', YEL), 'UNDER THE SAND', (540, 1540), None)
make(W / 'thC' / 'f1005.jpg', O / 'c-sea.jpg', ("DON'T", WHITE), ('PULL ME', YEL), 'TRUE SCIENCE', (540, 1540), None)
