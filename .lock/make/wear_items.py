# 옷마다의 재단 (wear.py 가 불러 씀)
def smp(b, g, P): return map_coordinates(g, ((np.asarray(P, float) - b.lo) / H).reshape(-1, 3).T, order=1, mode='nearest').reshape(np.asarray(P).shape[:-1])
def ray(b, g, o, d, L=.4, n=220):  # 바깥에서 안으로 쏴서 처음 닿는 곳
    o, d = np.broadcast_arrays(np.asarray(o, float), nz(np.asarray(d, float))); t = np.linspace(0, L, n); P = o[..., None, :] + d[..., None, :] * t[:, None]; v = smp(b, g, P); i = np.argmax(v < 0, -1); i = np.maximum(i, 1); a = np.take_along_axis(v, i[..., None] - 1, -1)[..., 0]; c = np.take_along_axis(v, i[..., None], -1)[..., 0]; k = np.clip(a / np.maximum(a - c, 1e-6), 0, 1); return o + d * ((i - 1 + k) * L / (n - 1))[..., None]
def grd(b, g, P, e=.008): P = np.asarray(P, float); return nz(np.stack([smp(b, g, P + np.eye(3)[i] * e) - smp(b, g, P - np.eye(3)[i] * e) for i in range(3)], -1))
def ring(b, g, ax, y, a, lift=0.):  # ax(y) 축 둘레로 각도 a 마다의 표면
    y = np.broadcast_to(np.asarray(y, float), a.shape); c = ax(y); d = np.stack([np.sin(a), 0 * a, np.cos(a)], -1); p = ray(b, g, c + d * .34, -d, .33); n = grd(b, g, p); return p + n * lift, n
def Tax(b): z = b.O[2][2] + .03; return lambda y: np.stack([0 * y, y, 0 * y + z], -1)
def smo(p, it=3, closed=False):
    p = p.copy()
    for _ in range(it):
        q = .5 * p + .25 * (np.roll(p, 1, 0) + np.roll(p, -1, 0))
        if not closed: q[0], q[-1] = p[0], p[-1]
        p = q
    return p
FR_ = lambda b: b.X[..., 2] > b.O[2][2] + .03
def rr(x, y, cx, cy, w, h, r, e=.004): q = np.maximum(np.abs(x - cx) - w + r, 0), np.maximum(np.abs(y - cy) - h + r, 0); return 1 - sst(-e, e, np.hypot(*q) - r)
class Top:
    def __init__(s, b, off, sl, hem, cuff=None, loose=1., wide=0., armoff=None, neck=.066):  # sl = 소매 끝(손목 0 ~ 어깨 1), hem = 골반뼈에서 아래로
        s.b = b; X = b.X; O = b.O; q = b.q; y = X[..., 1]; s.yh = O[0][1] - hem * q; s.off = off; ao = off if armoff is None else armoff
        T = gaussian_filter(np.where(y > s.yh - .05, np.minimum(b.S['T'], np.minimum(b.S['LL'], b.S['LR']) + .02 * sst(s.yh + .02, s.yh - .05, y)), b.S['T']), 1.5) - .007 * sst(O[0][1] + .03, s.yh, y); low = np.hypot(X[..., 0] / (.176 * q if b.f else .19 * q), (X[..., 2] - O[0][2] - .012) / (.122 * q if b.f else .138 * q)) - 1; low = low * .13; T = lerp(np.minimum(T, .2), low, 1 - sst(O[0][1] - .13 * q, O[0][1] - .02 * q, y)); s.T = T - off - wide * sst(O[1][1] + .02, s.yh, y)
        zc = O[3][2] + (.012 if not b.f else .016); fl = np.sqrt((X[..., 0] / .115) ** 2 + ((y - O[3][1] + .080 * q) / .078) ** 2 + ((X[..., 2] - zc) / .080) ** 2) / q; s.T = smin(s.T, (fl - 1) * .078 - off, .03)  # 목 아래 파인 곳 메우기
        j0 = int((O[1][1] - .02 - b.lo[1]) / H)  # 천은 엉덩이에서 곧게 떨어짐
        for j in range(j0, max(1, int((s.yh - .03 - b.lo[1]) / H)), -1): s.T[:, j] = np.minimum(s.T[:, j], s.T[:, j + 1] + H * .22)
        s.A = {}; k = .9 if b.f else 1.
        for sd in (1, -1):
            j = O[AJ[sd]]; cn = b.cone(AJ[sd], [j[2][1] - .1, j[2][1], j[1][1], lerp(j[1][1], j[0][1], .5), j[0][1], j[0][1] + .1], np.array([.034, .036, .05, .058, .062, .05]) * k); A = gaussian_filter(b.S['AL' if sd > 0 else 'AR'], 1.1); w = sst(lerp(j[1][1], j[0][1], .35), j[0][1] + .01, y); s.A[sd] = lerp(cn, A, w) - ao
        s.D = np.zeros_like(y); s.AD = {1: np.zeros_like(y), -1: np.zeros_like(y)}; s.sl = sl; s.ye = {sd: lerp(O[AJ[sd]][2][1] - .022, O[AJ[sd]][0][1], sl) for sd in (1, -1)}; s.nr = neck * (q if not b.f else q * .95); s.nc = np.array([0, O[3][1], O[3][2] + (.012 if not b.f else .022)]); s.tilt = .25
        s.fold(loose)
    def fold(s, a):  # 옷 주름: 팔꿈치 안쪽·소매 끝에 겹주름, 허리·겨드랑이에 당김 주름
        b, X, O = s.b, s.b.X, s.b.O; y = X[..., 1]
        for sd in (1, -1):
            j = O[AJ[sd]]; ax = b.axis(AJ[sd], y); th = np.arctan2(X[..., 2] - ax[..., 2], (X[..., 0] - ax[..., 0]) * sd); w = 1.6 * noi(X, (90, 60, 90)); s.AD[sd] += a * (.0042 * np.sin((y - j[1][1]) * 6.283 / .034 + 1.4 * np.sin(th) + w) * gs(y - j[1][1], .075) * (.55 + .45 * np.sin(th)) + .0034 * np.sin((y - j[2][1]) * 6.283 / .028 + np.cos(th) + w) * gs(y - j[2][1] - .02, .06) + .0035 * noi(X, (60, 34, 60)))
        n1 = noi(X + np.array([0, 0, 3]), (30, 46, 30)); n2 = noi(np.stack([X[..., 0] + np.abs(X[..., 0]) * 0 + y * .5 * np.sign(X[..., 0]), y, X[..., 2]], -1), (64, 14, 40)); s.D += a * (.0045 * n1 * sst(O[2][1], O[1][1] - .05, y) + .0042 * n2)
    def build(s):
        b, X = s.b, s.b.X; y = X[..., 1]; O = b.O; sh = O[5][1]; s.gT = s.T - s.D; s.gA = {q: s.A[q] - s.AD[q] for q in (1, -1)}; k = lerp(.006, .05, sst(sh - .10, sh, y)); g = s.gT
        s.yc = sh - .10 * b.q
        for q in (1, -1): g = smin(g, smax(s.gA[q], np.maximum(s.ye[q], s.yc) - y, .003), k)
        s.g0 = g; d = X - s.nc; ca, sa = np.cos(s.tilt), np.sin(s.tilt); up = d[..., 1] * ca + d[..., 2] * sa; r = np.sqrt(np.maximum((d ** 2).sum(-1) - up ** 2, 0)); cut = np.maximum(r - s.nr, -.12 - up); g = smax(g, -cut, .003); s.hy = s.yh if not hasattr(s, 'hemf') else s.hemf(X); g = smax(g, s.hy - y, .003); g = np.maximum(g, y - (O[3][1] + .07)); s.g = g; return s
    def keep(s):
        b = s.b; O = b.O
        def f(c, n):
            hy = s.yh if not hasattr(s, 'hemf') else s.hemf(c); ok = ~((n[:, 1] < -.62) & (c[:, 1] < hy + .008)); d = c - s.nc; up = d[:, 1] * np.cos(s.tilt) + d[:, 2] * np.sin(s.tilt); rv = d - np.outer(up, [0, np.cos(s.tilt), np.sin(s.tilt)]); r = np.linalg.norm(rv, axis=1); ok &= ~((up > -.13) & (((r < s.nr + .004) & ((n * nz(rv)).sum(1) < .3)) | (r < s.nr - .004)))
            for q in (1, -1): ok &= ~((n[:, 1] < -.62) & (np.abs(c[:, 1] - max(s.ye[q], s.yc)) < .012) & (c[:, 0] * q > O[0][0] + .12))
            return ok
        return f
    def shell(s, m, tris, **k):  # 몸판(어깨까지) + 소매 두 짝을 따로 재단: 팔이 몸에 닿아 있어도 엉겨 붙지 않음
        b = s.b; y = b.X[..., 1]; ns = int(tris * .17); shell(b, s.g, 'top', s.keep(), tris - 2 * ns, m, parts=s.parts(), **k)
        for q in (1, -1):
            top = s.yc + .035; g = np.maximum(s.gA[q], np.maximum(s.ye[q] - y, y - top)); shell(b, g, 'top', lambda c, n: ~((n[:, 1] < -.62) & (c[:, 1] < s.ye[q] + .010)) & ~((n[:, 1] > .55) & (c[:, 1] > top - .010)), ns, m, parts=lambda c: np.full(len(c), q), **k)
    def parts(s): 
        b = s.b; g = {q: s.gA[q] for q in (1, -1)}
        def f(c): t = smp(b, s.gT, c); a1, a2 = smp(b, g[1], c), smp(b, g[-1], c); lim = b.O[5][1] + .035; o = np.zeros(len(c), int); o[(a1 < t) & (c[:, 0] > .1 * b.q) & (c[:, 1] < lim) & (c[:, 1] > s.yc - .006)] = 1; o[(a2 < t) & (c[:, 0] < -.1 * b.q) & (c[:, 1] < lim) & (c[:, 1] > s.yc - .006)] = -1; return o
        return f
    def neckline(s, a, dr=0., lift=0.): # 목둘레 선: 각도 a(앞=0)
        r = s.nr + dr; ca, sa = np.cos(s.tilt), np.sin(s.tilt); up = np.array([0, ca, sa]); e2 = np.array([0, -sa, ca]); p = s.nc + np.sin(a)[..., None] * r[..., None] * np.array([1., 0, 0]) + np.cos(a)[..., None] * r[..., None] * e2 if np.ndim(r) else s.nc + (np.sin(a)[..., None] * np.array([1., 0, 0]) + np.cos(a)[..., None] * e2) * r; q = ray(s.b, s.g0, p + up * .16, -up, .34); ok = np.abs(smp(s.b, s.g0, q)) < .012
        for f in (.88, .76, .64, .5): p2 = s.nc + (p - s.nc) * f; q2 = ray(s.b, s.g0, p2 + up * .16, -up, .34); g2 = np.abs(smp(s.b, s.g0, q2)) < .012; m = ~ok & g2; q[m] = (q2 + (p - p2))[m]; ok |= m
        return q + up * lift, up
def cuffring(t, m, y, w, th, i, sc=1., reg=3, col=(1, 1, 1, 0), dy=0):  # 소매 끝 띠
    b = t.b
    for q in (1, -1): a = np.linspace(0, 6.28319, 25); yy = y[q] if isinstance(y, dict) else y; p, n = ring(b, t.A[q], lambda Y: b.axis(AJ[q], Y), yy, a, th * .25); n[:, 1] = 0; put(b, m, sweep(smo(p, 2, True), nz(n), w, th, .5, True, 8), i, col=col, reg=reg, part=q)
def put(b, m, r, i, kind='top', col=(1, 1, 1, 0), reg=3, W=None, sc=.25, rot=0, uv0=(0, 0), part=None):
    p, n, f, u, v = r; w = trans(b, p, n, kind, part) if W is None else (np.eye(19)[np.full(len(p), W)] if np.isscalar(W) else W); m.add(p, n, sw(kind, i, (v if rot else u) + uv0[0], (u if rot else v) + uv0[1], sc), f, col, reg, w)
def bt(b, m, g, o, d, r, h, kind='top', i=3, reg=7, col=(1, 1, 1, 0)): p = ray(b, g, o, d); n = grd(b, g, p); q = btn(p - n * .001, n, r, h); put(b, m, q[:3] + (q[3] * .0 + .02 + q[3] * .02, q[4] * .02 + .02), i, kind, col, reg)
def hemband(t, m, w, th, i, y=None, reg=3, a=None, dy=None):
    a = np.linspace(0, 6.28319, 49) if a is None else a; y = (t.yh if y is None else y) * np.ones_like(a); y = y if dy is None else y + dy(a); p, n = ring(t.b, t.gT, Tax(t.b), y, a, th * .5); n[:, 1] = 0; put(t.b, m, sweep(smo(p, 1, abs(a[-1] - a[0]) > 6.2), nz(n), w, th, .5, abs(a[-1] - a[0]) > 6.2, 8), i, reg=reg, part=0)
def neckband(t, m, w, th, i, lift=.0, dr=0., gap=0., reg=3, lean=.0): a = np.linspace(gap, 6.28319 - gap, 41); p, up = t.neckline(a, dr, lift); rv = nz(p - t.nc - np.outer((p - t.nc) @ up, up)); put(t.b, m, sweep(smo(p, 3, gap == 0), nz(rv + up * lean), w, th, .55, gap == 0, 8), i, reg=reg)
def collar(t, m, i, st=.032, leaf=.05, pt=.022, gap=.10, inn=.010, thick=.004):  # 셔츠 깃: 세운 깃 + 접힌 깃
    b = t.b; a = np.linspace(gap, 6.28319 - gap, 45); base, up = t.neckline(a, 0., -.004); rv = nz(base - t.nc - np.outer((base - t.nc) @ up, up)); fr = np.exp(-(np.minimum(a, 6.28319 - a) / .55) ** 2); top = base + up * st * (1 - .25 * fr)[:, None] - rv * inn; R = leaf * (1 + .0 * fr); ed, _ = t.neckline(a, (R * .72 + pt * fr), .0); n2 = grd(b, t.g0, ed); ed = ed + n2 * .008; ed[:, 0] += np.sign(np.sin(a)) * pt * .5 * fr; mid = top + rv * .010 + up * .003; L = [base, lerp(base, top, .5), top, mid, lerp(mid, ed, .5) + rv * .005 + up * .006, ed, ed - n2 * .006]; P = np.stack(L, 1); p, n, f = surf(P[:, ::-1], 0); c = (p - t.nc); r2 = nz(c - np.outer(c @ up, up)); 
    if (n.reshape(len(a), -1, 3)[:, 1:4] @ up).sum() + (n * r2).reshape(len(a), -1, 3)[:, 1:4].sum() < 0: n, f = -n, f[:, ::-1]
    s = np.repeat(np.cumsum(np.r_[0, np.linalg.norm(np.diff(ed, axis=0), axis=1)])[:, None], 7, 1); v = np.tile(np.array([0, .016, .032, .042, .062, .085, .09])[::-1], (len(a), 1)); put(b, m, (p, n, f, s.ravel(), v.ravel()), i)
def patch(t, m, cx, cy, w, h, i, th=.006, front=1, g=None, flap=0, reg=3, n=8):  # 표면에 붙은 주머니 조각(도톰한 네모)
    b = t.b; g = t.gT if g is None else g; u, v = np.meshgrid(np.r_[-1, -.97, np.linspace(-.88, .88, n), .97, 1], np.r_[-1, -.97, np.linspace(-.88, .88, n), .97, 1], indexing='ij'); yy = cy + v * h; 
    if flap: yy = yy - (1 - np.abs(u)) * flap * (v < 0) * (-v)
    o = np.stack([cx + u * w, yy, 0 * u + (.33 if front else -.31)], -1); p = ray(b, g, o, [0, 0, -1 if front else 1], .5); nn = grd(b, g, p); e = np.maximum(np.abs(u), np.abs(v)); p = p + nn * np.where(e > .99, -.004, np.where(e > .95, th * .7, th))[..., None]; q, N, f = surf(p, 0); 
    if (N * nn.reshape(-1, 3)).sum() < 0: N, f = -N, f[:, ::-1]
    put(b, m, (q, N, f, (u * w + w).ravel(), (v * h + h).ravel()), i, reg=reg)
def ztop(t, a0=.35): return None
def cnt(m): return sum(len(x) for x in m.f)
def t_shirt(b):
    t = Top(b, .006, .30 if not b.f else .53, .125, loose=.9, wide=.006, neck=.074); m = M()
    if not b.f: t.ye = {q: b.O[AJ[q]][1][1] + .055 for q in (1, -1)}
    else: t.ye = {q: b.O[AJ[q]][1][1] - .035 for q in (1, -1)}
    for q in (1, -1): t.A[q] -= .010 * sst(b.O[AJ[q]][0][1], t.ye[q], b.X[..., 1])
    t.build(); t.shell(m, 4200); neckband(t, m, .020, .006, 1, .002); hemband(t, m, .02, .005, 0); cuffring(t, m, {q: t.ye[q] + .006 for q in (1, -1)}, .018, .005, 0); patch(t, m, .072 * b.q, b.O[2][1] + .005, .036, .040, 0, .003); return m, dict(arm=0)
def t_flannel(b):
    t = Top(b, .009, 0, .15, loose=1.25, wide=.010, neck=.070); X = b.X; m = M(); t.hemf = lambda P: t.yh + .035 * gs((np.abs(P[..., 0]) - .17 * b.q), .07); t.D += .0035 * rr(X[..., 0], 0, 0, 0, .017, 9, .001) * FR_(b); t.build()
    t.shell(m, 4600); collar(t, m, 0); a = np.linspace(0, 6.28319, 49)
    hemband(t, m, .012, .005, 0, dy=lambda a: .035 * gs(np.abs(np.sin(a)) * .19 * b.q - .17 * b.q, .07) + .003); cuffring(t, m, {q: t.ye[q] + .026 for q in (1, -1)}, .054, .007, 0)
    y0, y1 = t.yh + .07, b.O[3][1] - .045
    for i in range(7): bt(b, m, t.gT, [0, lerp(y0, y1, i / 6), .33], [0, 0, -1], .0058, .003, reg=8)
    for s in (1, -1): patch(t, m, s * .074 * b.q, b.O[2][1] - .008, .040, .046, 0, .004); patch(t, m, s * .074 * b.q, b.O[2][1] + .034, .042, .013, 0, .008, flap=.012); bt(b, m, t.gT, [s * .074 * b.q, b.O[2][1] + .020, .33], [0, 0, -1], .005, .011, reg=8)
    return m, dict(arm=1)
def t_leather(b):
    t = Top(b, .014, 0, .095, loose=.9, armoff=.013, neck=.070); X = b.X; y = X[..., 1]; O = b.O; m = M(); t.T += .010 * sst(O[0][1] + .05, t.yh, y); t.D += .004 * rr(X[..., 0], 0, 0, 0, .012, 9, .001) * FR_(b) + .003 * sst(O[2][1] + .062, O[2][1] + .066, y)
    for q in (1, -1): ax = b.axis(AJ[q], y); t.AD[q] += .003 * sst(-.02, .02, (X[..., 0] - ax[..., 0]) * q) * gs(y - O[AJ[q]][1][1], .055) + .004 * sst(O[5][1] - .055, O[5][1] - .045, y) * 0
    t.build(); t.shell(m, 4600); hemband(t, m, .045, .010, 2, y=t.yh + .018); cuffring(t, m, {q: t.ye[q] + .018 for q in (1, -1)}, .042, .009, 2); collar(t, m, 1, .030, .056, .026, .16, .008)
    for s in (1, -1):
        patch(t, m, s * .078 * b.q, O[2][1] - .01, .043, .050, 1, .005); patch(t, m, s * .078 * b.q, O[2][1] + .034, .045, .016, 1, .009, flap=.014); bt(b, m, t.gT, [s * .078 * b.q, O[2][1] + .016, .33], [0, 0, -1], .006, .012)
        q = np.linspace(0, 1, 9); p = np.stack([s * lerp(.075, .125, q) * b.q, lerp(O[1][1] + .0, O[1][1] - .085, q), 0 * q + .33], -1); p = ray(b, t.gT, p, [0, 0, -1]); put(b, m, sweep(p + grd(b, t.gT, p) * .002, grd(b, t.gT, p), .016, .006, .6), 1)
        a = np.linspace(.0, 1, 9); p = np.stack([s * lerp(.085, .165, a) * b.q, 0 * a + O[3][1] + .16, 0 * a + O[5][2] + .01], -1); p = ray(b, t.g0, p, [0, -1, 0]); n = grd(b, t.g0, p); put(b, m, sweep(smo(p + n * .004), n, .034, .007, .6), 1); bt(b, m, t.g0, p[1] + n[1] * .05, -n[1], .006, .010)
    p = np.stack([np.zeros(24), np.linspace(t.yh - .002, O[3][1] - .05, 24), np.full(24, .33)], -1); p = ray(b, t.gT, p, [0, 0, -1]); put(b, m, sweep(p + [0, 0, .003], np.tile([0, 0, 1.], (24, 1)), .010, .006, .7), 3, reg=7, uv0=(0, .12)); return m, dict(arm=1)
def belt(t, m, y, w, th, i, lift=.003, buckle=1, reg=3, g=None, kind='top', bk=7):
    a = np.linspace(0, 6.28319, 49); p, n = ring(t.b, t.gT if g is None else g, Tax(t.b), y, a, lift); n[:, 1] = 0; p = smo(p, 3, True); put(t.b, m, sweep(p, nz(n), w, th, .4, True, 8), i, kind, reg=reg, part=0)
    if buckle:
        c = p[0]; h = w * .72
        for dx, dy, sx, sy in [(-h, 0, .004, h), (h, 0, .004, h), (0, h, h, .004), (0, -h, h, .004), (.0, 0, h, .0022)]: put(t.b, m, rbox(c + [dx, dy, th * .5 + .003], [sx + .001, sy + .001, .004], .0022, n=2), 3, kind, reg=bk)
    return p, n
def t_fur(b):
    t = Top(b, .017, 0, .20, loose=.6, armoff=.014, wide=.022, neck=.082); X = b.X; y = X[..., 1]; O = b.O; m = M(); yb = O[1][1] - .085 * b.q; t.T += .014 * gs(y - yb, .035); fr = lambda x, z: (1 - sst(.016, .026, np.abs(x))) * (z > O[2][2] + .05)
    t.D += .004 * fr(X[..., 0], X[..., 2]); t.build(); t.shell(m, 3600, fur=lambda p: (1 - fr(p[:, 0], p[:, 2])) * (.62 + .1 * noi(p, (90, 90, 90))) * (1 - .85 * gs(p[:, 1] - yb, .022)))
    belt(t, m, yb, .042, .008, 1, .003); 
    a = np.linspace(.22, 6.0632, 37); p, up = t.neckline(a, .012, .014); rv = nz(p - t.nc - np.outer((p - t.nc) @ up, up)); r = .030 + .010 * np.cos(a); put(b, m, sweep(smo(p + rv * .008, 3), nz(rv + up), r * 2, r * 1.7, 1., n=12), 2, col=(1, 1, 1, 1.))
    for q in (1, -1): a = np.linspace(0, 6.28319, 21); p, n = ring(b, t.A[q], lambda Y: b.axis(AJ[q], Y), t.ye[q] + .022, a, .003); put(b, m, sweep(p, n, .052, .020, .9, True, 8), 2, col=(1, 1, 1, .7), part=q)
    a = np.linspace(0, 6.28319, 37); p, n = ring(b, t.gT, Tax(b), t.yh + .012, a, .0); put(b, m, sweep(smo(p, 2, True), n, .045, .018, .9, True, 8), 2, col=(1, 1, 1, .8), part=0)
    for i in range(4): yy = lerp(yb + .055, O[3][1] - .075, i / 3); p = ray(b, t.gT, [0, yy, .33], [0, 0, -1]); put(b, m, sweep(np.stack([p + [x, .0 - x * x * 2, .010 - x * x * 3] for x in np.linspace(-.036, .036, 7)]), np.tile([0, 0, 1.], (7, 1)), .008, .005, .9), 1); put(b, m, sweep(np.stack([p + [x, .003, .014] for x in np.linspace(-.017, .017, 5)]), np.tile([0, 0, 1.], (5, 1)), [.005, .010, .012, .010, .005], [.005, .010, .011, .010, .005], 1.), 3, reg=8, uv0=(.02, .06))
    return m, dict(fur=.034, arm=1)
def lames(b, m, s, i=2, n=3, off=.030):  # 어깨 판금: 위에서 아래로 겹친 판 (위 판은 가슴, 아래로 갈수록 팔을 따라 움직임)
    O = b.O; c = O[5 if s > 0 else 8] + np.array([s * -.008, .004, 0]); R = (.066 if b.f else .078) + off * .45
    for k in range(n):
        ph = np.linspace(-1.55, 1.55, 19); e0, e1 = [(1.35, .52), (.70, .12), (.28, -.26)][k]; el_ = np.r_[np.linspace(e0, e1, 7), e1 - .01]; r = R * (1.05 - .02 * k) * np.r_[np.linspace(.985, 1.0, 6), 1.05, .99]; P = np.stack([s * np.cos(el_)[None] * np.cos(ph)[:, None] * r, np.sin(el_)[None] * r * .92 * np.ones((19, 1)) - .010 * k + .006 * np.cos(ph)[:, None] * 0, np.cos(el_)[None] * np.sin(ph)[:, None] * r * 1.12], -1) + c; p, nn, f = surf(P, 0, c); w = np.zeros((len(p), 19)); aw = [.45, .72, .9][k]; w[:, 5 if s > 0 else 8] = aw; w[:, 2] = 1 - aw; put(b, m, (p, nn, f, np.repeat((ph * R)[:, None], 8, 1).ravel() + .12, np.tile((e0 - el_) * R, 19) + .02), i, reg=7, W=w)
        for ps in (-1.3, -.65, 0, .65, 1.3): e = e1 + .10; d = np.array([s * np.cos(e) * np.cos(ps), np.sin(e) * .92, np.cos(e) * np.sin(ps) * 1.12]); q = btn(c + d * R * (1.04 - .02 * k) + [0, -.010 * k, 0], d, .0045, .004); w2 = np.zeros((len(q[0]), 19)); w2[:, 5 if s > 0 else 8] = aw; w2[:, 2] = 1 - aw; put(b, m, q[:3] + (q[3] * .02 + .02, q[4] * .02 + .02), 3, reg=7, W=w2)
def t_armor(b):
    t = Top(b, .015, 0, .11, loose=.35, armoff=.011, wide=.012, neck=.078); X = b.X; y = X[..., 1]; O = b.O; m = M(); yb = O[1][1] - .09 * b.q; t.T += .006 * gs(y - yb, .03)
    # 비늘: 엇갈린 줄마다 아래 끝이 들린 판
    zc = O[2][2] + .03; th = np.arctan2(X[..., 0], X[..., 2] - zc); sc = 26; rw = (y - t.yh) / (.036 * b.q); fr = rw - np.floor(rw); t.D += .0062 * (1 - fr) * sst(0, .12, fr) * (y > yb)
    for q in (1, -1): j = O[AJ[q]]; bz = sst(j[2][1] + .035, j[2][1] + .039, y) * (1 - sst(j[1][1] - .045, j[1][1] - .041, y)); t.AD[q] += .0075 * bz + .003 * bz * gs((y - lerp(j[2][1], j[1][1], .5)), .012)
    t.build(); hx = lambda p: np.where(np.abs(p[:, 0]) > .1 * b.q, 1, 0); jy = {q: O[AJ[q]] for q in (1, -1)}
    def rg(p): o = np.full(len(p), 3); return o
    t.shell(m, 5200, reg=3)
    # 가슴받이(판금) — 가슴 앞을 덮는 한 장
    for sd in (1, 0):
        u, v = np.meshgrid(np.linspace(-1, 1, 21), np.linspace(0, 1, 15), indexing='ij'); y0, y1 = O[2][1] - .110 * b.q, O[2][1] + .100 * b.q; yy = lerp(y0, y1, v); wd = (.82 if b.f else 1.) * lerp(.150, .112, v ** 1.5) * b.q * (1 - .0 * v); yy = yy - (.045 * (1 - np.abs(u)) ** 1.0 * (1 - v)) - .034 * (1 - u * u) * v ** 3; o = np.stack([u * wd, yy, 0 * u + (.33 if sd else -.31)], -1); p = ray(b, gaussian_filter(t.T, 2.), o, [0, 0, -1. if sd else 1.], .5); nn = np.array([0, 0, 1. if sd else -1.]); e = np.maximum(np.abs(u), np.abs(2 * v - 1)); p = p + nn * (np.where(e > .97, .004, .014) + .012 * (1 - np.abs(u)) ** 3 * np.sin(v * 3.1))[..., None]; q, N, f = surf(p); 
        if (N @ nn).sum() < 0: N, f = -N, f[:, ::-1]
        put(b, m, (q, N, f, (u * .118 + .125).ravel(), (.24 - v * .225).ravel()), 2, reg=7)
        ed = np.concatenate([p[:, 0], p[-1, 1:], p[::-1, -1][1:], p[0, ::-1][1:]]); put(b, m, sweep(ed + nn * .003, np.tile(nn, (len(ed), 1)), .009, .007, .9, True, 6), 3, reg=7, uv0=(0, .18))
    for s in (1, -1): lames(b, m, s)
    belt(t, m, yb, .046, .009, 1, .004); neckband(t, m, .034, .009, 1, .010, .0, lean=.3); hemband(t, m, .014, .007, 1)
    # 허리 아래 가죽 늘임판(태싯)
    for i in range(10):
        a = i / 10 * 6.28319 + .314; q = np.linspace(-1, 1, 5); v = np.linspace(0, 1, 6); A, Vv = np.meshgrid(a + q * .27, v, indexing='ij'); yy = yb - .012 - Vv * (.135 + .018 * (1 - (np.repeat(q[:, None], 6, 1)) ** 2)) * b.q; c, n = ring(b, t.T, Tax(b), yy.ravel(), A.ravel(), .012); c = c.reshape(5, 6, 3) + n.reshape(5, 6, 3) * (.004 + .012 * Vv + .003 * (1 - np.repeat(q[:, None], 6, 1) ** 2))[..., None]; p, N, f = surf(c, 0, [0, yb - .05, zc]); put(b, m, (p, N, f, (np.repeat(q[:, None], 6, 1) * .05 + .06).ravel(), (Vv * .15 + .02).ravel()), 1, part=0); cc = c[2, 4]; r = btn(cc, N.reshape(5, 6, 3)[2, 4], .006, .004); put(b, m, r[:3] + (r[3] * .02 + .02, r[4] * .02 + .02), 3, reg=7)
    for q in (1, -1): j = jy[q]; cuffring(t, m, lerp(j[2][1], j[1][1], .22), .012, .0, 1); cuffring(t, m, j[2][1] + .062, .013, .022, 1); cuffring(t, m, j[1][1] - .072, .013, .022, 1)
    return m, dict(arm=1)
# ── 바지 ──
class Pant:
    def __init__(s, b, off, rs, mixb, loose=1., yend=.075):
        s.b = b; X, O = b.X, b.O; y = X[..., 1]; s.L = {}; s.D = {}; s.ye = yend * b.q; s.P = gaussian_filter(b.S['T'], 1.8) - off * .4 + .006 * sst(O[0][1] - .12, O[0][1] - .05, y)
        for q in (1, -1): j = O[LJ[q]]; cn = b.cone(LJ[q], [0, j[2][1], lerp(j[2][1], j[1][1], .6), j[1][1], lerp(j[1][1], j[0][1], .6), j[0][1]], np.array(rs) * b.q, 1.12); s.L[q] = lerp(cn, gaussian_filter(b.S['LL' if q > 0 else 'LR'], 1.8), mixb) - off; s.L[q] = np.maximum(s.L[q] + .006 * sst(O[0][1] - .14, O[0][1] - .07, y), y - j[0][1] - .06); s.D[q] = np.zeros_like(y)
        for q in (1, -1): j = O[LJ[q]]; ax = b.axis(LJ[q], y); th = np.arctan2(X[..., 2] - ax[..., 2], (X[..., 0] - ax[..., 0]) * q); w = 1.8 * noi(X, (70, 50, 70)); s.D[q] += loose * (.0045 * np.sin((y - j[1][1]) * 6.283 / .042 + 1.6 * np.sin(th) + w) * gs(y - j[1][1], .085) * (.6 - .4 * np.sin(th)) + .0055 * np.sin((y - s.ye) * 6.283 / .036 + 1.3 * np.cos(th) + w) * gs(y - s.ye - .035, .06) + .005 * noi(X, (44, 24, 44)) + .004 * np.sin((y - .7 * np.abs(X[..., 0])) * 6.283 / .05 + w) * gs(y - j[0][1] + .05, .06) * sst(.09, .02, np.abs(X[..., 0])))
    def build(s):
        b = s.b; y = b.X[..., 1]; s.g = {q: s.L[q] - s.D[q] for q in (1, -1)}; k = lerp(.004, .03, sst(b.O[11][1] - .14, b.O[11][1] - .06, y)); g = smin(s.g[1], s.g[-1], k); g = smin(g, s.P, .05); g = smax(g, s.ye - y, .003); g = np.maximum(g, y - b.O[0][1] - .05 * b.q); s.G = g; return s
    def slim(s, y0, y1, a): s.P = s.P + a * sst(y0, y1, s.b.X[..., 1])
    def shell(s, m, tris=3600, **k): b = s.b; shell(b, s.G, 'pants', lambda c, n: ~((n[:, 1] < -.62) & (c[:, 1] < s.ye + .012)) & ~((n[:, 1] > .6) & (c[:, 1] > b.O[0][1] + .03 * b.q)), tris, m, parts=lambda c: np.where(c[:, 0] > 0, 1, -1), **k)
    def ring(s, q, y, a, lift=0., g=None): b = s.b; return ring(b, s.g[q] if g is None else g, lambda Y: b.axis(LJ[q], Y), y, a, lift)
    def band(s, m, y, w, th, i, reg=4, lift=None, a=None):
        for q in (1, -1): A = np.linspace(0, 6.28319, 29) if a is None else a * q; p, n = s.ring(q, y, A, th * .2 if lift is None else lift); n[:, 1] = 0; cl_ = a is None; put(s.b, m, sweep(smo(p, 2, cl_), nz(n), w, th, .5, cl_, 8), i, 'pants', reg=reg, part=q)
    def plate(s, m, q, a0, a1, y0, y1, i, th=.012, reg=4, nu=12, nv=8, bul=0., pt=0., col=(1, 1, 1, 0), edge=1):  # 다리 바깥 표면을 따라 휘는 판·주머니
        A, V = np.meshgrid(np.r_[-1, -.97, np.linspace(-.9, .9, nu - 3), .97, 1], np.r_[0, .015, np.linspace(.05, .95, nv - 3), .985, 1], indexing='ij'); a = lerp(a0, a1, A * .5 + .5) * q; y = lerp(y0, y1, V); y = y - pt * (1 - np.abs(A)) * (1 - V) + pt * (1 - np.abs(A)) * V; p, n = s.ring(q, y.ravel(), a.ravel(), g=s.L[q] - .002); g0 = gaussian_filter(s.L[q], 1.5) if False else None; p = p.reshape(A.shape + (3,)); n = n.reshape(p.shape); e = np.maximum(np.abs(A), np.abs(2 * V - 1)); p = p + n * (np.where(e > .985, .001 if reg == 7 else -.003, np.where(e > .95, th * .75, th)) + bul * np.cos(A * 1.4) * np.sin(V * 3.1416))[..., None]; c = s.b.axis(LJ[q], np.array((y0 + y1) / 2)); P, N, f = surf(p, 0, c); w = abs(a1 - a0) * .075; put(s.b, m, (P, N, f, (A * w / 2 + w / 2).ravel(), (V * abs(y1 - y0)).ravel()), i, 'pants', reg=reg, col=col, part=q); return p
JR = [.066, .064, .064, .070, .088, .094]
def p_jeans(b): s = Pant(b, .003, JR if not b.f else [.058, .056, .058, .064, .082, .092], .25 if not b.f else .55, 1.15).build(); m = M(); s.shell(m, reg=4); s.band(m, s.ye + .020, .042, .008, 0); return m, {}
def p_cargo(b):
    s = Pant(b, .006, [.074, .072, .070, .076, .092, .094], .25 if not b.f else .4, 1.35).build(); m = M(); s.shell(m, reg=4); O = b.O; s.band(m, s.ye + .012, .026, .008, 0)
    for q in (1, -1):
        yk = O[LJ[q]][1][1]; y0 = yk + .10 * b.q; s.plate(m, q, .95, 2.35, y0, y0 + .15 * b.q, 0, .018, bul=.006); p = s.plate(m, q, .90, 2.40, y0 + .115 * b.q, y0 + .165 * b.q, 0, .026, pt=0)
        for a in (1.2, 2.1): c, n = s.ring(q, np.array([y0 + .128 * b.q]), np.array([a * q]), .026); r = btn(c[0], n[0], .006, .004); put(b, m, r[:3] + (r[3] * .02 + .02, r[4] * .02 + .02), 3, 'pants', reg=7, part=q)
        s.plate(m, q, -.75, .75, yk - .075, yk + .065, 0, .006)
        for dy in (.0,): c, n = s.ring(q, np.array([y0 + .02]), np.array([.95 * q]), .02)
    return m, {}
def p_leather(b):
    s = Pant(b, .004, [.060, .058, .060, .067, .085, .093] if not b.f else [.054, .052, .056, .062, .082, .092], .25 if not b.f else .55, .8).build(); m = M(); s.shell(m, reg=4); O = b.O; s.band(m, s.ye + .014, .030, .008, 1)
    for q in (1, -1):
        yk = O[LJ[q]][1][1]; s.plate(m, q, -.85, .85, yk - .085, yk + .075, 1, .008, bul=.004); yy = np.linspace(s.ye + .06, O[LJ[q]][0][1] - .03, 26)
        for i in range(0, 25): # 옆선 엮은 끈
            a = np.array([1.40, 1.74]); a = a if i % 2 else a[::-1]; A = np.linspace(a[0], a[1], 4) * q; p, n = s.ring(q, np.linspace(yy[i], yy[i + 1], 4), A, .003); put(b, m, sweep(p, n, .007, .004, .9, n=5), 1, 'pants', reg=4, part=q)
        for a in (.0,): s.plate(m, q, 1.25, 1.32, s.ye + .05, O[LJ[q]][0][1] - .02, 1, .003, nu=5, nv=14); s.plate(m, q, 1.82, 1.89, s.ye + .05, O[LJ[q]][0][1] - .02, 1, .003, nu=5, nv=14)
    return m, {}
def p_fur(b):
    s = Pant(b, .008, [.076, .072, .070, .074, .090, .094], .25 if not b.f else .45, .5, .085).build(); m = M(); s.shell(m, 2800, reg=4, fur=lambda p: .55 + .1 * noi(p, (90, 90, 90))); O = b.O
    for q in (1, -1): # 정강이를 X 자로 감은 가죽 끈
        yk = O[LJ[q]][1][1]
        for sg in (1, -1): a = np.linspace(0, 12.566, 49); y = np.linspace(s.ye + .05, yk - .06, 49); p, n = s.ring(q, y, a * sg, .010); put(b, m, sweep(p, n, .017, .007, .6, n=6), 1, 'pants', reg=4, part=q)
    s.band(m, s.ye + .042, .022, .009, 1, lift=.010); s.band(m, O[12][1] - .055, .024, .009, 1, lift=.010); return m, dict(fur=.026)
def p_armor(b):
    s = Pant(b, .003, [.062, .060, .062, .068, .086, .093] if not b.f else [.056, .054, .058, .063, .082, .092], .2 if not b.f else .5, .5).build(); m = M(); s.shell(m, 2800, reg=4); O = b.O
    for q in (1, -1):
        j = O[LJ[q]]; yk = j[1][1]; yt = j[0][1]; ya = s.ye + .01
        # 허벅지 판 2장 · 무릎받이 · 정강이받이 · 뒤 종아리 띠
        for (a0, a1, y0, y1, bl, pt) in [(-1.25, 1.75, yk + .085, yk + .20, .004, 0), (-1.15, 1.75, yk + .185, yt - .085, .004, 0), (-1.5, 1.5, ya, yk - .062, .008, 0)]: p = s.plate(m, q, a0, a1, y0, y1, 2, .012, 7, 16, 9, bul=bl, pt=pt); [put(b, m, sweep(p[1:-1, k], nz(np.gradient(p, axis=0)[1:-1, k] * 0 + (p[1:-1, k] - b.axis(LJ[q], p[1:-1, k][:, 1]))), .009, .007, .9, n=6), 3, 'pants', reg=7, uv0=(0, .18), part=q) for k in (1, -2)]
        s.plate(m, q, -1.25, 1.25, yk - .085, yk - .03, 2, .017, 7, 14, 6, pt=.0); s.plate(m, q, -1.25, 1.25, yk + .035, yk + .10, 2, .017, 7, 14, 6); s.plate(m, q, -1.05, 1.05, yk - .052, yk + .055, 2, .022, 7, 14, 9, bul=.016)
        c = s.ring(q, np.array([yk]), np.array([1.45 * q]), .010)[0][0]; u = np.linspace(-1, 1, 9); A, R = np.meshgrid(np.linspace(0, 6.28319, 17), np.array([.0001, .02, .036, .038]), indexing='ij'); P = np.stack([c[0] + q * np.array([.012, .010, .003, -.003])[None] * np.ones((17, 1)), c[1] + np.sin(A) * R * 1.1, c[2] + np.cos(A) * R], -1); pp, nn, f = surf(P, 1, [c[0] - q * .1, c[1], c[2]]); put(b, m, (pp, nn, f, (np.cos(A) * R + .05).ravel(), (np.sin(A) * R + .05).ravel()), 2, 'pants', reg=7)
        for y, w in [(yk + .14, .020), (yk + .25, .020), (yk - .13, .018), (yk - .26, .018)]: s_ = np.linspace(1.6, 4.9, 15); p, n = s.ring(q, y, s_ * q, .004); put(b, m, sweep(p, n, w, .006, .5, n=6), 1, 'pants', reg=4, part=q); r = btn(p[7] + n[7] * .003, n[7], .008, .004); put(b, m, r[:3] + (r[3] * .02 + .02, r[4] * .02 + .02), 3, 'pants', reg=7, part=q)
    return m, {}
exec(open(__file__.replace('wear.py', 'wear_gear.py')).read())
