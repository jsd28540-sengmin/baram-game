// 예정의 숲 3D: 아주 넓은 숲(4km×4km) 만들기 — 같은 씨앗이면 서버·폰 모두 똑같이 생성 (지도를 보낼 필요 없음)
// 주의: 기기마다 결과가 달라지지 않게 땅·물건 자리 계산에는 + - * / sqrt 와 정수 해시만 씀 (sin·cos·pow 금지)
(function () {
const T = 40, CW = 32, CH = 32, WN = 128, OX = 64, OY = 64; // 1m = 40, 구역 32m, 세계 128×128구역 = 4096m
const G = { GRASS: 0, PATH: 1, MOSS: 2, DEEP: 3, WATER: 4, SAND: 5, SWAMP: 6, ROCK: 7, SNOW: 8 };
const BIO = ['forest', 'deep', 'meadow', 'birch', 'autumn', 'swamp', 'snow', 'rocky', 'haunted', 'bamboo'];
const BIOKR = { forest: '참나무 숲', deep: '거목의 숲', meadow: '꽃 들판', birch: '자작나무 숲', autumn: '단풍 숲', swamp: '안개 늪', snow: '눈 덮인 고원', rocky: '바위 산', haunted: '죽은 숲', bamboo: '대나무 숲' };
// 물건: c=부딪히는 반지름(m), tree=나무, r=채집 닿는 거리(m)
const PROP = {
  oak: { c: 0.42, tree: 1 }, pine: { c: 0.36, tree: 1 }, fir: { c: 0.38, tree: 1 }, giant: { c: 1.45, tree: 1 }, birch: { c: 0.24, tree: 1 }, pineau: { c: 0.36, tree: 1 }, apple: { c: 0.3, tree: 1 }, hive: { c: 0.42, tree: 1 },
  dead: { c: 0.32, tree: 1 }, willow: { c: 0.45, tree: 1 }, sfir: { c: 0.36, tree: 1 }, bamboo: { c: 0.55, tree: 1 },
  boulder: { c: 1.0 }, crag: { c: 2.6 }, rocks3: { c: 0 }, berryR: { c: 0 }, berryB: { c: 0 }, bush: { c: 0 }, fern: { c: 0 }, flowers: { c: 0 }, mush: { c: 0 }, log: { c: 0 }, biglog: { c: 0 }, stump: { c: 0.35 }, reed: { c: 0 }, lily: { c: 0 }, digspot: { c: 0 },
  wchest: { c: 0.45, big: 1 }, ochest: { c: 0.45, big: 1 }, shrine: { c: 0.6, big: 1 }, mring: { c: 0 }, ruin: { c: 1.1, big: 1 }, deadfire: { c: 0 }, menhir: { c: 0.75 }, elder: { c: 3.3 }, cabin: { c: 0 }, cave: { c: 0 }, crys: { c: 0.3 }, plane: { c: 0 }, scrapheap: { c: 0.5 }, spring: { c: 0 }, tower: { c: 0 }, grave: { c: 0.3 }, den: { c: 0 }, bones: { c: 0 }, sign: { c: 0.1 },
  ore: { c: 0.55 }, coal: { c: 0.55 }, nest: { c: 0 }, lostbag: { c: 0 }, note: { c: 0.12 }, altar: { c: 1.2, big: 1 }, lookout: { c: 0 }, wagon: { c: 0 }, minegate: { c: 0 }, bus: { c: 0, big: 1 } };
// 지어 놓는 시설: r=차지하는 반지름(px), c=부딪히는 반지름(px)
const BUILD = { workbench: { r: 50, c: 36 }, campfire: { r: 40, c: 20 }, garden: { r: 72, c: 0 }, tent1: { r: 74, c: 56 }, tent2: { r: 96, c: 74 }, tent3: { r: 124, c: 98 }, stbox: { r: 32, c: 22 }, lean: { r: 62, c: 0 }, radio: { r: 30, c: 18 }, helipad: { r: 150, c: 0 }, beacon: { r: 40, c: 24 },
  torch: { r: 18, c: 7 }, spikes: { r: 58, c: 0 }, turret: { r: 34, c: 22 }, barrel: { r: 26, c: 18 }, furnace: { r: 46, c: 34 }, sbag: { r: 40, c: 0 },
  hfloor: { r: 48, c: 0, h: 'c', hp: 300 }, hroof: { r: 48, c: 0, h: 'c', hp: 200 }, hwall: { r: 48, c: 0, h: 'e', hp: 450 }, hwin: { r: 48, c: 0, h: 'e', hp: 360 }, hdoor: { r: 48, c: 0, h: 'e', hp: 420, gap: 1 }, hstone: { r: 48, c: 0, h: 'e', hp: 1500 }, fence: { r: 48, c: 0, h: 'e', hp: 340 }, gate: { r: 48, c: 0, h: 'e', hp: 360, gap: 1 }, hkit: { r: 96, c: 0, h: 'k' } };
const HC = 96; // 은신처 한 칸 = 2.4m
// ── 해시·잡음 ──
const h32 = (...a) => { let h = 2166136261 >>> 0; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= 124; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let SEED = 1;
const hi = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul((s * 7919) ^ SEED, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 1597334677); return (h ^ (h >>> 16)) >>> 0; };
const GX = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142];
function n2(x, y, s) { // 부드러운 잡음 -1~1
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hi(x0, y0, s) & 7, b = hi(x0 + 1, y0, s) & 7, c = hi(x0, y0 + 1, s) & 7, d = hi(x0 + 1, y0 + 1, s) & 7;
  const A = GX[a] * fx + GY[a] * fy, B = GX[b] * (fx - 1) + GY[b] * fy, C = GX[c] * fx + GY[c] * (fy - 1), E = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return A + (B - A) * u + (C + (E - C) * u - A - (B - A) * u) * v;
}
const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const WM = WN * CW, CM = WM / 2; // 세계 크기(m), 가운데
// ── 땅 높이 (m) ── 물 높이는 0
function rawH(x, y) {
  const wx = x + n2(x / 170, y / 170, 11) * 38, wy = y + n2(x / 170, y / 170, 12) * 38;
  const ds = Math.sqrt((x - CM) * (x - CM) + (y - CM) * (y - CM)), sp = 1 - ss(60, 190, ds);
  const cont = n2(wx / 760, wy / 760, 1), hill = n2(wx / 150, wy / 150, 2) + n2(wx / 71, wy / 71, 3) * 0.45;
  const mm = ss(0.08, 0.42, n2(wx / 620, wy / 620, 4) + cont * 0.25) * (1 - sp);
  let h = 6.5 + cont * 13 + hill * (7 + mm * 9);
  if (mm > 0.001) { const r = 1 - Math.abs(n2(wx / 235, wy / 235, 5)) * 1.6, r2 = 1 - Math.abs(n2(wx / 98, wy / 98, 6)) * 1.5; h += mm * (r > 0 ? r * r : 0) * 74 + mm * r2 * 9; }
  // 층진 절벽 (바위 지대)
  const tm = ss(0.18, 0.34, n2(x / 330, y / 330, 7)) * (1 - sp);
  if (tm > 0.001 && h > 3) { const st = 6.5, k = h / st, f = k - Math.floor(k), t = (Math.floor(k) + ss(0.62, 0.92, f)) * st; h += (t - h) * tm * 0.92 * ss(3, 5, h); } // 3m에서 뚝 끊기지 않게 서서히
  // 강: 골짜기를 깎음
  const rv = Math.abs(n2(wx / 560, wy / 560, 8)), rw = 1 - ss(0.012, 0.075 + mm * 0.02, rv);
  if (rw > 0) { const k = rw * (1 - sp); h += (-2.6 - h) * k * k * (h > 0 ? 1 : 0.6); }
  // 가장자리: 넘을 수 없는 산
  const e = Math.min(x, y, WM - x, WM - y); if (e < 90) h += (1 - ss(10, 90, e)) * 70;
  if (sp > 0) h += (5.2 + hill * 1.6 - h) * sp;
  // 잔굴곡
  h += (n2(x / 23, y / 23, 9) * 0.9 + n2(x / 7.5, y / 7.5, 10) * 0.22) * (h > 0.6 ? 1 : 0.45);
  return h;
}
// ── 탐험지(랜드마크): 128m 칸마다 하나씩 있을 수 있음 ──
const LMN = { cabin: '버려진 오두막', ruincamp: '버려진 야영지', circle: '고대의 돌 원', elder: '천년 거목', cave: '수정 동굴', plane: '추락한 비행기', spring: '숲속 온천', tower: '무너진 탑', grave: '잊힌 묘지', den: '늑대 굴', bearden: '곰 굴', mine: '버려진 광산', village: '버려진 마을', altar: '핏빛 제단', lookout: '숲 전망대', wagon: '부서진 마차' };
const LMR = { cabin: 7, ruincamp: 8, circle: 11, elder: 9, cave: 11, plane: 10, spring: 7, tower: 8, grave: 10, den: 8, bearden: 9, mine: 11, village: 17, altar: 9, lookout: 7, wagon: 8 };
const LC = new Map(), MC = 128;
function lmCell(i, j) {
  const k = i * 1000 + j; let v = LC.get(k); if (v !== undefined) return v; LC.set(k, null); v = null;
  const R = rng(hi(i, j, 50)), c0 = Math.floor(CM / MC), dd = Math.max(Math.abs(i - c0), Math.abs(j - c0)), md = Math.max(Math.abs(i - c0 + 0.5), Math.abs(j - c0 + 0.5));
  if (i >= 0 && j >= 0 && i < WM / MC && j < WM / MC && (R() < (md < 2 ? 0.95 : 0.6))) for (let tr = 0; tr < 14 && !v; tr++) {
    const x = Math.round((i + 0.24 + R() * 0.52) * MC), y = Math.round((j + 0.24 + R() * 0.52) * MC), h = rawH(x, y);
    const pick = R(), q = Math.floor(R() * 4); if (h < 1.6) continue;
    if (Math.abs(x - CM) + Math.abs(y - CM) < 45) continue;
    const s = Math.max(Math.abs(rawH(x + 6, y) - h), Math.abs(rawH(x - 6, y) - h), Math.abs(rawH(x, y + 6) - h), Math.abs(rawH(x, y - 6) - h)); if (s > 3.2) continue;
    const b = BIO[biomeI(x, y, h)];
    const tb = { deep: ['elder', 'elder', 'cave', 'circle', 'den', 'bearden', 'ruincamp', 'tower'], meadow: ['spring', 'circle', 'cabin', 'plane', 'ruincamp'], forest: ['cabin', 'ruincamp', 'plane', 'tower', 'den', 'circle', 'spring', 'cave', 'elder'], birch: ['cabin', 'spring', 'circle', 'ruincamp', 'tower'], autumn: ['cabin', 'elder', 'circle', 'bearden', 'ruincamp', 'tower'], swamp: ['grave', 'plane', 'cabin', 'ruincamp'], snow: ['cave', 'plane', 'spring', 'bearden', 'den'], rocky: ['cave', 'cave', 'tower', 'den', 'spring'], haunted: ['grave', 'grave', 'tower', 'cabin', 'plane'], bamboo: ['spring', 'circle', 'ruincamp', 'cabin'] }[b];
    v = { id: 'L' + i + '_' + j, k: tb[Math.floor(pick * tb.length)], x, y, h, q, b }; v.R = LMR[v.k]; v.n = LMN[v.k];
  }
  if (!v && i >= 0 && j >= 0 && i < WM / MC && j < WM / MC) { const R2 = rng(hi(i, j, 52)); for (let tr = 0; tr < 12 && !v; tr++) { // 빈 자리에 새 탐험지 (예전 탐험지는 그대로)
    const x = Math.round((i + 0.26 + R2() * 0.48) * MC), y = Math.round((j + 0.26 + R2() * 0.48) * MC), h = rawH(x, y), pick = R2(), q = Math.floor(R2() * 4); if (h < 1.8 || Math.abs(x - CM) + Math.abs(y - CM) < 70) continue; const s = Math.max(Math.abs(rawH(x + 8, y) - h), Math.abs(rawH(x - 8, y) - h), Math.abs(rawH(x, y + 8) - h), Math.abs(rawH(x, y - 8) - h)); if (s > 2.8) continue;
    const b = BIO[biomeI(x, y, h)], tb = b === 'haunted' || b === 'swamp' ? ['altar', 'altar', 'village', 'wagon'] : b === 'rocky' || b === 'snow' ? ['mine', 'mine', 'lookout', 'wagon'] : ['village', 'mine', 'lookout', 'wagon', 'altar', 'lookout']; v = { id: 'L' + i + '_' + j, k: tb[Math.floor(pick * tb.length)], x, y, h, q, b }; v.R = LMR[v.k]; v.n = LMN[v.k]; } }
  LC.set(k, v); return v;
}
const lmAt = (x, y) => lmCell(Math.floor(x / MC), Math.floor(y / MC));
function height(x, y) {
  let h = rawH(x, y); const L = lmAt(x, y);
  if (L) { const dx = x - L.x, dy = y - L.y, d2 = dx * dx + dy * dy, R = L.R, R2 = R * 1.9; if (d2 < R2 * R2) { h += (L.h - h) * (1 - ss(R * 0.85, R2, Math.sqrt(d2))); if (L.k === 'spring') h -= (1 - ss(1.6, 3.6, Math.sqrt(d2))) * 1.05; } }
  return h;
}
const hPx = (x, y) => height(x / T, y / T);
function slope(x, y) { const a = height(x + 0.6, y) - height(x - 0.6, y), b = height(x, y + 0.6) - height(x, y - 0.6); return Math.sqrt(a * a + b * b) / 1.2; }
// ── 숲 종류 ──
function biomeI(x, y, h) {
  const jx = x + n2(x / 13, y / 13, 30) * 7, jy = y + n2(x / 13, y / 13, 31) * 7;
  const ds = Math.sqrt((x - CM) * (x - CM) + (y - CM) * (y - CM));
  const cold = h + n2(jx / 60, jy / 60, 32) * 9; if (cold > 47) return 6;
  if (cold > 33) return 7;
  const A = n2(jx / 430, jy / 430, 33), B = n2(jx / 390, jy / 390, 34), C = n2(jx / 330, jy / 330, 35);
  if (ds < 95) return 0;
  if (h < 3.6 && B < 0.02 && C > -0.25) return 5;
  if (C > 0.35 && ds > 420) return 8;
  if (A > 0.17) return 1; if (A < -0.29) return 2;
  if (B > 0.2) return 4; if (B < -0.22) return 3;
  if (C < -0.26) return 9; return 0;
}
function trail(x, y) { // 오솔길 0~1
  const a = Math.abs(n2(x / 215 + n2(x / 60, y / 60, 41) * 0.12, y / 215, 40)), b = Math.abs(n2(x / 290, y / 290 + n2(x / 70, y / 70, 43) * 0.1, 42));
  return Math.max(1 - ss(0.007, 0.015, a), 1 - ss(0.0055, 0.0115, b));
}
const clearing = (x, y) => n2(x / 38, y / 38, 44); // 0.34 넘으면 빈터
// 숲이 빽빽한 정도 (그늘·풀 색에 씀)
const DENS = [0.62, 0.74, 0.07, 0.68, 0.62, 0.4, 0.42, 0.18, 0.46, 0.8];
function cover(x, y, b) { if (clearing(x, y) > 0.34) return 0.05; return DENS[b] * (0.75 + n2(x / 26, y / 26, 45) * 0.9); }
// ── 구역 물건 놓기 ──
const cache = new Map();
function setSeed(s) { SEED = s >>> 0; cache.clear(); LC.clear(); }
const inWorld = (cx, cy) => cx >= 0 && cy >= 0 && cx < WN && cy < WN;
const TREES = [
  { oak: 5, pine: 1.6, fir: 1, apple: 0.7, hive: 0.22, birch: 0.5 }, { giant: 2.2, fir: 4.5, pine: 1.6, hive: 0.12, dead: 0.25 }, { oak: 2, apple: 2, hive: 0.4, birch: 0.6 }, { birch: 8, oak: 0.6, fir: 0.5 }, { pineau: 7, oak: 0.8, hive: 0.15, fir: 0.5 },
  { willow: 3, dead: 2.4, pine: 0.4 }, { sfir: 6, dead: 0.4 }, { pine: 3, sfir: 0.8, dead: 0.7 }, { dead: 7, fir: 0.5 }, { bamboo: 9, oak: 0.3 }];
const Q8 = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]];
const rot4 = (q, x, y) => q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x];
const OCH = 16, oldChest = k => { const q = Q8[(k * 3) % 8], r = 8 + k * 3.4, q2 = Q8[(k * 3 + 2) % 8], o = ((k * 7) % 5 - 2) * 1.7; return [CM + q[0] * r + q2[0] * o, CM + q[1] * r + q2[1] * o]; };
// 처음 장소 옆에 쓰러진 촬영 버스
const busAt = () => [CM - 7.5, CM - 6.5];
function gen(cx, cy) {
  const R = rng(hi(cx, cy, 60)), bx = cx * CW, by = cy * CH, obj = [], col = []; let n = 0;
  const put = (t, x, y, o) => { o = Object.assign({ id: cx + '_' + cy + '_' + (n++), t, x: Math.round(x * T), y: Math.round(y * T), s: 1, r: Math.round(R() * 1000) / 1000 }, o || {}); obj.push(o); const c = (o.c != null ? o.c : PROP[t].c) * (o.c != null ? 1 : o.s); if (c > 0) col.push(o.x, o.y, c * T); if (o.cs) for (const [dx, dy, r] of o.cs) col.push(o.x + dx * T, o.y + dy * T, r * T); return o; };
  const mx = bx + CW / 2, my = by + CH / 2, bi = biomeI(mx, my, height(mx, my)), bio = BIO[bi];
  const dm = Math.sqrt((mx - CM) * (mx - CM) + (my - CM) * (my - CM)); // 처음 장소에서 거리(m)
  const tierOf = up => { const r = R(), t = dm < 260 ? (r < 0.88 ? 1 : 2) : dm < 750 ? (r < 0.4 ? 1 : r < 0.93 ? 2 : 3) : (r < 0.5 ? 2 : 3); return Math.min(3, t + (up || 0)); };
  // 0) 처음 장소 둘레의 오래된 상자 (사람마다 한 번씩 열 수 있음)
  for (let k = 0; k < OCH; k++) { const [ox, oy] = oldChest(k); if (Math.floor(ox / CW) === cx && Math.floor(oy / CH) === cy) { put('ochest', ox, oy, { id: 'O_' + k, k, r: (k * 3 % 8) / 8 }); n--; } }
  { const [ux, uy] = busAt(); if (Math.floor(ux / CW) === cx && Math.floor(uy / CH) === cy) { const cs = []; for (let k = -4; k <= 4; k++) for (const e of [-.55, .55]) cs.push([k * .62 * .94 + e * .34, -k * .62 * .34 + e * .94, .62]); put('bus', ux, uy, { id: 'S_bus', r: .055, cs }); n--; } }
  // 1) 탐험지
  const L = lmAt(mx, my), near = L && Math.abs(L.x - mx) < CW && Math.abs(L.y - my) < CH ? L : null;
  if (L && Math.floor(L.x / CW) === cx && Math.floor(L.y / CH) === cy) landmark(L, put, R, tierOf);
  const inLM = (x, y, m) => near && (x - near.x) * (x - near.x) + (y - near.y) * (y - near.y) < (near.R + m) * (near.R + m);
  const free = (x, y, r) => { for (let i = 0; i < col.length; i += 3) { const dx = col[i] - x * T, dy = col[i + 1] - y * T, q = col[i + 2] + r * T; if (dx * dx + dy * dy < q * q) return false; } return true; };
  // 2) 나무: 3.2m 칸마다 하나씩 (흐트러뜨려서), 숲 종류·빈터·길·경사에 따라
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
    const x = bx + (i + 0.08 + R() * 0.84) * 3.2, y = by + (j + 0.08 + R() * 0.84) * 3.2, pr = R(), pk = R(), sc = R(), vr = R();
    const h = height(x, y); if (h < 0.35) { continue; }
    const b = biomeI(x, y, h); let d = cover(x, y, b); if (pr > d) continue;
    if (Math.abs(x - CM) < 9 && Math.abs(y - CM) < 9) continue;
    if (inLM(x, y, 1.5) || trail(x, y) > 0.05 || slope(x, y) > (b === 7 ? 1.1 : 0.85)) continue;
    const ws = TREES[b]; let s = 0; for (const k in ws) s += ws[k]; let r = pk * s, t = 'oak'; for (const k in ws) { r -= ws[k]; if (r <= 0) { t = k; break; } }
    if (t === 'giant' && !free(x, y, 3.4)) t = 'fir'; if (!free(x, y, t === 'giant' ? 3.2 : 1.3)) continue;
    const o = put(t, x, y, { s: Math.round((t === 'giant' ? 0.85 + sc * 0.4 : 0.72 + sc * 0.62) * 100) / 100, v: Math.floor(vr * 3) });
    // 큰 나무 둘레에 버섯
    if (t !== 'dead' && t !== 'bamboo' && vr > 0.86) { const q = Q8[Math.floor(sc * 8)], e = PROP[t].c * o.s + 0.55; put('mush', x + q[0] * e, y + q[1] * e, { v: Math.floor(pk * 30) % 3 }); }
  }
  // 3) 바위·덤불·통나무…
  const scat = (t, cnt, o) => { o = o || {}; const N = Math.floor(cnt) + (R() < cnt - Math.floor(cnt) ? 1 : 0); for (let k = 0; k < N; k++) for (let tr = 0; tr < 6; tr++) {
    const x = bx + 0.8 + R() * (CW - 1.6), y = by + 0.8 + R() * (CH - 1.6), sc = R(), vr = R(), h = height(x, y);
    if (o.water ? !(h < -0.5 && h > -2.2) : o.shore ? !(h > -0.35 && h < 0.5) : h < 0.3) continue; if (inLM(x, y, 1)) continue; if (!o.water && slope(x, y) > (o.sl || 0.7)) continue; if (!o.path && trail(x, y) > 0.1) continue; if (!free(x, y, o.gap == null ? 0.6 : o.gap)) continue;
    if (Math.abs(x - CM) < 5 && Math.abs(y - CM) < 5) continue;
    const b = biomeI(x, y, h); put(t, x, y, Object.assign({ s: Math.round((o.s0 || 0.8) * 100 + sc * (o.s1 || 0.5) * 100) / 100, v: Math.floor(vr * 3) }, o.ex ? o.ex(b, sc, vr, x, y) : {})); break; } };
  const rk = bi === 7 ? 3 : bi === 6 ? 1.6 : bi === 1 ? 1.4 : bi === 2 ? 0.5 : 0.8;
  scat('crag', rk * 0.28, { gap: 3.2, sl: 1.2, s0: 0.7, s1: 0.8 }); scat('boulder', rk * 1.3, { gap: 1.6, sl: 1.1, s0: 0.5, s1: 1.1 }); scat('rocks3', rk * 0.9);
  if (bi !== 6 && bi !== 8) { scat('berryR', bi === 2 ? 1.5 : 0.75); scat('berryB', bi === 1 || bi === 3 ? 1.1 : 0.45); }
  scat('bush', [2.4, 2, 1.6, 2, 2, 1.6, 0.3, 0.6, 0.6, 0.8][bi], { s0: 0.7, s1: 0.8 });
  scat('fern', [1.2, 3, 0.2, 0.8, 0.5, 1, 0, 0.2, 0.2, 1.2][bi]); scat('flowers', [1.1, 0.4, 3.4, 1.3, 0.6, 0.3, 0.1, 0.7, 0.1, 0.4][bi]); scat('mush', [0.7, 1.4, 0.2, 0.7, 0.9, 0.8, 0, 0, 0.7, 0.3][bi]);
  scat('log', 0.4, { gap: 1 }); scat('stump', 0.35, { gap: 0.8 });
  if (bi === 0 || bi === 1 || bi === 8) scat('biglog', bi === 1 ? 0.5 : 0.22, { gap: 3, sl: 0.4, ex: (b, sc, vr) => { const q = Math.floor(vr * 8), L2 = 3.6, a = Q8[q], cs = []; for (let k = -3; k <= 3; k++) cs.push([a[0] * L2 * k / 3, a[1] * L2 * k / 3, 0.55]); return { r: q / 8, cs, s: 1 }; } });
  scat('reed', bi === 5 ? 4 : 2, { shore: 1 }); scat('lily', bi === 5 ? 4 : 1.2, { water: 1, sl: 9 }); scat('digspot', 0.6, { path: 1 });
  if (dm > 50) scat('wchest', 0.1, { gap: 1.2, ex: () => ({ tier: tierOf(), s: 1 }) });
  if (dm > 120) { scat('shrine', 0.014, { gap: 2, ex: () => ({ s: 1 }) }); scat('mring', bi === 1 || bi === 4 ? 0.035 : 0.014, { gap: 2.4, ex: () => ({ s: 1 }) }); }
  if (bi === 8 || bi === 5) scat('bones', 0.35);
  // 5) 새 탐험 물건: 광맥·석탄·둥지·잃어버린 배낭·쪽지 (따로 뽑아서 예전 나무·바위 자리는 그대로)
  const R3 = rng(hi(cx, cy, 63)), sc3 = (t, pr, gap, o) => { if (R3() > pr) return; for (let tr = 0; tr < 6; tr++) { const x = bx + 1 + R3() * (CW - 2), y = by + 1 + R3() * (CH - 2), rr = R3(); if (height(x, y) < .4 || slope(x, y) > .8 || inLM(x, y, 1) || !free(x, y, gap) || (Math.abs(x - CM) < 6 && Math.abs(y - CM) < 6)) continue; put(t, x, y, Object.assign({ r: Math.round(rr * 1000) / 1000 }, o || {})); return; } };
  sc3('ore', [.1, .18, .06, .08, .08, .06, .3, .55, .12, .08][bi], 1.4, { s: 1 }); sc3('coal', [.09, .16, .05, .08, .08, .08, .28, .5, .2, .08][bi], 1.4, { s: 1 }); sc3('nest', [.16, .16, .1, .2, .16, .1, .04, .05, .02, .16][bi], .5); if (dm > 60) { sc3('lostbag', .07, .6); sc3('note', .05, .8); } sc3('digspot', .5, .7);
  { const [ux, uy] = busAt(); if (Math.floor(ux / CW) === cx && Math.floor(uy / CH) === cy) for (const [a, b] of [[-4.6, 1.2], [-4.4, 2.6], [-1.5, 3.2], [1.2, 3], [-3.5, -2.8], [-5.6, 0]]) if (free(ux + a, uy + b, .8)) { put('scrapheap', ux + a, uy + b, { s: .9 }); break; } } // 버스에서 떨어져 나온 고철 (다시 모을 수 있음)
  const by2 = {}; for (const o of obj) by2[o.id] = o;
  return { cx, cy, bio, bi, obj, by: by2, col: Float32Array.from(col), lm: L && Math.floor(L.x / CW) === cx && Math.floor(L.y / CH) === cy ? L : null };
}
// 탐험지 물건 배치
const CABW = (() => { const w = []; for (let i = -6; i <= 6; i++) { w.push([i * 0.5, -2.5, 0.3]); if (Math.abs(i) > 1) w.push([i * 0.5, 2.5, 0.3]); } for (let j = -4; j <= 4; j++) { w.push([-3, j * 0.5, 0.3]); w.push([3, j * 0.5, 0.3]); } return w; })();
function landmark(L, put, R, tierOf) {
  const { x, y, q } = L, at = (dx, dy) => { const [a, b] = rot4(q, dx, dy); return [x + a, y + b]; }, P = (t, dx, dy, o) => { const [a, b] = at(dx, dy); return put(t, a, b, o); }, C = list => list.map(([dx, dy, r]) => { const [a, b] = rot4(q, dx, dy); return [a, b, r]; }), rq = q / 4;
  if (L.k === 'cabin') { const w = []; for (let i = -6; i <= 6; i++) { w.push([i * 0.5, -2.5, 0.3]); if (Math.abs(i) > 1) w.push([i * 0.5, 2.5, 0.3]); } for (let j = -4; j <= 4; j++) { w.push([-3, j * 0.5, 0.3]); w.push([3, j * 0.5, 0.3]); } P('cabin', 0, 0, { r: rq, cs: C(w) }); P('wchest', -2, -1.6, { r: rq, tier: tierOf(1) }); P('stump', 4.6, 2.6); P('log', 4.4, 0.6); P('digspot', -4.6, 3); }
  else if (L.k === 'village') { [[-9, -7, 0], [8.5, -8, 1], [-8, 8, 3], [9, 7.5, 2]].forEach(([a, b, t], n) => { const [X, Y] = at(a, b), qq = (q + t) % 4, C2 = CABW.map(([c, d, r]) => { const [e, f] = rot4(qq, c, d); return [e, f, r]; }), I2 = (c, d) => { const [e, f] = rot4(qq, c, d); return [X + e, Y + f]; }; put('cabin', X, Y, { r: qq / 4, cs: C2 }); if (n < 3) { const [e, f] = I2(-2, -1.6); put('wchest', e, f, { r: qq / 4, tier: tierOf(n ? 0 : 1) }); } if (n !== 1) { const [e, f] = I2(1.6, .6); put(n ? 'lostbag' : 'scrapheap', e, f, { s: .7 }); } }); P('deadfire', 0, 0); P('note', 2.4, 1.2, { r: rq }); P('log', -2.4, .8); P('digspot', 3, -4); P('digspot', -3.6, 5); P('scrapheap', 0, -11, { s: .9 }); }
  else if (L.k === 'mine') { const w = []; for (let i = 0; i < 24; i++) { if (i >= 5 && i <= 7) continue; const a = Q8[Math.floor(i / 3) % 8], b = Q8[(Math.floor(i / 3) + 1) % 8], f = (i % 3) / 3; let dx = a[0] + (b[0] - a[0]) * f, dy = a[1] + (b[1] - a[1]) * f; const l = Math.sqrt(dx * dx + dy * dy); w.push([dx / l * 6.6, dy / l * 6.6, 1.15]); } P('cave', 0, 0, { r: rq, cs: C(w) }); P('minegate', 0, 6.6, { r: rq, cs: C([[-1.5, 0, .25], [1.5, 0, .25], [0, 2.9, .7]]) }); P('wchest', 0, -3.8, { r: rq, tier: tierOf(1) }); P('ore', -3.7, -1.6, { s: 1.1 }); P('ore', 3.6, -2.4, { s: 1 }); P('ore', -2.4, -4, { s: .8 }); P('coal', 3.9, .8, { s: 1 }); P('coal', -4.2, 1.2, { s: .9 }); P('crys', 2, -4.4, { s: .7 }); P('lostbag', 1.6, 1.4); P('ore', 5.8, 8, { s: 1 }); P('coal', -5.6, 8.4, { s: 1 }); }
  else if (L.k === 'altar') { P('altar', 0, 0, { r: rq }); for (let i = 0; i < 8; i++) if (i !== 2) put(i % 2 ? 'dead' : 'menhir', x + Q8[i][0] * 6.6, y + Q8[i][1] * 6.6, { s: .8, r: i / 8, v: i % 3 }); P('bones', 2, 2.4); P('bones', -2.4, 1.8); P('wchest', 0, -3.4, { r: rq, tier: 3 }); P('note', 3.2, 5, { r: rq }); }
  else if (L.k === 'lookout') { P('lookout', 0, 0, { r: rq, cs: C([[-2, -2, .3], [2, -2, .3], [-2, 2, .3], [2, 2, .3], [0, 2.4, .3]]) }); P('lostbag', -.6, -.6); P('stump', 4, 2); P('log', -4, 1.6); P('note', 3.2, 4, { r: rq }); }
  else if (L.k === 'wagon') { const w = []; for (let i = -3; i <= 3; i++) w.push([i * .5, 0, .75]); P('wagon', 0, 0, { r: rq, cs: C(w) }); P('wchest', -3, 2, { r: rq, tier: tierOf(1) }); P('lostbag', 2.6, 2.4); P('scrapheap', 3.6, -2.4, { s: .8 }); P('bones', -2.6, -2.6); P('digspot', 0, 4); }
  else if (L.k === 'ruincamp') { P('ruin', 0, -2.4, { r: rq }); P('deadfire', 0, 1.6); P('log', -2.2, 1.8); P('wchest', 2.8, -1.4, { r: rq, tier: tierOf(1) }); P('digspot', -3.4, -1); P('digspot', 3, 3.4); }
  else if (L.k === 'circle') { for (let i = 0; i < 8; i++) if (R() < 0.88) put('menhir', x + Q8[i][0] * 7.2, y + Q8[i][1] * 7.2, { s: 0.85 + R() * 0.35, r: i / 8, v: Math.floor(R() * 3) }); P('shrine', 0, 0, { r: rq }); P('digspot', 3, 0); P('flowers', -3, 1); P('flowers', 1, 3.6); }
  else if (L.k === 'elder') { put('elder', x, y, { r: rq }); P('mring', 0, 7, {}); P('wchest', 4.6, -1, { r: rq, tier: tierOf(1) }); P('mush', -4.2, 0.6); P('mush', -3.6, 2.6); P('mush', 3.6, 2.6); P('fern', 1, 5); }
  else if (L.k === 'cave' || L.k === 'bearden') { const w = []; for (let i = 0; i < 24; i++) { if (i >= 5 && i <= 7) continue; const a = Q8[Math.floor(i / 3) % 8], b = Q8[(Math.floor(i / 3) + 1) % 8], f = (i % 3) / 3; let dx = a[0] + (b[0] - a[0]) * f, dy = a[1] + (b[1] - a[1]) * f; const l = Math.sqrt(dx * dx + dy * dy); w.push([dx / l * 6.6, dy / l * 6.6, 1.15]); } P('cave', 0, 0, { r: rq, cs: C(w), bear: L.k === 'bearden' ? 1 : 0 });
    if (L.k === 'cave') { P('wchest', 0, -3.6, { r: rq, tier: 3 }); P('crys', -3.4, -2.6, { s: 1.1 }); P('crys', 3.6, -1.8, { s: 0.9 }); P('crys', 2, -4.2, { s: 0.7 }); P('crys', -4.2, 0.4, { s: 0.75 }); } else { P('wchest', -2.6, -3.4, { r: rq, tier: tierOf(1) }); P('bones', 1.6, -2); P('bones', -1, 0.4); P('bones', 3, 0.6); } }
  else if (L.k === 'plane') { const w = []; for (let i = -6; i <= 6; i++) w.push([i * 0.75, 0, 1.0]); P('plane', 0, 0, { r: rq, cs: C(w) }); P('wchest', 2.4, 3.2, { r: rq, tier: tierOf(1) }); P('scrapheap', -3, 3); P('scrapheap', 5.4, -2.6); P('scrapheap', -6.2, -2.2); }
  else if (L.k === 'spring') { P('spring', 0, 0, { r: rq }); P('boulder', 4.6, 1.4, { s: 0.6 }); P('boulder', -4.4, -1.8, { s: 0.7 }); P('flowers', -3.4, 4); P('flowers', 4, -3.8); }
  else if (L.k === 'tower') { const w = []; for (let i = 0; i < 24; i++) { if (i >= 5 && i <= 7) continue; const a = Q8[Math.floor(i / 3) % 8], b = Q8[(Math.floor(i / 3) + 1) % 8], f = (i % 3) / 3; let dx = a[0] + (b[0] - a[0]) * f, dy = a[1] + (b[1] - a[1]) * f; const l = Math.sqrt(dx * dx + dy * dy); w.push([dx / l * 4, dy / l * 4, 0.65]); } P('tower', 0, 0, { r: rq, cs: C(w) }); P('wchest', 0, -2, { r: rq, tier: tierOf(1) }); P('digspot', 1.6, 0.4); P('rocks3', 5.6, 3); P('rocks3', -5.8, 1); }
  else if (L.k === 'grave') { for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (R() < 0.86) P('grave', i * 2.6 + (R() - 0.5) * 0.4, j * 3.2 + (R() - 0.5) * 0.4, { r: rq, v: Math.floor(R() * 3), s: 0.9 + R() * 0.3 }); P('digspot', 1.3, 1.6); P('digspot', -3.9, -1.6); P('digspot', 3.9, 4.6); P('wchest', 0, -5.4, { r: rq, tier: tierOf(1) }); P('dead', 7, -5, { s: 1, v: 1 }); }
  else if (L.k === 'den') { P('crag', -3.2, -2.8, { s: 1 }); P('crag', 2.6, -3.4, { s: 0.9 }); P('den', 0, 0, { r: rq }); P('bones', 1.4, 1.2); P('bones', -1.8, 2); P('wchest', 0, -1.4, { r: rq, tier: tierOf(1) }); }
}
function chunk(cx, cy) {
  if (!inWorld(cx, cy)) return null;
  const k = cx * 1000 + cy; let c = cache.get(k);
  if (!c) { c = gen(cx, cy); cache.set(k, c); if (cache.size > 1400) { let i = 0; for (const f of cache.keys()) { cache.delete(f); if (++i > 200) break; } } }
  return c;
}
const chunkAt = (x, y) => chunk(Math.floor(x / T / CW), Math.floor(y / T / CH));
const biomeOf = (cx, cy) => { const c = chunk(cx, cy); return c ? c.bio : 'forest'; };
const biomeP = (x, y) => biomeI(x / T, y / T, hPx(x, y));
// 바닥 종류 (땅파기·낚시)
function tileAt(tx, ty) { const x = tx + 0.5, y = ty + 0.5; if (x < 0 || y < 0 || x > WM || y > WM) return -1; const h = height(x, y); if (h < -0.15) return G.WATER; if (trail(x, y) > 0.4) return G.PATH; if (h < 0.5) return G.SAND; const b = biomeI(x, y, h); return b === 5 ? G.SWAMP : b === 1 ? G.DEEP : b === 6 ? G.SNOW : b === 7 ? G.ROCK : G.GRASS; }
// ── 부딪힘: 나무·바위는 둥근 기둥, 물·가파른 곳은 땅 높이로 ──
const BR = 12, SWIM = -1.15, WADE = -0.55, MAXS = 1.15; // 몸 반지름(px), 헤엄 깊이, 동물이 들어가는 깊이, 오를 수 있는 경사
// ── 시설 목록: 부딪힘은 256px 칸별로 나눠 찾음, 은신처 벽은 작은 기둥 여러 개, 바닥은 걸어 올라가는 높이 ──
const BLD = []; let BGR = new Map(), FLR = new Map(), ROOF = new Set(); const bk = (x, y) => Math.floor(x / 256) * 100000 + Math.floor(y / 256), hk = (x, y) => Math.floor(x / HC) * 100000 + Math.floor(y / HC);
function setBld(list) { BLD.length = 0; BGR = new Map(); FLR = new Map(); ROOF = new Set();
  const col = (x, y, c, r) => { const o = { x, y, c, r }; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const m = 170, k = bk(x + i * m, y + j * m); let l = BGR.get(k); if (!l) BGR.set(k, l = []); if (!l.includes(o)) l.push(o); } };
  for (const b of list) { const B = BUILD[b.t]; if (!B) continue; BLD.push(b);
    if (!B.h) { col(b.x, b.y, B.c, B.r); continue; } if (b.t === 'hfloor') { FLR.set(hk(b.x, b.y), b.h || 0); col(b.x, b.y, 0, 58); continue; } if (b.t === 'hroof') { ROOF.add(hk(b.x, b.y)); continue; }
    const v = Math.abs(b.r || 0) > .7, L = B.gap ? (b.op ? [-46, -34, 34, 46] : [-46, -34, -17, 0, 17, 34, 46]) : [-46, -31, -15, 0, 15, 31, 46]; for (const q of L) col(b.x + (v ? 0 : q), b.y + (v ? q : 0), 8, 10); } }
const NOB = [], nearB = (x, y) => BGR.get(bk(x, y)) || NOB;
const floorAt = (x, y) => FLR.size ? FLR.get(hk(x, y)) : undefined, roofAt = (x, y) => ROOF.has(hk(x, y));
const gz = (x, y) => { const f = floorAt(x, y), h = hPx(x, y); return f !== undefined && f > h ? f : h; }; // 발 디디는 높이 (땅 또는 은신처 바닥)
function hitC(x, y, r) { // 물건과 겹치나
  for (const b of nearB(x, y)) if (b.c > 0) { const dx = b.x - x, dy = b.y - y, q = b.c + r; if (dx * dx + dy * dy < q * q) return true; }
  const cs = CW * T, x0 = Math.floor((x - 170) / cs), x1 = Math.floor((x + 170) / cs), y0 = Math.floor((y - 170) / cs), y1 = Math.floor((y + 170) / cs);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const c = chunk(i, j); if (!c) return true; const a = c.col; for (let k = 0; k < a.length; k += 3) { const dx = a[k] - x, dy = a[k + 1] - y, q = a[k + 2] + r; if (dx * dx + dy * dy < q * q) return true; } }
  return false;
}
const under = o => { if (PROP[o.t].c > 0 || !BLD.length) return false; for (const b of nearB(o.x, o.y)) { const dx = b.x - o.x, dy = b.y - o.y, q = (b.r || b.c) + 8; if (dx * dx + dy * dy < q * q) return true; } return false; }; // 시설 밑에 깔린 풀·꽃·버섯은 숨김
const hitP = (x, y) => hitC(x, y, BR - 2); // 사람: 물은 헤엄칠 수 있음
const hit = (x, y) => hPx(x, y) < WADE || hitC(x, y, BR - 2);
function moveSlide(x, y, dx, dy, swim, climb) { // climb: 절벽 기어오르기 (세상 끝 산은 못 오름)
  let nx = x + dx, ny = y + dy; const r = BR;
  // 1) 가파른 오르막은 옆으로 미끄러짐
  const d = Math.sqrt(dx * dx + dy * dy); if (d < 1e-6) return [x, y];
  const h0 = hPx(x, y), st = Math.max(d, 8), ux = dx / d, uy = dy / d; let h1 = hPx(x + ux * st, y + uy * st);
  const onF = FLR.size && (floorAt(x, y) !== undefined || floorAt(x + ux * st, y + uy * st) !== undefined);
  if (onF) { if (!swim && gz(x + dx, y + dy) - gz(x, y) > 0.8) return [x, y]; } else if ((h1 - h0) * T / st > (climb && Math.min(x, y, WM * T - x, WM * T - y) > 95 * T ? 20 : swim && h0 < 0.3 ? 2.6 : MAXS) && h1 > -0.8) { // 물에서는 가파른 둑도 짚고 올라옴
    const gx = (hPx(x + 10, y) - hPx(x - 10, y)), gy = (hPx(x, y + 10) - hPx(x, y - 10)), gl = Math.sqrt(gx * gx + gy * gy) || 1, k = (dx * gx + dy * gy) / gl;
    nx = x + dx - gx / gl * k; ny = y + dy - gy / gl * k; const dd = Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)); if (dd < 1e-6) return [x, y];
    if ((hPx(x + (nx - x) / dd * st, y + (ny - y) / dd * st) - h0) * T / st > MAXS * 1.1) return [x, y];
  }
  // 2) 물
  if (!swim && !onF && hPx(nx, ny) < WADE && hPx(nx, ny) < h0) { if (hPx(nx, y) >= WADE) ny = y; else if (hPx(x, ny) >= WADE) nx = x; else return [x, y]; }
  // 3) 둥근 물건은 밀려나며 자연스럽게 돌아감
  const cs = CW * T;
  for (let it = 0; it < 3; it++) { let any = false;
    const push = (bx, by, br) => { const ex = nx - bx, ey = ny - by, q = br + r, d2 = ex * ex + ey * ey; if (d2 < q * q) { const l = Math.sqrt(d2) || 0.001; nx = bx + ex / l * (q + 0.01); ny = by + ey / l * (q + 0.01); any = true; } };
    for (const b of nearB(nx, ny)) if (b.c > 0) push(b.x, b.y, b.c);
    const x0 = Math.floor((nx - 170) / cs), x1 = Math.floor((nx + 170) / cs), y0 = Math.floor((ny - 170) / cs), y1 = Math.floor((ny + 170) / cs);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const c = chunk(i, j); if (!c) return [x, y]; const a = c.col; for (let k = 0; k < a.length; k += 3) push(a[k], a[k + 1], a[k + 2]); }
    if (!any) return [nx, ny]; }
  return hitC(nx, ny, r - 3) && !hitC(x, y, r - 3) ? [x, y] : [nx, ny]; // 이미 끼어 있으면 어느 쪽으로든 빠져나오게
}
function unstick(x, y) {
  x = clamp(x, 2000, WM * T - 2000); y = clamp(y, 2000, WM * T - 2000);
  const bad = (a, b) => hit(a, b) || (floorAt(a, b) === undefined && slope(a / T, b / T) > MAXS);
  if (!bad(x, y)) return [x, y];
  for (let r = 1; r < 60; r++) for (let a = 0; a < 8; a++) { const q = Q8[a], nx = x + q[0] * r * 16, ny = y + q[1] * r * 16; if (!bad(nx, ny)) return [nx, ny]; }
  return [x, y];
}
// 낚시: 가까운 물 (바라보는 쪽 먼저)
function nearWater(x, y, r, yaw) { r = r || 6; let best = null, bs = 1e9; const fx = yaw == null ? 0 : -Math.sin(yaw), fy = yaw == null ? 0 : -Math.cos(yaw);
  for (let d = 1; d <= r; d++) for (let a = 0; a < 8; a++) { const px = x + Q8[a][0] * d * T, py = y + Q8[a][1] * d * T; if (hPx(px, py) < -0.35) { const s = d - (Q8[a][0] * fx + Q8[a][1] * fy) * 3; if (s < bs) { bs = s; best = [px, py]; } } }
  if (yaw != null) for (let d = 2; d <= r; d++) { const px = x + fx * d * T, py = y + fy * d * T; if (hPx(px, py) < -0.35) return [px + fx * T, py + fy * T]; }
  return best; }
// ── 은신처 조각 맞추기: 바닥·지붕은 칸 가운데, 벽·문·울타리는 칸 모서리에 딱 붙음 ──
function snapH(it, x, y) { const k = BUILD[it].h, i = Math.floor(x / HC), j = Math.floor(y / HC); if (k === 'c') return [(i + .5) * HC, (j + .5) * HC, 0]; if (k === 'k') return [Math.round(x / HC) * HC, Math.round(y / HC) * HC, 0];
  const fx = x / HC - i, fy = y / HC - j, d = [fy, 1 - fy, fx, 1 - fx], m = d.indexOf(Math.min(...d)); return m === 0 ? [(i + .5) * HC, j * HC, 0] : m === 1 ? [(i + .5) * HC, (j + 1) * HC, 0] : m === 2 ? [i * HC, (j + .5) * HC, 1.5708] : [(i + 1) * HC, (j + .5) * HC, 1.5708]; }
const isC = t => BUILD[t].h === 'c', isE = t => BUILD[t] && BUILD[t].h === 'e', isV = b => Math.abs(b.r || 0) > .7;
function baseH(it, x, y, r, L) { // 조각의 바닥 높이
  const rel = (b, dx, dy) => Math.abs(b.x - x - dx) < 2 && Math.abs(b.y - y - dy) < 2;
  if (it === 'hfloor') { let hi2 = -99; for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [1, 0], [0, -1], [-1, 0]]) hi2 = Math.max(hi2, hPx(x + a * 46, y + b * 46)); hi2 += .12; for (const b of L) if (b.t === 'hfloor') for (const [a, c] of [[HC, 0], [-HC, 0], [0, HC], [0, -HC]]) if (rel(b, a, c) && b.h > hi2 - .06 && b.h < hi2 + 1.3) return b.h; for (const b of L) if (isE(b.t) && b.t[0] === 'h' && Math.abs(b.x - x) + Math.abs(b.y - y) < 50 && b.h > hi2 - .06 && b.h < hi2 + 1.3) return b.h; return Math.round(hi2 * 100) / 100; }
  if (it === 'hroof') { for (const b of L) if (isE(b.t) && b.t[0] === 'h' && Math.abs(b.x - x) + Math.abs(b.y - y) < 50) return Math.round((b.h + 2.5) * 100) / 100; for (const b of L) if (b.t === 'hroof') for (const [a, c] of [[HC, 0], [-HC, 0], [0, HC], [0, -HC]]) if (rel(b, a, c)) return b.h; return null; }
  for (const b of L) if (b.t === 'hfloor' && Math.abs(b.x - x) + Math.abs(b.y - y) < 50) return b.h; if (it[0] === 'h') for (const b of L) if (isE(b.t) && b.t[0] === 'h' && Math.abs(b.x - x) < HC + 2 && Math.abs(b.y - y) < HC + 2 && Math.abs(b.h - hPx(x, y)) < .7) return b.h;
  return Math.round((it === 'fence' || it === 'gate' ? hPx(x, y) : Math.max(hPx(x, y), (hPx(x + (r ? 0 : 40), y + (r ? 40 : 0)) + hPx(x - (r ? 0 : 40), y - (r ? 40 : 0))) / 2)) * 100) / 100; }
function kitList(x, y, f) { const o = [], q = HC / 2; for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(['hfloor', x + a * q, y + b * q, 0]); // 2칸x2칸 오두막 (문은 f 방향: 0 남 1 동 2 북 3 서)
  const E = [[x - q, y + HC, 0, 0], [x + q, y + HC, 0, 0], [x + HC, y + q, 1.5708, 1], [x + HC, y - q, 1.5708, 1], [x + q, y - HC, 0, 2], [x - q, y - HC, 0, 2], [x - HC, y - q, 1.5708, 3], [x - HC, y + q, 1.5708, 3]]; let n = 0; for (const e of E) { const first = n++ % 2 === 0; o.push([e[3] === f ? (first ? 'hdoor' : 'hwall') : first ? 'hwin' : 'hwall', e[0], e[1], e[2]]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(['hroof', x + a * q, y + b * q, 0]); return o; }
function houseBad(it, x, y, r, L) { // 안 되면 이유
  if (it === 'hkit') { const A = L.slice(); let top = -99; const K = kitList(x, y, 0); for (const k of K) if (k[0] === 'hfloor') { const h = baseH('hfloor', k[1], k[2], 0, []); top = Math.max(top, h); } for (const k of K) { const e = houseBad(k[0], k[1], k[2], k[3], A); if (e) return e; A.push({ t: k[0], x: k[1], y: k[2], r: k[3], h: k[0] === 'hroof' ? top + 2.5 : top }); } return null; }
  const c = isC(it), kind = it === 'hroof' ? 'R' : c ? 'F' : 'E'; for (const b of L) { if (!BUILD[b.t]) continue; if (Math.abs(b.x - x) < 3 && Math.abs(b.y - y) < 3 && (b.t === 'hroof' ? 'R' : BUILD[b.t].h === 'c' ? 'F' : BUILD[b.t].h === 'e' ? 'E' : '') === kind) return '이미 지어져 있어요'; }
  const pts = c ? [[-46, -46], [46, -46], [-46, 46], [46, 46], [0, 0]] : r ? [[0, -46], [0, 0], [0, 46]] : [[-46, 0], [0, 0], [46, 0]]; let lo = 99, hi2 = -99; for (const [a, b] of pts) { const h = hPx(x + a, y + b); lo = Math.min(lo, h); hi2 = Math.max(hi2, h); } if (lo < .15) return '물가에는 지을 수 없어요'; if (hi2 - lo > (c ? 1.9 : 1.6)) return '땅이 너무 기울었어요';
  if (it === 'hroof') return baseH(it, x, y, 0, L) == null ? '벽 위에 올려야 해요 (먼저 벽을 세우세요)' : null;
  const w = c ? 46 : r ? 7 : 46, d = c ? 46 : r ? 46 : 7, cs = CW * T; for (let j = Math.floor((y - 220) / cs); j <= Math.floor((y + 220) / cs); j++) for (let i = Math.floor((x - 220) / cs); i <= Math.floor((x + 220) / cs); i++) { const q = chunk(i, j); if (!q) return '여기에는 지을 수 없어요'; const a = q.col; for (let k = 0; k < a.length; k += 3) { const dx = Math.max(0, Math.abs(a[k] - x) - w), dy = Math.max(0, Math.abs(a[k + 1] - y) - d), rr = a[k + 2] - 3; if (rr > 0 && dx * dx + dy * dy < rr * rr) return '나무나 바위가 걸려요. 조금 옮겨 주세요'; } }
  for (const b of L) { const k = BUILD[b.t]; if (!k || k.h || (c && !D_TENT(b.t))) continue; const dx = Math.max(0, Math.abs(b.x - x) - w), dy = Math.max(0, Math.abs(b.y - y) - d); if (dx * dx + dy * dy < k.c * k.c) return '다른 시설이 걸려요'; }
  return null; }
const D_TENT = t => t.slice(0, 4) === 'tent';
// 시설 짓기 자리 검사 (서버·폰 같은 규칙) → 안 되면 이유
function placeBad(it, x, y, blds) {
  const fl = floorAt(x, y); if (fl !== undefined && !D_TENT(it) && it !== 'garden') { const c = Math.max(BUILD[it].c, 8); if (hitC(x, y, c - 4)) return '벽이나 다른 것이 걸려요'; for (const b of blds || []) { const k = BUILD[b.t]; if (k && !k.h && Math.sqrt((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) < Math.max(c, 14) + Math.max(k.c, 14)) return '다른 시설과 너무 붙어 있어요'; } return null; }
  const B = BUILD[it], r = B.r, m = r / T, X = x / T, Y = y / T, h = height(X, Y);
  if (h < 0.3) return '물가·물속에는 지을 수 없어요';
  let lo = h, hi2 = h; for (const q of Q8) { const k = height(X + q[0] * m, Y + q[1] * m); lo = Math.min(lo, k); hi2 = Math.max(hi2, k); } if (lo < 0.1) return '물가에는 지을 수 없어요'; if (hi2 - lo > 0.75 + m * 0.42) return '땅이 너무 기울었어요. 평평한 곳을 찾아 주세요';
  for (const b of blds || []) { const k = BUILD[b.t]; if (!k) continue; if (k.h) { if (b.t !== 'hroof' && Math.sqrt((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) < (isC(b.t) ? 40 : 34) + BUILD[it].c) return '벽이나 바닥이 걸려요'; continue; } if (Math.sqrt((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) < r + k.r - 6) return '다른 시설과 너무 붙어 있어요'; }
  const cs = CW * T; for (let j = Math.floor((y - r - 170) / cs); j <= Math.floor((y + r + 170) / cs); j++) for (let i = Math.floor((x - r - 170) / cs); i <= Math.floor((x + r + 170) / cs); i++) { const c = chunk(i, j); if (!c) return '여기에는 지을 수 없어요'; const a = c.col; for (let k = 0; k < a.length; k += 3) { const dx = a[k] - x, dy = a[k + 1] - y, q = a[k + 2] + r - 8; if (dx * dx + dy * dy < q * q) return '나무나 바위가 걸려요. 조금 옮겨 주세요'; } }
  return null;
}
function spawnPoint() { return unstick(CM * T, CM * T); }
// 둘레의 탐험지 (지도·나침반)
function landmarksNear(x, y, r) { const o = [], X = x / T, Y = y / T, m = r / T; for (let j = Math.floor((Y - m) / MC); j <= Math.floor((Y + m) / MC); j++) for (let i = Math.floor((X - m) / MC); i <= Math.floor((X + m) / MC); i++) { const L = lmCell(i, j); if (L && Math.hypot(L.x - X, L.y - Y) <= m) o.push(L); } return o; }
const lmById = id => { const [i, j] = String(id).slice(1).split('_').map(Number); return lmCell(i, j); };
// 가 본 구역 목록 ↔ 짧은 글자 (저장·전송용)
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function exPack(set) { const n = Math.ceil(WN * WN / 6), a = new Uint8Array(n); for (const k of set) { const cx = Math.floor(k / 1000), cy = k % 1000; if (cx < 0 || cy < 0 || cx >= WN || cy >= WN) continue; const i = cx * WN + cy; a[Math.floor(i / 6)] |= 1 << (i % 6); } let o = ''; for (let i = 0; i < n;) { let r = 1; if (!a[i]) { while (i + r < n && !a[i + r] && r < 63) r++; if (r > 2) { o += '.' + B64[r]; i += r; continue; } } o += B64[a[i]]; i++; } return o; }
function exUnpack(s) { const set = new Set(); let i = 0; for (let p = 0; p < s.length; p++) { if (s[p] === '.') { i += B64.indexOf(s[++p]); continue; } const v = B64.indexOf(s[p]); for (let b = 0; b < 6; b++) if (v >> b & 1) { const q = i * 6 + b; set.add(Math.floor(q / WN) * 1000 + q % WN); } i++; } return set; }
window.FW = { setBld, floorAt, roofAt, gz, snapH, baseH, houseBad, kitList, HC, OCH, oldChest, busAt, under, exPack, exUnpack, T, CW, CH, WN, OX, OY, WM, CM, G, BIO, BIOKR, PROP, BUILD, LMN, h32, hi, rng, n2, ss, setSeed, chunk, chunkAt, height, hPx, slope, biomeI, biomeP, biomeOf, trail, clearing, cover, tileAt, hit, hitP, hitC, moveSlide, unstick, nearWater, placeBad, spawnPoint, landmarksNear, lmById, lmAt, BLD, SWIM, WADE, BR, get seed() { return SEED; } };
})();
