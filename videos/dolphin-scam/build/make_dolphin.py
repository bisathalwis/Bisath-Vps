"""Sculpts the bottlenose dolphin of episode 26: one seamless skin from a signed distance field, then marching cubes,
decimation, exact normals from the field, painted colours and bone weights. Our own model, from published proportions.
Axes: x right, y up, z forward (nose at z = +1.25). s = 1.25 - z = distance from the nose tip. Metres, 2.5 m long.
Usage: python3 make_dolphin.py  -> assets/dolphin/{dolphin.json,dolphin.bin}
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator as Pch
from skimage.measure import marching_cubes
import pyfqmr
OUT = Path(__file__).parent / 'assets' / (sys.argv[2] if len(sys.argv) > 2 else 'dolphin'); OUT.mkdir(parents=True, exist_ok=True)
H = float(sys.argv[1]) if len(sys.argv) > 1 else 0.003
S = np.array([0, .008, .03, .06, .10, .125, .15, .19, .25, .33, .42, .5, .65, .8, 1.0, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9, 2.05, 2.18, 2.30, 2.38, 2.44])
TOP = np.array([-.022, -.010, .003, .010, .018, .038, .070, .108, .138, .160, .180, .192, .214, .231, .243, .238, .218, .190, .160, .130, .102, .078, .058, .036, .022, .010])
BOT = np.array([-.026, -.040, -.050, -.058, -.069, -.076, -.083, -.096, -.114, -.136, -.156, -.171, -.194, -.208, -.216, -.212, -.198, -.172, -.139, -.104, -.074, -.049, -.032, -.018, -.012, -.006])
WID = np.array([.002, .017, .029, .037, .046, .055, .069, .088, .110, .134, .154, .168, .188, .201, .206, .198, .180, .152, .120, .087, .058, .037, .026, .020, .015, .006])
top, bot, wid = Pch(S, TOP), Pch(S, BOT), Pch(S, WID)
LIP = Pch([0, .03, .10, .17, .215, .25, .275, .40], [-.022, -.025, -.030, -.033, -.027, -.012, .004, .02])   # the "smile"
HINGE_S, GAP = .275, .016
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
smax = lambda a, b, k: -smin(-a, -b, k)

def poly(ctrl, n=14):   # closed outline from quadratic bezier pieces [(p0, c, p1), ...]
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    return np.concatenate([(1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(c) + t ** 2 * np.array(b) for a, c, b in ctrl])
def sd_poly(P, u, v):
    d = np.full(u.shape, 1e9, np.float32); sg = np.ones(u.shape, np.float32); n = len(P)
    for i in range(n):
        a, b = P[i], P[i - 1]; ex, ey = b - a; wx, wy = u - a[0], v - a[1]; k = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1)
        d = np.minimum(d, (wx - ex * k) ** 2 + (wy - ey * k) ** 2); c1, c2, c3 = v >= a[1], v < b[1], ex * wy > ey * wx; f = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); sg = np.where(f, -sg, sg)
    return sg * np.sqrt(d)
def fin(P, u, v, w, T, R):   # a flat fin with a round leading edge: thick inside, thin at its outline
    d = sd_poly(P, u, v); th = T * np.sqrt(np.clip(-d / R, 0, 1) * (2 - np.clip(-d / R, 0, 1)))
    return np.where(d < 0, (np.abs(w) - th) * .8, np.sqrt(w * w + np.maximum(d, 0) ** 2))
DORSAL = poly([((.93, .19), (1.10, .275), (1.205, .395)), ((1.205, .395), (1.255, .450), (1.335, .462)), ((1.335, .462), (1.262, .395), (1.262, .325)), ((1.262, .325), (1.268, .26), (1.32, .19)), ((1.32, .19), (1.12, .16), (.93, .19))])
FLIP = poly([((-.075, -.05), (-.082, .06), (-.060, .15)), ((-.060, .15), (-.030, .29), (.085, .385)), ((.085, .385), (.085, .30), (.068, .22)), ((.068, .22), (.050, .10), (.062, -.05)), ((.062, -.05), (0, -.08), (-.075, -.05))])   # u back along the chord, v out along the span
FLUKE = poly([((2.20, 0.0), (2.255, .035), (2.33, .13)), ((2.33, .13), (2.42, .255), (2.525, .305)), ((2.525, .305), (2.47, .20), (2.462, .11)), ((2.462, .11), (2.468, .04), (2.432, 0.0)), ((2.432, 0.0), (2.3, -.03), (2.20, 0.0))])
FR = np.array([.150, -.118, .60])                                        # flipper root (x, y, s)
fd = np.array([.70, -.46, .52]); fd /= np.linalg.norm(fd); fu = np.array([0, .10, 1.0]); fu -= fd * (fu @ fd); fu /= np.linalg.norm(fu); fn = np.cross(fd, fu)
EYE = np.array([0.0, .014, .325]); EYE[0] = 0.1185

def field(x, y, s, mouth=True):
    ax = np.abs(x); sc = np.clip(s, 0, 2.44); t, b, w = top(sc).astype(np.float32), bot(sc).astype(np.float32), wid(sc).astype(np.float32)
    cy, h = (t + b) / 2, np.maximum((t - b) / 2, .002); w = np.maximum(w, .002)
    n = 2 + .25 * np.exp(-((s - .08) / .07) ** 2); q = (np.abs(x / w) ** n + np.abs((y - cy) / h) ** n) ** (1 / n)
    f = (q - 1) * np.minimum(w, h) * 1.0; f = np.where(q > 1, np.minimum(f, (q - 1) * np.minimum(w, h) + 0), f)
    end = np.maximum(np.maximum(-s, s - 2.44), 0); f = np.sqrt(np.maximum(f, 0) ** 2 + end ** 2) + np.minimum(f, 0)
    f = f - .010 * np.exp(-(((s - .30) / .05) ** 2 + ((y - .004) / .035) ** 2)) * (ax > .05)      # the cheek under the eye
    f = f + .007 * np.exp(-((s - .128) / .012) ** 2) * np.clip((y + .01) / .03, 0, 1)               # the crease where the beak meets the melon
    f = smin(f, fin(DORSAL, s, y, x, .021, .075), .045)
    rx, ry, rs = ax - FR[0], y - FR[1], s - FR[2]; U = rx * fu[0] + ry * fu[1] + rs * fu[2]; V = rx * fd[0] + ry * fd[1] + rs * fd[2]; N = rx * fn[0] + ry * fn[1] + rs * fn[2]
    f = smin(f, fin(FLIP, U, V, N, .0195, .050), .030)
    f = smin(f, fin(FLUKE, s, ax, y - .004, .017, .060), .030)
    if mouth:
        lip = LIP(np.clip(s, 0, .4)).astype(np.float32); g = GAP * np.clip((HINGE_S - s) / HINGE_S, 0, 1)
        slab = np.maximum(np.abs(y - lip + g / 2) - g / 2 - .0002, s - HINGE_S); f = smax(f, -slab, .0025)
        # lips: a faint roll along the line
        f = f - .0022 * np.exp(-((np.abs(y - lip + g / 2) - g / 2 - .005) / .0035) ** 2) * np.clip((HINGE_S + .01 - s) / .04, 0, 1) * (s > .0)
    e = np.sqrt(((ax - EYE[0] + .004) / 1.0) ** 2 + (y - EYE[1]) ** 2 + ((s - EYE[2])) ** 2); f = smin(f, e - .0215, .012)            # brow and lids
    f = smax(f, -(np.sqrt(((ax - EYE[0] - .013) / .016) ** 2 + ((y - EYE[1]) / .0085) ** 2 + ((s - EYE[2]) / .0135) ** 2) - 1) * .0085, .002)
    a = np.sqrt(x ** 2 + ((s - .372)) ** 2); f = smax(f, -np.maximum(np.abs(a - .021) - .0028, np.maximum(np.abs(y - top(np.clip(.36, 0, 1))) - .010, (s - .368))), .003)   # the blowhole: a crescent, open to the front
    return f

if __name__ == '__main__':
    # only bricks near the skin are computed finely; the rest just needs the right sign
    from multiprocessing import Pool
    B = 8; nx, ny, ns = [int(np.ceil(L / H / B)) * B + 1 for L in (1.04, .87, 2.59)]; xs, ys, ss = [np.float32(o + H * np.arange(n)) for o, n in ((-.52, nx), (-.37, ny), (-.03, ns))]
    bx, by, bs = [np.arange(0, n - 1, B) for n in (nx, ny, ns)]; CX, CY, CS = np.meshgrid(xs[bx] + H * B / 2, ys[by] + H * B / 2, ss[bs] + H * B / 2, indexing='ij'); fc = field(CX.ravel(), CY.ravel(), CS.ravel())
    near = np.abs(fc) < H * B * 1.6; V = np.repeat(np.repeat(np.repeat(np.sign(fc).reshape(CX.shape).astype(np.float32), B, 0), B, 1), B, 2); V = np.pad(V, ((0, 1),) * 3, mode='edge'); BI = np.stack(np.meshgrid(bx, by, bs, indexing='ij'), -1).reshape(-1, 3)[near]
    r = np.arange(B); I = (BI[:, None, :] + np.stack(np.meshgrid(r, r, r, indexing='ij'), -1).reshape(1, -1, 3)).reshape(-1, 3); print('bricks', near.sum(), 'of', near.size, 'points', len(I), flush=True)
    with Pool(4) as pool: V[I[:, 0], I[:, 1], I[:, 2]] = np.concatenate(pool.starmap(field, [(xs[q[:, 0]], ys[q[:, 1]], ss[q[:, 2]]) for q in np.array_split(I, 48)]))
    P, F, _, _ = marching_cubes(V, 0.0); del V; P = P * H + np.array([xs[0], ys[0], ss[0]])
    # keep the biggest piece
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P),) * 2)); big = np.bincount(lab).argmax(); F = F[lab[F[:, 0]] == big]
    print('marching cubes', len(P), len(F))
    m = pyfqmr.Simplify(); m.setMesh(P, F); m.simplify_mesh(target_count=int(130000 * min(1, (.003 / H) ** 2) + 40000), aggressiveness=5, preserve_border=True, verbose=0); P, F, _ = m.getMesh(); P = np.asarray(P, np.float64); F = np.asarray(F)
    fv = lambda p: field(*p.T).astype(np.float64)
    def grad(p, e=.0016): return np.stack([fv(p + e * d) - fv(p - e * d) for d in np.eye(3)], 1) / (2 * e)
    for _ in range(3): g = grad(P); P -= np.clip(fv(P) / np.maximum((g * g).sum(1), .05), -.0012, .0012)[:, None] * g
    G = grad(P); G /= np.linalg.norm(G, axis=1, keepdims=True) + 1e-12
    # geometric normals where the field's own are doubtful (thin fin edges, inside the lips)
    fnm = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); gn = np.zeros_like(P)
    for i in range(3): np.add.at(gn, F[:, i], fnm)
    if (gn * G).sum() < 0: F = F[:, ::-1]; gn = -gn
    gn /= np.linalg.norm(gn, axis=1, keepdims=True) + 1e-12; bad = np.clip((.80 - (gn * G).sum(1)) / .3, 0, 1)[:, None]; G = G * (1 - bad) + gn * bad; G /= np.linalg.norm(G, axis=1, keepdims=True)
    x, y, s = P.T; ax = np.abs(x); sm = lambda v: (lambda c: c * c * (3 - 2 * c))(np.clip(v, 0, 1))
    # ---- colour (linear): dark cape, grey flanks, pale belly
    rng = np.random.default_rng(3); W = rng.normal(size=(40, 3)) * 9; ph = rng.uniform(0, 6.28, 40); noise = np.sin(P @ W.T + ph).mean(1) * 2.2
    hh = (y - bot(np.clip(s, 0, 2.44))) / np.maximum(top(np.clip(s, 0, 2.44)) - bot(np.clip(s, 0, 2.44)), .02); hh = np.clip(hh, 0, 1.0); hh = np.where(s > 2.2, .75, hh)
    col = np.array([.040, .050, .062])[None] * np.ones((len(P), 1)); mid = np.array([.115, .135, .155]); pale = np.array([.52, .465, .445])
    capeL = .66 - .16 * np.exp(-((s - .95) / .3) ** 2) + .05 * noise; k = sm((capeL + .10 - hh) / .22)[:, None]; col = col * (1 - k) + mid * k
    belly = .265 - .05 * sm((s - 1.3) / .5) + .10 * np.exp(-((s - .20) / .12) ** 2) + .03 * noise; k = sm((belly + .06 - hh) / .13)[:, None] * (1 - .55 * sm((s - 1.85) / .3)[:, None]); col = col * (1 - k) + pale * k
    fin_ = sm((ax - .215) / .05) * (s > .5) * (s < 1.1) + sm((y - top(np.clip(s, 0, 2.44)) - .02) / .04) * (s > .8) + sm((s - 2.24) / .08); k = np.clip(fin_, 0, 1)[:, None]; col = col * (1 - k) + np.array([.036, .045, .056]) * k
    un = sm((-G[:, 1] - .3) / .5) * np.clip(sm((s - 2.24) / .08), 0, 1); col = col * (1 - .35 * un[:, None]) + mid * .35 * un[:, None]
    lipv = LIP(np.clip(s, 0, .4)); gp = GAP * np.clip((HINGE_S - s) / HINGE_S, 0, 1); inm = (np.abs(y - lipv + gp / 2) < gp / 2 + .0016) & (s < HINGE_S + .002)
    deep = inm & (-fv2 > .004 if (fv2 := field(x.astype(np.float32), y.astype(np.float32), s.astype(np.float32), mouth=False)) is not None else inm)
    lower = (y < lipv) & (s < .30); k = (sm((lipv - y) / .022) * sm((.30 - s) / .08) * (s > .012))[:, None] * .75; col = col * (1 - k) + pale * k       # the pale lower jaw
    k = (np.exp(-((np.abs(y - lipv + gp / 2) - gp / 2) / .0030) ** 2) * (s < HINGE_S + .006))[:, None] * .60; col = col * (1 - k) + np.array([.055, .058, .064]) * k
    ed = np.sqrt((s - EYE[2]) ** 2 + ((y - EYE[1]) * 1.25) ** 2) * (ax > .06) + 9 * (ax <= .06); k = (np.exp(-(ed / .024) ** 2))[:, None] * .72; col = col * (1 - k) + np.array([.045, .048, .054]) * k
    dl = np.abs((y + .008) + (s - .34) * .36); k = (np.exp(-(dl / .012) ** 2) * sm((s - .33) / .04) * sm((.60 - s) / .10) * (ax > .05))[:, None] * .38; col = col * (1 - k) + np.array([.075, .085, .096]) * k   # eye-to-flipper stripe
    col *= (1 + .10 * noise)[:, None]; col[deep] = np.array([.42, .20, .185]) * (1 - .45 * sm((s[deep] - .08) / .17))[:, None]
    bh = (np.sqrt(x ** 2 + (s - .372) ** 2) < .030) & (y > .12) & (fv2 < -.0025); col[bh] = [.018, .018, .02]
    # ---- bones
    J = [('chest', .72), ('head', .43), ('b1', 1.02), ('b2', 1.26), ('b3', 1.48), ('b4', 1.68), ('b5', 1.86), ('b6', 2.02), ('b7', 2.17), ('fluke', 2.30)]
    chain = ['head', 'chest', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'fluke']; sj = np.array([.43, .72, 1.02, 1.26, 1.48, 1.68, 1.86, 2.02, 2.17, 2.30]); names = chain + ['jaw', 'flipL', 'flipL2', 'flipR', 'flipR2']
    # segment i covers joint i .. joint i+1 for the tail; the head bone pivots at its own joint and covers what is in front of it
    Wt = np.zeros((len(P), len(names))); mids = np.concatenate([[.50], (sj[1:-1] + sj[2:]) / 2 * 0 + sj[2:]])   # borders between bones
    bnd = [.47] + list(sj[2:]); blend = [.11] + [.10] * (len(bnd) - 1); c = [1 - sm((s - b + w) / (2 * w)) for b, w in zip(bnd, blend)]
    prev = np.zeros(len(P));
    for i in range(len(chain)): cu = c[i] if i < len(c) else np.ones(len(P)); Wt[:, i] = np.clip(cu - prev, 0, 1); prev = np.maximum(prev, cu)
    jw = np.where(s < HINGE_S, (y < lipv - gp * .5) * 1.0, sm((lipv - .012 - y) / .05)) * (1 - sm((s - .21) / .19)); jw = np.where(s < HINGE_S, (y < lipv - gp * .5) * (1 - sm((s - .21) / .19)), jw)
    Wt *= (1 - jw)[:, None]; Wt[:, names.index('jaw')] = jw
    V_ = (ax - FR[0]) * fd[0] + (y - FR[1]) * fd[1] + (s - FR[2]) * fd[2]; U_ = (ax - FR[0]) * fu[0] + (y - FR[1]) * fu[1] + (s - FR[2]) * fu[2]; N_ = np.abs((ax - FR[0]) * fn[0] + (y - FR[1]) * fn[1] + (s - FR[2]) * fn[2])
    fl = sm((V_ + .012) / .075) * (N_ < .06) * (np.abs(U_) < .16) * (s > .45) * (s < 1.0); f2 = sm((V_ - .12) / .12); Wt *= (1 - fl)[:, None]
    for nm, sd in (('flipL', x < 0), ('flipR', x >= 0)): Wt[:, names.index(nm)] = fl * (1 - f2) * sd; Wt[:, names.index(nm + '2')] = fl * f2 * sd
    o = np.argsort(-Wt, 1)[:, :4]; w4 = np.take_along_axis(Wt, o, 1); w4 /= w4.sum(1, keepdims=True)
    uv = np.stack([s / 2.5, np.arctan2(ax, y - (top(np.clip(s, 0, 2.44)) + bot(np.clip(s, 0, 2.44))) / 2) / np.pi], 1)
    pos = np.stack([x, y, 1.25 - s], 1); nor = np.stack([G[:, 0], G[:, 1], -G[:, 2]], 1); F = F[:, ::-1]                                  # s runs backwards, so the winding flips
    # teeth: root points along both jaws
    teeth = []
    for i in range(22):
        q = .014 + .0095 * i; yl = float(LIP(q)); w = float(wid(q)) * np.sqrt(max(0, 1 - ((yl - float(top(q) + bot(q)) / 2) / float((top(q) - bot(q)) / 2)) ** 2)) - .0085; g = GAP * (HINGE_S - q) / HINGE_S
        for sd in (-1, 1): teeth += [[sd * w, yl + .0005, 1.25 - q, 1], [sd * (w - .0012), yl - g - .0005, 1.25 - q - .0047, -1]]
    arrays, blob = {}, b''
    for n, a, ty in (('pos', pos, 'float32'), ('nor', nor, 'float32'), ('col', col, 'float32'), ('uv', uv, 'float32'), ('si', o, 'uint16'), ('sw', w4, 'float32'), ('tri', F, 'uint32')):
        a = np.ascontiguousarray(a, dtype=ty); arrays[n] = [ty, len(blob), int(a.size)]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
    (OUT / 'dolphin.bin').write_bytes(blob)
    jy = lambda q: float((top(q) + bot(q)) / 2)
    json.dump({'arrays': arrays, 'names': names, 'joints': {**{n: [0, jy(q) if q < 2.3 else 0.004, 1.25 - q] for n, q in zip(chain, sj)}, 'jaw': [0, float(LIP(HINGE_S)), 1.25 - HINGE_S], 'flipR': [FR[0], FR[1], 1.25 - FR[2]], 'flipR2': [FR[0] + .17 * fd[0], FR[1] + .17 * fd[1], 1.25 - FR[2] - .17 * fd[2]]}, 'eye': [EYE[0] - .004, EYE[1], 1.25 - EYE[2]], 'teeth': teeth, 'jaw0': float(np.arctan2(GAP, HINGE_S)), 'flipDir': [fd[0], fd[1], -fd[2]]}, open(OUT / 'dolphin.json', 'w'))
    print('dolphin', len(P), 'vertices', len(F), 'triangles', round(len(blob) / 1e6, 1), 'MB; bounds', pos.min(0).round(3), pos.max(0).round(3), 'nan', np.isnan(blob and pos).sum())
