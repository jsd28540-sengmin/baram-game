# 예정의 숲 3D: 착용 아이템(상의·하의·모자·가방)을 사람 몸(ppl.bin)에 맞춰 재단해서 굽기
# 몸 모양을 재서 → 그 둘레에 옷감을 띄우고(주름·주머니·판금은 실제 두께) → 몸과 같은 뼈에 붙임. 실행: python3 wear.py <g3 폴더> [만들 것,..]
import sys, json, numpy as np, igl, fast_simplification as FS
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
G = sys.argv[1].rstrip('/') + '/'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
HD = json.loads(open(G + 'ppl.js').read()[len('window.FPPL='):].rstrip().rstrip(';')); BUF = open(G + 'ppl.bin', 'rb').read()
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gs = lambda x, s: np.exp(-(x / s) ** 2); lerp = lambda a, b, t: a + (b - a) * t
def nz(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * h * k / 6
smax = lambda a, b, k: -smin(-a, -b, k)
_r = np.random.RandomState(5); NT = gaussian_filter(_r.rand(64, 64, 64), .8, mode='wrap'); NT = (NT - NT.mean()) / NT.std() * .5
def noi(P, f): return map_coordinates(NT, [np.mod(P[..., i] * f[i], 64) for i in range(3)], order=1, mode='grid-wrap')
H = .0075
class Body:
    def __init__(s, k):
        h = s.h = HD[k]; n = h['n']; P = np.frombuffer(BUF, np.uint16, n * 4, h['p']).reshape(-1, 4).astype(float); lo, hi = np.array(h['lo']), np.array(h['hi']); s.k = k; s.f = k == 'hum_f'
        s.P = lo + (hi - lo) * P[:, :3] / 65535; s.R = P[:, 3].astype(int); s.N = np.frombuffer(BUF, np.int8, n * 4, h['nr']).reshape(-1, 4)[:, :3] / 127.; J = np.frombuffer(BUF, np.uint8, n * 4, h['si']).reshape(-1, 4).astype(int); W = np.frombuffer(BUF, np.uint8, n * 4, h['sw']).reshape(-1, 4) / 255.
        s.F = np.frombuffer(BUF, np.uint16, h['ni'], h['ix']).reshape(-1, 3).astype(int); s.O = np.array([q['o'] for q in h['bones']]); s.W = np.zeros((n, 19)); [np.add.at(s.W, (np.arange(n), J[:, a]), W[:, a]) for a in range(4)]
        O = s.O; s.q = O[2][1] / 1.333; aw = [s.W[:, [5, 6, 7, 17]].sum(1), s.W[:, [8, 9, 10, 18]].sum(1)]; lw = [s.W[:, [11, 12, 13]].sum(1), s.W[:, [14, 15, 16]].sum(1)]; cloth = np.isin(s.R, [3, 4, 10, 11]) | ((s.R == 1) & (s.P[:, 1] < O[3][1] - .05) & (s.W[:, :3].sum(1) + s.W[:, [11, 14]].sum(1) > .5))
        s.sel = {'T': cloth & (np.maximum(*aw) < .5) & (np.maximum(*lw) < .62), 'AL': cloth & (aw[0] >= .5), 'AR': cloth & (aw[1] >= .5), 'LL': cloth & (lw[0] >= .4) & np.isin(s.R, [4, 11]), 'LR': cloth & (lw[1] >= .4) & np.isin(s.R, [4, 11])}
        s.lo = np.array([-.42, .0, -.32]); s.n = np.ceil((np.array([.42, O[3][1] + .16, .34]) - s.lo) / H).astype(int); X = np.stack(np.meshgrid(*[s.lo[i] + np.arange(s.n[i]) * H for i in range(3)], indexing='ij'), -1); s.X = X; s.S = {}
        for q, m in s.sel.items():
            f = s.F[m[s.F].sum(1) >= 2]; v = np.ascontiguousarray(s.P); f = np.ascontiguousarray(f.astype(np.int64)); b0, b1 = v[f].reshape(-1, 3).min(0) - .06, v[f].reshape(-1, 3).max(0) + .06; M = np.all((X >= b0) & (X <= b1), -1); Q = np.ascontiguousarray(X[M]); d = np.sqrt(igl.point_mesh_squared_distance(Q, v, f)[0]); w = igl.fast_winding_number(v, f, Q); g = np.full(X.shape[:3], .06); g[M] = np.where(np.abs(w) > .5, -d, d); s.S[q] = g
        print(k, '격자', s.n, {q: int((g < 0).sum()) for q, g in s.S.items()}, flush=True)
    # 팔·다리 축: 높이 y 에서의 축 위치
    def axis(s, js, y): p = s.O[js][::-1]; return np.stack([np.interp(y, p[:, 1], p[:, 0]), y, np.interp(y, p[:, 1], p[:, 2])], -1)
    def cone(s, js, ys, rs, ez=1.): X = s.X; y = X[..., 1]; a = s.axis(js, y); return (np.hypot(X[..., 0] - a[..., 0], (X[..., 2] - a[..., 2]) / ez) - np.interp(y, ys, rs)) * .97
B = {k: Body(k) for k in ('hum_m', 'hum_f')}
AJ, LJ = {1: [5, 6, 7], -1: [8, 9, 10]}, {1: [11, 12, 13], -1: [14, 15, 16]}
# ── 그림 자리(펼친 옷본) : 몸통 = 위쪽 전체, 소매 = 왼쪽 아래, 견본칸 = 오른쪽 아래 네 칸 / 바지 = 왼쪽 반, 견본칸 = 오른쪽 위 네 칸 ──
def tv(b, y): O = b.O; return np.interp(y, [O[0][1] - .17 * b.q, O[0][1], O[2][1], O[3][1] + .10 * b.q], [0, .28, .72, 1])
def av(b, s, y): O = b.O[AJ[s]]; return np.interp(y, [O[2][1] - .03, O[1][1], O[0][1] + .09 * b.q], [0, .46, 1])
def lv(b, s, y): O = b.O[LJ[s]]; return np.interp(y, [.02, O[1][1], O[0][1] + .12 * b.q], [0, .45, 1])
def chart(b, kind, P, N, part):  # → 0..1 그림 좌표
    if kind == 'top':
        if part == 0: zc = b.O[2][2] + .03; r = np.hypot(P[:, 0], P[:, 2] - zc); y = P[:, 1] + .7 * (.15 - r) * sst(b.O[2][1] + .02, b.O[2][1] + .1, P[:, 1]); u = np.arctan2(P[:, 0], P[:, 2] - zc) / 6.28319 + .5; return u, tv(b, y), (.03, 0, .94, .5)
        a = b.axis(AJ[part], P[:, 1]); u = np.arctan2(P[:, 2] - a[:, 2], (P[:, 0] - a[:, 0]) * part) ; u = .5 - u / 6.28319; return u, av(b, part, P[:, 1]), (.02, .5, .46, .5)
    a = b.axis(LJ[part], np.minimum(P[:, 1], b.O[11][1])); u = .5 - np.arctan2(P[:, 2] - a[:, 2], (P[:, 0] - a[:, 0]) * part) / 6.28319; return u, lv(b, part, P[:, 1]), (.02, 0, .46, 1)
def place(u, v, R): return np.stack([R[0] + np.clip(u, -.035, 1.035) * R[2], R[1] + (1 - np.clip(v, 0, 1)) * R[3]], -1)
SW = {'top': [(.5, .5), (.75, .5), (.5, .75), (.75, .75)], 'pants': [(.5, 0), (.75, 0), (.5, .25), (.75, .25)]}
class M:  # 모으는 그릇
    def __init__(s): s.p, s.n, s.uv, s.c, s.r, s.w, s.f, s.k = [], [], [], [], [], [], [], 0
    def add(s, p, n, uv, f, c=(1, 1, 1, 0), r=3, w=None): m = len(p); s.p.append(p); s.n.append(n); s.uv.append(uv); s.c.append(np.broadcast_to(np.array(c, float), (m, 4))); s.r.append(np.full(m, r)); s.w.append(w); s.f.append(np.asarray(f) + s.k); s.k += m
def sw(kind, i, a, b_, sc=.25):  # 견본칸 안 좌표(미터) → 그림 좌표. 칸을 넘으면 접어서 되돌아옴
    t = lambda x: np.abs(np.mod(np.asarray(x, float) / sc + 1, 2) - 1); o = SW[kind][i]; return np.stack([o[0] + .008 + t(a) * .234, o[1] + .008 + t(b_) * .234], -1)
def trans(b, P, N, mode, part=None):  # 몸의 뼈 무게를 옷으로 옮김. 부위마다 그 부위의 몸에서만 가져옴(옷단이 손목에 끌려가거나 두 다리 사이가 늘어나는 것 방지)
    s = b.sel; O = b.O; y, x = P[:, 1], P[:, 0]; out = np.zeros((len(P), 19)); hi = b.P[:, 1] > O[5][1] - .13; body = s['T'] | ((s['AL'] | s['AR']) & hi)
    if mode == 'pants': sd = np.where(x > 0, 1, -1) if part is None else np.broadcast_to(part, y.shape); up = b.P[:, 1] > O[11][1] - .07; L = {1: s['LL'] | ((s['LR'] | (s['T'] & (b.P[:, 1] < O[1][1]))) & up), -1: s['LR'] | ((s['LL'] | (s['T'] & (b.P[:, 1] < O[1][1]))) & up)}
    else:
        if part is None: q = lambda g: map_coordinates(g, ((P - b.lo) / H).T, order=1, mode='nearest'); a = np.minimum(q(b.S['AL']), q(b.S['AR'])); part = np.where(q(b.S['T']) * .6 < a, 0, np.sign(x))
        sd = np.broadcast_to(part, y.shape); L = {0: body, 1: s['AL'] | (s['T'] & hi), -1: s['AR'] | (s['T'] & hi)}
    for k, m in L.items():
        t = np.where(sd == k)[0]
        if not len(t): continue
        I = np.where(m)[0]; d, j = cKDTree(b.P[I]).query(P[t], k=14); w = 1 / (d + .012) ** 2 * np.clip((N[t][:, None] * b.N[I[j]]).sum(-1) + .35, .02, 1); W = (b.W[I[j]] * w[..., None]).sum(1)
        if mode == 'pants': W[:, [5, 6, 7, 8, 9, 10, 17, 18]] = 0; o = [14, 15, 16] if k > 0 else [11, 12, 13]; W[:, o] *= sst(O[11][1] - .10, O[11][1] - .02, y[t])[:, None]
        else: W[:, 17:19] = 0; W[:, 5:11] *= (sst(O[5][1] - .15, O[5][1] - .05, y[t]) if k == 0 else 1 + 0 * y[t])[:, None]
        W[:, {0: 1, 1: 5 if mode == 'top' or mode == 'bag' else 11, -1: 8 if mode == 'top' or mode == 'bag' else 14}[k]] += 1e-7; out[t] = W / W.sum(1, keepdims=True)
    return out
def smoothW(W, f, it=6):
    n = len(W); a = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); a = np.concatenate([a, a[:, ::-1]]); 
    for _ in range(it): S = np.zeros_like(W); c = np.zeros(n); np.add.at(S, a[:, 0], W[a[:, 1]]); np.add.at(c, a[:, 0], 1); W = .4 * W + .6 * S / np.maximum(c, 1)[:, None]
    return W / W.sum(1, keepdims=True)
def shell(b, g, kind, keep, tris, m, fur=None, reg=3, parts=None):  # 거리장 → 면 → 줄이기 → 옷본 좌표
    v, f, _, _ = marching_cubes(g, 0, spacing=(H,) * 3); v = v + b.lo; f = f[:, ::-1]
    gr = np.stack(np.gradient(gaussian_filter(g, .55), H), -1); nn = lambda P: nz(np.stack([map_coordinates(gr[..., i], ((P - b.lo) / H).T, order=1, mode='nearest') for i in range(3)], -1))
    N = nn(v); t = v[f]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]);  f = f if (fn * N[f[:, 0]]).sum() > 0 else f[:, ::-1]; f = f[keep(v[f].mean(1), N[f].mean(1))]
    u = np.unique(f); mp = np.zeros(len(v), int); mp[u] = np.arange(len(u)); v, f = v[u], mp[f]
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e.sort(1); _, ii, c = np.unique(e, axis=0, return_index=True, return_counts=True)
    v2, f2 = FS.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=max(0, 1 - tris / len(f)), agg=3.); v2 = v2.astype(float); f2 = f2.astype(int); N2 = nn(v2); t = v2[f2]; ok = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-9; f2 = f2[ok]
    c = v2[f2].mean(1); pt = parts(c); vp = np.zeros(len(v2), int); [vp.__setitem__(f2[:, i], pt) for i in range(3)]; W = smoothW(trans(b, v2, N2, kind, vp), f2, 3); C = np.ones((len(v2), 4)); C[:, 3] = 0 if fur is None else fur(v2)
    for q in np.unique(pt):
        F = f2[pt == q]; u = np.unique(F); mp = np.full(len(v2), -1); mp[u] = np.arange(len(u)); F = mp[F]; p, n, w, c4 = v2[u], N2[u], W[u], C[u]; U, V, R = chart(b, kind, p, n, q); far = U[F].max(1) - U[F].min(1) > .5; ex = {}; F = F.copy(); add = []
        for t in np.where(far)[0]:
            for a in range(3):
                i = F[t, a]
                if U[i] < .5:
                    if i not in ex: ex[i] = len(p) + len(add); add.append(i)
                    F[t, a] = ex[i]
        if add: p, n, w, c4, V, U = [np.concatenate([x, x[add]]) for x in (p, n, w, c4, V)] + [np.concatenate([U, U[add] + 1])]
        rg = reg(p) if callable(reg) else np.full(len(p), reg); m.add(p, n, place(U, V, R), F, c4, 3, w); m.r[-1] = rg
    return v2, N2
# ── 덧붙이는 부속: 띠·관·상자·단추 ──
def grid(nu, nv, close=False): i, j = np.meshgrid(np.arange(nu), np.arange(nv), indexing='ij'); a = (i * (nv + 1) + j).ravel(); return np.stack([a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2], -1).reshape(-1, 3)
def gn(P, nu, nv, wrap=0):
    p = P.reshape(nu + 1, nv + 1, 3); du = np.gradient(p, axis=0); dv = np.gradient(p, axis=1)
    if wrap & 1: du[0] = du[-1] = (p[1] - p[-2]) / 2
    if wrap & 2: dv[:, 0] = dv[:, -1] = (p[:, 1] - p[:, -2]) / 2
    return nz(np.cross(du, dv).reshape(-1, 3))
def sweep(path, nrm, w, t, rnd=.45, closed=False, n=10):  # 길을 따라 납작한 끈(가로 w, 두께 t). nrm = 바깥 방향
    p = np.asarray(path, float); L = len(p); T = np.gradient(p, axis=0); 
    if closed: T[0] = T[-1] = p[1] - p[-2]
    T = nz(T); Nn = nz(np.asarray(nrm, float) - (nrm * T).sum(1, keepdims=True) * T); S = np.cross(T, Nn); a = np.arange(n + 1) / n * 6.28319; e = rnd; ca, sa = np.cos(a), np.sin(a); x = np.sign(ca) * np.abs(ca) ** e; y = np.sign(sa) * np.abs(sa) ** e; w = np.broadcast_to(np.asarray(w, float), (L,)); t = np.broadcast_to(np.asarray(t, float), (L,))
    P = p[:, None] + S[:, None] * (x[None, :, None] * w[:, None, None] / 2) + Nn[:, None] * (y[None, :, None] * t[:, None, None] / 2); nr = nz(S[:, None] * (np.sign(ca) * np.abs(ca) ** (2 - e))[None, :, None] * 1. + Nn[:, None] * (np.sign(sa) * np.abs(sa) ** (2 - e))[None, :, None] * (w / np.maximum(t, 1e-6))[:, None, None].clip(1, 6)); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); F = grid(L - 1, n)
    t0 = P[F // (n + 1), F % (n + 1)]; fl = (np.cross(t0[:, 1] - t0[:, 0], t0[:, 2] - t0[:, 0]) * nr[F[:, 0] // (n + 1), F[:, 0] % (n + 1)]).sum() < 0
    ua = np.repeat(s[:, None], n + 1, 1); ub = np.broadcast_to((x * .5 + .5)[None] * w[:, None] + (y[None] < 0) * .0, (L, n + 1)); return P.reshape(-1, 3), nr.reshape(-1, 3), F[:, ::-1] if fl else F, ua.ravel(), ub.ravel()
def rbox(c, h, r, Rm=None, n=3):  # 모서리 둥근 상자
    V, N, U, F = [], [], [], []; c, h = np.array(c, float), np.array(h, float); k = 0; g = np.unique(np.concatenate([[-1, 1]]));
    for ax in range(3):
        for s in (-1, 1):
            a, b_ = [(1, 2), (2, 0), (0, 1)][ax]; cr = np.array([1.]) if h.max() < .035 else np.array([1., .45]); n = 2 if h.max() < .035 else n; mk = lambda e: np.concatenate([-(e - r) - r * cr, np.linspace(-(e - r), e - r, n), (e - r) + r * cr[::-1]]); A, Bq = mk(h[a]), mk(h[b_]); i, j = np.meshgrid(A, Bq, indexing='ij'); p = np.zeros(i.shape + (3,)); p[..., a] = i; p[..., b_] = j; p[..., ax] = s * h[ax]; inn = np.clip(p, -(h - r), h - r); nn = nz(p - inn); p = inn + nn * r; m = i.size; f = grid(len(A) - 1, len(Bq) - 1); V.append(p.reshape(-1, 3)); N.append(nn.reshape(-1, 3)); U.append(np.stack([i.ravel() + h[a], j.ravel() + h[b_]], -1)); F.append((f if s > 0 else f[:, ::-1]) + k); k += m
    V, N, U, F = map(np.concatenate, (V, N, U, F)); t = V[F]; 
    if (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    if Rm is not None: V, N = V @ np.asarray(Rm).T, N @ np.asarray(Rm).T
    return V + c, N, F, U[:, 0], U[:, 1]
def lathe(prof, nu, ez=1., c=(0, 0, 0), a0=0, a1=6.28319):  # 돌림 모양: prof = [(반지름, 높이)...] 바깥에서 볼 때 아래→위
    p = np.asarray(prof, float); a = np.linspace(a0, a1, nu + 1); P = np.stack([np.sin(a)[:, None] * p[None, :, 0], np.broadcast_to(p[None, :, 1], (nu + 1, len(p))), np.cos(a)[:, None] * p[None, :, 0] * ez], -1) + np.array(c); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); return P, np.repeat(a[:, None], len(p), 1), np.repeat(s[None], nu + 1, 0)
def surf(P, wrap=0, out=None):  # 격자점 → 면·법선(바깥쪽으로)
    nu, nv = P.shape[0] - 1, P.shape[1] - 1; n = gn(P.reshape(-1, 3), nu, nv, wrap); f = grid(nu, nv); p = P.reshape(-1, 3); t = p[f]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); 
    if out is not None and (n * (p - np.array(out))).sum() < 0: n = -n
    if (fn * n[f[:, 0]]).sum() < 0: f = f[:, ::-1]
    return p, n, f
def btn(c, nrm, r, h): # 단추·리벳
    nrm = nz(np.array(nrm, float)); t = nz(np.cross(nrm, [0, 1, .01])); bt = np.cross(nrm, t); pr = [(0, h), (r * .7, h), (r, h * .55), (r, 0)]; P = []; N = []
    for (q, y), (nq, ny) in zip(pr, [(0, 1), (.2, 1), (.8, .6), (1, 0)]):
        for i in range(9): a = i / 8 * 6.28319; d = t * np.cos(a) + bt * np.sin(a); P.append(np.array(c) + d * q + nrm * y); N.append(d * nq + nrm * ny)
    P, N = np.array(P), nz(np.array(N)); f = grid(3, 8); tt = P[f]; fl = (np.cross(tt[:, 1] - tt[:, 0], tt[:, 2] - tt[:, 0]) * N[f[:, 0]]).sum() < 0; a = np.tile(np.arange(9) / 8 * 6.28319, 4); q = np.repeat([p[0] for p in pr], 9) / r; return P, N, f[:, ::-1] if fl else f, .5 + np.cos(a) * q * .5, .5 + np.sin(a) * q * .5
exec(open(__file__.replace('wear.py', 'wear_items.py')).read())
