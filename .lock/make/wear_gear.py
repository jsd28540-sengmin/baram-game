# 모자·가방 (wear.py 가 불러 씀)
SW['hat'] = [(i * .25, .75) for i in range(4)]; SW['bag'] = [(i % 4 * .25, i // 4 * .25) for i in range(16)]
class HB_: pass
def hput(m, P, a, s, R, ln, wrap=1, c=(0, 1.7, 0), col=(1, 1, 1, 0), reg=3, W=4, flip=False):
    p, n, f = surf(P, wrap, c); 
    if flip: n, f = -n, f[:, ::-1]
    u = a / 6.28319; uv = np.stack([R[0] + .004 + u * (R[2] - .008), R[1] + .004 + (1 - np.clip(s / ln, 0, 1)) * (R[3] - .008)], -1).reshape(-1, 2); w = np.eye(19)[np.full(len(p), W)] if np.isscalar(W) else W; m.add(p, n, uv, f, col, reg, w)
R1, R2 = (0, 0, 1, .37), (0, .375, 1, .37); ZC = -.012
def hsw(m, r, i, reg=3, col=(1, 1, 1, 0), uv0=(0, 0)): put(None, m, r, i, 'hat', col, reg, 4, uv0=uv0)
def crown(prof, nu=48, ez=1.17): return lathe(prof, nu, ez, (0, 0, ZC))
def brimband(P, m, k, w, th, i, off=.002, reg=3): p = P[:, k].copy(); c = p.mean(0); n = nz((p - c) * [1, 0, 1]); hsw(m, sweep(p + n * off, n, w, th, .5, True, 6), i, reg)
def h_straw(b):
    m = M(); q = np.linspace(0, 1, 9); prof = [(.099 + .003 * (1 - x), 1.706 + .075 * x) for x in q[:6]] + [(.099 * np.cos(t), 1.753 + .046 * np.sin(t)) for t in np.linspace(.35, 1.5608, 8)]; P, a, s = crown(prof); hput(m, P, a, s, R1, s.max()); r = np.linspace(0, 1, 13)
    prof = [(.099 + .118 * x, 1.706 - .006 * x) for x in r]; P, a, s = crown(prof, 60); th = a; P[..., 1] += (.016 * np.cos(2 * th) * -1 + .007 * np.sin(5 * th + 1) + .004 * np.sin(9 * th)) * r ** 1.8 - .012 * r ** 2; hput(m, P, a, s, R2, s.max(), c=(0, 1.0, 0)); hput(m, P - [0, .0035, 0], a, s, R2, s.max(), c=(0, 1.0, 0), flip=True, col=(.62, .58, .55, 0)); e = P[:, -1]; hsw(m, sweep(e - [0, .0017, 0], np.tile([0, 1., 0], (len(e), 1)), .009, .008, 1, True, 6), 0)
    P, a, s = crown([(.1015, 1.708), (.1035, 1.712), (.1028, 1.734), (.1008, 1.737)]); hput(m, P, a, s, (0, .755, .24, .10), s.max()); 
    for d in (-.5, .35): x = np.linspace(0, 1, 8); p = np.stack([-.105 - .010 * x, 1.722 - .012 * x - .050 * x ** 2, -.03 + d * .05 * x], -1); hsw(m, sweep(p, np.tile([-1., .3, 0], (8, 1)), .020, .003, .6), 1)
    return m, dict(hide=1.716)
def h_beanie(b):
    m = M(); prof = [(.1035, 1.69), (.1055, 1.71), (.1055, 1.73)] + [(.1055 * np.cos(t) ** .85, 1.735 + .078 * np.sin(t)) for t in np.linspace(.12, 1.53, 12)]; P, a, s = crown(prof, 72, 1.14); rb = 1 + .016 * np.cos(a * 24); c = P.mean((0, 1)); P[..., [0, 2]] = (P[..., [0, 2]] - [0, ZC]) * rb[..., None] + [0, ZC]; P[..., 2] -= .012 * np.clip((P[..., 1] - 1.75) / .06, 0, 1); hput(m, P, a, s, R1, s.max())
    P, a, s = crown([(.103, 1.676), (.1105, 1.675), (.1145, 1.684), (.1145, 1.708), (.1115, 1.718), (.1045, 1.719)], 72, 1.14); rb = 1 + .014 * np.cos(a * 24); P[..., [0, 2]] = (P[..., [0, 2]] - [0, ZC]) * rb[..., None] + [0, ZC]; hput(m, P, a, s, R2, s.max(), c=(0, 1.697, 0))
    t = np.linspace(-1.5, 1.5, 9); P, a, s = lathe([(.030 * np.cos(x), 1.828 + .028 * np.sin(x)) for x in t], 16, 1, (0, 0, ZC - .014)); hput(m, P, a, s, (.5, .75, .25, .25), s.max(), c=(0, 1.828, ZC - .014), col=(1, 1, 1, .9)); hsw(m, rbox([.0, 1.697, .1195], [.017, .010, .003], .002), 3); return m, dict(hide=1.690, fur=.020)
def h_ranger(b):
    m = M(); prof = [(.1025, 1.706), (.1035, 1.72), (.1015, 1.745), (.098, 1.77), (.093, 1.79), (.084, 1.805), (.066, 1.814), (.045, 1.812), (.022, 1.806), (.0005, 1.803)]; P, a, s = crown(prof, 60, 1.18); h = sst(1.735, 1.80, P[..., 1]); x, z = P[..., 0], P[..., 2] - ZC; fr = sst(-.02, .10, z); P[..., 0] = x * (1 - h * (.10 + .30 * fr)); P[..., 1] -= .022 * np.exp(-(P[..., 0] / .026) ** 2) * h * (1 - .2 * fr) + .006 * h * fr * 0; hput(m, P, a, s, R1, s.max())
    r = np.linspace(0, 1, 13); P, a, s = crown([(.1025 + .092 * x, 1.706) for x in r], 60, 1.12); P[..., 1] += .030 * np.sin(a) ** 2 * r ** 2.2 - .012 * np.cos(a) ** 2 * r ** 1.5 + .004 * r * np.sin(3 * a); hput(m, P, a, s, R2, s.max(), c=(0, 1, 0)); hput(m, P - [0, .004, 0], a, s, R2, s.max(), c=(0, 1, 0), flip=True, col=(.6, .6, .6, 0)); e = P[:, -1]; hsw(m, sweep(e - [0, .002, 0], np.tile([0, 1., 0], (len(e), 1)), .008, .009, 1, True, 6), 0)
    P, a, s = crown([(.103, 1.707), (.1065, 1.710), (.1062, 1.730), (.1022, 1.733)], 48, 1.18); hput(m, P, a, s, (.25, .755, .24, .10), s.max(), c=(0, 1.72, 0)); hsw(m, rbox([0, 1.720, .1135], [.013, .011, .003], .002), 3, 7)
    x = np.linspace(0, 1, 12); p = np.stack([.108 + .012 * np.sin(x * 3.1), 1.716 + .095 * x, -.02 - .075 * x ** 1.3], -1); w = .030 * np.sin(np.clip(x * .93 + .04, 0, 1) * 3.1416) ** .7 + .002; r = sweep(p, np.tile([1., .1, .2], (12, 1)), w, .003, .8, n=6); hsw(m, r[:4] + (r[4] - np.repeat(w, 7) / 2 + .02,), 2); return m, dict(hide=1.716)
def h_helmet(b):
    m = M(); t = np.linspace(0, 1.5608, 13); prof = [(.112 * np.cos(x) ** .92, 1.700 + .118 * np.sin(x) ** 1.0 + .012 * np.sin(x) ** 8) for x in t]; P, a, s = crown(prof, 48, 1.13); hput(m, P, a, s, R1, s.max(), reg=7)
    P, a, s = crown([(.110, 1.676), (.1165, 1.677), (.1175, 1.690), (.1175, 1.706), (.1155, 1.712), (.111, 1.713)], 48, 1.13); hput(m, P, a, s, R2, s.max(), c=(0, 1.695, 0), reg=7)
    for k in range(4): # 십자 보강대 + 리벳
        a0 = k * 1.5708; x = np.linspace(.12, 1.56, 12); rr_ = .1135 * np.cos(x) ** .92; p = np.stack([np.sin(a0) * rr_, 1.700 + .118 * np.sin(x) + .012 * np.sin(x) ** 8, np.cos(a0) * rr_ * 1.13 + ZC], -1); n = nz(np.stack([np.sin(a0) * np.cos(x), np.sin(x), np.cos(a0) * np.cos(x)], -1)); hsw(m, sweep(p + n * .001, n, .022, .006, .45), 2, 7)
        for i in (2, 5, 8): q = btn(p[i] + n[i] * .004, n[i], .0042, .0035); hsw(m, q[:3] + (q[3] * .02, q[4] * .02), 3, 7)
    for i in range(20): a0 = i / 20 * 6.28319 + .157; d = np.array([np.sin(a0), 0, np.cos(a0)]); q = btn([d[0] * .1175, 1.694, d[2] * .1175 * 1.13 + ZC], d, .0042, .004); hsw(m, q[:3] + (q[3] * .02, q[4] * .02), 3, 7)
    q = btn([0, 1.829, ZC], [0, 1, 0], .012, .012); hsw(m, q[:3] + (q[3] * .02, q[4] * .02), 3, 7)
    u, v = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(0, 1, 9), indexing='ij'); w = np.interp(v, [0, .25, .8, 1], [.022, .011, .015, .006]); P = np.stack([u * w, 1.690 - v * .070, .1225 + .010 * np.sin(v * 2.4) + .006 * (1 - u * u)], -1); p, n, f = surf(P, 0, [0, 1.65, 0]); hsw(m, (p, n, f, (u * .02 + .1).ravel(), (v * .07 + .02).ravel()), 2, 7)
    for sd in (1, -1): # 볼가리개
        u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 10), indexing='ij'); an = 1.36 + u * np.interp(v, [0, .5, 1], [.44, .40, .16]) - v * .30; rad = .1155 - .013 * v ** 2; P = np.stack([sd * np.sin(an) * rad, 1.682 - v * .118, np.cos(an) * rad * 1.13 + ZC], -1); p, n, f = surf(P, 0, [0, 1.62, 0]); hsw(m, (p, n, f, (u * .045 + .1).ravel(), (v * .115 + .02).ravel()), 2, 7); e = np.concatenate([P[0], P[1:, -1], P[::-1][1:, ::-1][-1:][0] if False else P[-1, ::-1][1:]]); hsw(m, sweep(e, nz((e - [0, 1.62, 0]) * [1, 0, 1]), .007, .006, 1, n=5), 3, 7, uv0=(0, .12))
    # 목 뒤로 드리운 사슬
    A0, A1 = 1.55, 4.733; nv = 9; v = np.linspace(0, 1, nv); P, a, s = lathe([(.110 + .002 * np.sin(x * 9) + .040 * x ** 2.2, 1.684 - .165 * x) for x in v], 36, 1.10, (0, 0, ZC - .004), A0, A1); w = np.zeros((37 * nv, 19)); vv = np.tile(v, 37); w[:, 4] = 1 - .45 * vv ** 2; w[:, 3] = .25 * vv ** 2; w[:, 2] = .2 * vv ** 2; p, n, f = surf(P, 0, [0, 1.6, 0]); uv = np.stack([.254 + (a.ravel() - A0) / (A1 - A0) * .242, .754 + vv * .12], -1); m.add(p, n, uv, f, (1, 1, 1, 0), 7, w); m.add(p - n * .003, -n, uv, f[:, ::-1], (.35, .35, .35, 0), 3, w); return m, dict(hide=1.60, metal=1)
# ── 가방 ──
def bagT(b): 
    t = Top(b, .012, 0, .12, loose=0, wide=.004); t.build(); return t
def strapU(b, t, m, s, x0, y_top, zb, yb, w, i, th=.012, x1=.125, col=(1, 1, 1, 0)):  # 어깨끈: 가방 위 → 어깨 너머 → 가슴 옆 → 겨드랑이 아래 → 가방 밑
    O = b.O; q = b.q; g = t.gT; zs = O[5][2]; P = [np.array([s * x0 * q * .9, y_top, zb])]; z = np.linspace(zs - .05, zs + .055, 6); o = np.stack([np.full(6, s * x0 * q), np.full(6, O[3][1] + .16), z], -1); a = ray(b, t.g0, o, [0, -1, 0]); P += list(a + grd(b, t.g0, a) * th * .5); yf = np.linspace(O[5][1] - .025, O[1][1] + .035 * q, 8); k = np.linspace(0, 1, 8); o = np.stack([s * lerp(x0, x1, k ** 1.3) * q, yf, np.full(8, .33)], -1); a = ray(b, g, o, [0, 0, -1]); P += list(a + grd(b, g, a) * th * .5)
    an = np.linspace(1.15, 2.55, 7); c, n = ring(b, g, Tax(b), np.linspace(O[1][1] + .005, yb, 7), an * s, th * .5); P += list(c); P = np.array(P); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, d[-1], 44); P = smo(np.stack([np.interp(u, d, P[:, e]) for e in range(3)], -1), 4); n = grd(b, t.g0, P, .012); n = smo(n, 3); wd = np.interp(u / u[-1], [0, .1, .62, .72, 1], [w * .8, w, w, w * .45, w * .45]); tt = np.interp(u / u[-1], [0, .1, .62, .72, 1], [th * .7, th, th, th * .4, th * .4]); put(b, m, sweep(P, n, wd, tt, .6, n=8), i, 'bag', col=col, part=0); return P, n, u / u[-1]
def bx(b, m, c, h, r, i, reg=3, W=None, col=(1, 1, 1, 0), sc=.25, Rm=None, n=3, uv0=(0, 0)): put(b, m, rbox(c, h, r, Rm, n), i, 'bag', col, reg, W, sc=sc, uv0=uv0)
def packW(n, up=.75): w = np.zeros((n, 19)); w[:, 2] = up; w[:, 1] = 1 - up; return w
def bpk(b, m, r, i, reg=3, col=(1, 1, 1, 0), sc=.25, uv0=(0, 0)): put(b, m, r, i, 'bag', col, reg, packW(len(r[0])), sc=sc, uv0=uv0)
def bulge(r, c, h, k): p = r[0].copy(); d = (p - c) / h; p[:, 2] -= k * (1 - np.clip(np.abs(d[:, 0]), 0, 1) ** 2) * (1 - np.clip(np.abs(d[:, 1]), 0, 1) ** 2) * (d[:, 2] < .2); return (p,) + r[1:]
def buckle(b, m, c, w, h, i=3, W=1):
    for dx, dy, sx, sy in [(-w, 0, .003, h), (w, 0, .003, h), (0, h, w, .003), (0, -h, w, .003), (0, 0, w, .002)]: bpk(b, m, rbox(np.array(c) + [dx, dy, 0], [sx + .001, sy + .001, .003], .0018, n=2), i, 7)
def b_pouch(b):
    t = bagT(b); m = M(); O = b.O; y = O[0][1] + .035 * b.q; g = gaussian_filter(t.T, 2.5); belt(t, m, y, .036, .007, 0, .006, 0, g=g, kind='bag'); a = np.linspace(0, 6.28319, 49); p, n = ring(b, g, Tax(b), y, np.array([0.]), .010); c = p[0]; 
    for dx, dy, sx, sy in [(-.022, 0, .004, .022), (.022, 0, .004, .022), (0, .022, .022, .004), (0, -.022, .022, .004), (0, 0, .022, .0025)]: put(b, m, rbox(c + [dx, dy, .004], [sx + .001, sy + .001, .004], .002, n=2), 3, 'bag', reg=7)
    for an, w, h, d in [(-1.02, .058, .058, .030), (2.45, .070, .064, .034), (.95, .034, .046, .022)]:
        p, n = ring(b, g, Tax(b), y - .034, np.array([an]), .004); n = nz(n[0] * [1, 0, 1]); x = np.array([n[2], 0, -n[0]]); R = np.stack([x, [0, 1, 0], n], 1); c = p[0] + n * d; wb = trans(b, c[None], n[None], 'top', 0); ww = lambda r: np.repeat(wb, len(r[0]), 0)
        for r, i, rg in [(rbox(c, [w, h, d], d * .75, R, 5), 0, 3), (rbox(c + [0, h * .42, 0] + n * .005, [w + .004, h * .62, d + .003], d * .7, R, 5), 1, 3), (rbox(c - [0, h * .10, 0] + n * (d + .006), [.009, h * .34, .003], .002, R), 2, 3), (rbox(c - [0, h * .22, 0] + n * (d + .010), [.013, .010, .003], .002, R), 3, 7)]: put(b, m, r, i, 'bag', reg=rg, W=ww(r))
    return m, {}
def b_canvas(b):
    t = bagT(b); m = M(); O = b.O; q = b.q; g = t.gT; s = 1; y = O[0][1] + .01 * q; p, n = ring(b, gaussian_filter(t.T, 2.5), Tax(b), y, np.array([2.12]), .006); n = nz(n[0] * [1, 0, 1]); x = np.array([n[2], 0, -n[0]]); R = np.stack([x, [0, 1, 0], n], 1); h = np.array([.135, .100, .040]) * (1 if not b.f else .92); c = p[0] + n * h[2]; wb = np.zeros((1, 19)); wb[:, 0] = .75; wb[:, 1] = .25; P = lambda r, i, rg=3, **k: put(b, m, r, i, 'bag', reg=rg, W=np.repeat(wb, len(r[0]), 0), **k)
    P(rbox(c, h, .030, R, 6), 0, sc=.27); P(rbox(c + [0, h[1] * .30, 0] + n * .006, h * [1.03, .78, 1.05], .028, R, 6), 1, sc=.27); P(rbox(c - [0, h[1] * .62, 0] + n * .008, h * [.8, .34, 1.0], .02, R, 5), 0)
    for e in (-.5, .5): P(rbox(c + x * e * h[0] * 1.05 - [0, h[1] * .28, 0] + n * (h[2] * 1.05 + .010), [.012, h[1] * .52, .004], .003, R), 2); P(rbox(c + x * e * h[0] * 1.05 - [0, h[1] * .46, 0] + n * (h[2] * 1.05 + .015), [.018, .013, .004], .003, R), 3, 7)
    a, b2 = c + x * h[0] * .96 + [0, h[1] * .8, 0], c - x * h[0] * .96 + [0, h[1] * .8, 0]; fr, bk = (a, b2) if a[2] > b2[2] else (b2, a)  # 어깨끈: 왼 엉덩이 → 가슴 가로질러 오른 어깨 → 등
    k = np.linspace(0, 1, 12)[1:]; o = np.stack([lerp(.135, -.085, k) * q, lerp(O[1][1] - .06, O[5][1] - .01, k), 0 * k + .33], -1); f_ = ray(b, g, o, [0, 0, -1]); z = np.linspace(O[5][2] + .05, O[5][2] - .05, 5); u_ = ray(b, t.g0, np.stack([0 * z - .092 * q, 0 * z + O[3][1] + .16, z], -1), [0, -1, 0]); o[:, 2] = -.31; b_ = ray(b, g, o[::-1], [0, 0, 1]); L = np.concatenate([fr[None], f_, u_, b_, bk[None]]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; uu = np.linspace(0, d[-1], 70); L = smo(np.stack([np.interp(uu, d, L[:, e]) for e in range(3)], -1), 4); nn = smo(grd(b, t.g0, L, .012), 3); put(b, m, sweep(L + nn * .006, nn, .038, .007, .5, n=8), 4, 'bag', part=0); i = 30; j = np.argmin(np.abs(uu / uu[-1] - .22)); 
    put(b, m, sweep(L[j - 2:j + 3] + nn[j - 2:j + 3] * .009, nn[j - 2:j + 3], .050, .008, .4, n=8), 3, 'bag', reg=7); return m, {}
def pack(b, m, t, leg=0):
    O = b.O; q = b.q; zb = ray(b, gaussian_filter(t.gT, 2.), np.array([[0, O[2][1], -.31]]), [0, 0, 1])[0][2]; yc = O[2][1] - .045 * q; S = 1.0 if not b.f else .93; h = np.array([.142, .205, .080]) * S; c = np.array([0, yc, zb - h[2] - .012]); return O, q, zb, yc, S, h, c
def b_hiking(b):
    t = bagT(b); m = M(); O, q, zb, yc, S, h, c = pack(b, m, t); bpk(b, m, bulge(rbox(c, h, .045, n=7), c, h, .018), 0); bpk(b, m, rbox([0, yc, zb - .010], [h[0] * .82, h[1] * .92, .012], .010, n=4), 6)
    tc = c + [0, h[1] + .008, -.004]; th = np.array([h[0] * 1.05, .042 * S, h[2] * 1.10]); bpk(b, m, rbox(tc, th, .034, n=6), 1); fc = c + [0, -h[1] * .32, -h[2] - .036]; fh = np.array([h[0] * .74, h[1] * .52, .034]); bpk(b, m, bulge(rbox(fc, fh, .026, n=5), fc, fh, .012), 1); bpk(b, m, rbox(fc + [0, fh[1] * .78, -.006], [fh[0] * 1.03, .030, .036], .018, n=4), 0)
    bpk(b, m, sweep(np.stack([np.array([x, fc[1] + fh[1] * .28 - .0 * x, fc[2] - fh[2] - .013 + 2.2 * x * x]) for x in np.linspace(-fh[0] * .8, fh[0] * .8, 9)]), np.tile([0, 0, -1.], (9, 1)), .009, .005, .8, n=6), 3, 7)
    for s in (1, -1):
        sc_ = c + [s * (h[0] + .022), -h[1] * .35, 0]; bpk(b, m, rbox(sc_, [.028, h[1] * .48, .048], .022, n=4), 1); bt_ = np.stack([[s * (h[0] + .030), yc - h[1] * .55 + x, c[2]] for x in np.linspace(0, .22, 4)]);
        if s > 0: r, a, u = lathe([(.0005, 0), (.030, .001), (.032, .008), (.032, .15), (.027, .168), (.018, .176), (.018, .186), (.021, .187), (.021, .210), (.0005, .212)], 16, 1, bt_[0] + [0, .01, 0]); p, n, f = surf(r, 1, bt_[0] + [0, .1, 0]); bpk(b, m, (p, n, f, (a * .03).ravel(), u.ravel()), 5, 7)
        x = s * h[0] * .52; y = np.linspace(tc[1] + th[1] * .6, fc[1] + fh[1] * 1.1, 8); z = np.r_[tc[2] - th[2] - .003, tc[2] - th[2] - .004, tc[2] - th[2] - .002, np.full(5, c[2] - h[2] - .020)]; z = smo(np.stack([z] * 3, -1), 1)[:, 0]; bpk(b, m, sweep(np.stack([np.full(8, x), y, z], -1), np.tile([0, 0, -1.], (8, 1)), .020, .005, .5, n=6), 2); buckle(b, m, [x, y[4], z[4] - .005], .014, .011)
        P, n, u = strapU(b, t, m, s, .092, O[5][1] - .005, zb - .015, yc - h[1] * .78, .052, 6, .013); j = np.argmin(np.abs(u - .60)); put(b, m, sweep(P[j - 1:j + 2] + n[j - 1:j + 2] * .005, n[j - 1:j + 2], .056, .012, .4, n=8), 3, 'bag', reg=7); s_ = np.argmin(np.abs(u - .40)); t.ch = getattr(t, 'ch', []) + [P[s_] + n[s_] * .008]
        yy = c[1] - h[1] - .040 * S; x0 = s * h[0] * .55; a = np.linspace(0, 6.28319, 17); bpk(b, m, sweep(np.stack([0 * a + x0, yy + np.sin(a) * .051 * S, c[2] + np.cos(a) * .051 * S], -1), np.stack([0 * a, np.sin(a), np.cos(a)], -1), .020, .006, .5, True, 6), 2)
    a, b2 = t.ch; k = np.linspace(0, 1, 12)[:, None]; L = lerp(a, b2, k); f_ = ray(b, t.gT, L * [1, 1, 0] + [0, 0, .33], [0, 0, -1]); L[:, 2] = np.maximum(L[:, 2], f_[:, 2] + .008); put(b, m, sweep(L, np.tile([0, 0, 1.], (12, 1)), .018, .005, .5, n=6), 2, 'bag'); put(b, m, rbox(L[6] + [0, 0, .004], [.016, .014, .005], .003), 3, 'bag', reg=7)
    rl = c + [0, -h[1] - .040 * S, 0]; R_ = .048 * S; x = np.r_[np.linspace(-1, 1, 11)] * h[0] * 1.18; P = np.stack([np.stack([0 * a_ + x, np.sin(a_) * R_ * (1 + .02 * np.sin(x * 60)), 0 * x + np.cos(a_) * R_], -1) for a_ in np.linspace(0, 6.28319, 21)]) + rl; p, n, f = surf(P, 1, rl); bpk(b, m, (p, n, f, np.tile(x + .2, 21), np.repeat(np.linspace(0, .3, 21), 11)), 7)
    for s in (1, -1): A, Rr = np.meshgrid(np.linspace(0, 6.28319, 21), np.linspace(.0005, R_, 8), indexing='ij'); P = np.stack([0 * A + s * h[0] * 1.18 + s * .004 * np.sin(Rr / R_ * 25), np.sin(A) * Rr, np.cos(A) * Rr], -1) + rl; p, n, f = surf(P, 1, rl); bpk(b, m, (p, n, f, (Rr * np.cos(A) + .06).ravel(), (Rr * np.sin(A) + .06).ravel()), 8, sc=.12)
    return m, {}
def b_legend(b):
    t = bagT(b); m = M(); O, q, zb, yc, S, h, c = pack(b, m, t); h = h * [1.02, .96, 1.05]; bpk(b, m, bulge(rbox(c, h, .05, n=7), c, h, .024), 0); bpk(b, m, rbox([0, yc, zb - .010], [h[0] * .82, h[1] * .92, .012], .010, n=4), 6); bz = c[2] - h[2] - .026
    # 앞 덮개: 금 테 두른 방패꼴
    u, v = np.meshgrid(np.linspace(-1, 1, 17), np.linspace(0, 1, 18), indexing='ij'); w = h[0] * np.interp(v, [0, .55, .8, 1], [1.0, .96, .72, .10]); an = np.clip(v / .22, 0, 1); y = np.where(v < .22, yc + h[1] + .012 * np.sin(an * 1.57), yc + h[1] + .012 - (v - .22) / .78 * h[1] * 1.55); z = np.where(v < .22, lerp(c[2] + h[2] * .9, bz, an ** 1.0), bz - .010 * np.sin((v - .22) / .78 * 3.1)) - .006 * (1 - u * u) * (v > .1); y = y + np.where(v < .22, .022 * np.sin(an * 3.1416), 0); P = np.stack([u * w, y, z], -1); p, n, f = surf(P, 0, c); uv0 = np.stack([(u * w / h[0] * .5 + .5), v], -1).reshape(-1, 2); W = packW(len(p)); m.add(p, n, np.array([.004 + 0, .504]) + uv0 * .242, f, (1, 1, 1, 0), 3, W); ed = np.concatenate([P[0], P[1:, -1], P[-1, ::-1][1:]]); en = np.concatenate([n.reshape(17, 18, 3)[0], n.reshape(17, 18, 3)[1:, -1], n.reshape(17, 18, 3)[-1, ::-1][1:]]); bpk(b, m, sweep(smo(ed, 1), en, .013, .010, .8, n=8), 3, 7)
    gy = P[8, 14]; A, E_ = np.meshgrid(np.linspace(0, 6.28319, 13), np.linspace(-.1, 1.5608, 6), indexing='ij'); G_ = np.stack([np.sin(A) * np.cos(E_) * .021, np.cos(A) * np.cos(E_) * .028, -np.sin(E_) * .016], -1) + gy - [0, 0, .004]; p, n, f = surf(G_, 1, gy + [0, 0, .01]); bpk(b, m, (p, n, f, 0 * p[:, 0] + .05, 0 * p[:, 0] + .05), 9, 9); a = np.linspace(0, 6.28319, 21); bpk(b, m, sweep(np.stack([np.sin(a) * .025, np.cos(a) * .032, 0 * a - .006], -1) + gy, np.tile([0, 0, -1.], (21, 1)), .009, .009, 1, True, 6), 3, 7)
    for s in (1, -1):
        for y_ in (.72, -.80): a = np.array([[s * h[0] * 1.0, yc + h[1] * y_, c[2] - h[2] * .93]]); q_ = rbox(a[0], [.026, .030, .016], .012, n=4); bpk(b, m, q_, 3, 7)
        r, a, u = lathe([(.0005, 0), (.036, .002), (.040, .010), (.040, .20), (.036, .21), (.0005, .212)], 16, .9, [s * (h[0] + .036), yc - h[1] * .72, c[2] + .005]); p, n, f = surf(r, 1, [s * (h[0] + .036), yc - .02, c[2]]); bpk(b, m, (p, n, f, (a * .03).ravel(), u.ravel()), 1)
        for y_ in (.018, .19): a = np.linspace(0, 6.28319, 17); bpk(b, m, sweep(np.stack([np.sin(a) * .042, 0 * a + y_, np.cos(a) * .038], -1) + [s * (h[0] + .036), yc - h[1] * .72, c[2] + .005], np.stack([np.sin(a), 0 * a, np.cos(a)], -1), .016, .006, .6, True, 6), 3, 7)
        P2, n2, u2 = strapU(b, t, m, s, .092, O[5][1] - .005, zb - .015, yc - h[1] * .78, .050, 6, .014)
        for k_ in (.20, .38, .52): j = np.argmin(np.abs(u2 - k_)); r = btn(P2[j] + n2[j] * .006, n2[j], .010, .005); put(b, m, r[:3] + (r[3] * .02 + .02, r[4] * .02 + .02), 3, 'bag', reg=7)
    rl = c + [0, h[1] + .066 * S, .010]; R_ = .044 * S; x = np.linspace(-1, 1, 11) * h[0] * 1.15; P = np.stack([np.stack([0 * a_ + x, 0 * x + np.sin(a_) * R_, 0 * x + np.cos(a_) * R_], -1) for a_ in np.linspace(0, 6.28319, 21)]) + rl; p, n, f = surf(P, 1, rl); bpk(b, m, (p, n, f, np.tile(x + .2, 21), np.repeat(np.linspace(0, .3, 21), 11)), 7)
    for s in (1, -1):
        A, Rr = np.meshgrid(np.linspace(0, 6.28319, 21), np.linspace(.0005, R_, 8), indexing='ij'); P = np.stack([0 * A + s * h[0] * 1.15 + s * .004 * np.sin(Rr / R_ * 25), np.sin(A) * Rr, np.cos(A) * Rr], -1) + rl; p, n, f = surf(P, 1, rl); bpk(b, m, (p, n, f, (Rr * np.cos(A) + .06).ravel(), (Rr * np.sin(A) + .06).ravel()), 10, sc=.12); a = np.linspace(0, 6.28319, 17); bpk(b, m, sweep(np.stack([0 * a + s * h[0] * .62, np.sin(a) * (R_ + .003), np.cos(a) * (R_ + .003)], -1) + rl, np.stack([0 * a, np.sin(a), np.cos(a)], -1), .020, .006, .5, True, 6), 2)
    return m, {}
# ── 저장 ──
TOP, PAN, HAT, BAG = [t_shirt, t_flannel, t_leather, t_fur, t_armor], [p_jeans, p_cargo, p_leather, p_fur, p_armor], [h_straw, h_beanie, h_ranger, h_helmet], [b_pouch, b_canvas, b_hiking, b_legend]
import pickle, os
CK = '/tmp/wear_ck.pkl'; OUT = pickle.load(open(CK, 'rb')) if os.path.exists(CK) and ONLY else {}
def fin(m, meta):
    p, n, uv, c, r, w = [np.concatenate(x) for x in (m.p, m.n, m.uv, m.c, m.r, m.w)]; f = np.concatenate(m.f); o = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, o, 1); ww = ww / ww.sum(1, keepdims=True); t = p[f]; fl = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * n[f[:, 0]]).sum(1); ok = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-10; f = f[ok]; bad = (fl[ok] < 0).mean(); return dict(p=p, n=nz(n), uv=uv, c=c, r=r, j=o, w=ww, f=f, meta=meta, bad=bad)
for fn in TOP + PAN + BAG + HAT:
    k = fn.__name__
    if ONLY and k not in ONLY: continue
    for s in (['hum_m', 'hum_f'] if fn not in HAT else [None]):
        q = fin(*fn(B[s] if s else None)); nm = k + ('' if s is None else '_' + s[-1]); OUT[nm] = q; print(nm, '점', len(q['p']), '면', len(q['f']), '뒤집힘 %.3f' % q['bad'], flush=True)
pickle.dump(OUT, open(CK, 'wb')); heads, tot = {}, 0
for it in [f.__name__ for f in TOP + PAN + BAG + HAT]:
    bufs, off = [], 0
    def push(a):
        global off; d = a.tobytes(); pad = -len(d) % 4; bufs.append(d + b'\0' * pad); o = off; off += len(d) + pad; return o
    for k in (it, it + '_m', it + '_f'):
        if k not in OUT: continue
        q = OUT[k]; n = len(q['p']); assert n < 65536; lo, hi = q['p'].min(0), q['p'].max(0); P = np.zeros((n, 4), np.uint16); P[:, :3] = np.round((q['p'] - lo) / (hi - lo) * 65535); P[:, 3] = q['r']; N = np.zeros((n, 4), np.int8); N[:, :3] = np.round(q['n'] * 127); W = np.round(q['w'] * 255).astype(int); W[:, 0] += 255 - W.sum(1); C_ = np.round(np.clip(q['c'], 0, 1) * 255).astype(np.uint8)
        heads[k] = dict(n=n, lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi], ni=int(q['f'].size), p=push(P), nr=push(N), uv=push(np.round(np.clip(q['uv'], 0, 1) * 65535).astype(np.uint16)), c=push(C_), si=push(q['j'].astype(np.uint8)), sw=push(W.astype(np.uint8)), ix=push(q['f'].astype(np.uint16)), meta=q['meta'])
    open(G + 'wear_' + it + '.bin', 'wb').write(b''.join(bufs)); tot += off
open(G + 'wear.js', 'w').write('window.FWEAR=' + json.dumps(heads, separators=(',', ':')) + ';\n'); print('bytes', tot)
