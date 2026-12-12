// 예정의 숲: 무작위 숲 구역 만들기 (같은 씨앗이면 방장·손님 모두 똑같이 생성 → 지도를 보낼 필요 없음)
(function () {
const T = 40, CW = 16, CH = 22, WN = 48, OX = 24, OY = 24; // 구역 16×22칸, 세계 48×48구역 (아주 넓음)
const G = { GRASS: 0, PATH: 1, MOSS: 2, DEEP: 3, WATER: 4, SAND: 5, SWAMP: 6 };
// 물건: s=그림 배율, fp=[폭,깊이] 막히는 칸 (발 기준 아래쪽 줄부터 위로), g=채집
const PROP = {
  pine: { s: 1, fp: [1, 1], tree: 1 }, pineau: { s: 1, fp: [1, 1], tree: 1 }, oak: { s: 1.05, fp: [1, 1], tree: 1 }, apple: { s: 0.95, fp: [1, 1], tree: 1 }, hive: { s: 0.95, fp: [1, 1], tree: 1 }, dead: { s: 0.9, fp: [1, 1], tree: 1 },
  cliff1: { s: 1.1, fp: [4, 3] }, cliff2: { s: 1.1, fp: [4, 3] }, cliff3: { s: 1.1, fp: [4, 3] }, cliff4: { s: 1.1, fp: [4, 3] },
  boulder: { s: 0.9, fp: [2, 1] }, rocks3: { s: 0.8, fp: [2, 1] }, berryR: { s: 0.75, fp: [2, 1] }, berryB: { s: 0.75, fp: [2, 1] },
  fern: { s: 0.7, fp: null }, stepstone: { s: 0.6, fp: null }, tgrass: { s: 0.9, fp: null }, flowers: { s: 0.9, fp: null }, log: { s: 1, fp: null }, stump: { s: 1, fp: null }, mush: { s: 0.9, fp: null },
  reed: { s: 0.9, fp: null }, lily: { s: 0.8, fp: null, water: 1 }, pebble: { s: 0.9, fp: null }, digspot: { s: 0.9, fp: null },
  // 탐험 거리: 보물상자·고대 석상·버섯 고리·버려진 야영지 (걸어서 지나갈 수 있음)
  wchest: { s: 0.8, fp: null, big: 1 }, shrine: { s: 0.82, fp: null, big: 1 }, mring: { s: 1, fp: null }, ruin: { s: 1.05, fp: null, big: 1 } };
// 지어 놓는 시설
// 차지하는 칸 폭 = 그림 폭에 맞춤 (그림이 칸보다 넓으면 옆 시설과 겹쳐 보임)
const BUILD = { workbench: { s: 1, fp: [4, 1], px: [154, 113] }, campfire: { s: 0.8, fp: [3, 1], px: [144, 110] }, garden: { s: 1.2, fp: [5, 2], px: [148, 110] }, tent1: { s: 1.4, fp: [6, 2], px: [150, 108] }, tent2: { s: 1.4, fp: [6, 2], px: [152, 132] }, tent3: { s: 1.55, fp: [7, 3], px: [172, 145] }, stbox: { s: 0.82, fp: [3, 1], px: [89, 76] } };
const h32 = (...a) => { let h = 2166136261 >>> 0; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } h ^= 124; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let SEED = 1;
const cache = new Map();
function setSeed(s) { SEED = s >>> 0; cache.clear(); }
const inWorld = (cx, cy) => cx >= 0 && cy >= 0 && cx < WN && cy < WN;
// 구역 사이 문(길) 위치: 양쪽 구역이 같은 값을 얻음
const gateE = (cx, cy) => 3 + h32(SEED, 'E', cx, cy) % (CH - 7); // cx와 cx+1 사이 (세로 줄 번호)
const gateS = (cx, cy) => 3 + h32(SEED, 'S', cx, cy) % (CW - 7); // cy와 cy+1 사이 (가로 칸 번호)
// 부드러운 잡음 (칸 단위, 구역 경계에서 이어짐)
function vnoise(x, y, sc, salt) {
  const gx = Math.floor(x / sc), gy = Math.floor(y / sc), fx = x / sc - gx, fy = y / sc - gy;
  const v = (i, j) => (h32(SEED, salt, gx + i, gy + j) % 1000) / 1000;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sy) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sy;
}
function biomeOf(cx, cy) {
  if (Math.abs(cx - OX) + Math.abs(cy - OY) <= 0) return 'meadow';
  const n = vnoise(cx, cy, 3, 'bio'), m = vnoise(cx + 50, cy + 50, 2, 'bio2');
  if (m > 0.76) return 'lake'; if (n < 0.28) return 'meadow'; if (n > 0.7) return 'deep'; if (m < 0.2) return 'swamp'; return 'forest';
}
function gen(cx, cy) {
  const R = rng(h32(SEED, 'c', cx, cy)), N = CW * CH;
  const ty = new Uint8Array(N), bl = new Uint8Array(N), keep = new Uint8Array(N), obj = [];
  const bio = biomeOf(cx, cy), bx = cx * CW, by = cy * CH;
  const id = (x, y) => y * CW + x, ok = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH;
  // 1) 바닥 무늬
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const wx = bx + x, wy = by + y, a = vnoise(wx, wy, 5, 'moss'), b = vnoise(wx, wy, 7, 'deep');
    // 숲 종류는 구역마다 다르지만 바닥은 경계에서 서서히 바뀌게 (구역 경계 직선 방지)
    const nT = vnoise(wx / CW, wy / CH, 3, 'bio'), mT = vnoise((wx / CW) + 50, (wy / CH) + 50, 2, 'bio2');
    const deepW = Math.max(0, Math.min(1, (nT - 0.58) / 0.2)), swW = Math.max(0, Math.min(1, (0.3 - mT) / 0.15)) * (nT > 0.28 && nT <= 0.7 ? 1 : 0.3);
    let t = G.GRASS;
    if (a > 0.66 - deepW * 0.3) t = G.MOSS;
    if (b > 0.8 - deepW * 0.36) t = G.DEEP;
    if (swW > 0 && a > 0.75 - swW * 0.35) t = G.SWAMP;
    ty[id(x, y)] = t;
  }
  // 2) 길: 각 문 → 가운데 모임 지점 (항상 걸어갈 길 보장)
  const hx = 5 + Math.floor(R() * (CW - 10)), hy = 6 + Math.floor(R() * (CH - 12));
  const gates = [];
  if (inWorld(cx + 1, cy)) gates.push([CW - 1, gateE(cx, cy), 'h']);
  if (inWorld(cx - 1, cy)) gates.push([0, gateE(cx - 1, cy), 'h']);
  if (inWorld(cx, cy + 1)) gates.push([gateS(cx, cy), CH - 1, 'v']);
  if (inWorld(cx, cy - 1)) gates.push([gateS(cx, cy - 1), 0, 'v']);
  const mark = (x, y) => { for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (ok(x + dx, y + dy)) { ty[id(x + dx, y + dy)] = G.PATH; keep[id(x + dx, y + dy)] = 1; } };
  for (const [gx, gy] of gates) {
    let x = gx, y = gy; mark(x, y); let guard = 0;
    while ((x !== hx || y !== hy) && guard++ < 200) {
      const dx = hx - x, dy = hy - y;
      if (Math.abs(dx) > Math.abs(dy) ? R() < 0.78 : R() < 0.22) x += Math.sign(dx) || 0; else y += Math.sign(dy) || 0;
      if (x === gx && y === gy) continue; mark(Math.min(x, CW - 2), Math.min(y, CH - 2));
    }
  }
  for (let y = hy - 1; y <= hy + 2; y++) for (let x = hx - 1; x <= hx + 2; x++) if (ok(x, y)) { ty[id(x, y)] = G.PATH; keep[id(x, y)] = 1; }
  // 캠핑 빈터: 나무·바위가 없는 풀밭 (텐트·작업대를 지을 자리)
  const clr = new Uint8Array(N);
  const nClear = bio === 'meadow' ? 2 : 1;
  for (let k = 0, tr = 0; k < nClear && tr < 60; tr++) {
    const cw = 10 + Math.floor(R() * 3), chh = 6 + Math.floor(R() * 2), x0 = 1 + Math.floor(R() * (CW - cw - 1)), y0 = 1 + Math.floor(R() * (CH - chh - 1));
    let bad = 0; for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) if (keep[id(x0 + i, y0 + j)] || clr[id(x0 + i, y0 + j)]) bad++;
    if (bad > cw * 2) continue; // 길이 조금 걸치는 건 괜찮음
    for (let j = 0; j < chh; j++) for (let i = 0; i < cw; i++) clr[id(x0 + i, y0 + j)] = 1; k++;
  }
  const nearKeep = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (ok(x + i, y + j) && keep[id(x + i, y + j)]) return true; return false; };
  // 3) 연못 (낚시터)
  const pondP = bio === 'lake' ? 1 : bio === 'swamp' ? 0.55 : bio === 'meadow' ? 0.35 : 0.28;
  if (R() < pondP) for (let tr = 0; tr < 14; tr++) {
    const rx = 1.6 + R() * (bio === 'lake' ? 3 : 2), ry = 1.4 + R() * (bio === 'lake' ? 2.6 : 1.6);
    const px = 2 + rx + R() * (CW - 4 - 2 * rx), py = 2 + ry + R() * (CH - 4 - 2 * ry);
    const cells = []; let bad = false;
    for (let y = Math.floor(py - ry - 1); y <= Math.ceil(py + ry + 1) && !bad; y++) for (let x = Math.floor(px - rx - 1); x <= Math.ceil(px + rx + 1); x++) {
      const d = ((x + 0.5 - px) / rx) ** 2 + ((y + 0.5 - py) / ry) ** 2;
      const wob = 1 + (vnoise(bx + x, by + y, 2, 'pw') - 0.5) * 0.45;
      if (d < wob) { if (!ok(x, y) || x < 1 || y < 1 || x > CW - 2 || y > CH - 2 || nearKeep(x, y, 1) || clr[id(x, y)]) { bad = true; break; } cells.push([x, y]); }
    }
    if (bad || cells.length < 5) continue;
    for (const [x, y] of cells) { ty[id(x, y)] = G.WATER; bl[id(x, y)] = 1; }
    for (const [x, y] of cells) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (ok(X, Y) && ty[id(X, Y)] !== G.WATER && !keep[id(X, Y)]) ty[id(X, Y)] = G.SAND; }
    if (bio !== 'lake') break;
  }
  // 4) 물건 놓기
  let n = 0;
  const free = (x, y, w, h, gap) => { // (x,y)= 발밑 왼쪽 칸, 위로 h줄
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y - j; if (X < 1 || Y < 1 || X > CW - 2 || Y > CH - 2) return false; const k = id(X, Y); if (bl[k] || ty[k] === G.WATER || keep[k] || clr[k]) return false; }
    if (gap && nearKeep(x + (w >> 1), y, 1)) return false; return true;
  };
  const place = (t, x, y, w, h, extra) => {
    const o = Object.assign({ id: cx + '_' + cy + '_' + (n++), t, x: (bx + x) * T + (w ? w * T / 2 : T / 2), y: (by + y) * T + T - 6 }, extra || {});
    if (w) { o.fp = [bx + x, by + y - h + 1, w, h]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) bl[id(x + i, y - j)] = 1; }
    obj.push(o); return o;
  };
  const pick = ws => { let s = 0; for (const k in ws) s += ws[k]; let r = R() * s; for (const k in ws) { r -= ws[k]; if (r <= 0) return k; } return Object.keys(ws)[0]; };
  // 절벽 덩어리
  const nCliff = bio === 'deep' ? 2 : bio === 'forest' ? (R() < 0.6 ? 1 : 0) : bio === 'meadow' ? (R() < 0.3 ? 1 : 0) : 0;
  for (let c = 0, tr = 0; c < nCliff && tr < 40; tr++) { const x = 1 + Math.floor(R() * (CW - 6)), y = 4 + Math.floor(R() * (CH - 6)); if (!free(x - 1, y + 1, 6, 5, 0) || nearKeep(x + 1, y, 1) || nearKeep(x + 1, y - 2, 1)) continue; place('cliff' + (1 + Math.floor(R() * 4)), x, y, 4, 3); c++; }
  // 나무
  const TW = { forest: { pine: 3, oak: 3, apple: 1.2, pineau: 1.6, hive: 0.45, dead: 0.4 }, deep: { pine: 4, pineau: 2, oak: 2, hive: 0.6, dead: 0.7 }, meadow: { oak: 2, apple: 2.6, pine: 1, pineau: 0.8, hive: 0.6 }, swamp: { dead: 3, pine: 1.2, oak: 1 }, lake: { pine: 2, oak: 2, apple: 1, pineau: 1 } }[bio];
  const nTree = { forest: 18, deep: 26, meadow: 8, swamp: 9, lake: 8 }[bio];
  const trees = [];
  for (let c = 0, tr = 0; c < nTree && tr < 260; tr++) {
    const x = 1 + Math.floor(R() * (CW - 2)), y = 2 + Math.floor(R() * (CH - 3));
    if (!free(x, y, 1, 1, 1)) continue;
    // 앞(아래) 나무의 잎이 뒤 나무 줄기를 덮지 않게: 세로로 4줄 안에서는 좌우 2칸 이상 떨어뜨림
    if (trees.some(([a, b]) => { const dx = Math.abs(a - x), dy = Math.abs(b - y); return (dy >= 1 && dy <= 4 && dx < 3) || (dy === 5 && dx < 2) || Math.hypot(dx * 1.1, dy) < 2.6; })) continue;
    // 절벽 바로 뒤(위)에 서서 줄기가 가려지는 자리 금지
    let hid = false; for (let j = 1; j <= 3 && !hid; j++) for (let i = -1; i <= 1; i++) if (ok(x + i, y + j) && bl[id(x + i, y + j)]) { hid = true; break; }
    if (hid) continue;
    { let cv = false; for (let j = 1; j <= 4 && !cv; j++) for (let i = -2; i <= 2; i++) if (ok(x + i, y - j) && clr[id(x + i, y - j)]) { cv = true; break; } if (cv) continue; } // 빈터 앞(아래)에 서서 빈터를 가리는 나무 금지
    trees.push([x, y]); place(pick(TW), x, y, 1, 1, { fl: R() < 0.5 ? 1 : 0 }); c++;
  }
  // 나무 줄기 앞(아래 1~3줄)에는 바위·덤불을 두지 않음 / 작은 장식은 막힌 물건에 딱 붙지 않게
  const nearTrunk = (x, y, w) => trees.some(([a, b]) => b < y && b >= y - 3 && a >= x - 1 && a <= x + w);
  const hugs = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (ok(x + i, y + j) && bl[id(x + i, y + j)] && !trees.some(([a, b]) => a === x + i && b === y + j)) return true; return trees.some(([a, b]) => a === x && (b === y || b === y - 1)); };
  const scatter = (t, cnt, w, h, need) => { for (let c = 0, tr = 0; c < cnt && tr < 80; tr++) { const x = 1 + Math.floor(R() * (CW - 3)), y = 2 + Math.floor(R() * (CH - 3)); if (need && !need(x, y)) continue;
    if (w ? (!free(x, y, w, h, 1) || nearTrunk(x, y, w)) : (bl[id(x, y)] || ty[id(x, y)] === G.WATER || (t !== 'pebble' && t !== 'tgrass' && keep[id(x, y)]) || (t !== 'tgrass' && t !== 'pebble' && hugs(x, y)) || (clr[id(x, y)] && !['tgrass', 'flowers', 'pebble', 'digspot'].includes(t)))) continue; place(t, x, y, w, h); c++; } };
  scatter('boulder', bio === 'meadow' ? 1 : R() < 0.5 ? 1 : 0, 2, 1);
  scatter('rocks3', R() < 0.6 ? 1 : 0, 2, 1);
  scatter(R() < 0.5 ? 'berryR' : 'berryB', bio === 'meadow' ? 3 : 1 + Math.floor(R() * 2), 2, 1);
  scatter('fern', 1 + Math.floor(R() * 3)); scatter('flowers', bio === 'meadow' ? 5 : 2); scatter('tgrass', 6 + Math.floor(R() * 6)); scatter('mush', bio === 'deep' ? 3 : 1);
  scatter('log', R() < 0.5 ? 1 : 0); scatter('stump', R() < 0.5 ? 1 : 0); scatter('pebble', 2 + Math.floor(R() * 3)); scatter('stepstone', R() < 0.3 ? 1 : 0);
  scatter('reed', 3, 0, 0, (x, y) => ty[id(x, y)] === G.SAND);
  scatter('digspot', 2 + Math.floor(R() * 3));
  for (let k = 0; k < N; k++) if (ty[k] === G.WATER && R() < 0.07) { const x = k % CW, y = (k / CW) | 0; place('lily', x, y); }
  // 탐험 거리 (따로 된 무작위 → 예전 지도의 나무·바위 자리는 그대로)
  { const R2 = rng(h32(SEED, 'ex', cx, cy)), dd = Math.abs(cx - OX) + Math.abs(cy - OY);
    const spot = (w2, h2) => { for (let tr = 0; tr < 40; tr++) { const x = 1 + w2 + Math.floor(R2() * (CW - 2 - w2 * 2)), y = 2 + h2 + Math.floor(R2() * (CH - 3 - h2 * 2)); let bad = false;
      for (let j = -h2; j <= h2 && !bad; j++) for (let i = -w2; i <= w2; i++) { if (!ok(x + i, y + j)) { bad = true; break; } const k = id(x + i, y + j); if (bl[k] || ty[k] === G.WATER || keep[k] || clr[k]) { bad = true; break; } }
      if (!bad && !obj.some(o => o.fp && Math.abs(o.x - (bx + x + 0.5) * T) < T * (w2 + 2) && Math.abs(o.y - (by + y + 1) * T) < T * 2.5)) return [x, y]; } return null; };
    const tierOf = () => dd < 3 ? 1 : dd < 8 ? (R2() < 0.7 ? 2 : 1) : (R2() < 0.55 ? 3 : 2);
    if (dd >= 3 && R2() < 0.07) { const p = spot(2, 1); if (p) { place('ruin', p[0], p[1], 0, 0, { fl: R2() < 0.5 ? 1 : 0 }); const q = [p[0] + (p[0] < CW / 2 ? 3 : -3), p[1] + 1]; if (ok(q[0], q[1]) && !bl[id(q[0], q[1])] && ty[id(q[0], q[1])] !== G.WATER) place('wchest', q[0], q[1], 0, 0, { tier: Math.min(3, tierOf() + 1) }); place('digspot', p[0] - 1, p[1] + 2); } }
    if (dd > 0 && R2() < 0.42) { const p = spot(1, 0); if (p) place('wchest', p[0], p[1], 0, 0, { tier: tierOf() }); }
    if (dd >= 2 && R2() < 0.08) { const p = spot(1, 1); if (p) place('shrine', p[0], p[1]); }
    if (dd >= 1 && bio !== 'lake' && R2() < (bio === 'meadow' ? 0.05 : 0.11)) { const p = spot(1, 1); if (p) place('mring', p[0], p[1]); }
  }
  // 5) 막힌 칸 때문에 못 가는 곳이 생기면 그 물건을 치움 (길은 항상 이어짐)
  for (let pass = 0; pass < 30; pass++) {
    const seen = new Uint8Array(N), q = [id(hx, hy)]; seen[q[0]] = 1;
    while (q.length) { const k = q.pop(), x = k % CW, y = (k / CW) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (!ok(X, Y)) continue; const kk = id(X, Y); if (!seen[kk] && !bl[kk]) { seen[kk] = 1; q.push(kk); } } }
    let lost = -1; for (let k = 0; k < N; k++) if (!bl[k] && !seen[k]) { lost = k; break; }
    if (lost < 0) break;
    // 못 가는 칸 옆에 있는 막는 물건 하나 제거
    const lx = lost % CW, ly = (lost / CW) | 0; let best = -1, bd = 1e9;
    obj.forEach((o, i) => { if (!o.fp) return; const fx = o.fp[0] - bx, fy = o.fp[1] - by; const d = Math.max(0, fx - lx, lx - (fx + o.fp[2] - 1)) + Math.max(0, fy - ly, ly - (fy + o.fp[3] - 1)); if (d < bd) { bd = d; best = i; } });
    if (best < 0) { for (let k = 0; k < N; k++) if (!bl[k] && !seen[k]) bl[k] = 1; break; } // 물에 갇힌 칸은 막음
    const o = obj[best]; for (let j = 0; j < o.fp[3]; j++) for (let i = 0; i < o.fp[2]; i++) bl[id(o.fp[0] - bx + i, o.fp[1] - by + j)] = 0; obj.splice(best, 1);
  }
  obj.sort((a, b) => a.y - b.y);
  return { cx, cy, bio, ty, bl, obj, hx: bx + hx, hy: by + hy };
}
function chunk(cx, cy) {
  if (!inWorld(cx, cy)) return null;
  const k = cx * 1000 + cy; let c = cache.get(k);
  if (!c) { c = gen(cx, cy); cache.set(k, c); if (cache.size > 260) { const first = cache.keys().next().value; cache.delete(first); } }
  return c;
}
const DYN = new Map(); // 지은 시설이 막는 칸: "tx,ty" → 시설 id
function tileAt(tx, ty) { const cx = Math.floor(tx / CW), cy = Math.floor(ty / CH), c = chunk(cx, cy); if (!c) return -1; return c.ty[(ty - cy * CH) * CW + (tx - cx * CW)]; }
function blockedT(tx, ty) { const cx = Math.floor(tx / CW), cy = Math.floor(ty / CH), c = chunk(cx, cy); if (!c) return true; if (c.bl[(ty - cy * CH) * CW + (tx - cx * CW)]) return true; return DYN.has(tx + ',' + ty); }
const blockedP = (x, y) => blockedT(Math.floor(x / T), Math.floor(y / T));
// 발 둘레(가로 20, 세로 10)로 충돌
const RX = 11, RY = 6;
const hit = (x, y) => blockedP(x - RX, y - RY) || blockedP(x + RX, y - RY) || blockedP(x - RX, y + RY) || blockedP(x + RX, y + RY);
function moveSlide(x, y, dx, dy) {
  // 모서리에 걸려 멈추지 않게: 한 축이 막히면 다른 축으로 미끄러지고, 살짝 옆으로 비켜 감
  let nx = x + dx, ny = y + dy;
  if (!hit(nx, ny)) return [nx, ny];
  if (dx && !hit(x + dx, y)) return [x + dx, y];
  if (dy && !hit(x, y + dy)) return [x, y + dy];
  const sp = Math.hypot(dx, dy);
  if (dx && !dy) for (const s of [1, -1]) if (!hit(x + dx, y + s * sp * 0.8)) return [x + dx * 0.3, y + s * sp * 0.8];
  if (dy && !dx) for (const s of [1, -1]) if (!hit(x + s * sp * 0.8, y + dy)) return [x + s * sp * 0.8, y + dy * 0.3];
  // 바위·나무 정면에 막히면 가까운 틈(1칸 안) 쪽으로 저절로 돌아감
  const ax = Math.abs(dx) >= Math.abs(dy);
  for (let k = 4; k <= 44; k += 4) for (const s of [1, -1]) {
    const ox = ax ? 0 : s * k, oy = ax ? s * k : 0;
    if (!hit(x + ox + dx, y + oy + dy)) {
      let clear = true; for (let q = 4; q <= k; q += 4) if (hit(x + (ax ? 0 : s * q), y + (ax ? s * q : 0))) { clear = false; break; }
      if (clear) return ax ? [x, y + s * Math.min(sp, k)] : [x + s * Math.min(sp, k), y];
    }
  }
  return [x, y];
}
// 막힌 곳에 서 있으면 가장 가까운 빈 곳으로
function unstick(x, y) {
  if (!hit(x, y)) return [x, y];
  for (let r = 1; r < 12; r++) for (let a = 0; a < 16; a++) { const nx = x + Math.cos(a / 16 * 6.283) * r * 14, ny = y + Math.sin(a / 16 * 6.283) * r * 14; if (!hit(nx, ny)) return [nx, ny]; }
  return [x, y];
}
// 낚시: 근처 물 칸
function nearWater(x, y, r) { const tx = Math.floor(x / T), ty2 = Math.floor(y / T); r = r || 2; let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (tileAt(tx + i, ty2 + j) === G.WATER) { const px = (tx + i + 0.5) * T, py = (ty2 + j + 0.5) * T, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = [px, py]; } } return best && bd < r * T + 10 ? best : null; }
// 시설 바로 앞(아래쪽)에 나무·절벽이 있으면 시설을 가려서 어색함 → 짓기 금지
// 다른 시설과 1칸 이상 띄우기 + 옆·위 나무 가지가 시설 그림을 덮지 않게
function buildClear(tx0, ty0, w, h) {
  const ty1 = ty0 + h - 1;
  for (let j = ty0 - 2; j <= ty1 + 1; j++) for (let i = tx0 - 1; i <= tx0 + w; i++) if (DYN.has(i + ',' + j)) return false;
  for (let cy = Math.floor((ty0 - 3) / CH); cy <= Math.floor((ty1 + 2) / CH); cy++) for (let cx = Math.floor((tx0 - 3) / CW); cx <= Math.floor((tx0 + w + 3) / CW); cx++) {
    const c = chunk(cx, cy); if (!c) continue;
    for (const o of c.obj) { const P = PROP[o.t]; if (!P.tree && !o.t.startsWith('cliff') && o.t !== 'boulder') continue; const ox = Math.floor(o.x / T), oy = Math.floor(o.y / T);
      if (oy >= ty0 - 1 && oy <= ty1 && ox >= tx0 - 2 && ox <= tx0 + w + 1) return false; }
  }
  return true;
}
// 그림 크기로 겹침 검사: 시설끼리, 시설과 나무·바위·절벽 (앞 나무가 시설을 덮거나 시설이 뒤 나무 줄기를 덮으면 안 됨)
const brect = (it, cx, fy) => { const B = BUILD[it], w = B.px[0] * B.s, h = B.px[1] * B.s; return [cx - w / 2, fy - h, cx + w / 2, fy]; };
const ovl = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];
function placeOK(it, tx0, ty0, w, h, blds) {
  const cx = (tx0 + w / 2) * T, fy = (ty0 + h) * T - 4, R = brect(it, cx, fy);
  for (const b of blds || []) if (BUILD[b.t] && ovl(R, brect(b.t, b.x, b.y), 10)) return false;
  for (let cy = Math.floor((R[1] - 260) / T / CH); cy <= Math.floor((R[3] + 260) / T / CH); cy++) for (let ccx = Math.floor((R[0] - 120) / T / CW); ccx <= Math.floor((R[2] + 120) / T / CW); ccx++) {
    const c = chunk(ccx, cy); if (!c) continue;
    for (const o of c.obj) { const P = PROP[o.t]; if (!P.fp) continue;
      if (P.tree) {
        const canopy = [o.x - 82, o.y - 195, o.x + 82, o.y], trunk = [o.x - 22, o.y - 75, o.x + 22, o.y + 4];
        if (o.y > fy - 6 && ovl(R, canopy, 12)) return false; // 앞 나무가 시설을 덮음
        if (o.y <= fy && ovl(R, trunk, 4)) return false; // 시설이 뒤 나무 줄기를 덮음
      } else { const sp = window.FSPR && window.FSPR[o.t]; const hw = sp ? sp[2] * P.s / 2 : P.fp[0] * T / 2 + 10, hh = sp ? sp[5] * P.s : P.fp[1] * T + 50; if (ovl(R, [o.x - hw, o.y - hh, o.x + hw, o.y], 6)) return false; }
    }
  }
  return true;
}
function covered(tx0, ty1, w) {
  for (let cy = Math.floor((ty1 - 2) / CH); cy <= Math.floor((ty1 + 4) / CH); cy++) for (let cx = Math.floor((tx0 - 3) / CW); cx <= Math.floor((tx0 + w + 3) / CW); cx++) {
    const c = chunk(cx, cy); if (!c) continue;
    for (const o of c.obj) { const P = PROP[o.t]; if (!P.tree && !o.t.startsWith('cliff')) continue; const ox = Math.floor(o.x / T), oy = Math.floor(o.y / T), half = P.tree ? 1 : 2;
      if (oy > ty1 && oy <= ty1 + 3 && ox + half >= tx0 && ox - half < tx0 + w) return true; }
  }
  return false;
}
function spawnPoint() { const c = chunk(OX, OY); return [c.hx * T + T, c.hy * T + T]; }
window.FW = { T, CW, CH, WN, OX, OY, G, PROP, BUILD, h32, rng, setSeed, chunk, tileAt, blockedT, blockedP, hit, moveSlide, unstick, nearWater, spawnPoint, covered, buildClear, placeOK, DYN, biomeOf, get seed() { return SEED; } };
})();
