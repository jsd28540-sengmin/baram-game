// 예정의 숲: 화면 그리기 · 조작 · 받은 정보 처리
(function () {
const W = FW, D = FD, T = W.T, NET = FNET, SP = window.FSPR; Object.assign(SP, window.FXSPR || {}); // 새 그림(강화석·보물상자·석상…)은 두 번째 그림 묶음
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const IMG = new Image(); IMG.src = 'gfx/f_spr.webp' + (window.FV ? '?v=' + window.FV : '');
const WIMG = new Image(); WIMG.src = 'gfx/f_wear.webp' + (window.FV ? '?v=' + window.FV : ''); // 입은 옷·모자 그림
const TEX = {}; ['grass', 'dirt', 'moss', 'deep', 'swamp', 'sand', 'water', 'canvasfloor', 'woodfloor', 'canvaswall', 'ironwall'].forEach(k => { const im = new Image(); im.src = 'gfx/t_' + k + '.png' + (window.FV ? '?v=' + window.FV : ''); TEX[k] = im; });
const now = () => performance.now();
// ── 상태 ──
// 밖에 두는 보관함은 상자 그림을 씀
if (SP.chest) { SP.stbox = SP.chest; SP.i_stbox = SP.chest; }
const S = window.FS = { id: null, n: '', g: 'm', x: 0, y: 0, d: 0, a: 'i', ready: false, P: new Map(), A: new Map(), Z: new Map(), B: [], dep: new Set(), holes: new Set(), drops: [], fx: [], tm: 0.1, night: 0, day: 1,
  inv: [], eq: {}, hp: 100, hpM: 100, en: 100, sl: 20, pet: null, ex: new Set(), home: null, inT: null, tent: null, act: null, tents: [], place: null, joy: { x: 0, y: 0 }, keys: {}, dmg: [], t0: 0, DAY: 720000, NIGHT0: 0.7 };
// ── 그림 그리기 도구 ──
function spr(c, k, x, y, s, o) {
  const r = SP[k] || (k && k.startsWith('i_') ? SP[k.slice(2)] : null); if (!r) return; const im = r[6] ? WIMG : IMG; if (!im.complete) return; s = s || 1; o = o || {};
  const [sx, sy, w, h, cx, fy] = r;
  if (o.a != null) c.globalAlpha = o.a;
  if (o.flip || o.rot) { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); c.drawImage(im, sx, sy, w, h, -cx * s, -fy * s, w * s, h * s); c.restore(); }
  else c.drawImage(im, sx, sy, w, h, x - cx * s, y - fy * s, w * s, h * s);
  if (o.a != null) c.globalAlpha = 1;
}
const sprH = (k, s) => SP[k] ? SP[k][5] * (s || 1) : 80;
// 펫 크기: 아기 다람쥐처럼 작은 그림도 멀리 보는 화면에서 잘 보이게 최소 키 보장
const petScale = (sp, st) => { const base = [1, 1.2, 0.82, 1][st] || 1, h = sprH(`${sp}${st < 2 ? 'B' : ''}_d`, 1); return Math.max(base, [40, 46, 52, 58][st] / h); };
window.FPETSC = petScale;
// HTML 아이콘 (그림 묶음에서 잘라 보여주기)
const ICC = {};
function iconURL(k) { // 그림 하나만 정사각 캔버스에 그려서 (옆 그림이 비치지 않게)
  if (ICC[k]) return ICC[k]; const r = SP[k] || SP['i_' + k] || SP[String(k).replace(/^i_/, '')]; if (!r) return null; const im = r[6] ? WIMG : IMG; if (!im.complete || !im.naturalWidth) return null;
  const [sx, sy, w, h] = r, N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); const s = (N - 4) / Math.max(w, h);
  x.imageSmoothingQuality = 'high'; x.drawImage(im, sx, sy, w, h, (N - w * s) / 2, (N - h * s) / 2, w * s, h * s); return ICC[k] = c.toDataURL();
}
window.ficon = (k, size) => { const u = iconURL(k); return u ? `<img class="ic" src="${u}" style="width:${size}px;height:${size}px" draggable="false">` : `<span class="ic" data-ick="${k}" style="width:${size}px;height:${size}px"></span>`; };
const icFix = () => { document.querySelectorAll('[data-ick]').forEach(e => { const u = iconURL(e.dataset.ick); if (u) e.outerHTML = `<img class="ic" src="${u}" style="width:${e.style.width};height:${e.style.height}" draggable="false">`; }); };
IMG.addEventListener('load', icFix); WIMG.addEventListener('load', icFix);
// ── 크기 · 확대 ──
let VW = 0, VH = 0, DPR = 1, Z = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5); VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  // 세로 폰: 가로 약 10칸이 보이게 / 넓은 화면: 세로 약 17칸
  // 멀리 보기: 세로 폰은 가로 약 18칸, 넓은 화면은 세로 약 24칸이 한 화면에
  Z = Math.max(0.5, Math.min(VW / 720, VH / 1250)); if (VW > VH) Z = Math.max(0.55, Math.min(VW / 1350, VH / 950));
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
}
addEventListener('resize', resize); resize();
// ── 바닥: 구역마다 한 번 그려서 저장 (줄 생김 방지: 세계 좌표 기준 무늬 + 부드러운 경계) ──
const GC = new Map(); const GR = () => Math.min(1.6, Math.max(1, Z * DPR * 0.7));
const pat = {};
function patOf(c, k) { const key = k; if (!pat[key] && TEX[k].complete && TEX[k].naturalWidth) pat[key] = c.createPattern(TEX[k], 'repeat'); return pat[key]; }
const LAYERS = [[W.G.MOSS, '#moss', 0.62, 1], [W.G.DEEP, 'deep', 0.66, 1], [W.G.SWAMP, 'swamp', 0.6, 1], [W.G.SAND, 'sand', 0.72, 1], [W.G.PATH, 'dirt', 0.92, 1], [W.G.WATER, 'water', 0.56, 0]];
function groundCanvas(cx, cy) {
  const key = cx * 1000 + cy; let g = GC.get(key); const gr = GR();
  if (g && g.gr === gr) return g.c;
  if (!Object.values(TEX).every(t => t.complete && t.naturalWidth)) return null;
  const w = W.CW * T, h = W.CH * T, c = document.createElement('canvas'); c.width = Math.ceil(w * gr); c.height = Math.ceil(h * gr);
  const x = c.getContext('2d'), bx = cx * w, by = cy * h;
  const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; const m = tmp.getContext('2d');
  x.setTransform(gr, 0, 0, gr, -bx * gr, -by * gr);
  x.fillStyle = patOf(x, 'grass'); x.fillRect(bx, by, w, h);
  // 잔디 얼룩(밝고 어두운 부분)으로 단조로움 줄이기
  for (let j = -1; j <= W.CH; j++) for (let i = -1; i <= W.CW; i++) { const tx = cx * W.CW + i, ty = cy * W.CH + j, v = (W.h32(W.seed, 'gl', tx, ty) % 100) / 100; if (v < 0.18 || v > 0.86) { const gx = (tx + 0.5) * T, gy = (ty + 0.5) * T, gg = x.createRadialGradient(gx, gy, 0, gx, gy, T * 1.3); gg.addColorStop(0, v < 0.18 ? 'rgba(30,60,10,.16)' : 'rgba(255,250,170,.12)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(gx - T * 1.4, gy - T * 1.4, T * 2.8, T * 2.8); } }
  for (const [type, tk, rad, soft] of LAYERS) {
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, tmp.width, tmp.height);
    m.setTransform(gr, 0, 0, gr, -bx * gr, -by * gr); let any = false;
    for (let j = -2; j <= W.CH + 1; j++) for (let i = -2; i <= W.CW + 1; i++) {
      const tx = cx * W.CW + i, ty = cy * W.CH + j; if (W.tileAt(tx, ty) !== type) continue; any = true;
      const gx = (tx + 0.5) * T, gy = (ty + 0.5) * T, r = T * (rad + 0.35);
      if (soft) { const gg = m.createRadialGradient(gx, gy, T * 0.35, gx, gy, r); gg.addColorStop(0, 'rgba(0,0,0,1)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = gg; m.fillRect(gx - r, gy - r, r * 2, r * 2); }
      else { m.fillStyle = '#000'; m.beginPath(); m.arc(gx, gy, T * 0.78, 0, 6.283); m.fill(); }
    }
    if (!any) continue;
    if (type === W.G.WATER) { // 물가: 젖은 흙 테두리 → 물 → 안쪽 반짝임
      const edge = document.createElement('canvas'); edge.width = tmp.width; edge.height = tmp.height; const e = edge.getContext('2d');
      e.drawImage(tmp, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = 'rgba(70,60,35,.55)'; e.fillRect(0, 0, edge.width, edge.height);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); for (const [ox, oy] of [[0, 3], [2, 2], [-2, 2]]) x.drawImage(edge, ox * gr, oy * gr); x.restore();
      m.setTransform(gr, 0, 0, gr, -bx * gr, -by * gr); m.globalCompositeOperation = 'source-in'; m.fillStyle = patOf(m, 'water'); m.fillRect(bx - T * 2, by - T * 2, w + T * 4, h + T * 4);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(tmp, 0, 0); x.restore();
      continue;
    }
    m.globalCompositeOperation = 'source-in'; m.fillStyle = tk === '#moss' ? 'rgba(38,78,22,.30)' : patOf(m, tk); m.fillRect(bx - T * 2, by - T * 2, w + T * 4, h + T * 4);
    // 숲 바닥·늪은 반만 섞어서 길(흙)과 헷갈리지 않게
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = type === W.G.DEEP ? 0.5 : type === W.G.SWAMP ? 0.62 : 1; x.drawImage(tmp, 0, 0);
    if (type === W.G.DEEP) { m.globalCompositeOperation = 'source-in'; m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = 'rgba(30,60,18,1)'; m.fillRect(0, 0, tmp.width, tmp.height); x.globalAlpha = 0.18; x.drawImage(tmp, 0, 0); }
    x.restore();
  }
  GC.set(key, { c, gr }); if (GC.size > 14) { let far = null, fd = -1; for (const [k] of GC) { const kx = Math.floor(k / 1000), ky = k % 1000, d = Math.abs(kx - cx) + Math.abs(ky - cy); if (d > fd) { fd = d; far = k; } } GC.delete(far); }
  return c;
}
// ── 카메라 ──
const cam = { x: 0, y: 0 };
const toScreen = (x, y) => [(x - cam.x) * Z + VW / 2, (y - cam.y) * Z + VH / 2];
const toWorld = (sx, sy) => [(sx - VW / 2) / Z + cam.x, (sy - VH / 2) / Z + cam.y];
// ── 보간: 다른 사람·동물은 부드럽게 따라가게 ──
function upd(map, list, mk) {
  const seen = new Set();
  for (const o of list || []) { seen.add(o.i); let e = map.get(o.i); if (!e) { e = Object.assign({ rx: o.x, ry: o.y, born: now() }, o); map.set(o.i, e); } Object.assign(e, o); }
  for (const [k] of map) if (!seen.has(k)) map.delete(k);
}
function lerpAll(dt) { const k = Math.min(1, dt * 11); for (const m of [S.P, S.A, S.Z]) for (const e of m.values()) { if (Math.hypot(e.x - e.rx, e.y - e.ry) > 300) { e.rx = e.x; e.ry = e.y; } e.rx += (e.x - e.rx) * k; e.ry += (e.y - e.ry) * k; if (e.pet) { const p = e.pet; if (e._px == null || Math.hypot(p.x - e._px, p.y - e._py) > 300) { e._px = p.x; e._py = p.y; } e._px += (p.x - e._px) * k; e._py += (p.y - e._py) * k; } } }
// ── 받은 정보 ──
const H = window.FH = {};
function onMsg(m) {
  switch (m.t) {
    case 'welcome': S.srvV = m.v || ''; S.id = m.id; S.n = m.n; S.g = m.g; W.setSeed(m.seed); GC.clear(); S.t0 = Date.now() + m.t0; S.DAY = m.DAY; S.NIGHT0 = m.NIGHT0; S.ready = true; H.onReady && H.onReady(); break;
    case 'pos': S.x = m.x; S.y = m.y; cam.x = m.x; cam.y = m.y - 20; break;
    case 'me': { const hadPet = !!S.pet; S.inv = m.inv; S.eq = m.eq; S.hp = m.hp; S.hpM = m.hpM; S.en = m.en; S.sl = m.sl; S.def = m.def; S.atk = m.atk; S.pet = m.pet; S.ex = new Set(m.ex); S.home = m.home; S.sleepMe = !!m.sleep; S.enc = m.enc || {}; S.bf = m.bf || {}; S.bfT = now(); if (!m.inT && S.inT) { S.inT = null; S.tent = null; } H.onMe && H.onMe(); break; }
    case 's': {
      upd(S.P, m.P); S.tm = m.tm; S.night = m.night; S.bm = m.bm; S.day = m.day; S.slp = m.slp; if (m.EV) S.EV = m.EV;
      const me = m.P.find(p => p.i === S.id); if (me) { S.dead = me.dead; S.myAct = me.act; }
      if (m.A) upd(S.A, m.A); if (m.Z) upd(S.Z, m.Z);
      if (m.B) S.B = m.B; if (m.D) S.dep = new Set(m.D); if (m.H) S.holes = new Set(m.H); if (m.G) S.drops = m.G; if (m.TT) S.tents = m.TT; if (m.PL) S.PL = m.PL;
      for (const f of m.fx || []) addFx(f);
      if (!S.inT) { W.DYN.clear(); for (const b of S.B) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) W.DYN.set((b.tx + i) + ',' + (b.ty + j), b.i); }
      break;
    }
    case 'msg': H.toast && H.toast(m.m, m.c); break;
    case 'chat': H.toast && H.toast(`💬 ${m.n}: ${m.m}`, '#fff'); { const p = S.P.get(m.i); if (p) { p.say = m.m; p.sayT = now(); } } break;
    case 'got': if (S.act && ['dig', 'gather', 'open', 'pray', 'ring', 'mine'].includes(S.act.k) && m.src !== 'craft' && m.src !== 'pick') S.act = null; H.got && H.got(m.g, m.src); break;
    case 'act': if (S.act && S.act.pend && S.act.k === m.k) { S.act.pend = 0; S.act.dur = Math.max(S.act.dur, now() - S.act.t0 + m.dur); } else S.act = { k: m.k, t0: now(), dur: m.dur, wx: m.wx, wy: m.wy }; break;
    case 'actno': if (S.act && S.act.pend) S.act = null; break;
    case 'bite': if (S.act && S.act.k === 'fish') { S.act.bite = now(); try { navigator.vibrate && navigator.vibrate(120); } catch (e) { } } break;
    case 'fishend': if (S.act && S.act.k === 'fish') S.act = null; break;
    case 'box': S.box = m; H.onBox && H.onBox(); break;
    case 'tent': S.inT = m.sid; S.tent = m; if (S._tentSid !== m.sid) { S._tentSid = m.sid; S.ix = m.x; S.iy = m.y; } S.act = null; H.onTent && H.onTent(); break;
    case 'trade': H.onTrade && H.onTrade(m); break;
    case 'treq': H.onTreq && H.onTreq(m); break;
    case 'tamed': H.onTamed && H.onTamed(m); break;
    case 'face': S.d = m.d; S.atkT = now(); break;
    case 'morning': H.morning && H.morning(m.day); break;
    case 'ench': H.onEnch && H.onEnch(m); break;
    case 'loginfail': H.loginFail && H.loginFail(m.m); break;
    case 'kick': H.toast && H.toast(m.m, '#ff8a7a'); S.ready = false; setTimeout(() => location.reload(), 2500); break;
  }
}
window.FONMSG = onMsg;
// ── 효과 ──
function addFx(f) {
  const t = now();
  if (f.k === 'dmg') S.dmg.push({ x: f.x, y: f.y, v: f.v, me: f.me, t });
  else if (f.k === 'swing') { if (f.r || f.by !== S.id) S.fx.push(Object.assign({ t, dur: f.r ? 420 : 300 }, f)); } // 석궁 화살은 내 것도 보이게
  else S.fx.push(Object.assign({ t, dur: f.k === 'bees' ? 1400 : f.k === 'dirt' ? 600 : f.k === 'meteor' ? 1600 : 900 }, f));
}
// ── 조작 ──
const SPEED = 150;
function dirOf(dx, dy, cur) { const ax = Math.abs(dx), ay = Math.abs(dy); if (ax > ay * 1.15) return dx < 0 ? 1 : 2; if (ay > ax * 1.15) return dy < 0 ? 3 : 0; return cur; }
const DV = [[0, 1], [-1, 0], [1, 0], [0, -1]];
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; S.keys[e.key.toLowerCase()] = 1; if (e.key === ' ') { e.preventDefault(); H.action && H.action(); } if (e.key === 'f' || e.key === 'F') H.attack && H.attack(); if (e.key === 'i' || e.key === 'I') H.open && H.open('bag'); if (e.key === 'c' || e.key === 'C') H.open && H.open('craft'); if (e.key === 'm' || e.key === 'M') H.open && H.open('map'); if (e.key === 'Escape') H.close && H.close(); });
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = 0; });
// 조이스틱: 바람의 대륙과 같은 방식 (왼쪽 아래 고정, 8방향, 손가락이 밖으로 나가도 따라감)
const dp = $('dpad'), knob = $('knob');
let jAct = null, jox = 0, joy0 = 0, jcur = null;
const VEC = { E: [1, 0], SE: [1, 1], S: [0, 1], SW: [-1, 1], W: [-1, 0], NW: [-1, -1], N: [0, -1], NE: [1, -1] };
const SEC = [['E', 0], ['SE', 45], ['S', 90], ['SW', 135], ['W', 180], ['NW', 225], ['N', 270], ['NE', 315]];
const half = n => n.length === 1 ? 27 : 18, adiff = (x, y) => Math.abs(((x - y + 540) % 360) - 180);
const pickDir = deg => { const a = (deg + 360) % 360; if (jcur) { const c = SEC.find(s => s[0] === jcur); if (adiff(a, c[1]) <= half(jcur) + 5) return jcur; } let best = 'E', bd = 999; for (const [n, c] of SEC) { const d = adiff(a, c) - half(n); if (d < bd) { bd = d; best = n; } } return best; };
function jStart(id, x, y) { jAct = id; jox = x; joy0 = y; jcur = null; S.joy = { x: 0, y: 0 }; }
function jMove(x, y) {
  const r = dp.getBoundingClientRect(), sc = 120 / (r.width || 120);
  const dx = (x - jox) * sc, dy = (y - joy0) * sc, dist = Math.hypot(dx, dy), lim = 38;
  const k = dist > lim ? lim / dist : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  if (dist < 13) { if (dist < 9) { jcur = null; S.joy = { x: 0, y: 0 }; } return; }
  if (dist > 70) { jox += (x - jox) * (1 - 70 / dist); joy0 += (y - joy0) * (1 - 70 / dist); }
  jcur = pickDir(Math.atan2(dy, dx) * 180 / Math.PI); const v = VEC[jcur]; S.joy = { x: v[0], y: v[1] };
}
function jEnd() { jAct = null; jcur = null; S.joy = { x: 0, y: 0 }; knob.style.transform = ''; }
const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
dp.onpointerdown = e => { if (e.pointerType === 'touch' && hasTouch) return; try { dp.setPointerCapture(e.pointerId); } catch (_) { } jStart(e.pointerId, e.clientX, e.clientY); e.preventDefault(); };
dp.onpointermove = e => { if (e.pointerType === 'touch' && hasTouch) return; if (jAct === e.pointerId) jMove(e.clientX, e.clientY); };
dp.onpointerup = dp.onpointercancel = e => { if (e.pointerType === 'touch' && hasTouch) return; jEnd(); };
if (hasTouch) {
  const o = { passive: false }, find = list => { for (const t of list) if (t.identifier === jAct) return t; return null; };
  dp.addEventListener('touchstart', e => { e.preventDefault(); if (jAct !== null && find(e.touches)) return; const t = e.changedTouches[0]; jStart(t.identifier, t.clientX, t.clientY); }, o);
  addEventListener('touchmove', e => { if (jAct === null) return; const t = find(e.changedTouches); if (t) { jMove(t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); } }, o);
  const fin = e => { if (jAct === null) return; if (find(e.changedTouches)) jEnd(); };
  addEventListener('touchend', fin, o); addEventListener('touchcancel', fin, o);
}
// 화면 누르기: 사람·시설 선택 / 텐트 안 가구 놓을 칸
cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) { if (S.inT) H.tapRoom && H.tapRoom(t.clientX, t.clientY); else H.tapWorld && H.tapWorld(t.clientX, t.clientY); } e.preventDefault(); }, { passive: false });
cv.addEventListener('touchmove', e => { if (S.inT && S.place) { const t = e.changedTouches[0]; H.dragRoom && H.dragRoom(t.clientX, t.clientY); } }, { passive: true });
cv.addEventListener('mousedown', e => { if (S.inT) H.tapRoom && H.tapRoom(e.clientX, e.clientY); else H.tapWorld && H.tapWorld(e.clientX, e.clientY); });
// ── 이동 (내 캐릭터는 바로 움직이고 서버에 알림) ──
let sendT = 0, lastSent = '';
const bfNow = k => S.bf && S.bf[k] && (S.bf[k] * 1000 - (now() - (S.bfT || 0))) > 0; H.bfNow = bfNow;
const busy = () => S.act && ['dig', 'gather', 'open', 'pray', 'ring', 'mine'].includes(S.act.k);
function moveMe(dt) {
  let ix = S.joy.x, iy = S.joy.y;
  if (S.keys['a'] || S.keys['arrowleft']) ix -= 1; if (S.keys['d'] || S.keys['arrowright']) ix += 1; if (S.keys['w'] || S.keys['arrowup']) iy -= 1; if (S.keys['s'] || S.keys['arrowdown']) iy += 1;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  if (S.dead || H.panelOpen && H.panelOpen() && !S.place) { ix = iy = 0; }
  const moving = !busy() && l > 0.05;
  if (busy()) { ix = iy = 0; } // 파기·채집 중에는 조이스틱에 손가락이 남아 있어도 취소하지 않고 제자리 (짧은 동작)
  if (moving && S.act && S.act.k === 'fish' && l > 0.5) S.act = null;
  if (S.inT && S.sleepMe) { if (moving && !S._wk) { S._wk = 1; NET.send({ t: 'wake' }); setTimeout(() => S._wk = 0, 800); } return; }
  if (S.inT) return moveRoom(dt, moving ? ix : 0, moving ? iy : 0);
  if (moving) {
    const sp = SPEED * Math.min(1, l + 0.25) * (bfNow('spd') ? 1.25 : 1); let rem = dt;
    while (rem > 0) { const st = Math.min(rem, 0.03); rem -= st; [S.x, S.y] = W.moveSlide(S.x, S.y, ix * sp * st, iy * sp * st); }
    S.d = dirOf(ix, iy, S.d); S.a = 'w'; S.walkT = (S.walkT || 0) + dt * Math.min(1, l + 0.25);
  } else { S.a = 'i'; }
  const t = now();
  if (t - sendT > 100) { const k = Math.round(S.x) + ',' + Math.round(S.y) + ',' + S.d + S.a; if (k !== lastSent || t - sendT > 1000) { lastSent = k; sendT = t; NET.send({ t: 'mv', x: Math.round(S.x * 10) / 10, y: Math.round(S.y * 10) / 10, d: S.d, a: S.a }); } }
}
// 텐트 안 이동
const CELL = 72;
function roomBlocked(x, y) {
  const tn = S.tent; if (!tn) return true; const w = tn.rw * CELL, h = tn.rh * CELL;
  if (x < 18 || x > w - 18 || y < CELL * 1.25 || y > h - 8) return true;
  return tn.furn.some(f => { if (D.I[f[0]].flat) return false; const [hw, dp] = D.FSZ[f[0]] || [30, 20]; return Math.abs(f[1] - x) < hw + 8 && y > f[2] - dp - 4 && y < f[2] + 6; });
}
function moveRoom(dt, ix, iy) {
  if (ix || iy) {
    const st = SPEED * 0.85 * dt, nx = S.ix + ix * st, ny = S.iy + iy * st;
    if (!roomBlocked(nx, ny)) { S.ix = nx; S.iy = ny; } else if (!roomBlocked(nx, S.iy)) S.ix = nx; else if (!roomBlocked(S.ix, ny)) S.iy = ny;
    S.d = dirOf(ix, iy, S.d); S.a = 'w'; S.walkT = (S.walkT || 0) + dt;
    // 아래 문으로 나가기
    if (S.iy > S.tent.rh * CELL - 12 && Math.abs(S.ix - S.tent.rw * CELL / 2) < CELL * 0.7 && iy > 0.3) { NET.send({ t: 'exit' }); S._tentSid = null; }
  } else S.a = 'i';
  const t = now(); if (t - sendT > 120) { sendT = t; NET.send({ t: 'ipos', x: Math.round(S.ix), y: Math.round(S.iy), d: S.d, a: S.a }); }
}
// ── 그리기 ──
const LOOK = { d: 0, l: 1, r: 2, u: 3 }; const DL = ['d', 'l', 'r', 'u'];
function drawPlayer(c, p, x, y, mine) {
  const g = p.g || 'm', d = DL[p.d || 0], t = now();
  let k = `${g}_${d}0`, ox = 0, oy = 0, rot = 0;
  const act = mine ? (S.act && S.act.k) : p.act;
  if (p.dead) { spr(c, k, x, y, 1, { rot: 1.45, a: 0.75 }); return; }
  if (act === 'dig' || act === 'mine') { k = `${g}_d${d}`; oy = Math.sin(t / 90) * 1.5; }
  else if (act === 'fish' || act === 'fishwait') { k = `${g}_f${d}`; }
  else if ((mine ? S.a : p.a) === 'w') { const ph = mine ? S.walkT * 7 : t / 140; k = `${g}_${d}${Math.floor(ph) % 2 ? 1 : 0}`; oy = -Math.abs(Math.sin(ph * Math.PI)) * 2; }
  if ((mine ? S.atkT && t - S.atkT < 260 : p.a === 'a')) { const dv = DV[p.d || 0]; const q = Math.sin(Math.min(1, (t - (mine ? S.atkT : t - 120)) / 260) * Math.PI); ox = dv[0] * 7 * q; oy += dv[1] * 5 * q; k = `${g}_${d}1`; }
  if (act === 'gather' || act === 'open' || act === 'pray' || act === 'ring') oy = -Math.abs(Math.sin(t / 110)) * 3;
  // 입은 옷·모자를 그 모습대로 (직접 그린 옷 그림을 몸 위에 겹침)
  const eq = mine ? S.eq : p, hat = mine ? S.eq.hat : p.hat, top = mine ? S.eq.top : p.top, pants = mine ? S.eq.pants : p.pants;
  const WR = window.FWEAR || {}, R = SP[k];
  if (R && hat && WR[k + '|' + hat] && WIMG.complete) { // 모자를 쓰면 모자 아래 머리카락만 보이게 윗부분을 잘라 그림
    const [sx, sy, w, h, cx, fy] = R, cut = WR[k + '|cut'] || 0;
    c.drawImage(IMG, sx, sy + cut, w, h - cut, x + ox - cx, y + oy - fy + cut, w, h - cut);
  } else spr(c, k, x + ox, y + oy, 1);
  if (R && WIMG.complete) {
    const lay = n => { const r = WR[k + '|' + n]; if (r) c.drawImage(WIMG, r[0], r[1], r[2], r[3], x + ox - R[4] + r[4], y + oy - R[5] + r[5], r[2], r[3]); };
    if (pants) lay(pants); if (top) lay(top); if (hat) lay(hat);
  }
  // 공격할 때 든 무기가 손에서 휘둘러짐
  const wpn = mine ? S.eq.wpn : p.wpn;
  if (wpn && (mine ? S.atkT && t - S.atkT < 260 : p.a === 'a') && SP['i_' + wpn]) {
    const dv = DV[p.d || 0], q = Math.min(1, (t - (mine ? S.atkT : t - 120)) / 260);
    const sw = (d === 'l' ? -1 : 1) * (-1.1 + q * 2.2);
    spr(c, 'i_' + wpn, x + ox + dv[0] * 16, y + oy - 38 + dv[1] * 10, 0.42, { rot: sw, flip: d === 'l' });
  }
}
function drawAnimal(c, sp, baby, d, x, y, mv, s, a) {
  const t = now(), k = `${sp}${baby ? 'B' : ''}_${DL[d] || 'd'}`;
  const bob = mv ? -Math.abs(Math.sin(t / 95)) * 3 : Math.sin(t / 600) * 0.6;
  spr(c, k, x, y + bob, s || 1, { a, rot: mv ? Math.sin(t / 95) * 0.04 : 0 });
}
function drawZombie(c, z, x, y) {
  const t = now(), k = `${z.z}_${DL[z.d] || 'd'}`;
  const sway = Math.sin(t / 260 + (z.i ? z.i.length : 0)) * 0.05, bob = z.mv ? -Math.abs(Math.sin(t / 200)) * 2 : 0;
  let ox = 0; if (z.a) { const dv = DV[z.d || 0]; ox = dv[0] * 6; }
  spr(c, k, x + ox, y + bob, 1, { rot: sway, a: z.b ? 0.5 + Math.sin(t / 60) * 0.2 : 1 });
}
function bar(c, x, y, w, v, col) { const k = 1 / Math.max(0.55, curZ); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 2 + 4 * k); c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, v)), 4 * k); }
let curZ = 1;
function label(c, txt, x, y, col, size) { const k = 1 / Math.max(0.55, curZ); c.font = `800 ${(size || 12) * k}px Pretendard, sans-serif`; c.textAlign = 'center'; c.lineWidth = 3 * k; c.strokeStyle = 'rgba(20,12,4,.85)'; c.strokeText(txt, x, y); c.fillStyle = col || '#fff'; c.fillText(txt, x, y); }
const FLAT = new Set(['pebble', 'lily', 'stepstone', 'digspot', 'tgrass', 'flowers']);
// 지금 누를 행동 찾기
function target() {
  if (S.inT || S.dead) return null;
  const dv = DV[S.d], fx = S.x + dv[0] * 30, fy = S.y + dv[1] * 26;
  for (const b of S.B) {
    const db = Math.hypot(b.x - S.x, b.y + 14 - S.y);
    if (D.I[b.t].tent && db < 150 && S.y > b.y - 30) return { k: 'enter', b, label: '들어가기', ic: 'u_tent' }; // 텐트 앞 넓게
    if (b.t === 'workbench' && Math.hypot(b.x - S.x, b.y - S.y) < 130) return { k: 'craft', b, label: '제작', ic: 'u_craft' };
    if (b.t === 'stbox' && Math.hypot(b.x - S.x, b.y - S.y) < 120) return { k: 'box', b, label: '보관함', ic: 'stbox' };
    if (b.t === 'garden' && Math.hypot(b.x - S.x, b.y - S.y) < 120) return b.gd < 0 ? { k: 'plant', b, label: '씨앗 심기', ic: 'i_seed' } : b.gd >= 1 ? { k: 'harvest', b, label: '거두기', ic: 'i_carrot' } : { k: 'wait', b, label: `자라는 중 ${Math.round(b.gd * 100)}%`, ic: 'fx_leaf' };
  }
  if (S.act && S.act.k === 'fish') return S.act.bite ? { k: 'hook', label: '당겨!', ic: 'fx_splash' } : { k: 'hookwait', label: '기다리기…', ic: 'fx_bobber' };
  // 먹이 주기는 동물을 직접 눌러서 (초록 버튼에는 나오지 않음)
  // 물을 바라보고 낚싯대가 있으면 낚시가 먼저
  if (S.eq.rod && [1, 1.6, 2.2].some(k => W.tileAt(Math.floor((S.x + dv[0] * T * k) / T), Math.floor((S.y + dv[1] * T * k - (dv[1] < 0 ? 6 : 0)) / T)) === W.G.WATER)) return { k: 'fish', label: '낚시', ic: 'fx_bobber' };
  // 보물상자·석상·버섯 고리·별똥별·상인
  { let sb = null, sd = 1e9; const SPK = { wchest: ['open', '상자 열기'], shrine: ['pray', '석상에 기도'], mring: ['ring', '버섯 고리 밟기'] };
    for (const c of visChunks()) for (const o of c.obj) { const sk = SPK[o.t]; if (!sk || S.dep.has(o.id) || underBuild(o)) continue; const d = Math.hypot(o.x - S.x, o.y - S.y); if (d < 95 && d < sd) { sd = d; sb = { k: sk[0], o, label: sk[1], ic: o.t === 'wchest' ? 'wchest' + (o.tier || 1) : o.t === 'mring' ? 'mush' : 'shrine' }; } }
    for (const e of S.EV || []) { const d = Math.hypot(e[2] - S.x, e[3] - S.y); if (e[1] === 'meteor' && d < 120 && d < sd) { sd = d; sb = { k: 'mine', e, label: '운석 캐기', ic: 'i_estone2' }; } if (e[1] === 'trader' && d < 150 && d < sd) { sd = d; sb = { k: 'trader', e, label: '상인과 거래', ic: 'i_h_ranger' }; } }
    if (sb) return sb; }
  // 채집
  let best = null, bd = 1e9;
  for (const c of visChunks()) for (const o of c.obj) {
    const g = D.GATHER[o.t]; if (!g || S.dep.has(o.id) || underBuild(o)) continue;
    const reach = W.PROP[o.t].tree ? 62 : W.PROP[o.t].fp ? 70 : 46;
    const d = Math.hypot(o.x - fx, o.y - fy), d2 = Math.hypot(o.x - S.x, o.y - S.y);
    if (Math.min(d, d2) < reach && d < bd) { bd = d; best = o; }
  }
  if (best) return { k: 'gather', o: best, label: '채집', ic: 'i_' + D.GATHER[best.t].get[0][0] };
  if (S.eq.rod && W.nearWater(S.x, S.y, 2)) return { k: 'fish', label: '낚시', ic: 'fx_bobber' };
  let tx = Math.floor(fx / T), ty = Math.floor(fy / T);
  if (W.tileAt(tx, ty) === W.G.WATER || W.blockedT(tx, ty)) { tx = Math.floor(S.x / T); ty = Math.floor(S.y / T); }
  const g = W.tileAt(tx, ty);
  if (g >= 0 && g !== W.G.WATER) return { k: 'dig', x: (tx + 0.5) * T, y: (ty + 0.5) * T, tx, ty, label: '땅파기', ic: 'fx_mound' };
  return { k: 'none', label: '…', ic: 'fx_mound' };
}
const underBuild = o => !W.PROP[o.t].fp && S.B.some(b => o.x > b.tx * T - 20 && o.x < (b.tx + b.w) * T + 20 && o.y > b.y - sprH(b.t, W.BUILD[b.t].s) * 0.7 && o.y < b.y + 24);
function visChunks() { const r = []; const x0 = Math.floor((cam.x - VW / 2 / Z - 200) / T / W.CW), x1 = Math.floor((cam.x + VW / 2 / Z + 200) / T / W.CW), y0 = Math.floor((cam.y - VH / 2 / Z - 100) / T / W.CH), y1 = Math.floor((cam.y + VH / 2 / Z + 260) / T / W.CH); for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const c = W.chunk(cx, cy); if (c) r.push(c); } return r; }
S.target = null;
let lastF = now();
function frame() {
  requestAnimationFrame(frame);
  const t = now(), dt = Math.min(0.05, (t - lastF) / 1000); lastF = t;
  if (!S.ready) return;
  moveMe(dt); lerpAll(dt);
  if (S.inT && S.tent) return drawRoom(t);
  curZ = Z;
  // 카메라: 부드럽게 따라감 (화면 떨림 방지로 기기 화소에 맞춤)
  const ty = S.y - 24; cam.x += (S.x - cam.x) * Math.min(1, dt * 9); cam.y += (ty - cam.y) * Math.min(1, dt * 9);
  const ox = Math.round(DPR * (VW / 2 - cam.x * Z)) / DPR, oy = Math.round(DPR * (VH / 2 - cam.y * Z)) / DPR;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#2d4a22'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, ox * DPR, oy * DPR);
  const vx0 = cam.x - VW / 2 / Z, vy0 = cam.y - VH / 2 / Z, vx1 = cam.x + VW / 2 / Z, vy1 = cam.y + VH / 2 / Z;
  // 바닥
  const cw = W.CW * T, chh = W.CH * T;
  for (let cy = Math.floor(vy0 / chh); cy <= Math.floor(vy1 / chh); cy++) for (let cx = Math.floor(vx0 / cw); cx <= Math.floor(vx1 / cw); cx++) {
    if (cx < 0 || cy < 0 || cx >= W.WN || cy >= W.WN) { ctx.fillStyle = '#1b2d14'; ctx.fillRect(cx * cw, cy * chh, cw, chh); continue; }
    const g = groundCanvas(cx, cy); if (g) ctx.drawImage(g, cx * cw - 0.6, cy * chh - 0.6, cw + 1.2, chh + 1.2);
  }
  // 물 반짝임
  const tx0 = Math.floor(vx0 / T), tx1 = Math.floor(vx1 / T), ty0 = Math.floor(vy0 / T), ty1 = Math.floor(vy1 / T);
  for (let j = ty0; j <= ty1; j++) for (let i = tx0; i <= tx1; i++) if (W.tileAt(i, j) === W.G.WATER) { const h = W.h32(W.seed, 'wv', i, j) % 1000; const ph = (t / 1400 + h / 160) % 6.283; const a = Math.max(0, Math.sin(ph)) * 0.35; if (a > 0.02) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(i * T + (h % 23) + 4, j * T + (h % 17) + 8, 9, 2); ctx.fillRect(i * T + (h % 19) + 14, j * T + (h % 13) + 22, 6, 2); } }
  // 판 구멍
  for (const k of S.holes) { const [a, b] = k.split(',').map(Number); if (a * T > vx0 - 50 && a * T < vx1 + 50 && b * T > vy0 - 50 && b * T < vy1 + 50) spr(ctx, 'fx_hole', (a + 0.5) * T, (b + 0.5) * T + 14, 0.62); }
  // 그릴 것 모으기 (발 위치 순서)
  const L = [];
  const cs = visChunks();
  for (const c of cs) for (const o of c.obj) {
    if (o.x < vx0 - 140 || o.x > vx1 + 140 || o.y < vy0 - 20 || o.y > vy1 + 240) continue;
    if (o.t === 'digspot' && S.dep.has(o.id)) continue;
    // 시설 밑·바로 뒤에 깔린 풀·꽃·버섯 같은 작은 장식은 숨김 (시설에 꽂혀 보이지 않게)
    if (underBuild(o)) continue;
    L.push({ y: FLAT.has(o.t) ? o.y - 2000 : o.y, f: () => drawObj(o, t) });
  }
  for (const b of S.B) L.push({ y: b.y, f: () => drawBuild(b, t) });
  for (const e of S.EV || []) { const [id, k, x, y] = e; if (x < vx0 - 200 || x > vx1 + 200 || y < vy0 - 100 || y > vy1 + 260) continue;
    if (k === 'meteor') L.push({ y: y - 1000, f: () => { const g = 0.35 + Math.sin(t / 220) * 0.15; ctx.fillStyle = `rgba(200,120,255,${g * 0.5})`; ctx.beginPath(); ctx.ellipse(x, y - 14, 80, 34, 0, 0, 6.283); ctx.fill(); spr(ctx, 'crater', x, y, 1); label(ctx, `⭐ 별똥별 조각 ${e[4]}개`, x, y - 96, '#e6b8ff', 12); } });
    else if (k === 'trader') L.push({ y, f: () => { drawPlayer(ctx, { g: 'm', d: 0, a: 'i', hat: 'h_ranger', top: 't_leather', pants: 'p_cargo' }, x, y, false); label(ctx, Math.hypot(x - S.x, y - S.y) < 170 ? '떠돌이 상인 · 물건 바꿔요~' : '떠돌이 상인', x, y - 104, '#ffe08a', 12); } }); }
  for (const d of S.drops) L.push({ y: d[3], f: () => { const bob = Math.sin(t / 300 + d[0]) * 3; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(d[2], d[3], 12, 4, 0, 0, 6.283); ctx.fill(); spr(ctx, 'i_' + d[1], d[2], d[3] - 6 + bob, 0.42); } });
  for (const a of S.A.values()) L.push({ y: a.ry, f: () => { const A = D.ANI[a.sp] || {}, sc = A.big || 1, hh = sprH(a.sp + '_d', sc);
    if (a.sp === 'grabbit') { ctx.fillStyle = `rgba(255,220,90,${0.25 + Math.sin(t / 150) * 0.1})`; ctx.beginPath(); ctx.ellipse(a.rx, a.ry - 2, 22, 8, 0, 0, 6.283); ctx.fill(); if (Math.floor(t / 180) % 3 === 0) spr(ctx, 'fx_leaf', a.rx + Math.sin(t / 90) * 14, a.ry - hh - 4, 0.2); }
    drawAnimal(ctx, a.sp, 0, a.d, a.rx, a.ry, a.mv, sc); if (a.hp < a.hpM) bar(ctx, a.rx, a.ry - hh - 8, a.sp === 'awolf' ? 56 : 34, a.hp / a.hpM, a.ag ? '#ff7a5c' : '#9be05a');
    if (a.sp === 'awolf' || a.sp === 'grabbit') label(ctx, A.n, a.rx, a.ry - hh - 12, a.sp === 'grabbit' ? '#ffe36a' : '#ff9d8a', 11); } });
  for (const z of S.Z.values()) L.push({ y: z.ry, f: () => { drawZombie(ctx, z, z.rx, z.ry); const hh = sprH(z.z + '_d'); bar(ctx, z.rx, z.ry - hh - 8, z.z === 'zk' ? 70 : 40, z.hp / z.hpM, '#c15cff'); if (z.z === 'zk' || z.z === 'z3') label(ctx, D.ZOM[z.z].n, z.rx, z.ry - hh - 12, '#e6b8ff', 11); } });
  for (const p of S.P.values()) {
    const mine = p.i === S.id, x = mine ? S.x : p.rx, y = mine ? S.y : p.ry, pp = mine ? Object.assign({}, p, { d: S.d, a: S.a }) : p;
    L.push({ y, f: () => { drawPlayer(ctx, pp, x, y, mine); const hh = (mine ? S.eq.hat : p.hat) ? 98 : 90; /* 모자 쓰면 이름·체력바를 조금 위로 */ bar(ctx, x, y - hh - 6, 40, p.hp / p.hpM, mine ? '#ff6a55' : '#ff6a55'); label(ctx, p.n, x, y - hh - 11, mine ? '#fff3c4' : '#d8f0ff', 12); if (p.say && t - p.sayT < 4500) { label(ctx, p.say, x, y - hh - 28, '#fff', 13); } } });
    if (p.pet && !p.pet.inT) { const pt = p.pet, px = p._px != null ? p._px : pt.x, py = p._py != null ? p._py : pt.y, baby = pt.st < 2, s = petScale(pt.sp, pt.st);
      L.push({ y: py, f: () => { if (pt.st === 3) { ctx.fillStyle = 'rgba(255,230,120,.25)'; ctx.beginPath(); ctx.ellipse(px, py - 2, 28, 9, 0, 0, 6.283); ctx.fill(); } drawAnimal(ctx, pt.sp, baby, pt.d, px, py, pt.mv, s); const hh = sprH(pt.sp + (baby ? 'B' : '') + '_d', s); label(ctx, '♥ ' + pt.n, px, py + 16, '#ffc8e8', 10); if (pt.hp < pt.hpM) bar(ctx, px, py - hh - 4, 30, pt.hp / pt.hpM, '#ff9ed8'); } }); }
  }
  L.sort((a, b) => a.y - b.y); for (const o of L) o.f();
  drawFx(t);
  // 짓기 미리보기
  if (S.place && !S.inT) drawPlace();
  // 행동 대상 표시
  S.target = target(); const tg = S.target;
  if (tg && tg.k === 'dig' && !S.act) { ctx.strokeStyle = 'rgba(255,240,180,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(tg.tx * T + 3, tg.ty * T + 3, T - 6, T - 6); ctx.setLineDash([]); }
  if (tg && tg.k === 'gather') { const o = tg.o, hh = W.PROP[o.t].tree ? 150 : sprH(o.t, W.PROP[o.t].s) + 6; const b = Math.sin(t / 200) * 3; spr(ctx, tg.ic, o.x, o.y - hh + b, 0.38); }
  // 하는 중 게이지
  if (S.act && S.act.dur) { const k = Math.min(1, (t - S.act.t0) / S.act.dur); bar(ctx, S.x, S.y + 10, 46, k, '#ffd84a'); if (k >= 1 && t - S.act.t0 > S.act.dur + (S.act.pend ? 1500 : 250)) S.act = null; }
  if (S.act && S.act.k === 'fish') { const wx = S.act.wx, wy = S.act.wy, b = S.act.bite ? Math.sin(t / 50) * 4 + 4 : Math.sin(t / 500) * 1.5; spr(ctx, 'fx_bobber', wx, wy + 8 + b, 0.45); if (S.act.bite) label(ctx, '!', wx, wy - 30, '#ffe04a', 30); }
  // 피해 숫자
  S.dmg = S.dmg.filter(d => t - d.t < 900); for (const d of S.dmg) { const k = (t - d.t) / 900; ctx.globalAlpha = 1 - k; label(ctx, '-' + d.v, d.x, d.y - k * 28, d.me ? '#ff8a7a' : '#fff1a8', 16); ctx.globalAlpha = 1; }
  // 밤
  drawNight(t, vx0, vy0, vx1, vy1);
  drawFriends(vx0, vy0, vx1, vy1);
  H.frame && H.frame(t);
}
// 화면 밖 친구: 화면 가장자리에 방향 화살표 + 이름 + 거리
function drawFriends(vx0, vy0, vx1, vy1) {
  const L = new Map(); for (const q of S.P.values()) if (q.i !== S.id) L.set(q.i, [q.n, q.rx, q.ry]); for (const e of (S.PL || [])) if (!L.has(e[0])) L.set(e[0], [e[1], e[2], e[3]]);
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const [n, x, y] of L.values()) {
    if (x > vx0 + 20 && x < vx1 - 20 && y > vy0 + 60 && y < vy1 - 20) continue;
    const [sx, sy] = toScreen(x, y - 40), cx = VW / 2, cy = VH / 2, dx = sx - cx, dy = sy - cy;
    const k = Math.min((VW / 2 - (dx > 0 ? 96 : 34)) / Math.abs(dx || 1e-6), (VH / 2 - 120) / Math.abs(dy || 1e-6)), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx);
    ctx.fillStyle = 'rgba(122,208,255,.95)'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12); ctx.lineTo(px + Math.cos(a + 2.4) * 10, py + Math.sin(a + 2.4) * 10); ctx.lineTo(px + Math.cos(a - 2.4) * 10, py + Math.sin(a - 2.4) * 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    const d = Math.round(Math.hypot(x - S.x, y - S.y) / T), txt = `${n} ${d}칸`; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = px > VW * 0.75 ? 'right' : px < VW * 0.25 ? 'left' : 'center';
    const ty = py + (Math.sin(a) > 0.3 ? -16 : 24); ctx.lineWidth = 3; ctx.strokeText(txt, px, ty); ctx.fillStyle = '#d8f0ff'; ctx.fillText(txt, px, ty);
  }
  ctx.restore();
}
function drawObj(o, t) {
  const P = W.PROP[o.t]; let s = P.s, a = 1;
  // 나무·절벽 뒤에 내가 있으면 반투명
  if (P.tree || o.t.startsWith('cliff') || P.fp || P.big) { const hgt = P.tree ? 190 : o.t.startsWith('cliff') ? 150 : sprH(o.t, P.s) + 6, wd = P.tree ? 92 : o.t.startsWith('cliff') ? 96 : (SP[o.t] ? SP[o.t][2] * P.s / 2 : 50);
    const behind = (x, y) => y < o.y - 4 && y > o.y - hgt && Math.abs(x - o.x) < wd;
    if (behind(S.x, S.y)) a = 0.42; // 나무 뒤의 나·좀비·친구가 가려지지 않게
    else { for (const z of S.Z.values()) if (behind(z.rx, z.ry)) { a = 0.55; break; } if (a === 1) for (const q of S.P.values()) if (q.i !== S.id && behind(q.rx, q.ry)) { a = 0.55; break; } } }
  const dep = S.dep.has(o.id) && D.GATHER[o.t];
  let rot = 0; if (P.tree) rot = Math.sin(t / 1500 + o.x * 0.01) * 0.008;
  if (o.t === 'tgrass' || o.t === 'reed' || o.t === 'flowers') rot = Math.sin(t / 900 + o.x * 0.05) * 0.04;
  if (o.t === 'wchest') { const used = S.dep.has(o.id); if (!used) { const g = 0.18 + Math.sin(t / 300 + o.x) * 0.1; ctx.fillStyle = o.tier === 3 ? `rgba(255,215,80,${g})` : o.tier === 2 ? `rgba(190,210,255,${g})` : `rgba(255,240,190,${g * 0.7})`; ctx.beginPath(); ctx.ellipse(o.x, o.y - 6, 40, 14, 0, 0, 6.283); ctx.fill(); }
    spr(ctx, 'wchest' + (o.tier || 1) + (used ? 'o' : ''), o.x, o.y, s, { a: used ? Math.min(a, 0.8) : a }); if (!used && Math.floor(t / 400 + o.x) % 5 === 0) spr(ctx, 'fx_leaf', o.x + 18, o.y - 40, 0.18); return; }
  if (o.t === 'shrine') { const used = S.dep.has(o.id); if (!used) { const g = 0.22 + Math.sin(t / 400) * 0.1; ctx.fillStyle = `rgba(110,255,200,${g})`; ctx.beginPath(); ctx.ellipse(o.x, o.y - 4, 46, 14, 0, 0, 6.283); ctx.fill(); } spr(ctx, 'shrine', o.x, o.y, s, { a: used ? Math.min(a, 0.7) : a }); return; }
  if (o.t === 'mring') { const used = S.dep.has(o.id); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283, mx = o.x + Math.cos(an) * 44, my = o.y - 10 + Math.sin(an) * 20; spr(ctx, 'mush', mx, my, 0.42, { a: used ? 0.6 : 1 }); }
    if (!used) for (let i = 0; i < 4; i++) { const an = t / 900 + i * 1.57, px = o.x + Math.cos(an) * 26, py = o.y - 24 + Math.sin(an * 1.3) * 10 - Math.abs(Math.sin(t / 400 + i)) * 10; ctx.fillStyle = 'rgba(255,240,160,.85)'; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 6.283); ctx.fill(); } return; }
  if (o.t === 'ruin') { spr(ctx, 'ruin', o.x, o.y, s, { a, flip: !!o.fl }); return; }
  spr(ctx, o.t, o.x, o.y, s, { a: dep && !P.tree ? Math.min(a, 0.55) : a, rot });
  if (o.t === 'hive' && !dep) { for (let i = 0; i < 2; i++) { const bx = o.x - 26 + Math.sin(t / 300 + i * 2) * 14, by = o.y - 118 + Math.cos(t / 260 + i) * 8; ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, 6.283); ctx.fill(); } }
}
function drawBuild(b, t) {
  const B = W.BUILD[b.t], hh = sprH(b.t, B.s), hw = (SP[b.t] ? SP[b.t][2] : 120) * B.s / 2;
  const behind = (x, y) => y < b.y - 4 && y > b.y - hh - 10 && Math.abs(x - b.x) < hw;
  let a = behind(S.x, S.y) ? 0.45 : 1; if (a === 1) for (const q of S.P.values()) if (q.i !== S.id && behind(q.rx, q.ry)) { a = 0.6; break; }
  spr(ctx, b.t, b.x, b.y, B.s, { a });
  if (b.t === 'campfire') { const f = 0.5 + Math.sin(t / 90) * 0.15 + Math.sin(t / 37) * 0.08; ctx.fillStyle = `rgba(255,170,60,${f * 0.25})`; ctx.beginPath(); ctx.ellipse(b.x, b.y - 20, 50, 26, 0, 0, 6.283); ctx.fill(); }
  if (b.t === 'garden' && b.gd >= 1) spr(ctx, 'fx_leaf', b.x, b.y - 92 + Math.sin(t / 250) * 3, 0.4);
  if (D.I[b.t].tent) label(ctx, b.own + '의 텐트', b.x, b.y + 16, '#fff3c4', 11);
}
function drawFx(t) {
  S.fx = S.fx.filter(f => t - f.t < f.dur);
  for (const f of S.fx) {
    const k = (t - f.t) / f.dur;
    if (f.k === 'swing') { if (f.r) { const tx = f.tx || f.x + [0, -1, 1, 0][f.d || 0] * 260, ty = f.tx ? f.ty : f.y + [1, 0, 0, -1][f.d || 0] * 260, q = Math.min(1, k * 1.6), ax = f.x + (tx - f.x) * q, ay = f.y + (ty - f.y) * q, an = Math.atan2(ty - f.y, tx - f.x); ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = q >= 1 ? Math.max(0, 1 - (k - 0.62) * 3) : 1; ctx.strokeStyle = '#6b4a24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.fillStyle = '#d8d8d8'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(4, -4); ctx.lineTo(4, 4); ctx.fill(); ctx.fillStyle = '#e44'; ctx.fillRect(-24, -3, 5, 6); ctx.restore(); ctx.globalAlpha = 1; } else { ctx.strokeStyle = `rgba(255,255,230,${0.9 * (1 - k)})`; ctx.lineWidth = 5; ctx.beginPath(); const a0 = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][f.d || 0]; ctx.arc(f.x, f.y, 26, a0 - 1.1 + k * 0.5, a0 + 1.1 * (k * 2 - 1)); ctx.stroke(); } continue; }
    if (f.k === 'spark') { for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + k, r = 8 + k * 34; ctx.fillStyle = `rgba(255,236,140,${1 - k})`; ctx.save(); ctx.translate(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.7 - k * 14); ctx.rotate(an); ctx.fillRect(-3, -1, 6, 2); ctx.fillRect(-1, -3, 2, 6); ctx.restore(); } continue; }
    if (f.k === 'meteor') { const q = Math.min(1, k * 1.6), sx = f.x + 600 * (1 - q), sy = f.y - 900 * (1 - q); ctx.strokeStyle = `rgba(230,190,255,${q < 1 ? 0.9 : 1 - (k - 0.62) * 2.6})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(sx + 120, sy - 180); ctx.lineTo(sx, sy); ctx.stroke(); if (q >= 1) { const r = (k - 0.62) * 300; ctx.fillStyle = `rgba(255,220,255,${Math.max(0, 0.6 - (k - 0.62))})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r * 0.45, 0, 0, 6.283); ctx.fill(); } continue; }
    if (f.k === 'poof') { for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, r = 10 + k * 26; ctx.fillStyle = `rgba(220,220,210,${0.6 * (1 - k)})`; ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.6, 7 * (1 - k * 0.5), 0, 6.283); ctx.fill(); } continue; }
    const map = { dirt: 'fx_dirt', leaf: 'fx_leaf', heart: 'fx_heart', bees: 'fx_bees', splash: 'fx_splash', eat: 'fx_eat' };
    const key = map[f.k]; if (!key) continue;
    const s = f.k === 'bees' ? 0.8 : 0.55, rise = f.k === 'dirt' ? 0 : k * 26;
    spr(ctx, key, f.x + (f.k === 'bees' ? Math.sin(t / 80) * 6 : 0), f.y - rise, s * (0.8 + Math.min(1, k * 4) * 0.2), { a: k > 0.7 ? (1 - k) / 0.3 : 1 });
  }
}
// 밤 어둠 + 불빛
const LC = document.createElement('canvas'), lx = LC.getContext('2d');
function darkness() { const f = S.tm, n0 = S.NIGHT0; const M = 0.6; if (f >= n0 + 0.03 && f < 0.97) return M; if (f >= n0 - 0.05 && f < n0 + 0.03) return (f - (n0 - 0.05)) / 0.08 * M; if (f >= 0.97) return (1 - f) / 0.03 * M; return 0; }
function drawNight(t, vx0, vy0) {
  const dk = darkness(); if (dk <= 0.01) return;
  const sc = 0.5, w = Math.ceil(VW * sc), h = Math.ceil(VH * sc); if (LC.width !== w || LC.height !== h) { LC.width = w; LC.height = h; }
  lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, w, h); lx.fillStyle = S.bm ? `rgba(46,6,10,${dk})` : `rgba(10,16,42,${dk})`; lx.fillRect(0, 0, w, h);
  lx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { const [sx, sy] = toScreen(x, y); const X = sx * sc, Y = sy * sc, R = r * Z * sc; const g = lx.createRadialGradient(X, Y, R * 0.15, X, Y, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lx.fillStyle = g; lx.fillRect(X - R, Y - R, R * 2, R * 2); };
  hole(S.x, S.y - 40, 230, 0.92);
  for (const z of S.Z.values()) hole(z.rx, z.ry - 40, z.z === 'zk' ? 110 : 70, 0.55); // 밤에도 좀비가 보이게
  for (const p of S.P.values()) if (p.i !== S.id) hole(p.rx, p.ry - 40, 120, 0.7);
  for (const b of S.B) { const L = D.I[b.t].light; if (L) hole(b.x, b.y - 30, L * (b.t === 'campfire' ? 1 + Math.sin(t / 120) * 0.04 : 1), 0.95); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(LC, 0, 0, cv.width, cv.height);
  if (S.bm) { ctx.fillStyle = `rgba(150,10,20,${0.12 * dk / 0.6})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  // 불빛 따뜻한 색
  ctx.globalCompositeOperation = 'lighter';
  for (const b of S.B) if (b.t === 'campfire') { const [sx, sy] = toScreen(b.x, b.y - 30); const R = 120 * Z * DPR, g = ctx.createRadialGradient(sx * DPR, sy * DPR, 0, sx * DPR, sy * DPR, R); g.addColorStop(0, `rgba(255,150,50,${0.28 * dk})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(sx * DPR - R, sy * DPR - R, R * 2, R * 2); }
  ctx.restore();
}
// 짓기 미리보기
function placeInfo() {
  const it = S.place.it, bd = W.BUILD[it], [w, h] = bd.fp; const dv = DV[S.d];
  const fx = S.x + dv[0] * (w * T / 2 + 30), fy = S.y + (dv[1] > 0 ? h * T + 20 : dv[1] < 0 ? -30 : 0);
  const bx = Math.round(fx / T - w / 2), by = Math.floor(fy / T);
  const test = (tx0, ty1) => { const ty0 = ty1 - h + 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = W.tileAt(tx0 + i, ty0 + j); if (g < 0 || g === W.G.WATER || g === W.G.PATH || W.blockedT(tx0 + i, ty0 + j)) return false; }
    const x0 = tx0 * T - 12, x1 = (tx0 + w) * T + 12, y0 = ty0 * T - 8, y1 = (ty1 + 1) * T + 8; if (S.x > x0 && S.x < x1 && S.y > y0 && S.y < y1) return false;
    if (W.blockedT(tx0 + (w >> 1), ty1 + 1)) return false; if (W.covered(tx0, ty1, w)) return false; if (!W.buildClear(tx0, ty0, w, h)) return false; if (!W.placeOK(it, tx0, ty0, w, h, S.B)) return false; return true; };
  // 바로 앞이 안 되면 가까운 빈 자리를 찾아 줌 (길·물·나무는 피함)
  let best = [bx, by], ok = test(bx, by);
  if (!ok) { outer: for (let r = 1; r <= 11; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; if (test(bx + i, by + j)) { best = [bx + i, by + j]; ok = true; break outer; } } }
  const [tx0, ty1] = best, ty0 = ty1 - h + 1;
  return { it, tx0, ty0, ty1, w, h, ok, x: (tx0 + w / 2) * T, y: (ty1 + 1) * T - 4 };
}
function drawPlace() {
  const p = placeInfo(); S.place.info = p;
  ctx.fillStyle = p.ok ? 'rgba(120,255,120,.28)' : 'rgba(255,90,90,.32)'; ctx.fillRect(p.tx0 * T, p.ty0 * T, p.w * T, p.h * T);
  ctx.strokeStyle = p.ok ? '#9fff8a' : '#ff8a7a'; ctx.lineWidth = 2; ctx.strokeRect(p.tx0 * T, p.ty0 * T, p.w * T, p.h * T);
  spr(ctx, p.it, p.x, p.y, W.BUILD[p.it].s, { a: 0.6 });
  label(ctx, p.ok ? '방향을 바꿔 자리를 고르세요' : '근처에 빈 자리가 없어요. 넓은 풀밭으로 가세요', p.x, p.ty0 * T - 70, p.ok ? '#d6ffc8' : '#ffb4a8', 12);
}
// ── 텐트 안 그리기 ──
const RS = { tent1: ['canvasfloor', 'canvaswall'], tent2: ['woodfloor', 'canvaswall'], tent3: ['woodfloor', 'ironwall'] };
let roomZ = 1, roomO = [0, 0]; const RP = window.__RP = new Map(); // 텐트 안 펫 움직임
function drawRoom(t) {
  const tn = S.tent, w = tn.rw * CELL, h = tn.rh * CELL;
  const aw = VW - 84; // 오른쪽 메뉴 버튼 자리 비움
  roomZ = Math.min((aw - 16) / w, (VH - 300) / (h + 60)); roomZ = Math.max(0.4, Math.min(1.5, roomZ));
  roomO = [8 + (aw - 8 - w * roomZ) / 2, Math.max(110, (VH - h * roomZ) / 2 - 60)];
  curZ = roomZ; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#140e08'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(DPR * roomZ, 0, 0, DPR * roomZ, roomO[0] * DPR, roomO[1] * DPR);
  const [fl, wl] = RS[tn.tt] || RS.tent1;
  ctx.fillStyle = patOf(ctx, fl) || '#a07040'; ctx.fillRect(0, 0, w, h);
  { const wh = CELL * 1.25, ws = wh / 256; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, wh); ctx.clip(); ctx.fillStyle = patOf(ctx, wl) || '#d8c8a0'; ctx.setTransform(DPR * roomZ * ws, 0, 0, DPR * roomZ * ws, roomO[0] * DPR, roomO[1] * DPR); ctx.fillRect(0, 0, w / ws, 256); ctx.restore(); }
  ctx.setTransform(DPR * roomZ, 0, 0, DPR * roomZ, roomO[0] * DPR, roomO[1] * DPR);
  const sh = ctx.createLinearGradient(0, CELL * 1.25, 0, CELL * 1.25 + 26); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, CELL * 1.25, w, 26);
  ctx.strokeStyle = '#3b2814'; ctx.lineWidth = 8; ctx.strokeRect(-4, -4, w + 8, h + 8);
  // 문
  ctx.fillStyle = '#5a3a1c'; ctx.fillRect(w / 2 - CELL * 0.6, h - 6, CELL * 1.2, 12); label(ctx, '▼ 나가기', w / 2, h + 26, '#fff3c4', 13);
  { const cz = D.cozy(tn.furn); label(ctx, `${tn.own}의 텐트 · 아늑함 ${'★'.repeat(cz.lv)}${'☆'.repeat(5 - cz.lv)}`, w / 2, -16, '#ffe9a8', 13); }
  const L = [];
  tn.furn.forEach((f, i) => { const flat = D.I[f[0]].flat, sc = (D.FURN[f[0]] || { sc: 0.85 }).sc; L.push({ y: flat ? -1 : f[2], f: () => { spr(ctx, f[0], f[1], f[2] + (flat ? 10 : 0), sc, { flip: !!f[3] }); if (S.sel === i) { const [hw, dp] = D.FSZ[f[0]]; ctx.strokeStyle = '#ffe04a'; ctx.lineWidth = 2; ctx.strokeRect(f[1] - hw, f[2] - dp, hw * 2, dp + 4); } } }); });
  // 가구 놓기 미리보기 (누른 곳 / 내 앞)
  if (S.place && S.place.room) { const it = S.place.it, sc = (D.FURN[it] || { sc: 0.85 }).sc, [hw, dp] = D.FSZ[it] || [30, 20]; const px = S.place.rx, py = S.place.ry; const ok = H.furnOk(it, px, py, S.place.move); L.push({ y: py + 1, f: () => { ctx.fillStyle = ok ? 'rgba(120,255,120,.25)' : 'rgba(255,90,90,.3)'; ctx.fillRect(px - hw, py - dp, hw * 2, dp + 4); spr(ctx, it, px, py, sc, { a: 0.65, flip: !!S.place.flip }); } }); }
  for (const p of S.P.values()) { const mine = p.i === S.id, x = mine && !p.sl ? S.ix : p.rx, y = mine && !p.sl ? S.iy : p.ry; const pp = mine ? Object.assign({}, p, { d: S.d, a: S.a }) : p;
    if (p.sl) { L.push({ y: y + 12, f: () => { spr(ctx, `${p.g}_d0`, x + 4, y - 14, 0.78, { rot: -1.5 }); const z = (t / 600) % 3; label(ctx, 'Z'.repeat(1 + Math.floor(z)), x + 30, y - 50 - z * 6, '#cfe8ff', 14); } }); continue; }
    L.push({ y, f: () => { drawPlayer(ctx, pp, x, y, mine); label(ctx, p.n, x, y - 98, mine ? '#fff3c4' : '#d8f0ff', 12); } }); }
  // 텐트 안 펫: 방 안을 자유롭게 돌아다님 (걷기·앉아 쉬기·펫 바구니에서 자기·주인에게 오기·폴짝 뛰기)
  const pets = []; for (const p of S.P.values()) { const pt = p.i === S.id ? (S.pet && !S.pet.down ? S.pet : null) : p.pet; if (pt && !(p.i !== S.id && !pt.inT)) pets.push([p, pt]); }
  for (const [p, pt] of pets) {
    let R = RP.get(p.i); const ox = p.i === S.id ? S.ix : p.rx, oy = p.i === S.id ? S.iy : p.ry;
    if (!R || R.sid !== tn.sid) { R = { sid: tn.sid, x: ox - 40, y: oy + 4, tx: ox - 40, ty: oy + 4, m: 'idle', until: t + 800, d: 0 }; RP.set(p.i, R); }
    if (t > R.until) { // 다음 행동 고르기
      const bed = tn.furn.find(f => f[0] === 'petbed'), r = Math.random();
      if (bed && r < 0.22) { R.m = 'walk'; R.tx = bed[1]; R.ty = bed[2] - 4; R.next = 'sleep'; R.until = t + 6000; }
      else if (r < 0.42) { R.m = 'walk'; R.tx = ox + (Math.random() - 0.5) * 70; R.ty = oy + 10; R.next = 'sit'; R.until = t + 5000; }
      else if (r < 0.62) { R.m = 'sit'; R.until = t + 2000 + Math.random() * 3000; }
      else if (r < 0.72) { R.m = 'hop'; R.until = t + 1200; R.t0 = t; }
      else { for (let k = 0; k < 12; k++) { const x = 30 + Math.random() * (w - 60), y = CELL * 1.4 + Math.random() * (h - CELL * 1.6); if (!roomBlocked(x, y)) { R.tx = x; R.ty = y; break; } } R.m = 'walk'; R.next = 'idle'; R.until = t + 6000; }
    }
    if (R.m === 'walk') { const dx = R.tx - R.x, dy = R.ty - R.y, l = Math.hypot(dx, dy); if (l < 4) { R.m = R.next || 'idle'; R.until = t + (R.m === 'sleep' ? 5000 + Math.random() * 4000 : 2000 + Math.random() * 2500); } else { const st = Math.min(l, 1.6), nx = R.x + dx / l * st, ny = R.y + dy / l * st; if (!roomBlocked(nx, ny) || R.next === 'sleep') { R.x = nx; R.y = ny; } else { R.m = 'idle'; R.until = t + 600; } R.d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0); } }
    const baby = pt.st < 2, sc = petScale(pt.sp, pt.st), hop = R.m === 'hop' ? -Math.abs(Math.sin((t - R.t0) / 130)) * 12 : 0;
    L.push({ y: R.y, f: () => { drawAnimal(ctx, pt.sp, baby, R.m === 'sleep' ? 0 : R.d, R.x, R.y + hop, R.m === 'walk', sc, R.m === 'sleep' ? 0.9 : 1); const hh = sprH(`${pt.sp}${baby ? 'B' : ''}_d`, sc);
      if (R.m === 'sleep') { const z = (t / 700) % 3; label(ctx, 'z'.repeat(1 + Math.floor(z)), R.x + 18, R.y - hh - 2 - z * 4, '#cfe8ff', 11); }
      else if (R.m === 'hop' && (t - R.t0) < 600) spr(ctx, 'fx_heart', R.x, R.y - hh - 10, 0.28);
      label(ctx, '♥ ' + pt.n, R.x, R.y + 16, '#ffc8e8', 10); } });
  }
  L.sort((a, b) => a.y - b.y); L.forEach(o => o.f());
  // 가까운 가구 표시
  S.target = null; let bd = 70;
  bd = 95; tn.furn.forEach((f, i) => { const U = D.FURN[f[0]]; if (!U || !U.use) return; const d = Math.hypot(f[1] - S.ix, f[2] - S.iy); if (d < bd) { bd = d; S.target = { k: 'furn', i, f, label: U.use, ic: f[0] }; } });
  if (!S.target) S.target = { k: 'exit', label: '나가기', ic: 'u_tent' };
  H.frame && H.frame(t);
}
H.roomXY = (sx, sy) => [(sx - roomO[0]) / roomZ, (sy - roomO[1]) / roomZ];
H.furnOk = (it, x, y, skip) => { const tn = S.tent; if (!tn) return false; const W2 = tn.rw * CELL, H2 = tn.rh * CELL, [hw, dp] = D.FSZ[it] || [30, 22], flat = D.I[it].flat;
  if (x - hw < 6 || x + hw > W2 - 6 || y - dp < CELL * 1.2 || y > H2 - 6) return false; if (!flat && y > H2 - CELL * 0.85 && Math.abs(x - W2 / 2) < CELL * 0.9 + hw) return false;
  for (let i = 0; i < tn.furn.length; i++) { if (i === skip) continue; const f = tn.furn[i], F = D.FSZ[f[0]] || [30, 22]; if (!!D.I[f[0]].flat !== !!flat) continue; if (Math.abs(f[1] - x) < F[0] + hw - 4 && Math.abs(f[2] - y) < Math.max(F[1], dp) + 2) return false; }
  return true; };
H.placeInfo = () => S.place && S.place.info;
H.atk = () => { S.atkT = now(); };
H.cam = cam; H.toWorld = toWorld; H.spr = spr; H.IMG = IMG; H.Zoom = () => Z;
requestAnimationFrame(frame);
})();
