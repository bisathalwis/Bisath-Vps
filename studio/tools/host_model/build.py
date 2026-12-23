"""Builds the realistic host's body from the MakeHuman base mesh (CC0) into one small binary the engine loads.

  pip download --no-deps anny==0.6.2 && unzip anny-*.whl -d x      # only its CC0 folders are used:
  python3 build.py x/anny/data ../../template/assets/host          # data/mpfb2 (MakeHuman) and data/faceunits01

What it does: mixes MakeHuman's shape sliders (RECIPE), subdivides once (Catmull-Clark), carries the 52 face
expressions and the bone weights through the same step, and writes host.bin + host.json.
"""
import sys, os, gzip, json
import numpy as np, scipy.sparse as sp
D, OUT = sys.argv[1], sys.argv[2]
M = D + '/mpfb2'
RECIPE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), sys.argv[3] if len(sys.argv) > 3 else 'recipe.json')))

V, VT, F, FT, G, cur = [], [], [], [], [], None
for l in open(M + '/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': cur = p[1]
    elif p[0] == 'f':
        q = [x.split('/') for x in p[1:]]
        F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q]); G.append(cur)
V = np.array(V); VT = np.array(VT); G = np.array(G); N = len(V)

def target(path):
    d = np.zeros((N, 3))
    f = path if os.path.exists(path) else path + '.gz'
    op = gzip.open if f.endswith('.gz') else open
    for l in op(f, 'rt'):
        if l[0] == '#' or not l.strip(): continue
        a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d
T = M + '/targets/'
P = V.copy()
for name, w in RECIPE['shape'].items():
    names = [name.replace('*', s) for s in 'lr'] if '*' in name else [name]
    for n in names: P += w * target(T + n + '.target')

for g, dx in (('helper-upper-teeth', .86), ('helper-lower-teeth', .84)):        # a slightly smaller arch, so teeth never touch the lips
    ids = sorted({i for f, h in zip(F, G) if h == g for i in f}); P[ids, 0] *= dx; P[ids, 2] -= .045
joints = {}
for g in set(G):
    if g.startswith('joint'):
        ids = sorted({i for f, h in zip(F, G) if h == g for i in f}); joints[g[6:]] = P[ids].mean(0)
FU = D + '/faceunits01/targets/faceunits/'
units = sorted(x[:-7] for x in os.listdir(FU) if x.endswith('.target'))
UD = np.stack([target(FU + u + '.target') for u in units])
W = json.load(open(M + '/rigs/standard/weights.game_engine.json'))['weights']
bones = [b for b in W if b != 'Root']
WM = np.zeros((N, len(bones)))
for j, b in enumerate(bones):
    for i, w in W[b]: WM[i, j] = w
hj = bones.index('head')
for g in ('helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue', 'helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
    ids = list({i for f, h in zip(F, G) if h == g for i in f}); WM[ids] = 0; WM[ids, hj] = 1
s = WM.sum(1, keepdims=True); s[s == 0] = 1; WM /= s

# ---- one Catmull-Clark step as a sparse matrix, so shapes, expressions and weights all go through it
keep = {'body': 0, 'helper-upper-teeth': 1, 'helper-lower-teeth': 1, 'helper-tongue': 2}
keep.update({f'helper-{s}-eyelashes-{n}': 2 + n for s in 'lr' for n in (1, 2)})   # 3 = lower lashes, 4 = upper
fs = [(list(dict.fromkeys(f)), [t[f.index(v)] for v in dict.fromkeys(f)], keep[g]) for f, t, g in zip(F, FT, G) if g in keep]
used = sorted({v for f, _, _ in fs for v in f}); idx = {v: i for i, v in enumerate(used)}
edges, eF = {}, {}
for fi, (f, _, _) in enumerate(fs):
    for a, b in zip(f, f[1:] + f[:1]): eF.setdefault((min(a, b), max(a, b)), []).append(fi)
for e in eF: edges[e] = len(edges)
nv, nf, ne = len(used), len(fs), len(edges)
r, c, d = [], [], []
def add(i, j, w): r.append(i); c.append(j); d.append(w)
vF, vE = {}, {}
for fi, (f, _, _) in enumerate(fs):
    for v in f: add(nv + fi, v, 1 / len(f)); vF.setdefault(v, []).append(fi)
FP = sp.csr_matrix((d, (r, c)), shape=(nv + nf + ne, N))
rows = []
S = sp.lil_matrix((nv + nf + ne, N)); S[nv:nv + nf] = FP[nv:nv + nf]
for (a, b), i in edges.items():
    fl = eF[(a, b)]; row = nv + nf + i
    vE.setdefault(a, []).append((b, len(fl))); vE.setdefault(b, []).append((a, len(fl)))
    acc = {a: .5, b: .5}
    if len(fl) == 2:
        acc = {a: .25, b: .25}
        for fi in fl:
            for v in fs[fi][0]: acc[v] = acc.get(v, 0) + .25 / len(fs[fi][0])
    for v, w in acc.items(): S[row, v] = w
for v in used:
    bd = [o for o, k in vE[v] if k != 2]; row = idx[v]; acc = {}
    if bd:
        acc[v] = .75
        for o in bd: acc[o] = acc.get(o, 0) + .25 / len(bd)
    else:
        n = len(vF[v]); acc[v] = (n - 3) / n + 1 / n
        for o, _ in vE[v]: acc[o] = acc.get(o, 0) + 1 / n / n
        for fi in vF[v]:
            for u in fs[fi][0]: acc[u] = acc.get(u, 0) + 1 / n / n / len(fs[fi][0])
    for u, w in acc.items(): S[row, u] = w
S = S.tocsr(); assert abs(S.sum(1) - 1).max() < 1e-6
P2, W2 = S @ P, S @ WM
U2 = np.stack([S @ u for u in UD])

# ---- corners -> (vertex, uv) pairs
quads = []
for fi, (f, t, g) in enumerate(fs):
    n = len(f); uv = [VT[k] for k in t]; cen = np.mean(uv, 0)
    for k in range(n):
        a, b, p = f[k], f[(k + 1) % n], f[k - 1]
        e1, e0 = edges[(min(a, b), max(a, b))], edges[(min(a, p), max(a, p))]
        quads.append(([idx[a], nv + nf + e1, nv + fi, nv + nf + e0], [uv[k], (uv[k] + uv[(k + 1) % n]) / 2, cen, (uv[k] + uv[k - 1]) / 2], g))
pair, pv, puv, tri, grp = {}, [], [], [[], [], [], [], []], []
qb = []
for vs, us, g in quads:
    ids = []
    for v, u in zip(vs, us):
        key = (v, round(u[0], 6), round(u[1], 6))
        if key not in pair: pair[key] = len(pv); pv.append(v); puv.append(u)
        ids.append(pair[key])
    if g == 0: qb.append((vs, ids))
    tri[g] += [ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]]
pv = np.array(pv); puv = np.array(puv)
# drop the genital-area detail: always under clothes (the engine never draws it)
SC = 0.1                                             # decimetres -> metres
gy = min(joints['l-foot-1'][1], P2[:, 1].min()); off = np.array([0, -gy, 0])
pos = ((P2 + off) * SC)
top4 = np.argsort(-W2, 1)[:, :4]; w4 = np.take_along_axis(W2, top4, 1); w4 /= w4.sum(1, keepdims=True).clip(1e-9)

os.makedirs(OUT, exist_ok=True)
blob, meta = bytearray(), {'arrays': {}}
def put(name, a):
    while len(blob) % 4: blob.append(0)
    meta['arrays'][name] = [str(a.dtype), len(blob), int(a.size)]; blob.extend(a.tobytes())
put('pos', pos.astype('f4')); put('skinIndex', top4.astype('u1')); put('skinWeight', (w4 * 65535).round().astype('u2'))
put('vert', pv.astype('u4')); put('uv', puv.astype('f4'))
for g, n in enumerate(['body', 'teeth', 'tongue', 'lash_lo', 'lash_up']): g and put('tri_' + n, np.array(tri[g], 'u4'))
from PIL import Image
def mask(n):                                                  # MakeHuman's own part masks, read at every vertex
    im = np.asarray(Image.open(M + f'/textures/mpfb_{n}.jpg').convert('L')); h, w = im.shape; o = np.zeros(len(pos), 'u1')
    np.maximum.at(o, pv, im[((1 - puv[:, 1]) * (h - 1)).astype(int).clip(0, h - 1), (puv[:, 0] * (w - 1)).astype(int).clip(0, w - 1)]); return o
put('mask', np.stack([mask(n) for n in ('lips', 'fingernails', 'ears', 'inside-mouth')], 1))
meta['units'] = units
for k, u in enumerate(units):
    ids = np.where(np.abs(U2[k]).max(1) > 1e-4)[0]
    put('ui_%d' % k, ids.astype('u4')); put('ud_%d' % k, (U2[k][ids] * SC).astype('f4'))
meta['bones'] = bones
meta['joints'] = {k: [round(float(x), 5) for x in (v + off) * SC] for k, v in joints.items()}
for s in 'lr':
    ids = list({i for f, h in zip(F, G) if h == f'helper-{s}-eye' for i in f}); e = (P[ids] + off) * SC
    c0 = (e.min(0) + e.max(0)) / 2; meta['eye_' + s] = [float(x) for x in c0] + [float((e.max(0) - e.min(0))[1] / 2)]

# ---- clothes: grown from the body surface, relaxed so they hang, then cut on straight hems
from scipy.spatial import cKDTree
Jm = {k: np.array(v) for k, v in meta['joints'].items()}
Q = np.array([q[0] for q in qb]); QC = np.array([q[1] for q in qb]); nb = len(pos)
def normals(X, Qs):
    n = np.zeros_like(X); a = np.cross(X[Qs[:, 2]] - X[Qs[:, 0]], X[Qs[:, 3]] - X[Qs[:, 1]])
    for k in range(4): np.add.at(n, Qs[:, k], a)
    return n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12)
BN = normals(pos, Q)
wt = lambda *names: sum(W2[:, bones.index(b)] for b in names)
def along(a, b):                                              # 0..1 position along a limb
    d = Jm[b] - Jm[a]; return (pos - Jm[a]) @ d / (d @ d)
def cloth(name, sel, offset, iters, cuts, relax=.5, folds=None, soft=0):
    k = sel[Q].all(1); q = Q[k]; used = np.unique(q); m = -np.ones(nb, int); m[used] = np.arange(len(used)); q2 = m[q]
    B, N0, off_ = pos[used], BN[used], offset[used]
    E = np.concatenate([np.sort(q2[:, [i, (i + 1) % 4]], 1) for i in range(4)]); Eu, cnt = np.unique(E, axis=0, return_counts=True)
    bd = np.zeros(len(used), bool); be = Eu[cnt == 1]; bd[be.ravel()] = True
    ie = Eu; n = len(used)
    def lap(ed): 
        A = sp.coo_matrix((np.ones(len(ed) * 2), (np.r_[ed[:, 0], ed[:, 1]], np.r_[ed[:, 1], ed[:, 0]])), shape=(n, n)).tocsr(); dd = np.asarray(A.sum(1)).ravel().clip(1); return sp.diags(1 / dd) @ A
    A, Ab = lap(ie), lap(be)
    for _ in range(soft): B2 = B + .5 * (A @ B - B); B = np.where((bd | (off_ < 0))[:, None], B, B2)      # cloth bridges small shapes
    X = B + N0 * off_[:, None]
    def snap(X):
        for kind, fn in cuts:                                 # straight hems: move the edge onto its plane
            p0, nn = fn; ids = np.where(bd & kind[used])[0]; nn = nn / np.linalg.norm(nn)
            X[ids] -= ((X[ids] - p0) @ nn)[:, None] * nn
        return X
    for _ in range(iters):
        Y = X + relax * (A @ X - X); Y[bd] = (X + .5 * (Ab @ X - X))[bd]
        h = ((Y - B) * N0).sum(1); Y += N0 * np.clip(off_ * .75 - h, 0, None)[:, None]; X = snap(Y)
    if folds is not None: X = X + normals(X, q2) * folds(X)[:, None] * (~bd)[:, None]
    X = snap(X)
    # the hem's thickness: a lip turned inside
    nrm = normals(X, q2); inner = {}; Xl, uidx = list(X), list(used); inward = A @ X - X
    lip = np.where(bd)[0]
    for i in lip:
        d = inward[i] / (np.linalg.norm(inward[i]) + 1e-9); inner[i] = len(Xl); Xl.append(X[i] - nrm[i] * .0035 + d * .004); uidx.append(used[i])
    # corners keep the body's uv
    cm, cv, cu, tr = {}, [], [], []
    def corner(v, c, u):
        if (v, c) not in cm: cm[(v, c)] = len(cv); cv.append(v); cu.append(u)
        return cm[(v, c)]
    bset = {tuple(e) for e in be}
    for qq, qc in zip(q2, QC[k]):
        i = [corner(v, c, puv[c]) for v, c in zip(qq, qc)]; tr += [i[0], i[1], i[2], i[0], i[2], i[3]]
        for a in range(4):
            v0, v1 = qq[a], qq[(a + 1) % 4]
            if (min(v0, v1), max(v0, v1)) in bset:
                c0, c1 = qc[a], qc[(a + 1) % 4]; j = [corner(v0, c0, puv[c0]), corner(v1, c1, puv[c1]), corner(inner[v1], c1, puv[c1]), corner(inner[v0], c0, puv[c0])]
                tr += [j[1], j[0], j[3], j[1], j[3], j[2]]
    emit(name, np.array(Xl), top4[uidx], w4[uidx], cv, cu, tr); return X, used, q2
def emit(name, X, si, sw, cv, cu, tr):
    put(name + '_pos', np.asarray(X, 'f4')); put(name + '_skinIndex', np.asarray(si, 'u1')); put(name + '_skinWeight', (sw * 65535).round().astype('u2'))
    put(name + '_vert', np.array(cv, 'u4')); put(name + '_uv', np.array(cu, 'f4')); put(name + '_tri', np.array(tr, 'u4'))
sm = lambda x: (lambda c: c * c * (3 - 2 * c))(np.clip(x, 0, 1))
y = pos[:, 1]; hem = .885; tL, tR = along('l-shoulder', 'l-elbow'), along('r-shoulder', 'r-elbow')
armL, armR = wt('upperarm_l', 'lowerarm_l', 'hand_l') > .5, wt('upperarm_r', 'lowerarm_r', 'hand_r') > .5
hands = sum(W2[:, i] for i, b in enumerate(bones) if any(z in b for z in ('hand', 'lowerarm', 'index', 'middle', 'ring', 'pinky', 'thumb'))) > .3
SL, LONG = .68, bool(RECIPE.get('long'))                       # "long": true in the recipe = sleeves down to the wrist (a coat)
uL, uR = along('l-elbow', 'l-hand'), along('r-elbow', 'r-hand'); CUFF = .90
foreL, foreR = armL & (tL > .9), armR & (tR > .9)
if LONG: hands = (foreL & (uL > CUFF)) | (foreR & (uR > CUFF)) | (sum(W2[:, i] for i, b in enumerate(bones) if any(z in b for z in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))) > .5)
sel = (y > hem) & (y < Jm['neck'][1] + .012) & (wt('head') < .4) & ~hands & (LONG | (~(armL & (tL > SL)) & ~(armR & (tR > SL)))) if not LONG else (((y > hem) | armL | armR) & (y < Jm['neck'][1] + .012) & (wt('head') < .4) & ~hands)
offs = .0065 + .009 * sm((1.25 - y) / .2) + .004 * sm((pos[:, 2] - .03) / .05) * (y > 1.12) + .008 * sm((np.where(armL, tL, np.where(armR, tR, 0)) - .1) / .5)
rng = np.random.RandomState(4); K = rng.randn(14, 3) * [26, 34, 26]; ph = rng.rand(14) * 6.3
def folds(X):                                                 # soft gathers: at the waist, the armpits and the sleeves
    w = .25 + .9 * sm((1.08 - X[:, 1]) / .16) + .9 * np.exp(-((np.abs(X[:, 0]) - .17) / .05) ** 2 - ((X[:, 1] - 1.31) / .07) ** 2)
    return .0021 * w * np.sin(X @ K.T + ph).sum(1) / 2.2
dL, dR = Jm['l-elbow'] - Jm['l-shoulder'], Jm['r-elbow'] - Jm['r-shoulder']
fL, fR = Jm['l-hand'] - Jm['l-elbow'], Jm['r-hand'] - Jm['r-elbow']
cutL, cutR = ((Jm['l-elbow'] + fL * CUFF, fL), (Jm['r-elbow'] + fR * CUFF, fR)) if LONG else ((Jm['l-shoulder'] + dL * SL, dL), (Jm['r-shoulder'] + dR * SL, dR))
SX, SU, SQ = cloth('shirt', sel, offs, 90, [(armL, cutL), (armR, cutR), ((y < 1.0) & ~armL & ~armR if LONG else y < 1.0, (np.array([0, hem, 0.]), np.array([0, 1., 0])))], folds=folds, soft=14)
sel = (y < .950) & (y > .075) & ~armL & ~armR & ~hands
offs = .012 + .012 * sm((.70 - y) / .35) - .005 * sm((.16 - y) / .06) - .0100 * sm((y - .80) / .06)
KJ = rng.randn(12, 3) * [22, 40, 22]
foldj = lambda X: .0024 * (.5 + 1.2 * np.exp(-((X[:, 1] - .5) / .07) ** 2) + 1.4 * sm((.2 - X[:, 1]) / .1)) * np.sin(X @ KJ.T + ph[:12]).sum(1) / 2
cloth('jeans', sel, offs, 60, [(y < .3, (np.array([0, .085, 0.]), np.array([0, 1., 0])))], folds=foldj)
# the collar: a stand around the neck, rolled over, falling to two points
tree = cKDTree(SX); SN = normals(SX, SQ); nk = Jm['neck']; nT = 72; prof = 12; Xs, tr = [], []
body_neck = pos[(y > nk[1] + .004) & (y < nk[1] + .030) & (wt('head', 'neck_01') > .5) & (pos[:, 2] < nk[2] + .075)]
for a in range(nT + 1):
    th = .30 + (2 * np.pi - .60) * a / nT; d = np.array([np.sin(th), 0, np.cos(th)]); fr = max(0, np.cos(th))
    r = np.percentile(((body_neck - nk) @ d)[np.abs(np.cross(body_neck - nk, d)[:, 1]) < .02], 85)
    yb = nk[1] - .012 - .040 * fr ** 1.5 + .012 * max(0, -np.cos(th)); p0 = np.array([nk[0], yb, nk[2]]) + d * (r + .006 + .006 * fr)
    top = p0 + np.array([0, .024 - .004 * fr, 0]) + d * .002; fall = .034 + .026 * fr ** 5; side = np.array([np.cos(th), 0, -np.sin(th)]) * .016 * fr ** 6 * np.sign(np.sin(th))
    for b in range(prof + 1):
        u = b / prof
        if u < .35: p = p0 + (top - p0) * u / .35
        elif u < .5: q_ = (u - .35) / .15; p = top + d * .005 * (1 - np.cos(q_ * np.pi)) / 1 * .5 * 2 * .8 + np.array([0, .004 * np.sin(q_ * np.pi), 0])
        else: q_ = (u - .5) / .5; p = top + d * (.008 + .020 * q_) + np.array([0, -fall * q_, 0]) + side * q_
        if u > .5:
            i = tree.query(p)[1]; h = (p - SX[i]) @ SN[i]; p = p + SN[i] * max(0, .0055 - h)
        Xs.append(p)
for a in range(nT):
    for b in range(prof): i = a * (prof + 1) + b; tr += [i, i + prof + 1, i + 1, i + 1, i + prof + 1, i + prof + 2]
Xs = np.array(Xs); g_ = Xs.reshape(nT + 1, prof + 1, 3)
for _ in range(10):                                           # iron it: smooth along and across, ends stay put
    h_ = g_.copy(); h_[1:-1] += .5 * ((g_[2:] + g_[:-2]) / 2 - g_[1:-1]); h_[:, 1:-1] += .25 * ((h_[:, 2:] + h_[:, :-2]) / 2 - h_[:, 1:-1]); h_[:, 0] = g_[:, 0]
    fl = h_[:, prof // 2 + 1:].reshape(-1, 3); q_ = tree.query(fl)[1]; hh_ = ((fl - SX[q_]) * SN[q_]).sum(1); h_[:, prof // 2 + 1:] = (fl + SN[q_] * np.clip(.0055 - hh_, 0, .003)[:, None]).reshape(nT + 1, -1, 3); g_ = h_
Xs = g_.reshape(-1, 3); bi = cKDTree(pos).query(Xs)[1]; w = W2[bi].copy()
for _ in range(1):                                            # one smooth blend chest -> neck, so it bends as a piece
    k = sm((Xs[:, 1] - nk[1] + .05) / .10)[:, None] * .45; w[:, [bones.index('neck_01'), bones.index('head')]] = 0; w[:, bones.index('spine_03')] += 1e-3; w /= w.sum(1, keepdims=True); w *= 1 - k; w[:, bones.index('neck_01')] = k[:, 0]
    wg = w.reshape(nT + 1, prof + 1, -1)
    for _ in range(12): wg[1:-1] = .5 * wg[1:-1] + .25 * (wg[2:] + wg[:-2])
    w = wg.reshape(-1, len(bones)); w /= w.sum(1, keepdims=True)
t4 = np.argsort(-w, 1)[:, :4]; emit('collar', Xs, t4, np.take_along_axis(w, t4, 1), np.arange(len(Xs)), np.c_[np.arange(len(Xs)) // (prof + 1) / 8., np.arange(len(Xs)) % (prof + 1) / prof], tr)
# which body triangles stay visible: head, neck, chest opening, forearms, hands
vis = (y > 1.36) & (np.abs(pos[:, 0]) < .105) & ~armL & ~armR | ((armL & (tL > SL - .16)) | (armR & (tR > SL - .16)) | hands if not LONG else (foreL & (uL > CUFF - .14)) | (foreR & (uR > CUFF - .14)) | hands)
kb = vis[Q].all(1); put('tri_body', np.array([[c[0], c[1], c[2], c[0], c[2], c[3]] for c in QC[kb]], 'u4').ravel())
meta['cut'] = {'neck': nk.tolist(), 'hem': hem, 'sleeve': SL}
open(OUT + '/host.bin', 'wb').write(blob); json.dump(meta, open(OUT + '/host.json', 'w'))
print('verts', len(pos), 'corners', len(pv), 'tris', [len(t) // 3 for t in tri], 'MB', len(blob) / 1e6, 'height', np.ptp(pos[:, 1]))
print({k: meta['joints'][k] for k in ('head', 'neck', 'l-shoulder', 'l-elbow', 'l-hand', 'l-upper-leg', 'l-knee', 'l-ankle', 'pelvis', 'spine-1', 'spine-2', 'spine-3', 'spine-4')}); print(meta['eye_l'])
