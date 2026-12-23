# 예정의 숲 3D: 착용 아이템 옷감 그림(펼친 옷본 위에 직조·박음질·긁힘·높낮이를 그림. 투명도 칸 = 높이). 실행: python3 wear_tex.py <g3 폴더> [이름,..]
import sys, numpy as np, cv2
OUT = sys.argv[1].rstrip('/') + '/'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
R = np.random.RandomState(11); S = 1024; NN = [cv2.GaussianBlur(np.tile(R.rand(256, 256).astype(np.float32), (3, 3)), (0, 0), .7)[256:512, 256:512] for _ in range(6)]; NN = [((n - n.mean()) / n.std()).astype(np.float32) for n in NN]
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a + b) != 2 else t); C = lambda *c: np.array(c, np.float32); gs = lambda x, s: np.exp(-(x / s) ** 2)
def n2(X, Y, fx, fy=None, k=0): fy = fy or fx; return cv2.remap(NN[k], np.mod(X * fx, 256).astype(np.float32), np.mod(Y * fy, 256).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def fbm(X, Y, f, k=0, o=4): return sum(n2(X + i * 3.1, Y + i * 1.7, f * 2 ** i, k=(k + i) % 6) / 2 ** i for i in range(o)) / 1.9
def full(X, c): return np.broadcast_to(C(*c), X.shape + (3,)).copy()
def cell(X, Y, f, k=0):  # 가죽 결: 가장 가까운 점까지 거리 차
    x, y = X * f, Y * f; ix, iy = np.floor(x), np.floor(y); d1 = np.full(X.shape, 9.); d2 = d1.copy(); T = np.random.RandomState(k).rand(64, 64, 2)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1): a, b = ix + i, iy + j; o = T[a.astype(int) % 64, b.astype(int) % 64]; d = np.hypot(a + o[..., 0] - x, b + o[..., 1] - y); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return d2 - d1
# 재질: (색 0~1 화면색, 높이 0~1)
def cotton(X, Y, c=(.80, .76, .66)): w = np.sin(X * 6283 / 1.9 * 1.) * np.sin(Y * 6283 / 1.9); h = .5 + .06 * w + .05 * n2(X, Y, 500, 900) ; a = full(X, c) * (1 + .035 * n2(X, Y, 420, 60, 1) + .035 * n2(X, Y, 60, 420, 2) + .05 * fbm(X, Y, 9, 3))[..., None]; return a, h
def plaid(X, Y):
    p = .105; fx, fy = np.mod(X / p + .5, 1), np.mod(Y / p, 1); bar = lambda f: sst(.24, .245, f) * (1 - sst(.60, .605, f)); ln = lambda f, c, w: (np.abs(f - c) < w).astype(np.float32); bx, by = bar(fx), bar(fy); tw = (np.mod((X + Y) / .0032, 1) < .5).astype(np.float32); a = full(X, (.60, .095, .075)); k = np.where(tw > .5, bx, by); a = mix(a, C(.085, .07, .075), .86 * k); wl = np.where(tw > .5, ln(fx, .92, .016), ln(fy, .92, .016)); a = mix(a, C(.86, .80, .66), wl * .75); yl = np.where(tw > .5, ln(fx, .42, .010), ln(fy, .42, .010)); a = mix(a, C(.70, .16, .10), yl * .8); a = a * (1 + .10 * n2(X, Y, 700, 700) * .6 + .06 * fbm(X, Y, 12, 2) + .05 * (tw - .5))[..., None]; return a, .5 + .05 * n2(X, Y, 800) + .06 * (tw - .5)
def leather(X, Y, c=(.30, .165, .085), g=210): e = cell(X, Y, g); h = .42 + .22 * sst(.0, .32, e) + .09 * fbm(X, Y, 30, 1); cr = np.abs(n2(X + .02 * n2(X, Y, 14), Y, 11, 26, 4)); cr = 1 - sst(0, .16, cr); v = 1 + .16 * fbm(X, Y, 8, 2) + .10 * (h - .55) * 4; a = full(X, c) * v[..., None]; w = sst(.35, 1.5, fbm(X, Y, 16, 5)); a = mix(a, C(*c) * 1.75 + .03, w * .38); a *= (1 - .38 * cr * sst(-.2, .8, fbm(X, Y, 6, 0)))[..., None]; return a, h - .14 * cr
def denim(X, Y, c=(.135, .20, .335), fade=0.): tw = np.mod((X * 1. + Y * 1.6) / .0030, 1); sl = n2(X, Y, 900, 26, 1) * .6 + n2(X, Y, 450, 13, 2) * .5; v = 1 + .13 * sl + .22 * (tw - .5) + .08 * fbm(X, Y, 14, 3); a = full(X, c); a = mix(a, C(.52, .60, .70), np.clip(fade, 0, 1) * .72 if np.ndim(fade) else np.full(X.shape, fade)); return a * v[..., None], .5 + .16 * (tw - .5) + .05 * sl
def ripstop(X, Y, c=(.33, .335, .205)): g = np.maximum(gs(np.mod(X / .0062, 1) - .5, .10), gs(np.mod(Y / .0062, 1) - .5, .10)); a = full(X, c) * (1 + .10 * fbm(X, Y, 10, 2) + .05 * n2(X, Y, 700) + .10 * g)[..., None]; return a, .46 + .12 * g + .04 * n2(X, Y, 700, k=1)
def fur(X, Y, c=(.36, .25, .16), t=(.66, .53, .38)): x = X + .012 * n2(X, Y, 22, 9) + .004 * n2(X, Y, 80, 30, 2); s = n2(x, Y, 620, 30, 1) * .6 + n2(x, Y, 300, 18, 3) * .5; a = mix(full(X, c), C(*t), np.clip(.35 + .30 * s + .22 * fbm(X, Y, 9, 4), 0, 1)); a *= (1 + .16 * n2(X, Y, 26, 14, 5))[..., None]; return a, np.clip(.5 + .18 * s, 0, 1)
def steel(X, Y, c=(.50, .515, .54), rust=.35): c = tuple(v * .74 for v in c); sc = n2(X + Y * .3, Y, 40, 1400, 1) * .5 + n2(X, Y + X * .6, 1200, 50, 3) * .35; d = fbm(X, Y, 16, 2); a = full(X, c) * (1 + .09 * sc + .15 * d)[..., None]; r = sst(.75, 1.9, fbm(X, Y, 22, 5)) * rust; a = mix(a, C(.30, .17, .09), r); return a, .5 + .035 * sc + .12 * fbm(X, Y, 34, 0) - .08 * r
def gold(X, Y): a, h = steel(X, Y, (.80, .60, .26), .25); return a, h
def canvas(X, Y, c=(.35, .37, .24)): wx, wy = np.sin(X * 6283 / 2.6), np.sin(Y * 6283 / 2.6); w = np.where(np.mod(np.floor(X / .0013) + np.floor(Y / .0013), 2) > 0, np.abs(wx), np.abs(wy)); a = full(X, c) * (1 + .13 * (w - .5) + .07 * n2(X, Y, 500, 50, 1) + .07 * n2(X, Y, 50, 500, 2) + .13 * fbm(X, Y, 8, 3))[..., None]; return a, .42 + .22 * w
def wool(X, Y, c=(.60, .52, .38)): a, h = fur(X, Y, tuple(v * .8 for v in c), tuple(min(1, v * 1.2) for v in c)); return mix(a, full(X, c), np.full(X.shape, .6)) * (1 + .10 * n2(X, Y, 900))[..., None], .5 + .15 * n2(X, Y, 700, k=2)
def knit(X, Y, c, s=.0075): # V 자 뜨개코
    fx = np.mod(X / s, 1) - .5; fy = np.mod(Y / s * 1.0 - np.abs(fx) * 1.25, 1); d = np.abs(fy - .5); hh = (1 - sst(.22, .5, d)) * (1 - .6 * gs(fx, .06)) * (1 - .5 * gs(np.abs(fx) - .5, .06)); a = full(X, c) * (.50 + .56 * hh + .06 * n2(X, Y, 700) + .05 * fbm(X, Y, 10, 2))[..., None]; return a, .15 + .75 * hh
def straw(X, Y, p=.0072): # 땋은 밀짚
    r = Y / p; i = np.floor(r); fy = r - i - .5; fx = np.mod(X / (p * 1.5) + .5 * np.mod(i, 2), 1) - .5; o = np.mod(np.floor(X / (p * 1.5) + .5 * np.mod(i, 2)), 2); d = np.abs(fx * 1.1 + fy * .55 * (o * 2 - 1)); h = (1 - sst(.30, .56, d)) * (1 - .8 * sst(.36, .5, np.abs(fy))); a = full(X, (.78, .60, .33)) * (.44 + .62 * h + .10 * n2(i * 7.3 + np.floor(X / (p * 1.5)) * 3.7, i, 1.) + .06 * n2(X, Y, 300, 900) + .07 * fbm(X, Y, 9, 3))[..., None]; return a, .1 + .8 * h
def chain(X, Y, p=.0105): 
    h = np.zeros(X.shape); 
    for o in (0, 1): x = np.mod(X / p + .5 * o, 1) - .5; y = np.mod(Y / (p * .8) + .5 * o, 1) - .5; r = np.hypot(x, y * .85); h = np.maximum(h, gs(r - .37, .11) * (.75 + .25 * np.sign(y) * (1 - 2 * o)))
    a = full(X, (.42, .43, .45)) * (.16 + 1.0 * h + .05 * n2(X, Y, 200))[..., None]; return a, .05 + .85 * h
# 그리기 도구
class T:
    def __init__(s, k): s.k = k; s.a = np.full((S, S, 3), .28, np.float32); s.h = np.full((S, S), .5, np.float32); j, i = np.mgrid[0:S, 0:S].astype(np.float32); s.X, s.Y = (i + .5) / S, (j + .5) / S
    def fill(s, r, m): x0, y0, w, h = [int(round(v * S)) for v in r]; q = np.s_[y0:y0 + h, x0:x0 + w]; a, hh = m(s.X[q] - r[0], s.Y[q] - r[1]); s.a[q] = a; s.h[q] = np.clip(hh, 0, 1)
    def save(s): im = np.dstack([np.clip(s.a, 0, 1)[..., ::-1] * 255, 128 + np.clip(s.h, 0, 1) * 127]).round().astype(np.uint8); from PIL import Image; Image.fromarray(np.dstack([im[..., 2], im[..., 1], im[..., 0], im[..., 3]]), 'RGBA').save(OUT + 'wear_' + s.k + '.webp', quality=78, alpha_quality=55, method=6); cv2.imwrite('/tmp/wt_' + s.k + '.jpg', im[..., :3])
def sws(t, kind, L, sc=.25):
    pos = {'top': [(.5, .5), (.75, .5), (.5, .75), (.75, .75)], 'pants': [(.5, 0), (.75, 0), (.5, .25), (.75, .25)], 'hat': [(i * .25, .75) for i in range(4)]}[kind]
    for (x, y), m in zip(pos, L):
        if m: t.fill((x, y, .25, .25), lambda X, Y, m=m: m(X * sc * 4, Y * sc * 4))
def met(X, Y): return steel(X, Y, (.62, .61, .58), .15)
# 옷본 좌표(미터, 남자 기준): 몸통 xm 앞가운데 0, ym 골반뼈 높이 0 기준 위로 / 소매 th(0 바깥, +앞) · ym 손목 0 위로 / 다리 같은 방식
def TOR(X, Y): u = (X - .0) / .94; v = 1 - Y / .5; return (u - .5) * 1.04, np.interp(v, [0, .28, .72, 1], [-.17, 0, .338, .586])
def SLV(X, Y): u = X / .46; v = 1 - Y / .5; return (.5 - u) * .30, np.interp(v, [0, .46, 1], [-.03, .249, .597])  # 가로 .30m = 소매 둘레, + = 앞
def LEG(X, Y): u = X / .46; v = 1 - Y; return (.5 - u) * .46, np.interp(v, [0, .45, 1], [-.10, .406, .932])  # 발목뼈 0
rT, rS, rL = (.03, 0, .94, .5), (.02, .5, .46, .5), (.02, 0, .46, 1)
def ext(r, p=.03): return (max(0, r[0] - p), r[1], min(1, r[0] + r[2] + p) - max(0, r[0] - p), r[3]), r[0] - max(0, r[0] - p)
def torso(t, m): r, d = ext(rT); t.fill(r, lambda X, Y: m(*TOR(X - d, Y)))
def sleeve(t, m): r, d = ext(rS, .02); t.fill(r, lambda X, Y: m(*SLV(X - d, Y)))
def leg(t, m): r, d = ext(rL, .02); t.fill(r, lambda X, Y: m(*LEG(X - d, Y)))
def stitch(a, h, d, al, c, w=.0011, p=.0042, m=None):  # 박음질: d = 선까지 거리, al = 선을 따라간 길이
    on = gs(d, w) * sst(.18, .30, np.abs(np.mod(al / p, 1) - .5) * -1 + .5); on = on if m is None else on * m; gr = gs(d, w * 2.6) * (1 if m is None else m); a = a * (1 - .28 * gr)[..., None]; return mix(a, C(*c), on * .9), h - .13 * gr + .26 * on
def seam(a, h, d, m=None, k=.45, w=.0022): g = gs(d, w) * (1 if m is None else m); return a * (1 - k * g)[..., None], h - .3 * g
def shade_(a, X, Y, k=.10): return a * (1 + k * fbm(X, Y, 4, 1, 2))[..., None]
def m_shirt():
    t = T('t_shirt'); c = (.70, .665, .58); th = (.64, .60, .52)
    def body(x, y): a, h = cotton(x, y, c); a, h = stitch(a, h, y + .102, x, th); a, h = stitch(a, h, y + .098, x, th); a, h = seam(a, h, np.abs(x) - .26, k=.25); a *= (1 - .16 * sst(-.05, -.14, y) * (.5 + .5 * np.clip(fbm(x, y, 9, 2), 0, 1)))[..., None]; e = np.hypot((x - .0) / 1., (y - .30)); lf = np.abs(x) < 0; return a, h
    def sl(x, y): a, h = cotton(x, y, c); return seam(a, h, np.abs(x) - .15, k=.2)
    def pk(x, y): a, h = cotton(x, y, c); return a, h
    def rib(x, y): a, h = cotton(x, y, (.36, .40, .27)); r = np.sin(x * 6283 / 3.4); return a * (1 + .16 * r)[..., None], h + .2 * r
    torso(t, body); sleeve(t, sl); sws(t, 'top', [pk, rib, pk, met]); return t
def m_flannel():
    t = T('t_flannel'); th = (.80, .74, .62)
    def body(x, y): a, h = plaid(x, y); f = (np.abs(x) < .2); a, h = seam(a, h, np.abs(x) - .0175, f, .5); a, h = stitch(a, h, np.abs(x) - .0145, y, th, m=f); a, h = stitch(a, h, y - .43 - .02 * np.cos(x * 6), x, th, m=(np.abs(x) > .12)); a, h = seam(a, h, np.abs(x) - .26, k=.3); return shade_(a, x, y), h
    def sl(x, y): a, h = plaid(x + .03, y + .02); return seam(a, h, np.abs(x) - .15, k=.3)
    torso(t, body); sleeve(t, sl)
    def pc(x, y): a, h = plaid(x, y + .02); return a, h
    sws(t, 'top', [pc, pc, lambda x, y: cotton(x, y, (.16, .13, .12)), lambda x, y: cotton(x, y, (.86, .80, .68))]); return t
def m_leather():
    t = T('t_leather'); c = (.285, .150, .075); d = (.20, .105, .055); th = (.62, .44, .24)
    def body(x, y): a, h = leather(x, y, c); yk = y - .40; a, h = seam(a, h, yk, k=.6, w=.0026); a, h = stitch(a, h, yk + .007, x, th); a, h = seam(a, h, np.abs(x) - .013, y > -9, .55); a, h = stitch(a, h, np.abs(x) - .020, y, th); s = np.abs(x) - .155; a, h = seam(a, h, s, y < .40, .5); a, h = stitch(a, h, s - .006, y, th, m=y < .39); a *= (1 - .30 * gs(y + .04, .05))[..., None]; return a, h
    def sl(x, y): a, h = leather(x + .3, y, c); el = np.hypot(x * 1.0 / .046, (y - .25) / .070); q = (1 - sst(.985, 1.015, el)); b, hb = leather(x, y, d, 260); a = mix(a, b, q); h = h * (1 - q) + (hb + .12) * q; a, h = stitch(a, h, (el - .93) * .05, np.arctan2(y - .25, x) * .055, th); a, h = seam(a, h, (el - 1.02) * .05, k=.6); a, h = seam(a, h, np.abs(x) - .15, k=.3); return a, h
    def zipm(x, y): a, h = met(x, y); z = (np.mod(y / .0042, 1) < .55); return a * np.where(z, 1.1, .35)[..., None], h * np.where(z, 1, .3)
    def rib(x, y): a, h = cotton(x, y, (.13, .10, .085)); r = np.sin(x * 6283 / 5.); return a * (1 + .35 * r)[..., None], .5 + .4 * r
    def pk(x, y): a, h = leather(x + .1, y + .2, tuple(v * .92 for v in c), 230); e = np.minimum(np.minimum(x, .085 - np.minimum(x, .085)), y); return a, h
    def mm(x, y): a, h = met(x, y); b, g = zipm(x, y); q = (y > .11) & (y < .15); return np.where(q[..., None], b, a), np.where(q, g, h)
    torso(t, body); sleeve(t, sl); sws(t, 'top', [pk, pk, rib, mm]); return t
def m_fur():
    t = T('t_fur')
    def body(x, y): a, h = fur(x, y); f = 1 - sst(.018, .022, np.abs(x)); b, g = leather(x, y, (.30, .19, .11)); b, g = stitch(b, g, np.abs(x) - .013, y, (.72, .60, .42), .0016, .008); b, g = seam(b, g, x, k=.7); a = mix(a, b, f); return a * (1 - .22 * gs(y - .13, .05))[..., None], h * (1 - f) + g * f
    def dk(x, y): return fur(x, y, (.24, .16, .10), (.50, .37, .25))
    torso(t, body); sleeve(t, lambda x, y: fur(x + .4, y)); sws(t, 'top', [fur, lambda x, y: leather(x, y, (.25, .14, .075)), dk, lambda x, y: gold(x, y)]); return t
def scales(x, y, yh=-.11, p=.036, w=.040):
    r = (y - yh) / p; i = np.floor(r); X = x / w + .5 * np.mod(i, 2); j = np.floor(X); fx = X - j - .5; fy = r - i; q = n2(i * 5.1, j * 3.3, 1.7); lo = .04 + .55 * np.abs(fx) ** 1.7; inn = sst(0, .06, fy - lo); a = leather(x, y, (.17, .21, .105), 300)[0] * (1 + .16 * q)[..., None]; rim = gs(fy - lo - .07, .05); a = mix(a, C(.42, .40, .20), rim * .55); a = a * (1 - .30 * sst(.55, 1.0, fy))[..., None]; v = gs(fx, .028) * sst(.15, .3, fy); a *= (1 - .3 * v)[..., None]; b = leather(x, y, (.085, .075, .05))[0]; a = mix(b * .7, a, inn); return a, np.clip(.18 + inn * (.62 - .35 * fy) - .15 * v, 0, 1)
def etch(a, h, x, y, cx, cy, s): # 잎 무늬 새김
    X, Y = (x - cx) / s, (y - cy) / s; d = np.minimum.reduce([np.abs(np.hypot(X - k * .62, Y) - 1.0) + 9 * (np.sign(X) != -np.sign(k)) * 0 + 9 * ((np.hypot(X + k * .62, Y) > 1.0)) for k in (-1, 1)]); d = np.minimum(d, np.abs(X) + 9 * (np.abs(Y) > 1.0)); 
    for k in (-.4, -.05, .3): d = np.minimum(d, np.abs(Y - k + np.abs(X) * -.9) * .75 + 9 * (np.hypot(np.abs(X) + .62, Y) > 1.0))
    g = gs(d, .055); return mix(a, C(.70, .55, .25), g * .75), h - .22 * g
def m_armor():
    t = T('t_armor')
    def body(x, y): return scales(x, y)
    def sl(x, y): a, h = chain(x, y); b, g = leather(x, y, (.18, .20, .11)); u = 1 - sst(.30, .31, y); a = mix(a, b, u); h = h * (1 - u) + g * u; z = sst(.078, .080, y) * (1 - sst(.200, .202, y)); m, k = steel(x, y); m, k = etch(m, k, x, y, .0, .14, .040); m *= (1 - .5 * np.maximum(gs(y - .080, .004), gs(y - .200, .004)))[..., None]; return mix(a, m, z), h * (1 - z) + k * z
    def pl(x, y): a, h = steel(x, y, (.50, .52, .53), .3); y2 = .25 - y; a, h = etch(a, h, x, y2, .125, .13, .055); return a, h
    def lt(x, y): a, h = leather(x, y, (.27, .155, .08)); return stitch(a, h, np.abs(x - .06) - .044, y, (.68, .52, .30), .0014, .007, m=(y > .015) & (y < .17))
    torso(t, body); sleeve(t, sl); sws(t, 'top', [lambda x, y: leather(x, y, (.18, .20, .11)), lt, pl, gold]); return t
def m_jeans():
    t = T('p_jeans'); th = (.74, .48, .20)
    def L(x, y): # x + = 앞, 0 = 바깥 옆선
        fr = x - .115; fd = .55 * gs(fr, .06) * gs(y - .62, .20) + .60 * gs(fr, .05) * gs(y - .40, .09) + .3 * gs(x + .115, .06) * gs(y - .74, .12) + .14 * fbm(x, y, 10, 2); wh = np.zeros_like(x); 
        for k in range(6): wh += gs(y - .70 - .022 * k + .35 * np.abs(fr) * (1 if k % 2 else .7), .0045) * gs(fr, .055)
        for k in range(5): wh += gs(y - .345 - .018 * k + .10 * (x + .115) * (-1) ** k, .004) * gs(x + .115, .05)
        a, h = denim(x, y, fade=np.clip(fd + .28 * wh, 0, 1)); a, h = seam(a, h, x, k=.55); a, h = stitch(a, h, x - .005, y, th); a, h = stitch(a, h, x + .003, y, th); a, h = seam(a, h, np.abs(x) - .229, k=.5); pc = np.hypot((x - .06) / 1.2, y - .985) - .105; a, h = seam(a, h, pc, (x > .003) & (y > .84), .6); a, h = stitch(a, h, pc - .006, x, th, m=(x > .003) & (y > .84)); 
        X, Y = x + .125, y - .80; bp = np.maximum(np.abs(X) - .062, np.maximum(Y - .065, -Y - .060 + .028 * (np.abs(X) / .062))); ins = 1 - sst(-.0005, .0005, bp); a = mix(a, np.clip(a * 1.10, 0, 1), ins); a, h = seam(a, h, bp, k=.6); a, h = stitch(a, h, bp + .004, X + Y, th); a, h = stitch(a, h, bp + .009, X + Y, th); a, h = stitch(a, h, (Y - .012 - .018 * np.abs(np.abs(X) / .03 - 1)), X, th, m=ins); a, h = stitch(a, h, y - .008, x, th); a *= (1 - .25 * sst(.05, -.06, y))[..., None]; return a, h
    def hem(x, y): a, h = denim(x, y, fade=.18); a, h = stitch(a, h, y - .030, x, th); return a, h
    leg(t, L); sws(t, 'pants', [hem, lambda x, y: leather(x, y), hem, met]); return t
def m_cargo():
    t = T('p_cargo'); th = (.52, .52, .36); c = (.335, .335, .205)
    def L(x, y): a, h = ripstop(x, y, c); a, h = seam(a, h, x, k=.5); a, h = stitch(a, h, x - .006, y, th); a, h = seam(a, h, np.abs(x) - .229, k=.4); f = x > 0; a, h = seam(a, h, (y - .84) - 1.4 * (x - .10), (x > .015) & (x < .16) & (y > .74), .6); a, h = stitch(a, h, y - .008, x, th); a *= (1 - .30 * sst(.10, -.06, y) * (.6 + .4 * np.clip(fbm(x, y, 12, 1), 0, 1)))[..., None]; return shade_(a, x, y), h
    def pk(x, y): a, h = ripstop(x, y, tuple(v * .93 for v in c)); a, h = stitch(a, h, y - .006, x, th); a, h = seam(a, h, x - .0525, k=.35); return a, h
    leg(t, L); sws(t, 'pants', [pk, lambda x, y: leather(x, y), pk, lambda x, y: steel(x, y, (.24, .24, .22), .1)]); return t
def m_pleather():
    t = T('p_leather'); c = (.26, .145, .080); th = (.62, .46, .27)
    def L(x, y): a, h = leather(x, y, c); s = np.abs(x) - .020; a, h = seam(a, h, np.abs(x) - .229, k=.45); a, h = seam(a, h, y - .30 + .4 * (x - .115) ** 2 * 10, x > .03, .45); w = gs(x - .115, .055) * gs(y - .62, .17); a = mix(a, C(.46, .30, .18), w * .35); return a, h
    leg(t, L); sws(t, 'pants', [lambda x, y: leather(x, y, c), lambda x, y: leather(x, y, (.155, .085, .050), 240), None, met]); return t
def m_pfur():
    t = T('p_fur'); leg(t, lambda x, y: fur(x, y, (.30, .21, .135), (.58, .46, .33))); sws(t, 'pants', [fur, lambda x, y: leather(x, y, (.24, .135, .07)), None, met]); return t
def m_parmor():
    t = T('p_armor')
    def L(x, y): a, h = leather(x, y, (.115, .10, .085)); g = np.maximum(gs(np.mod((x + y * .6) / .036, 1) - .5, .06), gs(np.mod((x - y * .6) / .036, 1) - .5, .06)); return a * (1 - .45 * g)[..., None], np.clip(h + .15 - .4 * g, 0, 1)
    def pl(x, y): a, h = steel(x, y, (.50, .515, .54), .35); return a, h
    leg(t, L); sws(t, 'pants', [L, lambda x, y: leather(x, y, (.25, .14, .075)), pl, gold]); return t
def hat(t, m1, m2, L, w1=(.66, .13), w2=(1.1, .12)):
    t.fill((0, 0, 1, .374), lambda X, Y: m1((X - .5) * w1[0], (.37 - Y) / .37 * w1[1])); t.fill((0, .375, 1, .374), lambda X, Y: m2((X - .5) * w2[0], (.37 - Y) / .37 * w2[1])); sws(t, 'hat', L)
def m_straw():
    t = T('h_straw'); rb = lambda x, y: (lambda q: (mix(q[0], C(.10, .05, .04), gs(np.mod(y / .1, 1) - .5, .35) * .0), q[1]))(cotton(x, y, (.46, .11, .08))); hat(t, straw, lambda x, y: straw(x, y * 1.0), [straw, rb, straw, met], (.66, .13), (1.05, .118)); return t
def m_beanie():
    t = T('h_beanie'); c = (.70, .63, .50)
    def k1(x, y): a, h = knit(x, y, c); d = np.abs(np.mod(x / .040, 1) - .5) * .040; b = (y > .012) & (y < .040); z = np.abs(y - .026 + .016 * (np.abs(np.mod(x / .030, 1) - .5) * 2 - .5)) < .0042; e = knit(x, y, (.46, .16, .12))[0]; q = (np.abs(y - .048) < .004) | (np.abs(y - .008) < .004) | z; return np.where(q[..., None], e, a), h
    hat(t, k1, lambda x, y: knit(x, y, (.46, .17, .125)), [None, None, lambda x, y: wool(x, y, (.82, .77, .66)), lambda x, y: leather(x, y)], (.70, .15), (.74, .075)); return t
def m_ranger():
    t = T('h_ranger'); c = (.335, .325, .20)
    def felt(x, y): a, h = wool(x, y, c); a = a * (1 + .14 * fbm(x, y, 7, 3))[..., None]; return a, h
    def br(x, y): a, h = felt(x, y); a, h = stitch(a, h, y - .084, x, (.55, .50, .32)); return a, h
    def bd(x, y): a, h = leather(x, y, (.24, .13, .07)); return stitch(a, h, np.abs(y - .056) - .040, x, (.66, .50, .30), .0016, .009)
    def fe(x, y): q = y - .02; b = np.mod((x * .55 + np.abs(q) * 1.3) / .0042, 1); a = full(x, (.52, .33, .17)) * (.75 + .4 * b)[..., None]; bar = np.mod((x + np.abs(q) * 1.1) / .024, 1) < .42; a = np.where(bar[..., None], a * C(.40, .36, .34), a); a = mix(a, C(.85, .78, .62), gs(q, .0014)); return a, .4 + .3 * b
    hat(t, felt, br, [felt, bd, fe, gold], (.66, .15), (1., .093)); return t
def m_helmet():
    t = T('h_helmet'); dome = lambda x, y: (lambda q: (q[0] * (1 - .25 * sst(.02, 0, y))[..., None], q[1]))(steel(x, y, (.47, .485, .51), .45))
    def bd(x, y): a, h = steel(x, y, (.40, .40, .40), .4); k = np.minimum.reduce([np.abs(np.abs(np.mod(x / .05, 1) - .5) * .05 - .012 - .008 * np.sin(y * 200 + i * 3.14)) for i in (0, 1)]); g = gs(k, .0012); return mix(a, C(.66, .52, .25), g * .7), h - .2 * g
    hat(t, dome, bd, [None, chain, lambda x, y: steel(x, y, (.40, .405, .42), .4), gold], (.72, .17), (.74, .05)); return t
def bag(t, L):
    for i, m in enumerate(L):
        if m: t.fill((i % 4 * .25, i // 4 * .25, .25, .25), m)
pad_ = lambda x, y: (lambda q: (q[0] * (1 - .35 * gs(np.mod(x / .03, 1) - .5, .08))[..., None], np.clip(q[1] + .1 - .4 * gs(np.mod(x / .03, 1) - .5, .10), 0, 1)))(canvas(x, y, (.16, .165, .135)))
blk = lambda c, s: (lambda x, y: (lambda q: (mix(q[0], C(*s), ((np.mod(x / .083, 1) > .62) & (np.mod(x / .083, 1) < .80)).astype(np.float32) * .85), q[1]))(wool(x, y, c)))
def roll(c): return lambda x, y: (lambda r: (wool(x, y, c)[0] * (.45 + .6 * np.abs(np.sin((r / .013 + np.arctan2(y - .125, x - .125) / 6.283) * 3.1416)))[..., None], .5 + 0 * x))(np.hypot(x - .125, y - .125))
def m_pouch(): t = T('b_pouch'); th = (.66, .48, .28); bag(t, [lambda x, y: leather(x, y, (.32, .185, .10)), lambda x, y: (lambda q: stitch(*q, y - .008, x, th))(leather(x, y, (.25, .14, .075))), lambda x, y: leather(x, y, (.18, .10, .055)), gold]); return t
def m_canvas(): t = T('b_canvas'); c = (.50, .435, .30); th = (.72, .64, .46); bag(t, [lambda x, y: (lambda q: stitch(*q, y - .012, x, th))(canvas(x, y, c)), lambda x, y: (lambda q: stitch(*stitch(*q, y - .010, x, th), y - .014, x, th))(canvas(x, y, tuple(v * .88 for v in c))), lambda x, y: leather(x, y, (.28, .155, .08)), gold, lambda x, y: (lambda q: stitch(*stitch(*q, y - .004, x, th), y - .034, x, th))(canvas(x, y, (.40, .33, .21)))]); return t
def m_hiking(): t = T('b_hiking'); c = (.215, .285, .175); th = (.52, .56, .40); bag(t, [lambda x, y: (lambda q: stitch(*q, x - .142, y, th))(ripstop(x, y, c)), lambda x, y: (lambda q: stitch(*q, y - .010, x, th))(canvas(x, y, (.150, .185, .120))), lambda x, y: leather(x, y, (.33, .19, .10)), lambda x, y: steel(x, y, (.42, .41, .38), .1), None, lambda x, y: steel(x, y, (.50, .53, .55), .05), pad_, blk((.56, .30, .16), (.82, .74, .56)), roll((.56, .30, .16))]); return t
def m_legend():
    t = T('b_legend'); g = (.10, .20, .135)
    def flap(X, Y): x, y = (X / .242 - .5) * .29, (.80 - Y / .242) * .30; a, h = leather(x, y, (.115, .235, .150), 240); a, h = etch(a, h, x, y, 0, .10, .062); b = np.minimum.reduce([np.abs(np.hypot(x - s * .085, y - .16) - .028) for s in (1, -1)]); k = gs(b, .0022); a = mix(a, C(.72, .56, .25), k * .8); return a, h - .2 * k
    bag(t, [lambda x, y: leather(x, y, g), lambda x, y: leather(x, y, (.24, .13, .07)), lambda x, y: leather(x, y, (.24, .13, .07)), gold, None, None, lambda x, y: leather(x, y, (.17, .10, .06)), blk((.42, .33, .20), (.16, .30, .20)), flap, lambda x, y: (full(x, (.16, .75, .42)), .5 + 0 * x), roll((.42, .33, .20))]); return t
L = dict(t_shirt=m_shirt, t_flannel=m_flannel, t_leather=m_leather, t_fur=m_fur, t_armor=m_armor, p_jeans=m_jeans, p_cargo=m_cargo, p_leather=m_pleather, p_fur=m_pfur, p_armor=m_parmor, h_straw=m_straw, h_beanie=m_beanie, h_ranger=m_ranger, h_helmet=m_helmet, b_pouch=m_pouch, b_canvas=m_canvas, b_hiking=m_hiking, b_legend=m_legend)
for k in L:
    if ONLY is None or k in ONLY: L[k]().save(); print(k, flush=True)
