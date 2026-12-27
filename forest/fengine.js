// 예정의 숲: 방장(서버) 규칙 — 모든 판정은 여기서
(function () {
const W = window.FW, D = window.FD, T = W.T;
const DAY = 20 * 60000, NIGHT0 = 0.64; // 하루 20분(마인크래프트와 같은 흐름: 낮 약 13분·밤 약 7분), 0.64부터 밤 (난이도: 밤이 더 김)
const now = () => Date.now();
const jo = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? a : b); };
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
let G = null, saver = null, conns = new Set(), nid = 1;
const ck = (x, y) => Math.floor(x / T / W.CW) * 1000 + Math.floor(y / T / W.CH);
const isH = b => !!W.BUILD[b.t].h; const syncB = () => { W.setBld(G.B); G.bv = (G.bv || 0) + 1; G.hC = G.B.filter(isH).map(b => [b.sid, b.t, b.x, b.y, b.r ? 1 : 0, b.h, b.op ? 1 : 0, Math.max(1, Math.round(b.hp / W.BUILD[b.t].hp * 20)), b.own]); }; // 지은 시설을 부딪힘 목록에
const fwd = r => [-Math.sin(r), -Math.cos(r)]; // 바라보는 쪽(화면 방향 r)
const front = b => [Math.sin(b.r || 0), Math.cos(b.r || 0)]; // 시설 앞쪽
const num = (v, d) => { v = +v; return isFinite(v) ? v : d; };
function fresh(seed) { return { w: 3, seed, t0: now() - DAY * 0.08, day: 1, players: {}, B: [], dep: {}, sid: 1 }; }
function start(save, sv) {
  saver = sv; G = save && save.seed ? save : fresh((Math.random() * 4e9) >>> 0);
  G.players = G.players || {}; G.B = G.B || []; G.dep = G.dep || {};
  if (save && save.tday != null) G.t0 = now() - save.tday * DAY; // 저장된 시각 이어가기
  const oldI = L => (L || []).map(q => D.OLDI[q[0]] ? [D.OLDI[q[0]], q[1]] : q); for (const b of G.B) { b.stash = oldI(b.stash).reduce((a, q) => { const o = a.find(v => v[0] === q[0]); if (o) o[1] += q[1]; else a.push(q); return a; }, []); } for (const n in G.players) if (G.players[n].inv) G.players[n].inv = oldI(G.players[n].inv); // 없어진 음식은 비슷한 음식으로
  for (const b of G.B) { b.stash = (b.stash || []).filter(q => D.I[q[0]]); b.furn = (b.furn || []).filter(q => D.I[q[0]]); } // 없어진 물건(삽) 치우기
  W.setSeed(G.seed); if (G.w !== 3) migrate(); syncB(); G.day = dayNo(); // 다시 켤 때 '아침이 밝았어요' 잘못 알림 방지
  G.on = {}; G.A = []; G.Z = []; G.drops = []; G.holes = {}; G.trades = {}; G.kingNight = -1; G.ev = []; G.lmT = {}; G.wx = { k: 'clear', i: 0, until: now() + 150000 }; G.bolts = [];
  ST.init(); setInterval(tick, 100); setInterval(saveAll, 15000);
}
// 옛 2D 숲 저장 → 새 3D 숲: 가방·장비·펫·강화는 그대로, 지었던 시설·가구·보관함 물건은 주인 가방으로 돌려줌 (넘치면 처음 장소 보관함에)
function migrate() {
  const back = {}; for (const b of G.B || []) { const l = back[b.own] = back[b.own] || []; if (W.BUILD[b.t]) l.push([b.t, 1]); for (const f of b.furn || []) l.push([f[0], 1]); for (const x of b.stash || []) l.push([x[0], x[1]]); }
  G.B = []; G.dep = {}; const [sx, sy] = W.spawnPoint(); W.setBld([]);
  for (const n in G.players) { const p = G.players[n]; p.x = sx; p.y = sy; p.ex = ''; p.home = null; p.mig = 1; p.inv = p.inv || []; }
  for (const n in back) {
    const p = G.players[n], over = [], cap = p ? D.BASE_SLOTS + (p.eq && p.eq.bag && D.I[p.eq.bag] ? D.I[p.eq.bag].slot : 0) : 0;
    for (const [it, q0] of back[n]) { let q = q0; if (!D.I[it]) continue; const st = D.I[it].st; if (p) { for (const v of p.inv) if (q && v[0] === it && v[1] < st) { const k = Math.min(st - v[1], q); v[1] += k; q -= k; } while (q && p.inv.length < cap) { const k = Math.min(st, q); p.inv.push([it, k]); q -= k; } } if (q) { const o = over.find(v => v[0] === it); if (o) o[1] += q; else over.push([it, q]); } }
    if (over.length) for (let r = 3; r < 40; r++) { let ok = false; for (let a = 0; a < 12 && !ok; a++) { const x = Math.round(sx + Math.cos(a / 12 * 6.283) * r * T), y = Math.round(sy + Math.sin(a / 12 * 6.283) * r * T); if (!W.placeBad('stbox', x, y, G.B)) { G.B.push({ sid: G.sid = (G.sid || 1) + 1, t: 'stbox', x, y, r: 0, own: n, furn: [], stash: over }); ok = true; } } if (ok) break; }
  }
  G.sid = (G.sid || 1) + 1; G.w = 3;
}
const tday = () => ((now() - G.t0) / DAY) % 1, dayNo = () => 1 + Math.floor((now() - G.t0) / DAY);
const isNight = () => tday() >= NIGHT0;
function saveAll() {
  if (!G || !saver) return;
  for (const id in G.on) { const p = G.on[id]; G.players[p.n] = pack(p); }
  saver.save({ w: 3, seed: G.seed, tday: tday() + Math.floor((now() - G.t0) / DAY), players: G.players, B: G.B, dep: G.dep, sid: G.sid, st: G.st });
}
function pack(p) { return { key: p.key || '', g: p.g, x: Math.round(p.x), y: Math.round(p.y), inv: p.inv, eq: p.eq, hp: Math.round(p.hp), en: Math.round(p.en), pet: p.pet ? { sp: p.pet.sp, n: p.pet.n, xp: p.pet.xp } : null, ex: W.exPack(p.ex), lm: [...p.lm], och: [...p.och], qst: p.qst || null, tp: Math.round(p.tp), home: p.home || null, na: p.na || null, inT: p.inT || null, ix: p.inT ? Math.round(p.ix) : 0, iy: p.inT ? Math.round(p.iy) : 0, enc: p.enc || {}, jn: p.jn, cg: p.cg || {}, sl: p.sl || [], sch: p.sch || 0, fl: p.fl || 0, v: { coin: p.v.coin, sub: p.v.sub, tot: p.v.tot, n: p.v.n, seen: p.v.seen, L: p.v.L.slice(0, 12) } }; }
// ── 탐험 일지: 센 것(c) · 이룬 목표(d) · 도감(a 동물, f 물고기) ──
const jnOf = j => ({ c: Object.assign({}, j && j.c), d: (j && j.d || []).slice(), a: (j && j.a || []).slice(), f: (j && j.f || []).slice() });
const jot = (p, k, n) => { if (p && p.jn) p.jn.c[k] = (p.jn.c[k] || 0) + (n || 1); if (p) ST.count(k, n); };
const jadd = (p, k, v) => { if (p && p.jn && !p.jn[k].includes(v)) p.jn[k].push(v); };
const hasSet = (p, k) => { const s = p && p.eq && D.setOf(p.eq); return !!s && s.k === k; };
function jval(p, ev) { const L = [...p.lm]; switch (ev) { case 'och': return p.och.size; case 'wear': return ['hat', 'top', 'pants'].filter(k => p.eq[k]).length; case 'lm': return L.filter(k => k[0] === 'L').length; case 'bio': return L.filter(k => k[0] === 'B').length; case 'lmk': return new Set(L.filter(k => k[0] === 'L').map(k => (W.lmById(k) || {}).k).filter(Boolean)).size; case 'ench': return Math.max(0, ...Object.values(p.enc || {})); case 'set': return D.setOf(p.eq) ? 1 : 0; case 'fishk': return p.jn.f.filter(k => !D.I[k] || !D.I[k].dr).length; case 'ani': return p.jn.a.length; case 'sub': return p.v.sub; default: return p.jn.c[ev] || 0; } }
function journal(p) { // 1초마다: 가까이서 본 동물 적기 · 이룬 목표 보상 · 바뀐 것만 보내기
  if (!p.inT) for (const a of G.A) if (!p.jn.a.includes(a.sp) && Math.hypot(a.x - p.x, a.y - p.y) < 560) { jadd(p, 'a', a.sp); to(p, { t: 'dex', k: 'a', id: a.sp }); }
  const v = {}; for (const g of D.GOALS) if (v[g[3]] == null) v[g[3]] = jval(p, g[3]);
  const ok = D.GOALS.filter(g => !p.jn.d.includes(g[0]) && v[g[3]] >= g[4]); if (ok.length) { const mg = new Map(); let coin = 0; for (const g of ok) { p.jn.d.push(g[0]); coin += g[6]; for (const [k, q] of g[5]) mg.set(k, (mg.get(k) || 0) + q); } for (const [k, q] of mg) add(p, k, q); p.v.coin += coin; to(p, { t: 'goal', L: ok.map(g => g[0]), coin }); to(p, { t: 'got', g: [...mg], src: 'find' }); sendV(p); sendMe(p); }
  const s = JSON.stringify([p.jn.d, p.jn.a, p.jn.f, v]); if (s !== p._jn) { p._jn = s; to(p, { t: 'jn', d: p.jn.d, a: p.jn.a, f: p.jn.f, v }); }
}
// ── 가방 ──
const slots = p => D.BASE_SLOTS + (p.eq.bag ? D.I[p.eq.bag].slot : 0);
const cnt = (p, it) => p.inv.reduce((s, x) => s + (x[0] === it ? x[1] : 0), 0);
const owns = (p, it) => cnt(p, it) > 0 || Object.values(p.eq).includes(it);
function canAdd(p, it, q) { if (D.KEY.includes(it)) return true; const st = D.I[it].st; let room = 0; for (const s of p.inv) if (s[0] === it) room += st - s[1]; room += (slots(p) - p.inv.length) * st; return room >= q; }
function add(p, it, q, nodrop, over) { // over: 이야기 보상은 가방이 꽉 차도 받음
  if (!D.I[it] || q <= 0) return 0; const st = D.I[it].st; let left = q;
  for (const s of p.inv) if (left && s[0] === it && s[1] < st) { const k = Math.min(st - s[1], left); s[1] += k; left -= k; }
  while (left && (p.inv.length < slots(p) || over || D.KEY.includes(it))) { // 이야기 부품은 가방이 꽉 차도 받음
    const k = Math.min(st, left); p.inv.push([it, k]); left -= k; }
  if (left && !nodrop) { G.drops.push({ id: nid++, it, q: left, x: p.x + rnd(-20, 20), y: p.y + rnd(4, 20), t: now(), own: p.n }); msg(p, '가방이 가득 차서 바닥에 떨어졌어요', '#ffb4b4'); }
  p.dirty = 1; return q - left;
}
function take(p, it, q) { if (cnt(p, it) < q) return false; for (let i = p.inv.length - 1; i >= 0 && q; i--) { const s = p.inv[i]; if (s[0] !== it) continue; const k = Math.min(s[1], q); s[1] -= k; q -= k; if (!s[1]) p.inv.splice(i, 1); } p.dirty = 1; return true; }
function give(p, list, src) { const got = []; for (const [it, a, b] of list) { const q = ri(a, b); if (q > 0) { add(p, it, q); got.push([it, q]); } } if (got.length) to(p, { t: 'got', g: got, src }); return got; }
// ── 보내기 ──
const to = (p, o) => { try { p.c.send(o); } catch (e) { } };
const msg = (p, m, c) => to(p, { t: 'msg', m, c });
const all = (o) => { for (const id in G.on) to(G.on[id], o); };
const fxs = []; const fx = (k, x, y, o) => fxs.push(Object.assign({ k, x: Math.round(x), y: Math.round(y) }, o || {}));
// ── 접속 ──
function connect(c) {
  conns.add(c); let p = null;
  c.onmsg = str => { let m; try { m = typeof str === 'string' ? JSON.parse(str) : str; } catch (e) { return; } if (!m || !m.t) return; if (m.t === 'login') { if (p && G.on[p.id] === p) { G.players[p.n] = pack(p); cancelTrade(p); delete G.on[p.id]; } p = login(c, m); return; } if (p && G.on[p.id] === p) try { handle(p, m); } catch (e) { console.error(e); } };
  c.onclose = () => { conns.delete(c); if (p && G.on[p.id] === p) { G.players[p.n] = pack(p); cancelTrade(p); delete G.on[p.id]; all({ t: 'msg', m: `${p.n}님이 숲을 떠났어요`, c: '#cfe' }); } };
}
function login(c, m) {
  const n = String(m.n || '').replace(/\s+/g, ' ').trim().slice(0, 10), key = String(m.key || '').slice(0, 40);
  const fail = r => { to({ c }, { t: 'loginfail', m: r }); return null; };
  if (!n) return fail('이름을 적어 주세요');
  if (/[<>"'`]/.test(n)) return fail('이름에 특수기호(< > " \' `)는 쓸 수 없어요');
  const s = G.players[n];
  // 같은 이름은 처음 만든 기기만 들어올 수 있음 (다른 사람이 내 캐릭터를 가져가지 않게)
  if (s && s.key && key && s.key !== key) return fail(`'${n}'은(는) 이미 다른 사람이 쓰는 이름이에요. 다른 이름을 써 주세요`);
  for (const id in G.on) if (G.on[id].n === n) { const old = G.on[id]; G.players[n] = pack(old); delete G.on[id]; to(old, { t: 'kick', m: '다른 기기(또는 새 창)에서 같은 캐릭터로 들어왔어요' }); }
  const [sx, sy] = W.spawnPoint();
  const p = { key: (s && s.key) || key, id: nid++, n, c, g: s ? s.g : (m.g === 'f' ? 'f' : 'm'), x: s ? s.x : sx + rnd(-30, 30), y: s ? s.y : sy, r: 0, j: 0, a: 'i', hp: s ? s.hp : 100, en: s ? s.en : 100,
    inv: s ? s.inv : [], eq: s ? s.eq : { top: 't_shirt', pants: 'p_jeans' }, ex: s && typeof s.ex === 'string' ? W.exUnpack(s.ex) : new Set(), lm: new Set(s && s.lm || []), och: new Set(s && s.och || []), safe: now() + 15000, qst: s && s.qst || null, tp: s && s.tp != null ? s.tp : 100, cg: s && s.cg || {}, sl: s ? s.sl || [] : [], sch: s && s.sch || 0, fl: s && s.fl || 0, mg: 0, home: s && s.home || null, na: s && s.na || null, enc: (s && s.enc) || {}, jn: jnOf(s && s.jn), v: Object.assign({ coin: 0, sub: 0, tot: 0, n: 0, seen: {}, L: [] }, (s && s.v) || {}), bf: {}, act: null, lastMv: now(), atkT: 0, hitT: 0, dead: 0, inT: null, dirty: 1 };
  if (!s) p.inv.push(['apple', 2], ['bandage', 1]);
  // 땅파기가 없어지면서 삽은 재료로 돌려줌
  { let n = 0; if (p.eq.shovel) { n += +String(p.eq.shovel).slice(6) || 1; delete p.eq.shovel; } p.inv = p.inv.filter(q => { if (/^shovel\d$/.test(q[0])) { n += +q[0].slice(6); return false; } if (q[0] === 'cwater' || q[0] === 'dwater') { q[0] = 'apple'; } return !!D.I[q[0]]; }); if (n) { add(p, 'plank', 3 * n); add(p, 'scrap', 2 * n); add(p, 'nails', 2 * n); setTimeout(() => msg(p, '이제 땅을 파지 않아도 돼요! 삽은 나뭇조각·고철·못으로 돌려드렸어요', '#ffe08a'), 6000); } }
  if (p.hp <= 0) p.hp = 60; if (W.hitP(p.x, p.y)) [p.x, p.y] = W.unstick(p.x, p.y); markEx(p, 1);
  if (s && s.pet) p.pet = mkPet(p, s.pet.sp, s.pet.n, s.pet.xp);
  G.on[p.id] = p; G.players[n] = pack(p);
  to(p, { t: 'welcome', v: window.FV || '', isNew: !s, id: p.id, seed: G.seed, n, g: p.g, t0: G.t0 - now(), DAY, NIGHT0 });
  to(p, { t: 'ex', all: W.exPack(p.ex), lm: [...p.lm] }); { /* 텐트 안에서 끊겼으면 그 텐트 안으로 */ const b = s && s.inT && G.B.find(b => b.sid === s.inT && D.I[b.t].tent); if (b) { const [rw, rh] = ROOM[D.I[b.t].tent]; p.inT = b.sid; p.tnT = now(); p.ix = Math.max(28, Math.min(rw * 72 - 28, s.ix || rw * 36)); p.iy = Math.max(28, Math.min(rh * 72 - 40, s.iy || rh * 72 - 40)); } } to(p, { t: 'pos', x: p.x, y: p.y }); sendMe(p); sendV(p); if (p.inT) sendTent(p, tentOf(p));
  if (s && s.mig) { delete s.mig; setTimeout(() => msg(p, '🌲 숲이 아주 넓은 새 숲으로 바뀌었어요! 지었던 시설과 가구는 가방(또는 근처 보관함)에 돌려드렸어요', '#ffe08a'), 1500); }
  all({ t: 'msg', m: `${n}님이 숲에 들어왔어요`, c: '#cfe' });
  return p;
}
function sendMe(p) {
  p.dirty = 0; const st = p.pet ? petStats(p.pet) : null;
  to(p, { t: 'me', inv: p.inv, eq: p.eq, hp: Math.round(p.hp), hpM: maxHp(p), en: Math.round(p.en), sl: slots(p), def: def(p), atk: atk(p),
    pet: p.pet ? { sp: p.pet.sp, n: p.pet.n, xp: p.pet.xp, st: p.pet.st, hp: Math.round(p.pet.hp), hpM: st.hp, atk: st.atk, down: p.pet.down ? 1 : 0 } : null, tp: Math.round(p.tp), psn: p.psn > now() ? 1 : 0, qst: p.qst || null, rc: p.rcT > now() ? Math.ceil((p.rcT - now()) / 1000) : 0, home: p.home, inT: p.inT, sleep: p.sleep ? 1 : 0, enc: p.enc, bf: bfLeft(p), fl: p.fl || 0 });
}
const encOf = (p, it) => (p.enc && p.enc[it]) || 0;
const bfOn = (p, k) => !!(p.bf && p.bf[k] > now());
const bfLeft = p => { const o = {}, t = now(); for (const k in p.bf || {}) if (p.bf[k] > t) o[k] = Math.ceil((p.bf[k] - t) / 1000); return o; };
const fxs1 = (p, k) => D.fxSum(p.eq, k), lucky = p => bfOn(p, 'luck') || fxs1(p, 'luck') > 0;
const gdef = p => D.EQK.reduce((s, k) => { const d = D.I[p.eq[k]]; return s + (d && d.def ? d.def + encOf(p, p.eq[k]) : 0); }, 0); // 옷 방어력 (+강화)
const def = p => gdef(p) + (bfOn(p, 'def') ? 5 : 0);
const atk = p => Math.round((5 + (p.eq.wpn ? D.I[p.eq.wpn].atk * (1 + 0.12 * encOf(p, p.eq.wpn)) : 0)) * (bfOn(p, 'pow') ? 1.35 : bfOn(p, 'atk') ? 1.2 : 1) * (1 + fxs1(p, 'atk') + (hasSet(p, 'wolf') ? .1 : 0)));
const maxHp = p => 100 + gdef(p) * 4 + fxs1(p, 'hp') + (hasSet(p, 'royal') ? 30 : 0);
const bloodMoon = () => isNight() && dayNo() % 3 === 0; // 사흘째 밤마다 핏빛 달
// ── 펫 ──
function mkPet(p, sp, n, xp) { const pet = { sp, n: n || D.ANI[sp].n, xp: xp || 0, st: 0, x: p.x - 40, y: p.y + 30, r: 0, a: 'i', atkT: 0, tg: null }; pet.st = petStage(pet.xp); pet.hp = petStats(pet).hp; return pet; }
const petStage = xp => { let s = 0; D.PET_ST.forEach((v, i) => { if (xp >= v.xp) s = i; }); return s; };
function petStats(pet) { const a = D.ANI[pet.sp], m = D.PET_ST[pet.st].m; return { hp: Math.round((40 + a.hp * 0.6) * m), atk: Math.round((4 + a.atk * 0.8 + a.hp / 25) * m) }; }
// ── 행동 처리 ──
function handle(p, m) {
  if (p.dead && !['chat'].includes(m.t)) return;
  switch (m.t) {
    case 'mv': return onMove(p, m);
    case 'sr': syncPos(p, m); return ST.onSr(p, m);
    case 'season': return ST.season(p);
    case 'gather': return onGather(p, m);
    case 'cast': return onCast(p, m);
    case 'fishstop': return fishOff(p, m.miss);
    case 'hook': return onHook(p, m);
    case 'atk': return onAttack(p, m);
    case 'use': return onUse(p, m.it);
    case 'equip': return onEquip(p, m.it);
    case 'unequip': { const s = m.s; if (!p.eq[s]) return; if (s === 'bag' && p.inv.length > D.BASE_SLOTS) return msg(p, '가방을 벗으려면 가방 칸을 먼저 비워 주세요', '#ffb4b4'); if (!canAdd(p, p.eq[s], 1)) return msg(p, '가방에 빈 칸이 없어요', '#ffb4b4'); const it = p.eq[s]; delete p.eq[s]; add(p, it, 1); return sendMe(p); }
    case 'drop': { if (D.KEY.includes(m.it)) return msg(p, '이야기에 꼭 필요한 물건이라 버릴 수 없어요', '#ffb4b4'); const q = Math.max(1, Math.min(+m.q || 1, cnt(p, m.it))); if (!take(p, m.it, q)) return; G.drops.push({ id: nid++, it: m.it, q, x: p.x + rnd(-14, 14), y: p.y + 18, t: now() - 4000, own: '', lock: now() + 2500, by: p.n }); return sendMe(p); }
    case 'craft': return onCraft(p, m);
    case 'build': return onBuild(p, m);
    case 'unbuild': return onUnbuild(p, m);
    case 'nfun': return onFun(p, m);
    case 'vsave': case 'vup': case 'vdel': case 'vcall': case 'cam': return onVid(p, m);
    case 'buy': return onBuy(p, m);
    case 'door': case 'fix': case 'drink': return onHouse(p, m);
    case 'enter': return onEnter(p, m);
    case 'exit': return p.inT ? leaveTent(p) : sendMe(p); // 이미 밖인데 폰만 안에 있다고 알면 바로잡아 줌
    case 'ipos': if (!p.inT) { if (now() - (p.tnT || 0) > 1500) { p.tnT = now(); to(p, { t: 'pos', x: p.x, y: p.y }); sendMe(p); } return; } if (p.inT && !p.sleep) { p.ix = +m.x || 0; p.iy = +m.y || 0; p.r = num(m.r, p.r); p.a = m.a === 'w' ? 'w' : 'i'; } return;
    case 'fall': return onFall(p, m);
    case 'stop': if (p.act && p.act.k !== 'fishwait') { p.act = null; p.a = 'i'; } return;
    case 'recall': case 'gof': return onRecall(p, m);
    case 'furn': return onFurn(p, m);
    case 'unfurn': return onUnfurn(p, m);
    case 'mvfurn': return onMvFurn(p, m);
    case 'sleep': return onSleep(p, m);
    case 'tact': return onTact(p, m);
    case 'wake': if (p.sleep) { p.sleep = null; msg(p, '잠에서 깼어요', '#cfe'); sendMe(p); } return;
    case 'stash': return onStash(p, m);
    case 'bopen': { const b = G.B.find(x => x.sid === m.sid && x.t === 'stbox'); if (!b || Math.hypot(b.x - p.x, b.y - p.y) > 190) return msg(p, '보관함 가까이 가세요', '#ffb4b4'); p.boxSid = b.sid; return sendBox(p, b); }
    case 'feed': return onFeed(p, m);
    case 'petname': if (p.pet) { p.pet.n = String(m.n || '').trim().slice(0, 8) || p.pet.n; sendMe(p); msg(p, `펫 이름을 '${p.pet.n}'(이)라고 지었어요`, '#ffd6f0'); } return;
    case 'petfree': if (p.pet) { msg(p, `${jo(p.pet.n, '이', '가')} 숲으로 돌아갔어요`, '#ffd6f0'); fx('leaf', p.pet.x, p.pet.y); p.pet = null; sendMe(p); } return;
    case 'plant': return onPlant(p, m);
    case 'harvest': return onHarvest(p, m);
    case 'chat': { const t = String(m.m || '').slice(0, 60); if (t) all({ t: 'chat', i: p.id, n: p.n, m: t }); return; }
    case 'treq': case 'tno': case 'tacc': case 'toffer': case 'tok': case 'tcancel': return onTrade(p, m);
    case 'ench': return onEnch(p, m);
    case 'dis': return onDis(p, m);
    case 'sort': return onSort(p);
    case 'open': case 'pray': case 'ring': return onSpot(p, m);
    case 'mine': return onMine(p, m);
    case 'npc': return onNpc(p, m);
    case 'home': { const b = G.B.find(b => b.sid === m.sid && (D.I[b.t].tent || b.t === 'sbag' || b.t === 'lean')); if (b) { p.home = b.sid; msg(p, '여기를 우리 집으로 정했어요. 쓰러지면 여기서 깨어나요', '#cfe'); sendMe(p); } return; }
  }
}
function onMove(p, m) {
  if (p.inT) { if (now() - (p.tnT || 0) > 1500) { const b = tentOf(p); p.tnT = now(); b ? sendTent(p, b) : leaveTent(p); } return; } /* 들어가라는 소식을 폰이 못 받았으면 다시 보냄 */ if (p.sleep) { if (Math.hypot(+m.x - p.x, +m.y - p.y) > 26) { p.sleep = null; sendMe(p); } else return; } p.r = num(m.r, p.r);
  const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return;
  const dt = Math.max(0.05, (now() - p.lastMv) / 1000); p.lastMv = now();
  const d = Math.hypot(x - p.x, y - p.y);
  // 위치 되돌림 연쇄 방지: 막힌 곳이거나 순간이동 수준일 때만 되돌림 (지연으로 조금 앞선 위치는 받아줌)
  if ((W.hitP(x, y) && d > 40) || d > 900) { if (now() - (p.corrT || 0) > 400) { p.corrT = now(); to(p, { t: 'pos', x: p.x, y: p.y }); } return; }
  if (d > 16 && p.act && p.act.k !== 'fishwait') { if (p.act.k === 'recall') to(p, { t: 'actno', k: 'recall' }); p.act = null; } // 진짜로 걸어가면 파기 취소 (작은 어긋남은 무시)
  if (p.act && p.act.k === 'fishwait' && Math.hypot(x - p.act.px, y - p.act.py) > 70) fishOff(p); // 던진 자리에서 멀어지면 거둠 (늦게 도착한 위치 소식의 작은 어긋남은 무시)
  p.x = x; p.y = y; p.j = Math.max(0, Math.min(400, num(m.j, 0))); p.sw = m.sw ? 1 : 0; p.a = m.a === 'w' || m.a === 'r' ? m.a : 'i'; markEx(p);
}
// 둘레 구역(약 64m)을 지도에 — 새로 본 곳만 보냄
function markEx(p, quiet) { const cx = Math.floor(p.x / T / W.CW), cy = Math.floor(p.y / T / W.CH), k0 = cx * 1000 + cy; if (p._ex === k0) return; p._ex = k0; const l = []; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (i * i + j * j > 5) continue; const a = cx + i, b = cy + j; if (a < 0 || b < 0 || a >= W.WN || b >= W.WN) continue; const k = a * 1000 + b; if (!p.ex.has(k)) { p.ex.add(k); l.push(k); } } if (l.length && !quiet) to(p, { t: 'ex', l }); }
// 텐트에서 나온 자리: 문 앞부터 좌우로 돌아가며 찾음. 막힌 곳·물·비탈·벽 너머로는 나오지 않고, 텐트를 등지고 바깥을 봄
const outOf = (p, b) => {
  const B = W.BUILD[b.t], a0 = b.r || 0, h0 = W.gz(b.x, b.y); let q = null;
  const good = (a, d) => { const sx = Math.sin(a), cy = Math.cos(a), x = b.x + sx * d, y = b.y + cy * d; if (W.hit(x, y) || (W.floorAt(x, y) === undefined && W.slope(x / T, y / T) > 1.1) || Math.abs(W.gz(x, y) - h0) > 2.2) return null; for (let e = B.c + 13; e < d; e += 8) if (W.hitC(b.x + sx * e, b.y + cy * e, 9)) return null; return [x, y]; };
  for (let k = 0; k <= 16 && !q; k++) for (const d of [B.r + 34, B.r + 14, B.r + 58]) if (q = good(a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3927, d)) break;
  if (!q) { const f = front(b), d = B.r + 34; q = W.unstick(b.x + f[0] * d, b.y + f[1] * d); }
  [p.x, p.y] = q; p.r = Math.atan2(b.x - p.x, b.y - p.y); p.lastMv = now(); };
// 밖으로 내보내기 (자고 있었으면 깨우고, 거래는 닫음)
function leaveTent(p) { const b = tentOf(p); p.inT = null; p.sleep = null; p.act = null; p.a = 'i'; p.tnT = now(); cancelTrade(p); if (b) outOf(p, b); if (p.pet) { p.pet.x = p.x - 40; p.pet.y = p.y + 20; } to(p, { t: 'pos', x: p.x, y: p.y, r: b ? r2(p.r) : undefined }); sendMe(p); }
// 높은 곳에서 떨어짐
function onFall(p, m) { const h = num(m.h, 0); if (h < 4 || p.inT || now() - (p.fallT || 0) < 600) return; p.fallT = now(); const dmg = Math.round(Math.min(90, (h - 3.4) * 9)); p.hp -= dmg; fx('dmg', p.x, p.y, { v: dmg, me: 1, z: 160 }); msg(p, h > 8 ? '💥 높은 곳에서 떨어져 크게 다쳤어요!' : '💥 떨어져서 다쳤어요', '#ffb4b4'); if (p.hp <= 0) die(p); else sendMe(p); }
// 집으로 돌아가기 · 친구에게 가기 (숲이 아주 넓어서)
function onRecall(p, m) {
  if (p.inT || p.act) return; if (p.rcT > now()) return msg(p, `아직 쓸 수 없어요 (${Math.ceil((p.rcT - now()) / 1000)}초 뒤)`, '#ffb4b4');
  if (G.A.some(a => a.agro === p && dist(a, p) < 700) || G.Z.some(z => z.tg === p && dist(z, p) < 700)) return msg(p, '위험한 것이 쫓아오고 있어요! 먼저 따돌리세요', '#ffb4b4');
  if (m.t === 'gof') { const q = G.on[m.id]; if (!q || q === p || q.dead) return msg(p, '그 친구를 찾을 수 없어요', '#ffb4b4'); }
  p.act = { k: 'recall', end: now() + 5000, to: m.t === 'gof' ? m.id : 0 }; p.a = 'g'; to(p, { t: 'act', k: 'recall', dur: 5000 });
}
function finishRecall(p) {
  const a = p.act; p.act = null; p.a = 'i'; let x, y; const q = a.to && G.on[a.to]; if (a.to && !q) return;
  if (q) { const b = q.inT && G.B.find(b => b.sid === q.inT); if (b) { const f = front(b); x = b.x + f[0] * 200; y = b.y + f[1] * 200; } else { x = q.x + 50; y = q.y + 30; } }
  else { const b = p.home && G.B.find(b => b.sid === p.home); if (b) { outOf(p, b); x = p.x; y = p.y; } else [x, y] = W.spawnPoint(); }
  fx('spark', p.x, p.y); [p.x, p.y] = W.unstick(x, y); p.rcT = now() + 180000; tele(p); fx('spark', p.x, p.y); sendMe(p);
}
const tele = p => { p.lastMv = now(); p.j = 0; if (p.pet) { p.pet.x = p.x - 40; p.pet.y = p.y + 20; } markEx(p); to(p, { t: 'pos', x: p.x, y: p.y }); };
// ── 움직임 맞추기 ──
// 파기·채집 요청에 폰 위치를 같이 받아 서버 위치를 먼저 맞춤 (마지막 이동이 늦게 와서 취소되는 일 방지)
function syncPos(p, m) { const x = +m.px, y = +m.py; if (isFinite(x) && isFinite(y) && Math.hypot(x - p.x, y - p.y) < 420 && !W.hitP(x, y)) { p.x = x; p.y = y; p.lastMv = now(); } }
const BIODIG = { deep: { crystal: 2.2, estone: 2, gear: 1.7, bone: 2 }, swamp: { clay: 2.5, salt: 2, jar: 2, worm: 1.5 }, meadow: { potato: 2.2, carrot: 2.2, onion: 2, seed: 1.8, egg: 2 }, birch: { cotton: 2, seed: 1.8, feather: 2 }, autumn: { onion: 2, potato: 1.8, bone: 1.6 }, snow: { crystal: 2.4, flint: 2, bone: 2, salt: 1.8 }, rocky: { scrap: 2.4, nails: 2, crystal: 2.4, flint: 2.2, estone: 2, stone: 1.6 }, haunted: { bone: 2.6, estone: 2.4, gear: 1.8, candle: 2 }, bamboo: { rope: 2, plank: 1.6, clay: 1.6, seed: 1.5 }, forest: { plank: 1.3, feather: 1.8, cotton: 1.3 } };
// 버려진 짐 더미: 숲 종류마다 잘 나오는 것이 다름
function digLoot(p, lv, bonus) {
  const c = W.chunk(Math.floor(p.x / T / W.CW), Math.floor(p.y / T / W.CH)), bm = (c && BIODIG[c.bio]) || {};
  const ws = D.JUNK.filter(x => x[2] <= lv).map(([it, w]) => {
    let k = w * (1 + (lv - 1) * (D.I[it].k === 'mat' ? 0 : 0.35)) * (bonus && D.I[it].k !== 'mat' ? 2.5 : 1) * (bm[it] || (D.I[it].st === 1 ? bm.gear || 1 : 1));
    const c = cnt(p, it), isGear = D.I[it].st === 1;
    if (isGear) k *= owns(p, it) ? 0.05 : 0.6; // 이미 있는 장비는 거의 안 나옴
    else if (c >= 20) k *= 0.12; else if (c >= 10) k *= 0.4; // 쓸모없이 쌓이지 않게
    return [it, k];
  });
  let s = ws.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [it, k] of ws) { r -= k; if (r <= 0) return it; } return 'cloth';
}
const junkLoot = p => { const lv = Math.min(4, 1 + Math.floor((dayNo() + 1) / 2)), n = 3 + (lucky(p) && Math.random() < .6 ? 1 : 0) + (hasSet(p, 'expl') ? 1 : 0), L = []; for (let i = 0; i < n; i++) { const it = digLoot(p, lv); if (L.some(q => q[0] === it)) continue; const st = D.I[it].st === 1; L.push([it, 1, st ? 1 : D.I[it].k === 'mat' ? 3 : 1]); } return L; };
// 보물 지도의 보물 찾기
function treasure(p) { p.qst = null; jot(p, 'tre'); const g = rollW(D.WCH[3], 4, p); g.push(['estone', ri(2, 4)]); g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'wchest' }); fx('spark', p.x, p.y); msg(p, '🗺 보물 지도의 보물을 찾았어요!', '#ffe08a'); if (Math.random() < .5) { for (let i = 0; i < 2; i++) spawnZ('z2', p.x + rnd(-200, 200), p.y + rnd(-200, 200), p); msg(p, '😱 보물을 지키던 망령이 깨어났어요!', '#ff8a8a'); } }
// ── 채집 ──
function findObj(id) { if (id === 'S_bus') return null; if (String(id).startsWith('O_')) { const [x, y] = W.oldChest(+id.slice(2) || 0), c = W.chunkAt(x * T, y * T); return c && c.by[id]; } const [cx, cy] = String(id).split('_').map(Number); const c = W.chunk(cx, cy); return c && c.by[id]; }
function onGather(p, m) {
  syncPos(p, m);
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return; const o = findObj(m.id); if (!o) return; const g = D.GATHER[o.t]; if (!g) return;
  if (Math.hypot(o.x - p.x, o.y - p.y) > 150 + W.PROP[o.t].c * T * o.s) { to(p, { t: 'actno' }); return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); }
  if (G.dep[o.id] > now()) { to(p, { t: 'actno' }); return msg(p, '아직 다시 자라는 중이에요', '#ffb4b4'); }
  const tl = toolFor(p, o), gd = tl ? 1500 : g.slow || 800; p.act = { k: tl || 'gather', end: now() + gd, id: o.id, tl }; p.a = 'g'; to(p, { t: 'act', k: tl || 'gather', dur: gd });
}
const WOODY = o => W.PROP[o.t].tree && o.t !== 'hive' || ['log', 'biglog', 'stump'].includes(o.t), ROCKY = o => ['ore', 'coal', 'boulder', 'crag', 'crys'].includes(o.t);
const axeOf = p => D.AXES.find(k => owns(p, k)), pickOf = p => D.PICKS.find(k => owns(p, k));
const toolFor = (p, o) => WOODY(o) && axeOf(p) ? 'chop' : ROCKY(o) && pickOf(p) ? 'pick' : null;
function finishGather(p) {
  const a = p.act; p.act = null; p.a = 'i'; const o = findObj(a.id); if (!o || G.dep[o.id] > now()) return; const g = D.GATHER[o.t];
  G.dep[o.id] = now() + g.re * 1000 * rnd(1.2, 1.7); // 난이도: 열매가 더 늦게 다시 열림
  if (g.bee && Math.random() < 0.6) { p.en = Math.max(0, p.en - 5); p.hp = Math.max(1, p.hp - 6); fx('bees', o.x, o.y); msg(p, '앗, 벌에 쏘였어요! 기력 -5', '#ffb4b4'); }
  const wood = WOODY(o), rock = ROCKY(o) || o.t === 'rocks3'; let L = g.junk ? junkLoot(p) : g.get;
  if (a.tl === 'chop') { const k = { baxe: 3, axe: 2 }[axeOf(p)] || 1; L = L.some(q => q[0] === 'plank') ? L.map(q => q[0] === 'plank' ? [q[0], q[1] + k, q[2] + k] : q) : L.concat([['plank', k, k + 1]]); } else if (a.tl === 'pick') { const k = pickOf(p) === 'spick' ? 3 : 2; L = L.map(q => q[1] < 0 ? q : [q[0], q[1] * k || 1, q[2] * k]); } // 도끼는 나무, 곡괭이는 돌·광석을 더 얻음
  if (ROCKY(o) && hasSet(p, 'miner')) L = L.map((q, i) => i ? q : [q[0], Math.max(0, q[1]) + 1, q[2] + 1]);
  if (Math.random() < (hasSet(p, 'farm') ? .2 : 0) + fxs1(p, 'gat')) L = L.map((q, i) => i ? q : [q[0], q[1] + 1, q[2] + 1]); jot(p, 'gat');
  give(p, L, 'gather'); fx(rock ? 'dirt' : 'leaf', o.x, o.y); sendMe(p);
}
// ── 낚시 ── (당긴 때는 폰이 '당겨!'를 본 때부터 잰 시간 rt 로 판정 — 인터넷이 느려도 손해가 없음)
const biteW = p => 1900 + (D.I[p.eq.rod] || { lv: 1 }).lv * 150;
function fishOff(p, miss) { const a = p.act; if (!a || a.k !== 'fishwait') return; p.act = null; p.a = 'i'; add(p, 'worm', 1); to(p, miss ? { t: 'fishend', miss: 1 } : { t: 'fishend' }); if (miss) msg(p, '놓쳤어요! 찌가 쑥 들어가면 당기세요 (지렁이는 돌려받았어요)', '#ffb4b4'); sendMe(p); }
function onCast(p, m) {
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act && p.act.k === 'fishwait') { p.act = null; add(p, 'worm', 1); } // 다시 던지면 앞의 것은 거둠
  if (p.act || p.inT) return; if (!p.eq.rod) return msg(p, '낚싯대가 필요해요 (작업대에서 만들기)', '#ffb4b4');
  if (p.sw) return msg(p, '헤엄치면서는 낚시할 수 없어요', '#ffb4b4');
  if (m && isFinite(+m.px)) { syncPos(p, m); p.r = num(m.r, p.r); }
  const w = W.nearWater(p.x, p.y, 7, p.r); if (!w) return msg(p, '물가에서 낚시할 수 있어요', '#ffb4b4');
  if (!take(p, 'worm', 1)) return msg(p, '미끼(지렁이)가 없어요. 통나무·그루터기·버섯 밑에서 나와요', '#ffb4b4');
  const lv = D.I[p.eq.rod].lv; p.en = Math.max(0, p.en - 0.5);
  p.act = { k: 'fishwait', bite: now() + Math.max(900, rnd(2200, 5500) - lv * 350), wx: w[0], wy: w[1], px: p.x, py: p.y }; p.a = 'f';
  to(p, { t: 'act', k: 'fish', wx: w[0], wy: w[1] }); sendMe(p);
}
// 초희귀 장비: 아직 없는 것부터 나옴. 80번 동안 안 나오면 꼭 나옴
function dragonUp(p) {
  const lv = D.I[p.eq.rod].lv; p.fl = (p.fl || 0) + 1;
  if (p.fl < D.DRPITY && Math.random() >= D.DRP[lv - 1] * (hasSet(p, 'dragon') ? 1.5 : 1) * (lucky(p) ? 1.5 : 1)) return null;
  const L = D.DRAGON.filter(k => !owns(p, k) && !p.jn.f.includes(k)), L2 = L.length ? L : D.DRAGON; p.fl = 0; return L2[Math.floor(Math.random() * L2.length)];
}
function onHook(p, m) {
  const a = p.act; if (!a || a.k !== 'fishwait' || !a.bitten) return; // 기다리는 중에 누른 것은 무시
  const rt = m && m.rt != null && isFinite(+m.rt) ? +m.rt : null; if (rt != null ? rt > biteW(p) + 200 : now() > a.bitten + biteW(p) + 1500) return fishOff(p, 1);
  if (!p.eq.rod) return fishOff(p); // 낚싯대를 벗었으면 거둠
  p.act = null; p.a = 'i'; const lv = D.I[p.eq.rod].lv, dr = dragonUp(p);
  if (dr) { add(p, dr, 1, 0, 1); jadd(p, 'f', dr); fx('splash', a.wx, a.wy); to(p, { t: 'fishend', got: dr }); to(p, { t: 'got', g: [[dr, 1]], src: 'dragon' }); for (const id in G.on) if (G.on[id] !== p) msg(G.on[id], `🐉 ${p.n}님이 낚시로 초희귀 장비 ${jo(D.I[dr].n, '을', '를')} 건져 올렸어요!`, '#7ff0e0'); return sendMe(p); }
  const ws = D.FISH.filter(f => f[2] <= lv).map(([it, w]) => [it, w * (['koi', 'ghostfish', 'moonfish', 'sturgeon', 'pike', 'fchest'].includes(it) ? 1 + (lv - 1) * 0.5 : 1) * (cnt(p, it) >= 15 ? 0.3 : 1)]);
  let s = ws.reduce((x, y) => x + y[1], 0), r = Math.random() * s, got = 'minnow'; for (const [it, k] of ws) { r -= k; if (r <= 0) { got = it; break; } }
  if (D.I[got].k === 'fish') { jot(p, 'fish'); if (!p.jn.f.includes(got)) { jadd(p, 'f', got); to(p, { t: 'dex', k: 'f', id: got }); } }
  add(p, got, 1); fx('splash', a.wx, a.wy); to(p, { t: 'fishend', got }); to(p, { t: 'got', g: [[got, 1]], src: 'fish' }); sendMe(p);
}
// ── 쓰기(먹기·열기) ──
function onUse(p, it) {
  const d = D.I[it]; if (!d || cnt(p, it) < 1) return;
  if (d.open) {
    if (it === 'fchest') { take(p, it, 1); const g = []; for (let i = 0; i < 2; i++) { let s = D.CHEST.reduce((a, b) => a + b[1] * (D.I[b[0]].st === 1 && owns(p, b[0]) ? 0.2 : 1), 0), r = Math.random() * s; for (const [k, w] of D.CHEST) { r -= w * (D.I[k].st === 1 && owns(p, k) ? 0.2 : 1); if (r <= 0) { g.push([k, 1]); break; } } } g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'chest' }); return sendMe(p); }
    if (it === 'tmap') { if (p.qst) return msg(p, '이미 찾고 있는 보물이 있어요 (지도의 ✖ 표시)', '#ffe08a'); for (let tr = 0; tr < 60; tr++) { const an = Math.random() * 6.283, rr = rnd(220, 620) * T, x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; if (x < 5000 || y < 5000 || x > W.WM * T - 5000 || y > W.WM * T - 5000 || W.hit(x, y) || W.hPx(x, y) < .8 || W.slope(x / T, y / T) > .5) continue; take(p, it, 1); p.qst = { x: Math.round(x), y: Math.round(y) }; msg(p, `🗺 보물 지도를 펼쳤어요! 지도의 ✖ 자리로 가 보세요 (${Math.round(rr / T)}m)`, '#ffe08a'); return sendMe(p); } return; }
    if (it === 'msgbottle') { take(p, it, 1); const tips = ['"좀비 왕의 왕관 조각으로 요새 텐트를 지을 수 있다…"', '"황금 낚싯대라면 달빛 물고기를 낚을 수 있다…"', '"버려진 짐 더미는 그냥 지나치지 마라…"', '"모닥불 곁에는 약한 좀비가 다가오지 못한다…"', '"펫에게 성장 사료를 주면 빨리 큰다…"']; msg(p, '편지: ' + tips[ri(0, tips.length - 1)], '#ffe08a'); return give(p, [['crystal', 0, 1], ['rope', 1, 2], ['candle', 0, 1], ['tmap', 0, 1]], 'bottle') && sendMe(p); }
  }
  if (d.e == null && d.h == null) return;
  take(p, it, 1); p.en = Math.min(100, p.en + (d.e || 0)); p.hp = Math.min(maxHp(p), p.hp + (d.h || 0));
  if (d.bf) { const [k, sec] = d.bf, B = D.BF[k]; p.bf = p.bf || {}; p.bf[k] = Math.max(p.bf[k] || 0, now()) + sec * 1000; if (p.bf[k] - now() > 600000) p.bf[k] = now() + 600000; msg(p, `${B.ic} ${B.n}! ${Math.round(sec / 60 * 10) / 10}분 동안 ${B.d}`, '#ffe08a'); }
  if (D.I[it].k === 'food') p.tp = Math.min(100, p.tp + (/tea|soup|stew/.test(it) ? 35 : 8)); if (p.psn > now() && (it === 'antidote' || it === 'herb' || it === 'herbtea' || it === 'tonic')) { p.psn = 0; msg(p, '🌿 독이 풀렸어요!', '#b9f08a'); }
  fx('eat', p.x, p.y); sendMe(p);
}
const SLOTOF = k => D.EQK.includes(k) ? k : undefined;
function onEquip(p, it) {
  const d = D.I[it]; if (!d || cnt(p, it) < 1) return; const s = SLOTOF(d.k); if (!s) return;
  if (s === 'bag' && p.eq.bag && D.I[p.eq.bag].slot > d.slot && p.inv.length > D.BASE_SLOTS + d.slot) return msg(p, '더 작은 가방으로 바꾸려면 가방 칸을 비워 주세요', '#ffb4b4');
  take(p, it, 1); const old = p.eq[s]; p.eq[s] = it; if (old) add(p, old, 1); msg(p, `${d.n} 장착!`, '#cfe'); sendMe(p);
}
// ── 제작 ──
const near = (p, t, r) => G.B.some(b => (Array.isArray(t) ? t.includes(b.t) : b.t === t) && Math.hypot(b.x - p.x, b.y - p.y) < r);
function inTentWith(p, f) { if (!p.inT) return false; const b = G.B.find(b => b.sid === p.inT); return b && b.furn.some(x => D.I[x[0]][f]); }
function onCraft(p, m) {
  // 레시피는 번호가 아니라 '결과물+재료'로 찾음 (서버·폰 버전이 달라 번호가 밀려도 엉뚱한 것이 만들어지지 않게)
  let r = null; if (m.out) { r = D.R.find(x => x.out === m.out && JSON.stringify(x.inp) === m.inp) || null; if (!r) return msg(p, '서버가 예전 버전이라 이 레시피를 몰라요. 아이패드 서버 화면을 새로고침해 주세요', '#ffb4b4'); } else r = D.R[m.r | 0];
  if (!r) return; const times = Math.max(1, Math.min(10, m.q | 0));
  if (!r.free && !(r.kiln && near(p, 'furnace', 230)) && !near(p, 'workbench', 230) && !(r.cat === '요리' && (inTentWith(p, 'cook') || near(p, 'campfire', 200)))) return msg(p, r.cat === '요리' ? '모닥불이나 작업대 곁에서 만들 수 있어요' : '작업대 가까이에서 만들 수 있어요', '#ffb4b4');
  if (r.kiln && !near(p, 'furnace', 230)) return msg(p, '화로 곁에서 만들 수 있어요 (은신처 → 화로)', '#ffb4b4');
  if (r.fire && !near(p, 'campfire', 200) && !inTentWith(p, 'cook')) return msg(p, '모닥불 곁에서 만들 수 있어요', '#ffb4b4');
  let made = 0;
  for (let k = 0; k < times; k++) {
    const have = (it, q) => cnt(p, it) >= q || (q === 1 && Object.values(p.eq).includes(it));
    if (!Object.entries(r.inp).every(([it, q]) => have(it, q))) break;
    let freed = null; // 장착 중인 낚싯대·무기를 재료로 쓰면 새 것을 바로 장착
    Object.entries(r.inp).forEach(([it, q]) => { if (cnt(p, it) >= q) take(p, it, q); else { const s = Object.keys(p.eq).find(k => p.eq[k] === it); delete p.eq[s]; freed = s; } });
    const os = SLOTOF(D.I[r.out].k); if (freed && os === freed && !p.eq[os]) p.eq[os] = r.out; else add(p, r.out, r.q); made++;
    if (D.encOk(r.out)) for (const it in r.inp) { const lv = encOf(p, it); if (lv && D.I[it].k === D.I[r.out].k && !owns(p, it)) { p.enc[r.out] = Math.max(encOf(p, r.out), lv); delete p.enc[it]; } } // 재료로 쓴 장비의 강화 단계는 새 장비로 이어짐
  }
  if (!made) return msg(p, '재료가 부족해요', '#ffb4b4');
  if (r.cat === '요리' && D.I[r.out].k === 'food' && r.out !== 'bandage') jot(p, 'cook', made); to(p, { t: 'got', g: [[r.out, r.q * made]], src: 'craft' }); fx('leaf', p.x, p.y); sendMe(p);
}
// ── 시설 짓기 ──
function onBuild(p, m) {
  const it = m.it, d = D.I[it], bd = W.BUILD[it]; if (!d || !bd || cnt(p, it) < 1 || p.inT) return;
  const x = Math.round(num(m.x, 0)), y = Math.round(num(m.y, 0)), r = Math.round(num(m.r, 0) * 1000) / 1000, no = t => msg(p, t, '#ffb4b4');
  if (Math.hypot(x - p.x, y - p.y) > 520) return no('너무 멀어요');
  if (bd.h) return buildH(p, it, x, y, num(m.f, 0) & 3);
  const bad = W.placeBad(it, x, y, G.B); if (bad) return no(bad);
  if (Object.values(G.on).some(q => !q.inT && !q.dead && Math.hypot(q.x - x, q.y - y) < bd.c + 14)) return no('그 자리에 사람이 있어요. 조금 물러나 주세요');
  if (it === 'turret' && G.B.filter(b => b.t === 'turret' && b.own === p.n).length >= 4) return no('자동 석궁대는 한 사람이 4대까지 놓을 수 있어요');
  if (it === 'helipad' || it === 'radio') { if (G.B.some(b => b.t === it)) return no(`${jo(d.n, '은', '는')} 하나면 충분해요`); } if (['spikes', 'turret', 'torch'].includes(it)) jot(p, 'fort'); if (it === 'workbench') jot(p, 'bench'); if (d.tent) jot(p, 'tent');
  take(p, it, 1); const b = { sid: G.sid++, t: it, x, y, r, own: p.n, furn: [], stash: [] }; if (it === 'spikes') b.hp = 300; if (it === 'garden') b.gd = null;
  G.B.push(b); syncB(); for (const e of G.A.concat(G.Z)) if (Math.hypot(e.x - x, e.y - y) < bd.c + 16) [e.x, e.y] = W.unstick(e.x, e.y);
  if (d.tent && !p.home) p.home = b.sid; if (it === 'sbag' || it === 'lean') { p.home = b.sid; msg(p, '🏠 이제 여기가 집이에요. 쓰러지면 여기서 깨어나요', '#b9f08a'); }
  fx('leaf', b.x, b.y); msg(p, `${jo(d.n, '을', '를')} 지었어요!`, '#cfe'); sendMe(p); saveAll();
}
// ── 은신처 ──
function buildH(p, it, x0, y0, f) {
  const [x, y, r] = W.snapH(it, x0, y0), no = t => msg(p, t, '#ffb4b4'); if (G.B.length > 900) return no('시설이 너무 많아요. 안 쓰는 것을 거둬 주세요'); const bad = W.houseBad(it, x, y, r, G.B); if (bad) return no(bad);
  if (!['hfloor', 'hroof'].includes(it)) jot(p, 'fort', it === 'hkit' ? 6 : 1); take(p, it, 1); const mk = (t, X, Y, r2, h) => { G.B.push({ sid: G.sid++, t, x: X, y: Y, r: r2, h, own: p.n, hp: W.BUILD[t].hp, furn: [], stash: [] }); };
  if (it === 'hkit') { const K = W.kitList(x, y, f); let top = -99; for (const k of K) if (k[0] === 'hfloor') top = Math.max(top, W.baseH('hfloor', k[1], k[2], 0, [])); for (const k of K) mk(k[0], k[1], k[2], k[3], Math.round((k[0] === 'hroof' ? top + 2.5 : top) * 100) / 100); }
  else mk(it, x, y, r, W.baseH(it, x, y, r, G.B));
  syncB(); for (const e of G.A.concat(G.Z)) if (Math.hypot(e.x - x, e.y - y) < 130 && W.hitC(e.x, e.y, 9)) [e.x, e.y] = W.unstick(e.x, e.y);
  for (const q of Object.values(G.on)) if (!q.inT && !q.dead && Math.hypot(q.x - x, q.y - y) < 150 && W.hitC(q.x, q.y, 9)) { [q.x, q.y] = W.unstick(q.x, q.y); tele(q); }
  fx('leaf', x, y); fx('build', x, y); if (it === 'hkit') msg(p, '🏠 오두막 완성! 문을 여닫고, 벽·울타리를 더 붙여 넓혀 보세요', '#b9f08a'); hideLv(p, x, y); sendMe(p); saveAll();
}
function dropRoofs() { let n = 0; for (let k = 0; k < 3; k++) { const wall = b => G.B.some(w => W.BUILD[w.t].h === 'e' && w.t[0] === 'h' && Math.abs(w.x - b.x) + Math.abs(w.y - b.y) < 50), RF = G.B.filter(b => b.t === 'hroof'), ok = new Set(RF.filter(wall)); for (let i = 0; i < 6; i++) for (const b of RF) if (!ok.has(b) && RF.some(o => ok.has(o) && Math.abs(o.x - b.x) + Math.abs(o.y - b.y) < 100)) ok.add(b); const bad = RF.filter(b => !ok.has(b)); if (!bad.length) break; G.B = G.B.filter(b => !bad.includes(b)); n += bad.length; } return n; } // 받칠 벽이 없는 지붕은 무너짐
function breakH(b, by) { const i = G.B.indexOf(b); if (i < 0) return; G.B.splice(i, 1); dropRoofs(); syncB(); fx('leaf', b.x, b.y); fx('break', b.x, b.y); for (const q of Object.values(G.on)) if (q.n === b.own || Math.hypot(q.x - b.x, q.y - b.y) < 900) msg(q, `💥 ${jo(D.I[b.t].n, '이', '가')} ${by} 부서졌어요!`, '#ff8a8a'); }
function onHouse(p, m) { const b = G.B.find(b => b.sid === m.sid); if (!b) return; const B = W.BUILD[b.t], d = Math.hypot(b.x - p.x, b.y - p.y);
  if (m.t === 'door') { if (!B.gap || d > 190) return; if (b.op && Object.values(G.on).concat(G.A, G.Z).some(q => !q.inT && Math.abs(q.x - b.x) < 30 && Math.abs(q.y - b.y) < 30)) return msg(p, '문 사이에 누가 있어요', '#ffb4b4'); b.op = b.op ? 0 : 1; syncB(); fx('door', b.x, b.y); return; }
  if (m.t === 'fix') { if (d > 260) return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); const mx = B.hp || 300; if (b.hp >= mx) return msg(p, '멀쩡해요', '#cfe'); const k = b.t === 'hstone' ? 'brick' : 'plank'; if (!take(p, k, 1)) return msg(p, `${D.I[k].n} 1개가 필요해요`, '#ffb4b4'); b.hp = Math.min(mx, b.hp + mx * .5); syncB(); fx('build', b.x, b.y); msg(p, `${jo(D.I[b.t].n, '을', '를')} 고쳤어요`, '#cfe'); return sendMe(p); }
  if (m.t === 'drink') { if (b.t !== 'barrel' || d > 170) return; const t = now(); p.drk = p.drk || {}; if (p.drk[b.sid] > t) return msg(p, `물이 다시 차는 중이에요 (${Math.ceil((p.drk[b.sid] - t) / 1000)}초)`, '#ffe08a'); p.drk[b.sid] = t + 90000; p.en = Math.min(100, p.en + 15); p.hp = Math.min(maxHp(p), p.hp + 10); fx('heart', p.x, p.y); msg(p, '💧 시원한 빗물! 기력 +15 · 체력 +10', '#bfe6ff'); return sendMe(p); } }
// 은신처 등급: 둘레 12m 안의 조각과 시설을 세어 1~5등급
const HLN = ['', '비바람 피할 곳', '아늑한 오두막', '든든한 은신처', '숲속 요새', '전설의 은신처']; function hideScore(x, y) { let s = 0; const c = {}; for (const b of G.B) if (Math.abs(b.x - x) < 480 && Math.abs(b.y - y) < 480) { c[b.t] = (c[b.t] || 0) + 1; if (isH(b)) s += b.t === 'hstone' ? 2 : 1; } for (const k of ['campfire', 'workbench', 'stbox', 'furnace', 'barrel', 'garden', 'sbag', 'lean', 'turret', 'spikes', 'torch', 'tent1', 'tent2', 'tent3']) if (c[k]) s += 5; if (!c.hroof || !c.hfloor) return 0; return s >= 130 ? 5 : s >= 85 ? 4 : s >= 50 ? 3 : s >= 26 ? 2 : s >= 12 ? 1 : 0; }
function hideLv(p, x, y) { const l = hideScore(x, y); if (l > (p.hlv || 0)) { p.hlv = l; to(p, { t: 'find', n: `${HLN[l]} (은신처 ${l}등급)`, k: 'hide', c: 0 }); give(p, [['estone', l, l]].concat(l >= 3 ? [['estone2', 1, l - 2]] : []), 'find'); } }
// 1초마다: 가시 덫·자동 석궁대
function defend(t) { const E = G.Z.filter(z => !z.burn).concat(G.A.filter(a => a.agro)); if (!E.length) return; let ch = 0; for (const b of G.B.slice()) { if (b.t === 'spikes') { for (const e of E) if (Math.hypot(e.x - b.x, e.y - b.y) < 62 && !e.dead) { hurt(e, 14, { x: b.x, y: b.y }); b.hp -= 5; if (b.hp <= 0) { G.B.splice(G.B.indexOf(b), 1); ch = 1; fx('leaf', b.x, b.y); break; } } }
    else if (b.t === 'turret' && t > (b.sh || 0)) { let best = null, bd = 620; for (const e of E) { const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < bd && !e.dead) { bd = d; best = e; } } if (best) { b.sh = t + 1700; b.r = Math.round(Math.atan2(best.x - b.x, best.y - b.y) * 100) / 100; fx('swing', b.x, b.y, { r: 1, by: 'tur', tx: Math.round(best.x), ty: Math.round(best.y), hit: 1 }); const e = best; setTimeout(() => { if (!e.dead && e.hp > 0) hurt(e, 20, { x: b.x, y: b.y }); }, 200 + bd / 1.7); } } } if (ch) syncB(); }
function onUnbuild(p, m) {
  const b = G.B.find(b => b.sid === m.sid); if (!b) return; if (isH(b)) { if (b.own !== p.n) return msg(p, '지은 사람만 거둘 수 있어요', '#ffb4b4'); if (Math.hypot(b.x - p.x, b.y - p.y) > 300) return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); if (!canAdd(p, b.t, 1)) return msg(p, '가방 칸이 부족해요', '#ffb4b4'); G.B.splice(G.B.indexOf(b), 1); add(p, b.t, 1); const n = G.B.filter(x => x.t === 'hroof').length; const k = dropRoofs(); if (k && canAdd(p, 'hroof', k)) add(p, 'hroof', k); syncB(); if (k) msg(p, `받칠 벽이 없어진 지붕 ${k}개도 거뒀어요`, '#ffe08a'); return sendMe(p); } if (b.own !== p.n) return msg(p, b.t === 'beacon' ? '봉화는 꺼뜨리면 안 돼요' : '지은 사람만 거둘 수 있어요', '#ffb4b4');
  if (Math.hypot(b.x - p.x, b.y - p.y) > W.BUILD[b.t].r + 150) return msg(p, '조금 더 가까이 가세요', '#ffb4b4');
  if (Object.values(G.on).some(q => q.inT === b.sid)) return msg(p, '안에 사람이 있어요', '#ffb4b4');
  if (b.t === 'stbox' && b.stash.length) return msg(p, '보관함을 먼저 비워 주세요', '#ffb4b4');
  const back = [[b.t, 1]].concat(b.furn.map(f => [f[0], 1])).concat(b.stash);
  if (!back.every(([it, q]) => canAdd(p, it, q))) { if (!canAdd(p, b.t, 1)) return msg(p, '가방 칸이 부족해요', '#ffb4b4'); }
  G.B.splice(G.B.indexOf(b), 1); syncB(); back.forEach(([it, q]) => add(p, it, q));
  for (const id in G.on) if (G.on[id].home === b.sid) G.on[id].home = null;
  msg(p, `${jo(D.I[b.t].n, '을', '를')} 거뒀어요`, '#cfe'); sendMe(p); saveAll();
}
// ── 텐트 안 ──
const ROOM = D.ROOM;
function onEnter(p, m) {
  const b = G.B.find(b => b.sid === m.sid); if (!b || !D.I[b.t].tent) return; if (p.inT) return p.inT === b.sid ? sendTent(p, b) : 0; // 두 번 눌러도 방 안 자리가 튀지 않게
  if (Math.hypot(b.x - p.x, b.y - p.y) > W.BUILD[b.t].r + 130) return msg(p, '텐트 입구(앞쪽)로 조금 더 가까이 가세요', '#ffb4b4');
  p.act = null; p.sleep = null; cancelTrade(p); p.tnT = now(); p.inT = b.sid; p.sw = 0; p._s = {}; const [rw, rh] = ROOM[D.I[b.t].tent]; p.ix = rw / 2 * 72; p.iy = rh * 72 - 40; p.r = 0;
  sendTent(p, b); sendMe(p);
}
function sendTent(p, b) { const [rw, rh] = ROOM[D.I[b.t].tent]; to(p, { t: 'tent', sid: b.sid, tt: b.t, own: b.own, rw, rh, furn: b.furn, stash: b.stash, x: p.ix, y: p.iy }); }
function tentOf(p) { return p.inT && G.B.find(b => b.sid === p.inT); }
const furnOk = (b, it, x, y, r, skip) => D.furnOk(b.furn, D.I[b.t].tent, it, x, y, r, skip);
function onFurn(p, m) {
  const b = tentOf(p); if (!b) return msg(p, '가구는 텐트 안에서 놓을 수 있어요', '#ffb4b4'); const d = D.I[m.it]; if (!d || d.k !== 'furn' || cnt(p, m.it) < 1) return;
  const x = Math.round(+m.x), y = Math.round(+m.y); if (!isFinite(x) || !isFinite(y)) return;
  if (b.furn.length >= 40) return msg(p, '가구를 더 놓을 수 없어요', '#ffb4b4');
  const r = (m.r | 0) & 3; if (!furnOk(b, m.it, x, y, r, -1)) return msg(p, '거기는 다른 가구나 벽·문에 걸려요', '#ffb4b4');
  take(p, m.it, 1); b.furn.push([m.it, x, y, r]); for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b); sendMe(p);
}
function onMvFurn(p, m) {
  const b = tentOf(p); if (!b) return; const i = m.i | 0, f = b.furn[i]; if (!f) return;
  const x = Math.round(+m.x), y = Math.round(+m.y), r = m.r == null ? (f[3] | 0) : (m.r | 0) & 3; if (!isFinite(x) || !isFinite(y)) return; if (!furnOk(b, f[0], x, y, r, i)) return msg(p, '거기는 다른 가구나 벽·문에 걸려요', '#ffb4b4');
  f[1] = x; f[2] = y; f[3] = r; for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b);
}
// ── 잠자기: 밤에 침대에서 자면 아침 (모두 자면) ──
function onSleep(p, m) {
  if (!p.inT) { const b = G.B.find(b => (b.t === 'lean' || b.t === 'sbag') && Math.hypot(b.x - p.x, b.y - p.y) < 190); if (!b) return; if (tday() < .6) return msg(p, '아직 졸리지 않아요. 저녁(오후 5시쯤)부터 잘 수 있어요', '#ffe08a'); if (G.Z.some(z => !z.burn && dist(z, p) < 900) || G.A.some(a => a.agro === p)) return msg(p, '가까이에 위험한 것이 있어요! 지금은 잘 수 없어요', '#ffb4b4');
    p.act = null; p.x = b.x + front(b)[0] * 8; p.y = b.y + front(b)[1] * 8; tele(p); jot(p, 'sleep'); p.sleep = { x: p.x, y: p.y, out: 1 }; msg(p, '몸을 웅크리고 눈을 감았어요… Zzz', '#cfe'); return sendMe(p); }
  const b = tentOf(p); if (!b) return; const f = b.furn.find(f => D.I[f[0]].rest && Math.hypot(f[1] - p.ix, f[2] - p.iy) < 190); if (!f) return msg(p, '침대 가까이에서 잘 수 있어요', '#ffb4b4');
  const td = tday(); if (td < 0.6) return msg(p, '아직 졸리지 않아요. 저녁(오후 5시쯤)부터 잘 수 있어요', '#ffe08a');
  jot(p, 'sleep'); p.sleep = { x: f[1], y: f[2] }; p.ix = f[1]; p.iy = f[2]; msg(p, '잠자리에 들었어요… Zzz', '#cfe'); sendMe(p);
}
function onTact(p, m) {
  const b = tentOf(p); if (!b) return; const i = m.i | 0, f = b.furn[i]; if (!f || Math.hypot(f[1] - p.ix, f[2] - p.iy) > 200) return; const t = now(); f[4] = f[4] || 0;
  const cz = D.cozy(b.furn).lv;
  if (m.flip) { const nr = ((f[3] | 0) + 1) & 3; if (!furnOk(b, f[0], f[1], f[2], nr, i)) return msg(p, '돌리면 벽이나 다른 가구에 걸려요', '#ffb4b4'); f[3] = nr; for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b); return; }
  switch (f[0]) {
    case 'bed': return onSleep(p, m);
    case 'chair': p.en = Math.min(100, p.en + 3 + cz); p.hp = Math.min(maxHp(p), p.hp + 2 + cz); fx('heart', p.ix, p.iy - 90); msg(p, '의자에 앉아 잠깐 쉬었어요', '#cfe'); return sendMe(p);
    case 'bookshelf': if (t < (p.readT || 0)) return msg(p, `조금 이따 또 읽어요 (${Math.ceil((p.readT - t) / 1000)}초)`, '#ffe08a'); p.readT = t + 120000; p.bf = p.bf || {}; p.bf.calm = t + 300000; { const tips = ['밤에는 기력이 덜 줄어요… 책 덕분에 5분 동안 배고픔이 천천히 와요', '버려진 짐 더미를 뒤지면 천·밧줄·못이 나와요', '달빛 물고기는 황금 낚싯대로만 낚인대요', '좀비 왕의 왕관 조각으로 요새 텐트와 전설 장비를 만들어요', '펫 바구니에서 쉬게 하면 펫이 쑥쑥 자라요', '아늑한 텐트일수록 더 빨리 회복돼요']; msg(p, '📖 ' + tips[ri(0, tips.length - 1)], '#ffe08a'); } return;
    case 'fernpot': if (t < f[4]) return msg(p, `아직 자라는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 300000; give(p, [['herb', 1, 2]], 'gather'); fx('leaf', f[1], f[2] - 50); return sendMe(p);
    case 'shelf': if (t < f[4]) return msg(p, `꿀단지를 채우는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 600000; give(p, [['honey', 1, 2]], 'gather'); return sendMe(p);
    case 'petbed': if (!p.pet) return msg(p, '펫이 없어요', '#ffb4b4'); if (t < f[4]) return msg(p, `${jo(p.pet.n, '이', '가')} 아직 쉬는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 120000; p.pet.down = 0; p.pet.xp += 6 + cz * 2; p.pet.st = petStage(p.pet.xp); p.pet.hp = petStats(p.pet).hp; fx('heart', f[1], f[2] - 50); msg(p, `${jo(p.pet.n, '이', '가')} 바구니에서 푹 쉬었어요 (성장 +${6 + cz * 2})`, '#ffd6f0'); return sendMe(p);
  }
}
function sleepCheck() {
  const ps = Object.values(G.on).filter(p => !p.dead); if (!ps.length) return;
  for (const p of ps) if (p.inT && !tentOf(p)) leaveTent(p);
  for (const p of ps) if (p.sleep && ((!p.inT && !p.sleep.out) || p.dead)) p.sleep = null;
  if (tday() < 0.6 || !ps.every(p => p.sleep)) return;
  const di = Math.floor((now() - G.t0) / DAY); G.t0 = now() - (di + 1) * DAY - DAY * 0.01;
  G.day = dayNo(); G.Z.forEach(z => { z.burn = now(); });
  for (const p of ps) { const tb = tentOf(p); if (tb && D.cozy(tb.furn).lv >= 3) { p.bf = p.bf || {}; p.bf.pow = now() + 180000; msg(p, '아늑한 텐트에서 자서 상쾌해요! 🔥 3분 동안 공격력 +35%', '#ffe08a'); } const out = p.sleep && p.sleep.out; p.sleep = null; p.en = Math.min(100, p.en + (out ? 30 : 50)); p.hp = out ? Math.min(maxHp(p), p.hp + 60) : maxHp(p); if (p.pet) p.pet.hp = petStats(p.pet).hp; to(p, { t: 'morning', day: G.day }); sendMe(p); }
  all({ t: 'msg', m: `눈을 떴어요. 조난 ${G.day}일째 아침이에요`, c: '#ffe08a' }); saveAll();
}
function onUnfurn(p, m) {
  const b = tentOf(p); if (!b) return; const f = b.furn[m.i | 0]; if (!f) return;
  if ((D.I[f[0]].store || f[0] === 'dresser') && b.stash.length) return msg(p, '보관함(상자·서랍장)을 비워야 거둘 수 있어요', '#ffb4b4');
  if (!canAdd(p, f[0], 1)) return msg(p, '가방 칸이 부족해요', '#ffb4b4');
  b.furn.splice(m.i | 0, 1); add(p, f[0], 1); for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b); sendMe(p);
}
// 밖의 보관함: 근처에서 열기 → 누구나 넣고 꺼냄
function sendBox(p, b) { to(p, { t: 'box', sid: b.sid, own: b.own, stash: b.stash, cap: D.I[b.t].box }); }
function onStash(p, m) {
  let b, cap;
  if (m.sid) { b = G.B.find(x => x.sid === m.sid && x.t === 'stbox'); if (!b || p.inT || Math.hypot(b.x - p.x, b.y - p.y) > 190) return msg(p, '보관함 가까이 가세요', '#ffb4b4'); cap = D.I.stbox.box; }
  else { b = tentOf(p); if (!b || !b.furn.some(f => D.I[f[0]].store || f[0] === 'dresser')) return; cap = b.furn.reduce((a, f) => a + (D.I[f[0]].store ? 30 : f[0] === 'dresser' ? 20 : 0), 0); }
  const it = m.it; if (!D.I[it]) return;
  if (m.put) { const q = Math.min(+m.q || 1, cnt(p, it)); if (q < 1) return; const s = b.stash.find(s => s[0] === it); if (!s && b.stash.length >= cap) return msg(p, '보관 상자가 가득 찼어요', '#ffb4b4'); take(p, it, q); if (s) s[1] += q; else b.stash.push([it, q]); }
  else { const s = b.stash.find(s => s[0] === it); if (!s) return; const q = Math.min(+m.q || 1, s[1]); const got = add(p, it, q, 1); s[1] -= got; if (!s[1]) b.stash.splice(b.stash.indexOf(s), 1); if (got < q) msg(p, '가방이 가득 찼어요', '#ffb4b4'); }
  if (m.sid) { for (const id in G.on) if (G.on[id].boxSid === b.sid) sendBox(G.on[id], b); } else for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b);
  sendMe(p);
}
// ── 텃밭 ──
const GROW = 4 * 60000;
function onPlant(p, m) {
  const b = G.B.find(b => b.sid === m.sid && b.t === 'garden'); if (!b || Math.hypot(b.x - p.x, b.y - p.y) > 190) return;
  if (b.gd) return msg(p, '이미 무언가 자라고 있어요', '#ffb4b4'); if (!take(p, 'seed', 1)) return msg(p, '씨앗 주머니가 필요해요 (고사리·덤불에서 나와요)', '#ffb4b4');
  b.gd = now(); msg(p, '씨앗을 심었어요. 4분 뒤에 거둘 수 있어요', '#cfe'); sendMe(p);
}
function onHarvest(p, m) {
  const b = G.B.find(b => b.sid === m.sid && b.t === 'garden'); if (!b || !b.gd || Math.hypot(b.x - p.x, b.y - p.y) > 190) return;
  if (now() - b.gd < GROW) return msg(p, '아직 덜 자랐어요', '#ffb4b4');
  const veg = ['carrot', 'potato', 'pumpkin', 'wheat', 'onion']; const g = [];
  for (let i = 0; i < 3; i++) g.push([veg[ri(0, veg.length - 1)], 1, 2]); if (Math.random() < 0.35) g.push(['egg', 1, 1]); if (Math.random() < 0.5) g.push(['cotton', 1, 2]);
  b.gd = null; give(p, g, 'garden'); fx('leaf', b.x, b.y); sendMe(p);
}
// ── 동물 먹이·길들이기 ──
function onFeed(p, m) {
  const it = m.it, d = D.I[it]; if (!d || d.k !== 'pfood' || cnt(p, it) < 1) return;
  if (m.aid === 'pet') {
    if (!p.pet) return; take(p, it, 1); const st0 = p.pet.st; p.pet.xp += d.xp; if (it === 'pf_gold' && p.pet.st < 3) p.pet.xp = Math.max(p.pet.xp, D.PET_ST[p.pet.st + 1].xp);
    p.pet.st = petStage(p.pet.xp); p.pet.hp = petStats(p.pet).hp; fx('heart', p.pet.x, p.pet.y);
    if (p.pet.st > st0) msg(p, `${jo(p.pet.n, '이', '가')} '${D.PET_ST[p.pet.st].n}' 단계로 자랐어요! 더 강해졌어요`, '#ffd6f0'); else msg(p, `${jo(p.pet.n, '이', '가')} 맛있게 먹었어요 (성장 +${d.xp})`, '#ffd6f0');
    return sendMe(p);
  }
  const a = G.A.find(a => a.id === m.aid); if (!a || Math.hypot(a.x - p.x, a.y - p.y) > 190) return msg(p, '동물 가까이에서 주세요', '#ffb4b4');
  if (D.ANI[a.sp].nopet) return msg(p, '이 동물은 길들일 수 없어요', '#ffb4b4');
  take(p, it, 1);
  if (Math.random() < 0.5) {
    if (p.pet) { msg(p, `${jo(p.pet.n, '이', '가')} 떠났어요…`, '#ffd6f0'); fx('leaf', p.pet.x, p.pet.y); }
    G.A.splice(G.A.indexOf(a), 1); p.pet = mkPet(p, a.sp); p.pet.x = a.x; p.pet.y = a.y; jot(p, 'tame'); fx('heart', a.x, a.y);
    msg(p, `${jo(D.ANI[a.sp].n, '이', '가')} 친구가 되었어요! 펫 창에서 이름을 지어 주세요`, '#ffd6f0'); to(p, { t: 'tamed', sp: a.sp });
  } else { a.agro = null; a.flee = now() + 4500; a.fx = p.x; a.fy = p.y; a.calm = now() + 25000; msg(p, '먹이만 먹고 도망갔어요 (확률 50%)', '#ffb4b4'); }
  sendMe(p);
}
// ── 공격 ──
const eyeH = p => W.hPx(p.x, p.y) + 1.6 + (p.j || 0) / T;
function onAttack(p, m) { const pit = m ? Math.max(-1.5, Math.min(1.5, num(m.p, -9))) : -9, ez = eyeH(p);
  if (now() - p.atkT < (((D.I[p.eq.wpn] || {}).cd || 470) - 20) || p.inT) return; if (m) { p.r = num(m.r, p.r); if (isFinite(+m.px)) syncPos(p, m); } p.atkT = now(); p.en = Math.max(0, p.en - 0.15); p.aT = now(); p.a = 'a'; if (p.act && p.act.k !== 'fishwait') p.act = null;
  const wp = p.eq.wpn ? D.I[p.eq.wpn] : null, range = (wp && wp.rng) || 105, ranged = range > 400, dv = fwd(p.r);
  // 바라보는 쪽의 적: 근접은 앞쪽 넓게, 석궁은 겨눈 줄에 가까운 적
  let best = null, bs = 1e9;
  for (const e of G.Z.concat(G.A)) {
    if (e.dead || e.burn) continue; const dx = e.x - p.x, dy = e.y - p.y, dd = Math.hypot(dx, dy) || 1, rad = e.z ? (e.z === 'zk' ? 34 : 20) : e.sp === 'bear' ? 34 : 18; if (dd - rad > range) continue;
    if (pit > -2) { const hh = (e.z ? D.ZOM[e.z].h : D.ANI[e.sp].h), g0 = W.hPx(e.x, e.y), dm = dd / T, lo = Math.atan2(g0 - ez, dm), hi = Math.atan2(g0 + hh - ez, dm), ov = pit < lo ? lo - pit : pit > hi ? pit - hi : 0; if (ov > (ranged ? .05 + .35 / dm : .55)) continue; } // 바라보는 높이도 맞아야 함 (하늘 보고 때리면 헛방)
    const al = dx * dv[0] + dy * dv[1], off = Math.abs(dx * dv[1] - dy * dv[0]); let sc;
    if (ranged) { if (al < 0 || off > rad + 16 + al * 0.05) continue; sc = off * 5 + al * .3; } else { if (al / dd < (dd < 60 ? 0 : 0.42)) continue; sc = dd - al * .4 - (e.z ? 20 : 0); }
    if (m && m.tg === e.id) sc -= 60; if (sc < bs) { bs = sc; best = e; }
  }
  const ex = best ? best.x : p.x + dv[0] * Math.min(range, 1200), ey = best ? best.y : p.y + dv[1] * Math.min(range, 1200);
  fx('swing', p.x, p.y, { r: ranged ? 1 : 0, by: p.id, tx: Math.round(ex), ty: Math.round(ey), hit: best ? 1 : 0 });
  if (!best) return;
  const dmg = atk(p) + ri(0, 2);
  if (ranged) { const e = best, dl = Math.min(900, Math.hypot(e.x - p.x, e.y - p.y) / 1.7); setTimeout(() => { if (!e.dead && e.hp > 0 && G.on[p.id] === p) { hurt(e, dmg, p); wpnFx(e, dmg, p, wp); } }, dl); } // 화살이 날아가는 시간
  else { hurt(best, dmg, p); wpnFx(best, dmg, p, wp); }
  if (p.pet && !p.pet.down) p.pet.tg = best;
}
// 무기의 힘: 불·독은 1초마다 아프고, 서리는 느려지고, 기절은 멈추고, 흡혈은 체력을 되찾고, 번개는 둘레로 튐
function wpnFx(e, dmg, p, wp) {
  const k = wp && wp.wfx; if (!k) return; const t = now(), boss = e.z === 'zk' || e.sp === 'awolf' ? .5 : 1;
  if (k === 'ls') { p.hp = Math.min(maxHp(p), p.hp + dmg * .12); p.dirty = 1; fx('heart', p.x, p.y); return; } if (e.dead) return;
  if (k === 'burn') { e.dot = { k: 'burn', n: 3, d: Math.max(2, Math.round(dmg * .16)), p }; } else if (k === 'psn') e.dot = { k: 'psn', n: 6, d: Math.max(2, Math.round(dmg * .12)), p };
  else if (k === 'slow') { e.slw = t + 3000 * boss; fx('spark', e.x, e.y); }
  else if (k === 'stun') { if (Math.random() < .3) { e.hold = e.warn = e.stn = t + 1100 * boss; fx('spark', e.x, e.y); } }
  else if (k === 'bolt' && Math.random() < .25) { fx('bolt', e.x, e.y); for (const o of G.Z.concat(G.A)) if (!o.dead && !o.burn && (o === e || (o.z || o.agro) && dist(o, e) < 170)) hurt(o, Math.round(dmg * .6), { owner: p, x: p.x, y: p.y }); }
}
const stOf = (e, t) => e.stn > t ? 'n' : e.dot && e.dot.n > 0 ? e.dot.k[0] : e.slw > t ? 's' : undefined;
function dots() { for (const e of G.Z.concat(G.A)) { const q = e.dot; if (!q || e.dead || e.burn) continue; if (--q.n < 0) { delete e.dot; continue; } if (q.k === 'burn') fx('spark', e.x, e.y); hurt(e, q.d, { owner: q.p, x: q.p.x, y: q.p.y }); } }
function hurt(e, dmg, by) {
  e.hp -= dmg; e.hitT = now(); fx('dmg', e.x, e.y, { v: dmg, z: Math.round((e.z ? D.ZOM[e.z].h : D.ANI[e.sp].h) * 40) });
  if (e.sp) { if (D.ANI[e.sp].flee) { e.flee = now() + 6000; e.fx = by.x; e.fy = by.y; } else { e.agro = by.owner || by; if (e.sp === 'wolf' || e.sp === 'awolf') for (const w of G.A) if ((w.sp === 'wolf' || w.sp === 'awolf') && !w.agro && dist(w, e) < 700) w.agro = e.agro; } }
  else if (e.z) e.tg = by.owner || by;
  if (e.hp <= 0) {
    e.dead = 1; const killer = by.owner || by;
    if (e.gift && killer.n) { const g = [['relic', 1, 2], ['ingot', 2, 4], ['estone2', 1, 1]]; give(killer, g, 'rare'); msg(killer, '🏺 제단의 적을 물리쳤어요! 고대 유물을 얻었어요 (상인이 좋아해요)', '#ffe08a'); }
    if (e.sp) { G.A.splice(G.A.indexOf(e), 1); if (killer.n) give(killer, D.ANI[e.sp].drop, 'hunt'); }
    else { G.Z.splice(G.Z.indexOf(e), 1); ST.onKill(e); const z = D.ZOM[e.z]; if (killer.n) { jot(killer, 'zom'); if (e.z === 'zk') jot(killer, 'zk'); const g = give(killer, z.drop.concat(bloodMoon() && Math.random() < 0.45 ? [['estone', 1, 1]] : []), 'zombie'); if (z.gear && Math.random() < z.gear) { const it = D.ZGEAR[ri(0, D.ZGEAR.length - 1)]; add(killer, it, 1); to(killer, { t: 'got', g: [[it, 1]], src: 'rare' }); } if (e.z === 'zk') all({ t: 'msg', m: `${killer.n}님이 좀비 왕을 쓰러뜨렸어요!`, c: '#ffe08a' }); } }
    fx(e.sp ? 'dead' : 'poof', e.x, e.y, { sp: e.sp || e.z, r: Math.round((e.r || 0) * 100) / 100 }); if (killer.n) sendMe(killer);
  }
}
// ── 강화 (확률) ── 작업대 곁에서. 실패하면 4단계부터 한 단계 내려가고, 7단계부터는 부서질 수도 있음 (보호 부적이 막아 줌)
function onEnch(p, m) {
  const it = m.it, d = D.I[it]; if (!D.encOk(it) || !owns(p, it)) return;
  if (!near(p, 'workbench', 230)) return msg(p, '작업대 곁에서 강화할 수 있어요', '#ffb4b4');
  p.enc = p.enc || {}; const lv = encOf(p, it); if (lv >= 10) return msg(p, '이미 최고 단계(+10)예요', '#ffe08a');
  const cost = D.encCost(lv); if (!cost.every(([c, q]) => cnt(p, c) >= q)) return msg(p, `재료가 부족해요: ${cost.map(([c, q]) => D.I[c].n + ' ' + q + '개').join(', ')}`, '#ffb4b4');
  const charm = !!m.charm && cnt(p, 'charm') > 0;
  cost.forEach(([c, q]) => take(p, c, q)); if (charm) take(p, 'charm', 1);
  const r = { t: 'ench', it, from: lv };
  if (Math.random() < D.ENCH_RATE[lv]) { p.enc[it] = lv + 1; r.ok = 1; r.lv = lv + 1; fx('spark', p.x, p.y); if (lv + 1 >= 6) all({ t: 'msg', m: `✨ ${p.n}님이 ${d.n} +${lv + 1} 강화에 성공했어요!`, c: '#ffe08a' }); }
  else if (charm) { r.lv = lv; r.saved = 1; if (cnt(p, 'charm') < 1 && m.charm) r.noCharm = 1; }
  else if (lv >= 7 && !d.dr && Math.random() < 0.2) { // 부서짐
    if (cnt(p, it) > 0) take(p, it, 1); else { const s0 = Object.keys(p.eq).find(k => p.eq[k] === it); if (s0) delete p.eq[s0]; }
    p.enc[it] = 0; if (!owns(p, it)) delete p.enc[it]; r.broke = 1; r.lv = 0; all({ t: 'msg', m: `💥 ${p.n}님의 ${d.n}이(가) 강화 중에 부서졌어요…`, c: '#ff9d8a' });
  } else if (lv >= 4) { p.enc[it] = lv - 1; r.lv = lv - 1; r.down = 1; }
  else r.lv = lv;
  to(p, r); sendMe(p);
}
// ── 분해: 장비 → 재료 일부 + 강화석(합성) ──
function onDis(p, m) {
  const it = m.it; if (!D.disOk(it)) return;
  if (cnt(p, it) < 1) return msg(p, '가방에 있는 장비만 분해할 수 있어요 (차고 있으면 먼저 벗기)', '#ffb4b4');
  if (!near(p, 'workbench', 230)) return msg(p, '작업대 곁에서 분해할 수 있어요', '#ffb4b4');
  const r = D.dis(it, encOf(p, it)); take(p, it, 1); const got = [];
  for (const [k, q] of r.mats) { add(p, k, q); got.push([k, q]); }
  add(p, 'estone', r.es); got.push(['estone', r.es]);
  const e2 = r.es2 + (Math.random() < r.es2p ? 1 : 0); if (e2) { add(p, 'estone2', e2); got.push(['estone2', e2]); }
  if (!owns(p, it) && p.enc) delete p.enc[it];
  fx('spark', p.x, p.y); to(p, { t: 'got', g: got, src: 'dis' }); sendMe(p);
}
// ── 가방 정리: 같은 것 합치고 종류별로 ──
const SORTK = ['wpn', 'hat', 'top', 'pants', 'shoes', 'acc', 'bag', 'rod', 'food', 'forage', 'veg', 'raw', 'fish', 'pfood', 'mat', 'junk', 'camp', 'furn'];
function onSort(p) {
  const m2 = new Map(); for (const [it, q] of p.inv) if (D.I[it]) m2.set(it, (m2.get(it) || 0) + q);
  const ord = it => { const d = D.I[it], i = SORTK.indexOf(d.k); return (i < 0 ? 99 : i) * 1000 + (d.en ? 0 : 500); };
  const list = [...m2].sort((a, b) => ord(a[0]) - ord(b[0]) || D.I[a[0]].n.localeCompare(D.I[b[0]].n));
  p.inv = []; for (const [it, q] of list) { let left = q; const st = D.I[it].st; while (left > 0) { const k = Math.min(st, left); p.inv.push([it, k]); left -= k; } }
  sendMe(p);
}
// ── 숲 곳곳: 보물상자 열기 · 석상에 기도 · 버섯 고리 ──
const NOTES = ['"사흘째 밤, 달이 붉어지면 절대 밖에 있지 마라."', '"벽을 먼저 세우고 지붕을 올려라. 그래야 잔다."', '"도끼를 들고 나무를 만지면 나뭇조각이 훨씬 많이 나온다."', '"동굴 안쪽 벽이 반짝인다. 곡괭이를 가져올 걸."', '"제단에 뼈를 올렸더니… 달아나야 한다."', '"전망대에 오르면 길이 보인다. 무서워도 올라가라."', '"횃불을 둘러 세우니 그놈들이 가까이서 솟아나지 않는다."', '"늑대는 불을 무서워한다. 곰은 아니다."', '"마을 사람들은 떠난 게 아니었다. 아직 거기 있다."', '"약초와 버섯을 달이면 독이 풀린다."', '"땅 울림이 들리면 폐광에서 나와라."', '"누군가 이걸 읽는다면, 상인에게 유물을 보여 줘라."'];
const SPOTK = { open: 'wchest', pray: 'shrine', ring: 'mring' };
function onSpot(p, m) {
  syncPos(p, m); if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return;
  const o = findObj(m.id); if (!o || (o.t !== SPOTK[m.t] && !(m.t === 'open' && ['ochest', 'lostbag', 'note', 'lookout'].includes(o.t)) && !(m.t === 'pray' && o.t === 'altar'))) return; const no = t => { to(p, { t: 'actno' }); return msg(p, t, '#ffb4b4'); };
  if (Math.hypot(o.x - p.x, o.y - p.y) > 170 + W.PROP[o.t].c * T) return no('조금 더 가까이 가세요'); if (o.t === 'altar' && (cnt(p, 'bone') < 2 || cnt(p, 'meat') < 1)) return no('제단에 바칠 뼈 2개와 생고기 1개가 필요해요');
  if (o.t === 'ochest' && p.och.has(o.k)) return no('이미 열어 본 상자예요');
  if (G.dep[o.id] > now()) return no(o.t === 'lostbag' ? '빈 배낭이에요' : o.t === 'note' ? '이미 읽은 쪽지예요' : o.t === 'lookout' ? '방금 둘러봤어요. 조금 뒤에 다시 올라가요' : o.t === 'altar' ? '제단의 불이 꺼져 있어요. 나중에 다시 와요' : o.t === 'wchest' ? '빈 상자예요. 시간이 지나면 다시 채워져요' : o.t === 'shrine' ? '석상이 쉬고 있어요. 나중에 다시 와요' : '버섯 고리의 힘이 아직 돌아오지 않았어요');
  const dur = o.t === 'wchest' || o.t === 'ochest' ? 1300 : 1500; p.act = { k: m.t, end: now() + dur, id: o.id }; p.a = 'g'; to(p, { t: 'act', k: m.t, dur });
}
function rollW(list, n, p) { const g = []; for (let i = 0; i < n; i++) { const ws = list.map(([k, w]) => [k, w * (D.I[k].st === 1 && owns(p, k) ? 0.25 : 1)]); let s = ws.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [k, w] of ws) { r -= w; if (r <= 0) { g.push([k, D.I[k].st === 1 ? 1 : ri(1, k === 'estone2' || k === 'dcrystal' || k === 'charm' ? 1 : 3)]); break; } } } const mg = new Map(); for (const [k, q] of g) mg.set(k, (mg.get(k) || 0) + q); return [...mg]; }
function spawnZ(k, x, y, tg) { const z = D.ZOM[k], mul = (1 + Math.min(.9, (dayNo() - 1) * 0.07)) * (1 + .25 * ((G.st && G.st.s || 1) - 1)); const [zx, zy] = W.hit(x, y) ? W.unstick(x, y) : [x, y]; const e = { id: 'z' + nid++, z: k, x: zx, y: zy, r: Math.random() * 6.28, hp: Math.round(z.hp * mul), hpM: Math.round(z.hp * mul), am: mul, born: now(), wt: 0, tg, dz: 1, sun: now() + 120000 }; G.Z.push(e); return e; }
function spawnA(sp, x, y, o) { const [ax, ay] = W.hit(x, y) ? W.unstick(x, y) : [x, y]; const a = Object.assign({ id: 'a' + nid++, sp, x: ax, y: ay, r: Math.random() * 6.28, hp: D.ANI[sp].hp, hpM: D.ANI[sp].hp, ck: ck(ax, ay), born: now(), wt: 0, vx: 0, vy: 0 }, o || {}); G.A.push(a); return a; }
function finishSpot(p) {
  const a = p.act; p.act = null; p.a = 'i'; const o = findObj(a.id); if (!o || G.dep[o.id] > now()) return;
  const t = now(), lucky = bfOn(p, 'luck');
  if (o.t === 'ochest') { // 오래된 상자: 사람마다 한 번. 무기·옷은 더 좋으면 바로 착용
    if (p.och.has(o.k)) return; p.och.add(o.k); const g = D.OLDC[o.k] || [['apple', 2]], v = it => D.I[it].atk || D.I[it].def || D.I[it].slot || D.I[it].lv || 0; g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'wchest' }); fx('spark', o.x, o.y); for (const [k] of g) { const s = SLOTOF(D.I[k].k); if (s && s !== 'bag' && (!p.eq[s] || v(k) > v(p.eq[s]))) onEquip(p, k); else if (s === 'bag' && (!p.eq.bag || v(k) > v(p.eq.bag))) onEquip(p, k); } p.hp = Math.min(maxHp(p), p.hp + 25); if (p.och.size === W.OCH) msg(p, '🎒 흩어진 촬영 짐을 모두 찾았어요!', '#ffe08a'); p._s = {}; return sendMe(p);
  }
  if (o.t === 'lostbag') { G.dep[o.id] = t + 45 * 60000; const g = rollW(D.LOST, lucky ? 4 : 3, p); g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'wchest' }); fx('spark', o.x, o.y); msg(p, '🎒 누군가 잃어버린 배낭이에요', '#ffe08a'); return sendMe(p); }
  if (o.t === 'note') { G.dep[o.id] = t + 60 * 60000; const N = NOTES[ri(0, NOTES.length - 1)]; msg(p, '📜 ' + N, '#fff0c8'); let L = null, bd = 1e9; for (const q of W.landmarksNear(p.x, p.y, 60000)) { if (p.lm.has(q.id)) continue; const d = Math.hypot(q.x * T - p.x, q.y * T - p.y); if (d < bd && d > 1500) { bd = d; L = q; } } if (!p.qst && Math.random() < .5) { let q = null; for (let i = 0; i < 40 && !q; i++) { const a = Math.random() * 6.283, r = rnd(90, 260) * T, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!W.hit(x, y) && W.hPx(x, y) > .8 && W.slope(x / T, y / T) < .5) q = [x, y]; } if (q) { p.qst = { x: Math.round(q[0]), y: Math.round(q[1]) }; msg(p, '🗺 쪽지 뒤에 보물 자리가 그려져 있어요! 지도의 표시를 따라가 보세요', '#ffe08a'); } } else if (L) { const an = Math.atan2(L.x * T - p.x, -(L.y * T - p.y)), dir = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'][((Math.round(an / .7854) % 8) + 8) % 8]; msg(p, `🧭 ${dir}으로 ${Math.round(bd / T)}m 가면 '${L.n}'이(가) 있대요`, '#b9f08a'); } give(p, [['estone', 0, 1]], 'find'); return sendMe(p); }
  if (o.t === 'lookout') { G.dep[o.id] = t + 5 * 60000; let n = 0; const ks = [], cx = Math.floor(p.x / T / W.CW), cy = Math.floor(p.y / T / W.CH); for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i * i + j * j < 82) { const a = cx + i, b = cy + j, k = a * 1000 + b; if (a >= 0 && b >= 0 && a < W.WN && b < W.WN && !p.ex.has(k)) { p.ex.add(k); ks.push(k); } } to(p, { t: 'ex', l: ks }); for (const q of W.landmarksNear(p.x, p.y, 16000)) if (!p.lm.has(q.id)) n++; fx('spark', o.x, o.y); p.bf = p.bf || {}; p.bf.spd = Math.max(p.bf.spd || 0, t) + 120000; msg(p, `🔭 숲이 한눈에 보여요! 지도가 넓게 밝혀졌어요 · 둘레에 안 가 본 명소 ${n}곳`, '#b9f08a'); return sendMe(p); }
  if (o.t === 'altar') { if (!take(p, 'bone', 2) || !take(p, 'meat', 1)) return; G.dep[o.id] = t + 20 * 60000; fx('bolt', o.x, o.y); fx('roar', o.x, o.y); const at = r => { const a = Math.random() * 6.283; return [o.x + Math.cos(a) * r, o.y + Math.sin(a) * r]; }; const hard = G.day >= 4; if (Math.random() < .5) { const q = at(300); const z = spawnZ(hard && isNight() ? 'zk' : 'z3', q[0], q[1], p); z.sun = t + 400000; z.gift = 1; for (let i = 0; i < 2; i++) { const w = at(340), y = spawnZ('z1', w[0], w[1], p); y.sun = t + 300000; } } else { const q = at(320); spawnA('awolf', q[0], q[1], { agro: p, ev: 1, gift: 1 }); for (let i = 0; i < 2; i++) { const w = at(360); spawnA('wolf', w[0], w[1], { agro: p, ev: 1 }); } } msg(p, '🩸 제단이 붉게 타올라요… 무언가 깨어났어요! 쓰러뜨리면 유물을 얻어요', '#ff8a8a'); return sendMe(p); }
  if (o.t === 'wchest') {
    G.dep[o.id] = t + 25 * 60000; const tier = o.tier || 1;
    const g = rollW(D.WCH[tier], [2, 3, 3][tier - 1] + (tier === 3 && Math.random() < 0.5 ? 1 : 0) + (lucky ? 1 : 0), p);
    g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'wchest' }); fx('spark', o.x, o.y);
    if (Math.random() < [0.06, 0.13, 0.2][tier - 1] + (isNight() ? 0.08 : 0)) { spawnZ(tier >= 3 ? 'z3' : 'z2', o.x + 30, o.y + 20, p); msg(p, '😱 상자 속에 숨어 있던 좀비가 튀어나왔어요!', '#ff8a8a'); }
    return sendMe(p);
  }
  if (o.t === 'shrine') {
    G.dep[o.id] = t + 15 * 60000; fx('spark', o.x, o.y);
    if (Math.random() < 0.75) { const k = ['atk', 'def', 'regen', 'luck', 'spd'][ri(0, 4)], B = D.BF[k]; p.bf = p.bf || {}; p.bf[k] = Math.max(p.bf[k] || 0, t) + 240000; msg(p, `🗿 석상이 빛나요! ${B.ic} ${B.n} — 4분 동안 ${B.d}`, '#b9f08a'); if (Math.random() < 0.5) give(p, [['estone', 1, 1]], 'shrine'); }
    else if (isNight()) { for (let i = 0; i < 2; i++) spawnZ('z2', o.x + rnd(-120, 120), o.y + rnd(60, 140), p); msg(p, '🗿 석상이 노했어요! 어둠 속에서 좀비가 다가와요', '#ff8a8a'); }
    else { for (let i = 0; i < 2; i++) spawnA('wolf', o.x + rnd(-160, 160), o.y + rnd(80, 160), { agro: p }); msg(p, '🗿 석상이 노했어요! 늑대가 달려들어요', '#ff8a8a'); }
    return sendMe(p);
  }
  if (o.t === 'mring') {
    G.dep[o.id] = t + 15 * 60000; fx('spark', o.x, o.y); const r = Math.random();
    if (r < 0.35) { give(p, [['estone', 1, 2], ['crystal', 0, 1], ['honey', 1, 2], ['mushroom', 2, 3]], 'ring'); msg(p, '🍄 요정이 선물을 두고 갔어요!', '#ffd6f0'); }
    else if (r < 0.55) { p.en = Math.min(100, p.en + 40); p.hp = Math.min(maxHp(p), p.hp + 30); fx('heart', p.x, p.y - 90); msg(p, '🍄 요정이 기운을 나눠 줬어요 (기력 +40 · 체력 +30)', '#ffd6f0'); }
    else if (r < 0.75) { // 순간이동
      let x = p.x, y = p.y; for (let tr = 0; tr < 20; tr++) { const an = Math.random() * 6.283, rr = rnd(140, 380) * T; const nx = p.x + Math.cos(an) * rr, ny = p.y + Math.sin(an) * rr; if (nx < 5000 || ny < 5000 || nx > W.WM * T - 5000 || ny > W.WM * T - 5000 || W.hit(nx, ny)) continue; x = nx; y = ny; break; }
      [p.x, p.y] = W.unstick(x, y); tele(p); msg(p, '🍄 빙글빙글… 정신을 차려 보니 낯선 곳이에요! (지도를 열어 보세요)', '#ffd6f0');
    }
    else if (r < 0.88) { p.bf = p.bf || {}; p.bf.luck = Math.max(p.bf.luck || 0, t) + 300000; msg(p, '🍄 네잎클로버 냄새가 나요! 🍀 5분 동안 행운', '#b9f08a'); }
    else { for (let i = 0; i < 2; i++) spawnA('fox', o.x + rnd(-140, 140), o.y + rnd(60, 140), { agro: p }); msg(p, '🍄 버섯 독에 어지러워요… 여우가 덤벼요!', '#ff8a8a'); }
    return sendMe(p);
  }
}
// ── 별똥별 캐기 ──
function onMine(p, m) {
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return;
  const e = G.ev.find(e => e.id === m.id && e.k === 'meteor'); if (!e) return; if (Math.hypot(e.x - p.x, e.y - p.y) > 190) { to(p, { t: 'actno' }); return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); }
  p.act = { k: 'mine', end: now() + 2200, id: e.id }; p.a = 'd'; to(p, { t: 'act', k: 'mine', dur: 2200 });
}
function finishMine(p) {
  const a = p.act; p.act = null; p.a = 'i'; const e = G.ev.find(e => e.id === a.id); if (!e || e.n <= 0) return;
  e.n--; give(p, [['crystal', 1, 2], ['estone', 1, 2], ['dcrystal', 0, 1]].concat(Math.random() < 0.4 ? [['estone2', 1, 1]] : []), 'meteor'); fx('spark', e.x, e.y);
  if (e.n <= 0) all({ t: 'msg', m: '⭐ 별똥별 조각을 모두 캤어요', c: '#e6b8ff' }); sendMe(p);
}
// ── 탐험 유튜버: 영상 저장·업로드·하트·코인 정산 ──
const sendV = p => to(p, { t: 'vids', coin: p.v.coin, sub: p.v.sub, tot: p.v.tot, n: p.v.n, L: p.v.L });
function onVid(p, m) { const V = p.v, t = now();
  if (m.t === 'cam') { p.cam = m.on ? 1 : 0; return; }
  if (m.t === 'vsave') { const len = Math.max(1, Math.min(300, num(m.len, 1))), sc = {}; for (const k in D.VCAT) sc[k] = Math.max(0, Math.min(100, Math.round(num(m.sc && m.sc[k], 0)))); if (V.L.some(v => v.c === m.c)) return sendV(p); const tags = (Array.isArray(m.tags) ? m.tags : []).slice(0, 14).map(x => String(x).slice(0, 14));
    let fr = 0; for (const k of tags) if (!V.seen[k]) fr += 14; sc.fresh = Math.min(100, fr); V.L.unshift({ c: String(m.c).slice(0, 24), n: String(m.n || '탐험 영상').slice(0, 26), len: Math.round(len), sc, tags, bo: Math.max(0, Math.min(1, num(m.bo, 0))), st: 0, h: 0, vw: 0, g: 0, d: G.day }); while (V.L.length > 12) { const i = V.L.map(v => v.st).lastIndexOf(2), j = V.L.length - 1; V.L.splice(i > 0 ? i : j, 1); } sendV(p); return; }
  const v = V.L.find(v => v.c === m.c); if (m.t === 'vdel') { if (v && v.st !== 1) { V.L.splice(V.L.indexOf(v), 1); sendV(p); } return; }
  if (m.t === 'vcall') { if (G.ev.some(e => e.k === 'trader' && Math.hypot(e.x - p.x, e.y - p.y) < 6000)) return msg(p, '상인이 이미 근처에 있어요. 지도에서 찾아보세요', '#ffe08a'); if (p.inT) return msg(p, '밖에서 불러 주세요', '#ffb4b4'); if (V.coin < 5) return msg(p, '코인이 5개 필요해요', '#ffb4b4'); let q = null; for (let i = 0; i < 30 && !q; i++) { const a = Math.random() * 6.283, r = rnd(420, 720), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!W.hit(x, y) && W.slope(x / T, y / T) < .8) q = [x, y]; } if (!q) return msg(p, '상인이 올 만한 길이 없어요. 조금 옮겨서 불러 보세요', '#ffb4b4'); V.coin -= 5; trader(q, p); return sendV(p); }
  if (m.t !== 'vup' || !v || v.st) return; if (V.L.filter(q => q.st === 1).length >= 2) return msg(p, '지금 올라간 영상의 정산이 끝나면 올릴 수 있어요', '#ffe08a');
  if (m.n) v.n = String(m.n).slice(0, 26); let s = 0; const tr = D.trend(G.day); for (const k in D.VCAT) s += v.sc[k] * D.VCAT[k][2] * (k === tr ? 1.6 : 1); const top = Math.max(...Object.values(v.sc)); s += top * .8; // 한 분야가 뛰어나면 더 좋아함
  const lm = v.len < 8 ? .35 : v.len < 20 ? .7 : v.len <= 180 ? 1 : .9, bo = 1 - Math.max(0, v.bo - .45) * .9, viral = Math.random() < .03 + top / 2500 ? 2.6 : 1; for (const k of v.tags) V.seen[k] = (V.seen[k] || 0) + 1;
  const old = v.tags.length ? v.tags.reduce((a, k) => a + Math.min(4, V.seen[k] - 1), 0) / v.tags.length : 0; v.H = Math.max(3, Math.round(s * (1 + (v.ed || 0) / 100) * lm * bo * viral * D.subT(V.sub)[2] * Math.pow(.88, old) * rnd(.88, 1.15))); v.vr = viral > 1 ? 1 : 0; v.st = 1; jot(p, 'up'); v.t0 = t; v.T = 60000; v.tr = tr; v.d = G.day; all({ t: 'msg', m: `▶ ${p.n}님이 새 영상을 올렸어요: "${v.n}"`, c: '#ffd0c8' }); sendV(p); }
// ── 텐트 놀거리 보상: 하루 코인 40개·구독자 25명까지, 같은 놀이를 되풀이하면 조금씩 줄어듦 ──
const FUN = { live: [14, 12, 25000], gtr: [9, 4, 12000], ear: [6, 2, 8000], card: [7, 2, 5000] };
function onFun(p, m) { if (!p.inT) return; const t = now(), V = p.v;
  if (m.k === 'go') { p.liveT = t; return; }
  if (m.k === 'edit') { const v = V.L.find(v => v.c === m.c); if (!v || v.st || v.ed != null) return; v.ed = [0, 8, 15, 22, 30][Math.max(0, Math.min(4, m.g | 0))]; return sendV(p); }
  if (m.k === 'rps') { const q = Object.values(G.on).find(q => q.id === m.to), v = m.v | 0; if (!q || q === p || q.inT !== p.inT || v < 0 || v > 2) return; p.rps = { to: q.id, v, t }; const o = q.rps; if (o && o.to === p.id && t - o.t < 20000) { const r = (v - o.v + 3) % 3, a = r === 0 ? 0 : r === 1 ? 1 : -1; p.rps = q.rps = null; to(p, { t: 'nfun', k: 'rps', a: v, b: o.v, r: a, n: q.n }); to(q, { t: 'nfun', k: 'rps', a: o.v, b: v, r: -a, n: p.n }); } else to(q, { t: 'nfun', k: 'rps', ask: 1, from: p.id, n: p.n }); return; }
  const F = FUN[m.k]; if (!F || t - (p.funT || 0) < F[2] && m.k === p.funK) return; let q = Math.max(0, Math.min(1, num(m.q, 0))); if (m.k === 'live') { q *= Math.min(1, (t - (p.liveT || t)) / 120000); p.liveT = t; }
  if (!p.na || p.na.d !== G.day) p.na = { d: G.day, c: 0, s: 0, n: {} }; const A = p.na, k = A.n[m.k] = (A.n[m.k] || 0) + 1, w = 1 / (1 + (k - 1) * .4), coin = Math.min(40 - A.c, Math.round(F[0] * q * w)), sb = Math.min(25 - A.s, Math.round(F[1] * q * w)); p.funT = t; p.funK = m.k; A.c += coin; A.s += sb; V.coin += coin; V.sub += sb; to(p, { t: 'nfun', k: m.k, coin, sub: sb, left: 40 - A.c }); sendV(p); }
function vidTick(t) { for (const p of Object.values(G.on)) { let ch = 0; for (const v of p.v.L) { if (v.st !== 1) continue; const q = Math.max(0, Math.min(1, (t - v.t0) / v.T)), e = 1 - Math.pow(1 - q, 2.2); v.h = Math.round(v.H * e); v.vw = Math.round(v.h * (6.5 + (v.c.length % 5)) + q * 20); ch = ch || 1; if (q >= 1) { ch = 2; v.st = 2; v.h = v.H; v.g = Math.max(1, Math.round(v.H / 6)); const sb = Math.round(v.H * .22); p.v.coin += v.g; p.v.sub += sb; p.v.tot += v.H; p.v.n++; const a = D.subT(p.v.sub - sb)[1], b = D.subT(p.v.sub); delete v.t0; delete v.T; to(p, { t: 'vdone', c: v.c, n: v.n, h: v.H, g: v.g, s: sb, vr: v.vr }); ST.supply(p, v.H); if (a !== b[1]) { all({ t: 'msg', m: `🏆 ${p.n}님의 채널이 '${b[1]}' 등급이 됐어요! (하트 ${b[2]}배)`, c: '#ffe08a' }); give(p, [['estone2', 1, 2], ['charm', 1, 1]], 'find'); } sendMe(p); } } if (ch === 2) sendV(p); else if (ch) to(p, { t: 'vlive', L: p.v.L.filter(v => v.st === 1).map(v => [v.c, v.h, v.vw]) }); } }
function shopOf() { const L = D.SHOP.slice(0, 6), R = D.SHOP.slice(6); while (L.length < 14 && R.length) L.push(R.splice(ri(0, R.length - 1), 1)[0]); return L; }
function trader(q, p) { const pool = D.TRADE.slice(), offers = []; while (offers.length < 3 && pool.length) offers.push(pool.splice(ri(0, pool.length - 1), 1)[0]); G.ev.push({ id: 'e' + nid++, k: 'trader', x: q[0], y: q[1], offers, shop: shopOf(), until: now() + 360000 }); all({ t: 'msg', m: `🧳 떠돌이 상인이 ${p.n}님 근처에 나타났어요! 코인으로 물건을 살 수 있어요 (6분 동안)`, c: '#ffe08a' }); }
function onBuy(p, m) { const e = G.ev.find(e => e.id === m.id && e.k === 'trader'); if (!e) return msg(p, '상인이 떠났어요', '#ffb4b4'); if (Math.hypot(e.x - p.x, e.y - p.y) > 260) return msg(p, '상인 가까이 가세요', '#ffb4b4'); const o = (e.shop || []).find(o => o[0] === m.it); if (!o) return; if (p.v.coin < o[2]) return msg(p, `코인이 부족해요 (${o[2]}개 필요)`, '#ffb4b4'); if (!canAdd(p, o[0], o[1])) return msg(p, '가방 칸이 부족해요', '#ffb4b4'); p.v.coin -= o[2]; add(p, o[0], o[1]); to(p, { t: 'got', g: [[o[0], o[1]]], src: 'npc' }); sendV(p); sendMe(p); }
// ── 떠돌이 상인 ──
function onNpc(p, m) {
  const e = G.ev.find(e => e.id === m.id && e.k === 'trader'); if (!e) return msg(p, '상인이 떠났어요', '#ffb4b4');
  if (Math.hypot(e.x - p.x, e.y - p.y) > 260) return msg(p, '상인 가까이 가세요', '#ffb4b4');
  const o = e.offers[m.i | 0]; if (!o) return; const key = p.n + ':' + (m.i | 0); e.sold = e.sold || {}; if ((e.sold[key] || 0) >= 2) return msg(p, '이 물건은 다 팔렸어요 (한 사람당 2번)', '#ffb4b4');
  if (!o[0].every(([it, q]) => cnt(p, it) >= q)) return msg(p, '바꿀 물건이 부족해요', '#ffb4b4');
  o[0].forEach(([it, q]) => take(p, it, q)); add(p, o[1][0], o[1][1]); e.sold[key] = (e.sold[key] || 0) + 1;
  to(p, { t: 'got', g: [o[1]], src: 'npc' }); sendMe(p);
}
// ── 예상치 못한 일들 (매초 확인) ──
function events(t, night) {
  G.ev = G.ev.filter(e => e.until > t && (e.k !== 'meteor' || e.n > 0));
  const ps = Object.values(G.on).filter(p => !p.inT && !p.dead); if (!ps.length) return;
  const rp = () => ps[ri(0, ps.length - 1)];
  const around = (p, r0, r1) => { for (let tr = 0; tr < 16; tr++) { const an = Math.random() * 6.283, rr = rnd(r0, r1), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; if (!W.hit(x, y) && W.slope(x / T, y / T) < .8) return [x, y]; } return null; };
  // 핏빛 달 알림
  if (bloodMoon() && G.bmAnn !== dayNo()) { G.bmAnn = dayNo(); all({ t: 'msg', m: '🩸 핏빛 달이 떴어요! 좀비가 훨씬 많아요 — 대신 강화석을 자주 떨어뜨려요', c: '#ff8a8a' }); }
  // 별똥별 (밤)
  if (night && !G.ev.some(e => e.k === 'meteor') && Math.random() < 1 / 140) { const p = rp(), q = around(p, 1200, 2600); if (q) {
    const e = { id: 'e' + nid++, k: 'meteor', x: q[0], y: q[1], n: 3, until: t + 300000 }; G.ev.push(e); fx('meteor', q[0], q[1]);
    all({ t: 'msg', m: '⭐ 별똥별이 숲에 떨어졌어요! 지도에 ⭐로 보여요 (좀비가 지키고 있어요)', c: '#e6b8ff' });
    for (let i = 0; i < 2; i++) spawnZ(dayNo() >= 3 && i === 0 ? 'z3' : 'z2', q[0] + rnd(-240, 240), q[1] + rnd(-240, 240), null); } }
  // 떠돌이 상인 (낮)
  if (!night && !G.ev.some(e => e.k === 'trader') && Math.random() < 1 / 130) { const p = rp(), q = around(p, 700, 1100); if (q) {
trader(q, p); } }
  // 황금 토끼 (낮)
  if (!night && !G.A.some(a => a.sp === 'grabbit') && Math.random() < 1 / 150) { const p = rp(), q = around(p, 600, 900); if (q) { spawnA('grabbit', q[0], q[1], { until: t + 75000, ev: 1 }); msg(p, '✨ 황금 토끼가 나타났어요! 빨라요 — 잡으면 귀한 강화석!', '#ffe08a'); } }
  for (const p of ps) {
    const c = W.chunkAt(p.x, p.y); if (!c) continue; const bio = W.BIO[W.biomeP(p.x, p.y)], far = Math.hypot(p.x / T - W.CM, p.y / T - W.CM);
    // 늑대 무리 습격 (둘째 날부터, 처음 장소에서 떨어진 숲)
    if (G.day >= 2 && far > 150 && ['deep', 'forest', 'birch', 'snow', 'autumn'].includes(bio) && t > (p.wolfT || 0) && !nearFire(p.x, p.y, 420) && Math.random() < 1 / 420) {
      p.wolfT = t + 7 * 60000; const q = around(p, 900, 1200); if (q) { spawnA('awolf', q[0], q[1], { agro: p, ev: 1 }); for (let i = 0; i < 2; i++) { const q2 = around(p, 900, 1200); if (q2) spawnA('wolf', q2[0], q2[1], { agro: p, ev: 1 }); } fx('howl', q[0], q[1]); msg(p, '🐺 늑대 무리의 울음소리… 쫓아와요! 우두머리를 쓰러뜨리면 강화석을 얻어요', '#ff8a8a'); }
    }
    // 죽은 숲·거목의 숲 깊은 곳은 낮에도 좀비가 돌아다님
    if (!night && (bio === 'haunted' || (bio === 'deep' && far > 500)) && Math.random() < 0.06 && G.Z.filter(z => dist(z, p) < 2200).length < (bio === 'haunted' ? 5 : 2)) { const q = around(p, 1100, 1700); if (q && !nearFire(q[0], q[1], 420)) spawnZ(Math.random() < 0.3 ? 'z2' : 'z1', q[0], q[1], null); }
    // 새로운 곳 발견
    const L = W.lmAt(p.x / T, p.y / T);
    if (L && Math.hypot(L.x * T - p.x, L.y * T - p.y) < (L.R + 7) * T) {
      if (!p.lm.has(L.id)) { p.lm.add(L.id); to(p, { t: 'ex', lm: [L.id] }); const n = p.lm.size, g = [['estone', 1, 1]].concat(Math.random() < .4 ? [['crystal', 1, 1]] : []); if (n % 5 === 0) g.push(['estone2', 1, 1], ['charm', 1, 1]); to(p, { t: 'find', n: L.n, k: L.k, c: n }); give(p, g, 'find'); sendMe(p); }
      guard(p, L, t, night);
    }
    if (!p.lm.has('B' + bio)) { p.lm.add('B' + bio); to(p, { t: 'ex', lm: ['B' + bio] }); if (p.lm.size > 1) { to(p, { t: 'find', n: W.BIOKR[bio], k: 'bio', c: 0 }); give(p, [['estone', 1, 1]], 'find'); } }
  }
}
// 탐험지를 지키는 것들 (한 번 물리치면 12분 뒤에 다시)
function guard(p, L, t, night) {
  if (G.lmT[L.id] > t) return; const X = L.x * T, Y = L.y * T, R = L.R * T, at = (r0, r1) => { for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = rnd(r0, r1), x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r; if (!W.hit(x, y)) return [x, y]; } return [X, Y + R]; };
  const A = (sp, n, ag) => { for (let i = 0; i < n; i++) { const q = at(R * .2, R * 1.1); spawnA(sp, q[0], q[1], { ev: 1, until: t + 420000, agro: ag ? p : null, lm: L.id }); } }, Zz = (k, n) => { for (let i = 0; i < n; i++) { const q = at(R * .3, R * 1.4); const z = spawnZ(k, q[0], q[1], p); z.lm = L.id; z.sun = t + 300000; } };
  G.lmT[L.id] = t + 12 * 60000; const hard = G.day >= 3;
  if (L.k === 'den') { A('wolf', hard ? 3 : 2, 1); if (Math.random() < .3) A('awolf', 1, 1); fx('howl', X, Y); msg(p, '🐺 늑대 굴이에요! 으르렁거려요…', '#ff8a8a'); }
  else if (L.k === 'bearden') { A('bear', hard && Math.random() < .4 ? 2 : 1, 1); fx('roar', X, Y); msg(p, '🐻 곰의 잠을 깨웠어요! 달아나거나 맞서세요', '#ff8a8a'); }
  else if (L.k === 'grave') { if (night || L.b === 'haunted' || Math.random() < .5) { Zz('z1', 3); Zz('z2', hard ? 2 : 1); msg(p, '🪦 묘지의 흙이 들썩여요… 좀비예요!', '#ff8a8a'); } }
  else if (L.k === 'cave') { A('snake', 2, 0); if (hard || Math.random() < .5) { Zz('z3', 1); msg(p, '💎 동굴 깊은 곳에서 거대한 것이 움직여요…', '#ff8a8a'); } }
  else if (L.k === 'tower') { if (Math.random() < .7) { Zz('z2', 2); msg(p, '🏚 탑 안에서 신음 소리가 들려요', '#ff8a8a'); } }
  else if (L.k === 'plane' || L.k === 'cabin') { if (Math.random() < .45) { Zz(night ? 'z2' : 'z1', 2); msg(p, '무언가 부스럭거려요… 조심하세요!', '#ff8a8a'); } }
  else if (L.k === 'ruincamp') { if (Math.random() < .3) A('fox', 2, 0); }
  else if (L.k === 'village') { Zz('z1', hard ? 5 : 3); Zz('z2', hard ? 2 : 1); fx('moan', X, Y); msg(p, '🏚 마을이 조용해요… 너무 조용해요. 집 안에 무언가 있어요!', '#ff8a8a'); }
  else if (L.k === 'mine') { A('snake', 2, 0); if (hard || Math.random() < .4) { Zz('z2', 2); msg(p, '⛏ 갱도 안에서 곡괭이 소리가 들려요…', '#ff8a8a'); } }
  else if (L.k === 'altar') { if (night) Zz('z2', 2); msg(p, '🩸 뼈와 생고기를 바치면 강한 적이 나타나요. 준비됐을 때만!', '#ffb4b4'); }
  else if (L.k === 'wagon') { if (Math.random() < .5) A('wolf', hard ? 2 : 1, 1); }
}
// ── 날씨: 맑음·구름·안개·비·폭풍·눈 ──
const WXN = { clear: ['☀ 하늘이 맑게 갰어요', 45, [180, 420]], cloud: ['', 18, [120, 300]], fog: ['🌫 짙은 안개가 껴요. 길을 잃지 않게 지도를 보세요', 10, [100, 200]], rain: ['🌧 비가 내려요. 몸이 젖으면 추워져요', 15, [120, 260]], storm: ['⛈ 폭풍이 몰려와요! 번개를 조심하고 텐트로 피하세요', 7, [90, 170]], snow: ['❄ 눈이 내려요', 5, [120, 240]] };
function weather(t) {
  if (t > G.wx.until) { const L = Object.entries(WXN).filter(([k]) => k !== G.wx.k); let s = L.reduce((a, b) => a + b[1][1], 0), r = Math.random() * s, k = 'clear'; for (const [n, v] of L) { r -= v[1]; if (r <= 0) { k = n; break; } } G.wx = { k, i: Math.round(Math.random() * 100) / 100, until: t + rnd(...WXN[k][2]) * 1000 }; if (WXN[k][0]) all({ t: 'msg', m: WXN[k][0], c: '#bfe6ff' }); }
  // 번개
  for (let i = G.bolts.length - 1; i >= 0; i--) { const b = G.bolts[i]; if (t < b.t) continue; G.bolts.splice(i, 1); fx('bolt', b.x, b.y, { big: 1 }); for (const p of Object.values(G.on)) if (!p.inT && !p.dead && Math.hypot(p.x - b.x, p.y - b.y) < 130) { p.hp -= 45; fx('dmg', p.x, p.y, { v: 45, me: 1, z: 70 }); msg(p, '⚡ 번개에 맞았어요!', '#ff8a8a'); if (p.hp <= 0) die(p); else sendMe(p); } for (const e of G.A.concat(G.Z)) if (Math.hypot(e.x - b.x, e.y - b.y) < 130) { e.hp -= 60; if (e.hp <= 0) hurt(e, 1, { x: b.x, y: b.y }); } }
  if (G.wx.k === 'storm') for (const p of Object.values(G.on)) { if (p.inT || p.dead || Math.random() > .11) continue; const a = Math.random() * 6.283;
    if (Math.random() < .13) { G.bolts.push({ x: p.x, y: p.y, t: t + 2300 }); to(p, { t: 'msg', m: '⚡ 머리카락이 쭈뼛 서요! 어서 움직이세요!!', c: '#ffe04a' }); to(p, { t: 'warn', x: Math.round(p.x), y: Math.round(p.y) }); } else { const r = rnd(1000, 5000); fx('bolt', p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } }
}
// ── 거래 (물건끼리만, 돈 없음) ──
function onTrade(p, m) {
  if (m.t === 'treq') { const q = Object.values(G.on).find(x => x.id === m.to); if (!q || q === p) return; if (dist(p, q) > 420 || p.inT !== q.inT) return msg(p, '가까이 있는 사람과만 거래할 수 있어요', '#ffb4b4'); if (G.trades[q.id] || G.trades[p.id]) return msg(p, '상대가 이미 거래 중이에요', '#ffb4b4'); if (p.treq === q.id) return onTrade(p, { t: 'tacc', from: q.id }); /* 서로 신청하면 바로 시작 */ q.treq = p.id; to(q, { t: 'treq', from: p.id, n: p.n }); return msg(p, `${q.n}님에게 거래를 신청했어요`, '#cfe'); }
  if (m.t === 'tno') { const q = G.on[m.from]; if (p.treq === m.from) delete p.treq; if (q) msg(q, `${p.n}님이 거래를 거절했어요`, '#ffb4b4'); return; }
  if (m.t === 'tacc') { const q = G.on[m.from]; if (!q || p.treq !== q.id || G.trades[q.id] || G.trades[p.id]) { to(p, { t: 'trade', cancel: 1 }); return; } delete p.treq; const tr = { a: q, b: p, oa: [], ob: [], ka: 0, kb: 0 }; G.trades[p.id] = G.trades[q.id] = tr; return syncTrade(tr); }
  const tr = G.trades[p.id]; if (!tr) return;
  if (m.t === 'tcancel') return cancelTrade(p);
  const mine = tr.a === p ? 'oa' : 'ob';
  if (m.t === 'toffer') { const list = []; for (const [it, q] of (m.items || []).slice(0, 8)) { if (D.I[it] && q > 0 && cnt(p, it) >= q) list.push([it, q | 0]); } tr[mine] = list; tr.ka = tr.kb = 0; return syncTrade(tr); }
  if (m.t === 'tok') {
    tr[tr.a === p ? 'ka' : 'kb'] = 1;
    if (tr.ka && tr.kb) {
      const A = tr.a, B = tr.b;
      if (!tr.oa.every(([it, q]) => cnt(A, it) >= q) || !tr.ob.every(([it, q]) => cnt(B, it) >= q)) { cancelTrade(p); return; }
      tr.oa.forEach(([it, q]) => take(A, it, q)); tr.ob.forEach(([it, q]) => take(B, it, q));
      tr.oa.forEach(([it, q]) => add(B, it, q)); tr.ob.forEach(([it, q]) => add(A, it, q));
      delete G.trades[A.id]; delete G.trades[B.id]; [A, B].forEach(x => { to(x, { t: 'trade', done: 1 }); msg(x, '거래 완료!', '#cfe'); sendMe(x); }); return;
    }
    return syncTrade(tr);
  }
}
function syncTrade(tr) { for (const [x, y, me] of [[tr.a, tr.b, 'a'], [tr.b, tr.a, 'b']]) to(x, { t: 'trade', with: y.n, mine: me === 'a' ? tr.oa : tr.ob, theirs: me === 'a' ? tr.ob : tr.oa, ok1: me === 'a' ? tr.ka : tr.kb, ok2: me === 'a' ? tr.kb : tr.ka }); }
function cancelTrade(p) { const tr = G.trades[p.id]; if (!tr) return; delete G.trades[tr.a.id]; delete G.trades[tr.b.id]; [tr.a, tr.b].forEach(x => to(x, { t: 'trade', cancel: 1 })); }
// ── 매 순간 ──
let lastT = now(), secT = 0, snapT = 0;
function tick() {
  const t = now(), dt = Math.min(0.3, (t - lastT) / 1000); lastT = t; secT += dt;
  const ps = Object.values(G.on), night = isNight(), dn = dayNo();
  if (dn !== G.day) { G.day = dn; all({ t: 'msg', m: `조난 ${dn}일째 아침이 밝았어요`, c: '#ffe08a' }); }
  for (const p of ps) {
    if (p.act && p.act.end && t >= p.act.end) { const k = p.act.k; if (k === 'gather' || k === 'chop' || k === 'pick') finishGather(p); else if (k === 'sr') ST.finishSr(p); else if (k === 'open' || k === 'pray' || k === 'ring') finishSpot(p); else if (k === 'mine') finishMine(p); else if (k === 'recall') finishRecall(p); }
    if (p.act && p.act.k === 'fishwait' && !p.act.bitten && t >= p.act.bite) { p.act.bitten = p.act.bs = t; to(p, { t: 'bite', w: biteW(p) }); }
    if (p.act && p.act.k === 'fishwait' && p.act.bitten && t > p.act.bs + 700 && t < p.act.bitten + 3000) { p.act.bs = t; to(p, { t: 'bite', w: biteW(p) }); } // 소식이 중간에 사라져도 다시 알림
    if (p.act && p.act.k === 'fishwait' && p.act.bitten && t > p.act.bitten + biteW(p) + 5000) fishOff(p, 1);
    if (p.a === 'a' && t - p.aT > 350) p.a = 'i';
    if (p.dead) { if (t > p.dead) respawn(p); continue; }
    // 줍기
    for (let i = G.drops.length - 1; i >= 0; i--) { const d = G.drops[i]; if (!p.inT && Math.hypot(d.x - p.x, d.y - p.y) < 62 && !(d.lock > t && d.by === p.n) && canAdd(p, d.it, d.q)) { G.drops.splice(i, 1); add(p, d.it, d.q); to(p, { t: 'got', g: [[d.it, d.q]], src: 'pick' }); } }
  }
  if (secT >= 1) { secT -= 1; weather(t); perSecond(t, night); sleepCheck(); ST.tick(); }
  animals(dt, t, ps); zombies(dt, t, ps, night); pets(dt, t, ps);
  for (const k in G.holes) if (G.holes[k] < t) delete G.holes[k];
  for (let i = G.drops.length - 1; i >= 0; i--) if (t - G.drops[i].t > (G.drops[i].own ? 15 : 5) * 60000) G.drops.splice(i, 1);
  if (t - snapT >= 100) { snapT = t; snapshots(t, night); }
}
function perSecond(t, night) { defend(t); dots(); vidTick(t);
  for (const p of Object.values(G.on)) {
    journal(p); if (p.dead) continue;
    const rest = p.inT && inTentWith(p, 'rest'); const tb = p.inT && tentOf(p), czk = tb ? 1 + D.cozy(tb.furn).lv * 0.25 : 1;
    if (p.sleep) p.en = Math.min(100, p.en + 2 * czk); else if (rest) p.en = Math.min(100, p.en + 0.6 * czk); else if (p.inT || (p.rf = W.roofAt(p.x, p.y))) p.en = Math.max(0, p.en - 0.01); else p.en = Math.max(0, p.en - (bfOn(p, 'calm') ? 0.02 : 0.045)); // 기력 완화: 가만히·걷기로는 약 37분에 다 닳음 (탐험을 마음껏)
    if (!p.inT && !p.sleep) {
      p.rf = p.rf || G.B.some(b => b.t === 'lean' && Math.hypot(b.x - p.x, b.y - p.y) < 62);
      if (p.a === 'r') p.en = Math.max(0, p.en - .03); if (p.sw) p.en = Math.max(0, p.en - .08);
      // 추위: 눈 고원·비·헤엄·밤 → 옷이 막아 주고, 불·온천·텐트에서 녹음
      const bi = W.biomeP(p.x, p.y), warm = D.EQK.reduce((s, k) => s + (D.WARM[p.eq[k]] || 0), 0), wet = ['rain', 'storm'].includes(G.wx.k), L = W.lmAt(p.x / T, p.y / T), spr = L && L.k === 'spring' && Math.hypot(L.x * T - p.x, L.y * T - p.y) < 3.7 * T, fire = G.B.some(b => (b.t === 'campfire' || b.t === 'furnace') && Math.hypot(b.x - p.x, b.y - p.y) < 260);
      let cold = (bi === 6 ? 1.15 : bi === 7 ? .35 : 0) + (night ? .3 : 0) + (wet ? .55 : G.wx.k === 'snow' ? .5 : 0) + (p.sw ? 1.1 : 0); if (hasSet(p, 'snow')) cold *= .5; cold = Math.max(0, cold - warm * .11) * (bfOn(p, 'calm') ? .7 : 1); if (night && !wet && bi !== 6 && !p.sw && cold < .32) cold = 0; if (p.rf) cold = Math.max(0, cold - 1.2); // 지붕 밑은 따뜻함
      if (spr) { p.tp = Math.min(100, p.tp + 8); p.hp = Math.min(maxHp(p), p.hp + 3); p.en = Math.min(100, p.en + .5); if (!p._spr) { p._spr = 1; msg(p, '♨ 따뜻한 온천이에요… 체력이 차올라요', '#ffd6f0'); } } else { p._spr = 0; if (fire) p.tp = Math.min(100, p.tp + 5); else if (cold > 0) p.tp = Math.max(0, p.tp - cold); else p.tp = Math.min(100, p.tp + 1.6); }
      if (p.tp <= 0) { p.hp -= 1; } if (p.tp < 25 && t - (p._cdW || 0) > 20000) { p._cdW = t; msg(p, '🥶 너무 추워요! 모닥불·텐트로 가거나 따뜻한 옷을 입으세요', '#ffb4b4'); }
      if (p.sw && p.en <= 0) { p.hp -= 4; if (t - (p._dwW || 0) > 6000) { p._dwW = t; msg(p, '🌊 힘이 빠져 가라앉아요! 어서 물 밖으로!', '#ffb4b4'); } }
    } else p.tp = Math.min(100, p.tp + 4);
    if (p.psn > t) p.hp -= 1.3;
    if (p.en <= 0) { p.hp -= 0.5; if (!p._enW || t - p._enW > 15000) { p._enW = t; msg(p, '배가 너무 고파요! 음식을 먹으세요', '#ffb4b4'); } }
    else if (p.en > 15 && p.hp < maxHp(p) && !(p.psn > t) && p.tp > 10) p.hp = Math.min(maxHp(p), p.hp + (p.inT ? czk * 0.7 : p.rf ? 0.5 : 0.1) + (bfOn(p, 'regen') ? 0.8 : 0) + fxs1(p, 'reg'));
    if (p.hp > maxHp(p)) p.hp = maxHp(p);
    if (p.hp <= 0) die(p);
    p.dirty = 1; // 숫자(체력·기력)만 바뀜 → 손님 화면은 창을 다시 그리지 않음
    if (p.pet && p.pet.down && t > p.pet.down) { p.pet.down = 0; p.pet.hp = petStats(p.pet).hp; p.pet.x = p.x - 30; p.pet.y = p.y; msg(p, `${jo(p.pet.n, '이', '가')} 기운을 차렸어요`, '#ffd6f0'); }
    if (p.pet && !p.pet.down && p.pet.hp < petStats(p.pet).hp) p.pet.hp = Math.min(petStats(p.pet).hp, p.pet.hp + (p.inT ? 2 : 0.3));
  }
  for (const id in G.dep) if (G.dep[id] < t) delete G.dep[id];
  // 동물 숫자 맞추기
  spawnAnimals(t);
  if (night) spawnZombies(t);
  events(t, night);
  for (const p of Object.values(G.on)) if (p.dirty) sendMe(p);
}
function dropOnDeath(p) {
  const st = p.inv.filter(x => D.I[x[0]].st > 1 && !D.KEY.includes(x[0])); /* 이야기 부품은 쓰러져도 안 떨어뜨림 */ for (let k = 0; k < 3 && st.length; k++) { const s0 = st.splice(ri(0, st.length - 1), 1)[0], q = Math.ceil(s0[1] / 2); if (take(p, s0[0], q)) G.drops.push({ id: nid++, it: s0[0], q, x: p.x + rnd(-50, 50), y: p.y + rnd(-50, 50), t: now() + 5 * 60000, own: p.n }); }
}
function die(p) { if (p.dead) return; p.psn = 0; { const ck = G.st ? G.st.s * 10 + G.st.c : 0; if (p.fk !== ck) { p.fk = ck; p.fn = 0; } p.fn = (p.fn || 0) + 1; if (p.fn === 3) msg(p, '💪 이 숲에 익숙해지고 있어요. 이번 장이 끝날 때까지 덜 아파요', '#b9f08a'); } const nb = newbie(p); if (!p.inT && !nb) dropOnDeath(p); p.dead = now() + 5000; p.hp = 0; p.act = null; p.inT = null; p._s = {}; cancelTrade(p); msg(p, nb ? '쓰러졌어요… 물건은 그대로예요. 지도에 표시된 촬영 짐에서 무기와 옷을 찾아 보세요!' : '쓰러졌어요… 가진 물건 일부를 그 자리에 떨어뜨렸어요 (10분 안에 주우러 가세요). 5초 뒤에 텐트(또는 처음 장소)에서 깨어나요', '#ffb4b4'); sendMe(p); }
function respawn(p) {
  p.dead = 0; p.tp = 100; p.safe = now() + 20000; p.hp = Math.round(maxHp(p) * (newbie(p) ? 1 : 0.6)); p.en = Math.max(p.en, 80); p.sleep = null;
  const b = p.home && G.B.find(b => b.sid === p.home); if (b) outOf(p, b); else [p.x, p.y] = W.spawnPoint(); tele(p); sendMe(p);
}
// ── 동물 ──
const VIEW = 2700; // 서로 보이는 거리(px) 약 67m
function spawnAnimals(t) {
  const ps = Object.values(G.on).filter(p => !p.inT && !p.dead);
  G.A = G.A.filter(a => ps.some(p => Math.hypot(p.x - a.x, p.y - a.y) < 4600) || t - a.born < 20000);
  for (const p of ps) {
    if (G.A.filter(a => Math.hypot(p.x - a.x, p.y - a.y) < 3600).length >= 15) continue;
    for (let tr = 0; tr < 3; tr++) {
      const an = Math.random() * 6.283, rr = rnd(1300, 3400), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; if (x < 4000 || y < 4000 || x > W.WM * T - 4000 || y > W.WM * T - 4000) continue;
      const bi = D.BIOA[W.BIO[W.biomeP(x, y)]]; if (Math.random() > bi[0] * .5 || W.hit(x, y) || W.hPx(x, y) < .4 || W.slope(x / T, y / T) > .8 || ps.some(q => Math.hypot(q.x - x, q.y - y) < 1200)) continue;
      const calm = Math.hypot(x / T - W.CM, y / T - W.CM) < 130, L = Object.entries(bi[1]).filter(([k]) => !(calm && ['wolf', 'bear', 'snake'].includes(k))); let s = L.reduce((a, b) => a + b[1], 0), r = Math.random() * s, sp = 'rabbit'; for (const [k, w] of L) { r -= w; if (r <= 0) { sp = k; break; } }
      const n = sp === 'deer' ? ri(1, 3) : sp === 'wolf' ? (Math.random() < .35 ? 2 : 1) : sp === 'rabbit' ? ri(1, 2) : 1; for (let k = 0; k < n; k++) spawnA(sp, x + rnd(-90, 90) * (k ? 1 : 0), y + rnd(-90, 90) * (k ? 1 : 0)); break;
    }
  }
}
function turn(e, vx, vy, dt, k) { const w = Math.atan2(vx, vy); let d = w - (e.r || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); e.r = (e.r || 0) + d * Math.min(1, dt * (k || 9)); }
function stepE(e, vx, vy, dt) { if (e.slw > now()) { vx *= .45; vy *= .45; } if (e.stn > now()) vx = vy = 0; let [nx, ny] = W.moveSlide(e.x, e.y, vx * dt, vy * dt), moved = Math.hypot(nx - e.x, ny - e.y); if (e.z && e.tg && moved < Math.hypot(vx, vy) * dt * .3) { [nx, ny] = W.moveSlide(e.x, e.y, vx * dt * .4, vy * dt * .4, false, 1); moved = Math.hypot(nx - e.x, ny - e.y); } /* 좀비도 절벽을 기어오름 */ e.x = nx; e.y = ny; if (vx || vy) turn(e, vx, vy, dt); e.v = moved / Math.max(dt, .01); e.mv = moved > 0.5 ? 1 : 0; return moved; }
// 나무에 걸리면 옆으로 돌아서 감
function chase(e, tx, ty, sp, dt, t) { const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1; let ux = dx / l, uy = dy / l; if (e.side > t) { const c = Math.cos(e.sa), s = Math.sin(e.sa); [ux, uy] = [ux * c - uy * s, ux * s + uy * c]; } const m = stepE(e, ux * sp, uy * sp, dt); if (m < sp * dt * .35 && !(e.side > t)) { e.side = t + 700 + Math.random() * 500; e.sa = (Math.random() < .5 ? 1 : -1) * (1 + Math.random() * .7); } return m; }
const newbie = p => G.day <= 2 || p.och.size < 4; // 처음 며칠은 덜 아프고, 쓰러져도 물건을 안 떨어뜨림
function bite(e, p, base, t, o) { if (p.safe > t) return; if (p.sleep) { p.sleep = null; msg(p, '무언가에 놀라 깼어요!', '#ff8a8a'); } if (newbie(p)) base *= .6; if (p.fn > 2 && G.st && p.fk === G.st.s * 10 + G.st.c) base *= 1 - Math.min(.5, (p.fn - 2) * .12); /* 한 장에서 여러 번 쓰러지면 덜 아픔 */ if (hasSet(p, 'knight')) base *= .8; if (hasSet(p, 'dragon')) base *= .65; if (hasSet(p, 'royal')) base *= .75; if (e.z) base *= 1 - Math.min(.5, fxs1(p, 'zd') + (hasSet(p, 'bone') ? .25 : 0)); const dmg = Math.max(2, Math.round(base) - def(p)); p.hp -= dmg; p.dirty = 1; fx('dmg', p.x, p.y, { v: dmg, me: 1, z: 66, by: e.id }); if (o && o.psn && Math.random() < .6) { p.psn = t + 12000; msg(p, '🐍 독에 물렸어요! 약초나 약초 차로 풀 수 있어요', '#ff8a8a'); } if (p.hp <= 0) die(p); else sendMe(p); }
function animals(dt, t, ps) {
  const night = isNight();
  for (let i = G.A.length - 1; i >= 0; i--) { const a = G.A[i]; if (a.until && t > a.until && !a.agro) { fx('poof', a.x, a.y); G.A.splice(i, 1); } }
  for (const a of G.A) {
    const A = D.ANI[a.sp], pf = a.flee > t; a.v = 0;
    if (A.flee && !pf && t > (a.seeT || 0)) { a.seeT = t + 250; for (const p of ps) { if (p.inT || p.dead || a.calm > t) continue; const d = dist(p, a), k = p.a === 'r' ? 1.35 : p.a === 'i' ? .45 : p.a === 'w' ? .8 : 1; if (d < A.see * k) { a.flee = t + (A.shy ? 1800 : 2600); a.fx = p.x; a.fy = p.y; break; } } for (const w of G.A) if (!(a.flee > t) && (w.sp === 'wolf' || w.sp === 'bear') && dist(w, a) < 420) { a.flee = t + 2600; a.fx = w.x; a.fy = w.y; break; } }
    if (a.flee > t) { const dx = a.x - a.fx, dy = a.y - a.fy, l = Math.hypot(dx, dy) || 1, z = Math.sin(t / 420 + a.x * .01) * .5, c = Math.cos(z), s = Math.sin(z); const ux = dx / l * c - dy / l * s, uy = dx / l * s + dy / l * c; if (chase(a, a.x + ux * 300, a.y + uy * 300, A.spd * (a.sp === 'deer' ? 1 : .96), dt, t) < .3) a.fx += rnd(-90, 90); continue; }
    // 사나운 동물은 가까이 오면 먼저 덤빔 (늑대는 밤에 더 멀리서)
    if (A.ag && !a.agro && !(a.calm > t) && t > (a.agT || 0)) { a.agT = t + 300; let bd = A.ag * ((a.sp === 'wolf' && night) ? 1.7 : 1); for (const p of ps) { if (p.inT || p.dead || p.safe > t) continue; const d = (hasSet(p, 'shadow') ? 2 : hasSet(p, 'hunt') ? 1.54 : 1) * dist(p, a) * (p.a === 'r' ? .75 : p.a === 'i' ? 1.25 : 1); if (d < bd && !nearFire(p.x, p.y, 230)) { bd = d; a.agro = p; } } if (a.agro) { a.warn = a.sp === 'snake' ? 0 : t + 900; fx(a.sp === 'bear' ? 'roar' : a.sp === 'snake' ? 'hiss' : 'growl', a.x, a.y); } }
    const p = a.agro;
    if (p && G.on[p.id] === p && !p.dead && !p.inT && dist(a, p) < (a.sp === 'snake' ? 260 : a.ev ? 2400 : 1100)) {
      const dd = dist(a, p), rg = A.rg || 56; if (a.warn > t) { turn(a, p.x - a.x, p.y - a.y, dt); continue; }
      if (a.sp !== 'bear' && a.sp !== 'awolf' && nearFire(p.x, p.y, 170) && dd > 100) { if (!a.ev || Math.random() < .01) a.agro = null; a.calm = t + 6000; continue; } // 불을 무서워함
      if (p.sw && dd > rg) { turn(a, p.x - a.x, p.y - a.y, dt); if (W.hPx(a.x, a.y) < .2) { a.calm = t + 5000; a.agro = null; } else chase(a, p.x, p.y, A.spd * .5, dt, t); continue; }
      if (dd > rg * .9) chase(a, p.x, p.y, A.spd, dt, t); else turn(a, p.x - a.x, p.y - a.y, dt, 14);
      if (dd < rg && t - (a.atkT || 0) > (a.sp === 'bear' ? 1500 : 1150)) { a.atkT = t; a.a = t; const w = a; setTimeout(() => { if (!w.dead && !p.dead && !p.inT && dist(w, p) < rg + 34) bite(w, p, A.atk * 1.7, now(), A); }, 320); }
      continue;
    } else if (a.agro) { a.agro = null; a.calm = t + 4000; }
    if (t > a.wt) { a.wt = t + rnd(2500, 7000); if (Math.random() < 0.5) { const an = Math.random() * 6.283, sp = A.spd * (.18 + Math.random() * .1); a.vx = Math.cos(an) * sp; a.vy = Math.sin(an) * sp; } else a.vx = a.vy = 0; }
    if (a.vx || a.vy) { if (stepE(a, a.vx, a.vy, dt) < 0.1) { a.vx = -a.vx; a.vy = -a.vy; } } else a.mv = 0;
  }
}
// ── 좀비 (밤) ──
function spawnZombies(t) {
  const dn = dayNo(); if (G.st && G.st.w) return; // 마지막 밤에는 몰려오는 무리만
  for (const p of Object.values(G.on)) {
    if (p.inT || p.dead) continue;
    const bm = bloodMoon(), near = G.Z.filter(z => dist(z, p) < 2300).length, cap = Math.min(10, 3 + Math.floor(dn / 2)) + (bm ? 4 : 0) + (W.biomeP(p.x, p.y) === 8 ? 3 : 0), first = dn === 1 && Math.hypot(p.x / T - W.CM, p.y / T - W.CM) < 260; if (first && near >= 2) continue;
    if (near >= cap || Math.random() > (bm ? 0.4 : 0.24)) continue;
    let k = 'z1'; const r = Math.random();
    if (dn >= 2 && G.kingNight !== dn && Math.random() < 0.012 * Math.min(4, dn)) { k = 'zk'; G.kingNight = dn; all({ t: 'msg', m: '⚠ 땅이 울려요… 좀비 왕이 나타났어요!', c: '#ff8a8a' }); }
    else if (dn >= 2 && r < Math.min(0.3, 0.06 + dn * 0.03) * (bm ? 1.5 : 1)) k = 'z3'; else if (r < (dn >= 2 ? 0.5 : 0.35)) k = 'z2';
    for (let tr = 0; tr < 12; tr++) {
      const an = Math.random() * 6.283, rr = rnd(1000, 1600), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr;
      if (W.hit(x, y) || nearFire(x, y, 420) || Object.values(G.on).some(q => dist(q, { x, y }) < 850)) continue;
      const z = spawnZ(k, x, y, null); z.dz = 0; break; // 날이 갈수록 강해짐
    }
  }
}
const deepAt = e => { const b = W.biomeP(e.x, e.y); return b === 1 || b === 8; };
const nearFire = (x, y, r) => G.B.some(b => (b.t === 'campfire' || D.I[b.t].tent || (r > 300 && (b.t === 'torch' || b.t === 'hfloor'))) && Math.hypot(b.x - x, b.y - y) < (b.t === 'campfire' ? r : r * 0.7));
function zombies(dt, t, ps, night) {
  for (let i = G.Z.length - 1; i >= 0; i--) {
    const z = G.Z[i], Z = D.ZOM[z.z]; z.v = 0;
    if (!night && !z.burn && !(z.dz && (z.sun > t || deepAt(z)))) { z.burn = t + 3000; }
    if (z.burn && t > z.burn) { fx('poof', z.x, z.y); G.Z.splice(i, 1); continue; }
    if (z.burn) { z.hp -= dt * z.hpM * 0.3; z.mv = 0; continue; }
    if (!ps.some(p => dist(p, z) < 4200)) { G.Z.splice(i, 1); continue; }
    let tg = z.tg && G.on[z.tg.id] === z.tg && !z.tg.dead && !z.tg.inT && dist(z.tg, z) < 2600 ? z.tg : null;
    if (!tg && t > (z.seeT || 0)) { z.seeT = t + 400; let bd = 1050; for (const p of ps) { if (p.dead || p.inT) continue; const d = (hasSet(p, 'shadow') ? 2 : 1) * dist(p, z) * (p.a === 'r' ? .75 : p.a === 'i' ? 1.3 : 1); if (d < bd) { bd = d; tg = p; } } if (tg) fx('moan', z.x, z.y); }
    z.tg = tg;
    if (tg) {
      const d = dist(tg, z), rg = Z.rg;
      // 모닥불 근처에는 약한 좀비(1·2등급)가 들어오지 못함
      if ((z.z === 'z1' || z.z === 'z2') && nearFire(tg.x, tg.y, 240)) { const b = G.B.find(b => b.t === 'campfire' && Math.hypot(b.x - z.x, b.y - z.y) < 420); if (b) { const l = Math.hypot(z.x - b.x, z.y - b.y) || 1; stepE(z, (z.x - b.x) / l * Z.spd, (z.y - b.y) / l * Z.spd, dt); } else { turn(z, tg.x - z.x, tg.y - z.y, dt); if (d > 620) chase(z, tg.x, tg.y, Z.spd * .6, dt, t); } continue; }
      if (tg.sw && W.hPx(z.x, z.y) < .3) { turn(z, tg.x - z.x, tg.y - z.y, dt); continue; }
      if (d > rg * .92 && t > (z.bT || 0) && G.hC && G.hC.length && d < 900) { z.bT = t + 1200; const px = z._bx, py = z._by; z._bx = z.x; z._by = z.y; if (px != null && Math.hypot(px - z.x, py - z.y) < Z.spd * .55) { const ux = (tg.x - z.x) / d, uy = (tg.y - z.y) / d; let b = null, bs = 1e9; for (const h of G.B) { if (W.BUILD[h.t].h !== 'e' || h.op) continue; const hd = Math.hypot(h.x - z.x, h.y - z.y); if (hd > 82) continue; const sc = hd - ((h.x - z.x) * ux + (h.y - z.y) * uy) * .8 - (W.BUILD[h.t].gap ? 14 : 0); if (sc < bs) { bs = sc; b = h; } } if (b) { z.a = t; z.atkT = t; z.hold = t + 1100; b.hp -= Z.atk * (z.z === 'z3' || z.z === 'zk' ? .8 : .5) * (G.day <= 2 ? .5 : 1); fx('knock', b.x, b.y); if (b.hp <= 0) breakH(b, '좀비에게'); else if (t - (b._w || 0) > 4000) { b._w = t; syncB(); const o = Object.values(G.on).find(q => q.n === b.own); if (o && t - (o._bw || 0) > 15000) { o._bw = t; msg(o, '🧟 좀비가 은신처를 부수고 있어요!', '#ff8a8a'); } } } } }
      if (z.hold > t) { turn(z, tg.x - z.x, tg.y - z.y, dt); continue; }
      if (d > rg * .92) chase(z, tg.x, tg.y, Z.spd, dt, t); else turn(z, tg.x - z.x, tg.y - z.y, dt, 12);
      if (d < rg && t - (z.atkT || 0) > (z.z === 'z2' ? 950 : 1300)) { z.atkT = t; z.a = t; const p = tg; setTimeout(() => { if (!z.dead && !z.burn && !p.dead && !p.inT && dist(z, p) < rg + 30) bite(z, p, Z.atk * (z.am || 1), now()); }, 380); }
    } else { if (t > z.wt) { z.wt = t + rnd(2500, 6000); const an = Math.random() * 6.283; const k = Math.random() < .3 ? 0 : .45; z.vx = Math.cos(an) * Z.spd * k; z.vy = Math.sin(an) * Z.spd * k; } stepE(z, z.vx || 0, z.vy || 0, dt); }
  }
}
// ── 펫: 주인 따라다니며 같이 싸움 ──
function pets(dt, t, ps) {
  for (const p of ps) {
    const pet = p.pet; if (!pet || pet.down) continue; const S = petStats(pet), spd = 300; pet.v = 0;
    if (p.inT || p.dead) { pet.x = p.x - 40; pet.y = p.y + 20; continue; }
    if (dist(pet, p) > 1100) { [pet.x, pet.y] = W.unstick(p.x + Math.sin(p.r) * 70, p.y + Math.cos(p.r) * 70); }
    if (pet.tg && (pet.tg.dead || pet.tg.hp <= 0 || dist(pet.tg, p) > 700)) pet.tg = null;
    if (!pet.tg) { let bd = 420; for (const z of G.Z) { if (z.burn) continue; const d = dist(z, p); if (d < bd) { bd = d; pet.tg = z; } } for (const a of G.A) if (a.agro === p && dist(a, p) < 420) pet.tg = a; }
    if (pet.tg) {
      const e = pet.tg, d = dist(pet, e);
      if (d > 56) chase(pet, e.x, e.y, spd, dt, t); else { turn(pet, e.x - pet.x, e.y - pet.y, dt); if (t - pet.atkT > 900) { pet.atkT = t; pet.a = t; hurt(e, S.atk, { owner: p, x: pet.x, y: pet.y }); } }
      if (e.z && d < 72 && t - (e.patk || 0) > 1500) { e.patk = t; pet.hp -= Math.max(1, D.ZOM[e.z].atk * (e.am || 1) * 0.6); if (pet.hp <= 0) { pet.down = t + 20000; pet.tg = null; msg(p, `${jo(pet.n, '이', '가')} 지쳐서 쉬고 있어요 (20초)`, '#ffb4b4'); fx('poof', pet.x, pet.y); } }
    } else { // 주인 옆 뒤를 따라감 (화면에 살짝 보이게)
      const f = fwd(p.r), gx = p.x + f[0] * 34 - f[1] * 74, gy = p.y + f[1] * 34 + f[0] * 74, d = Math.hypot(gx - pet.x, gy - pet.y);
      if (d > (pet.go ? 26 : 90)) { pet.go = 1; chase(pet, gx, gy, Math.min(spd * (d > 300 ? 1.25 : 1), Math.max(60, d * 2.2)), dt, t); } else { pet.go = 0; pet.mv = 0; }
    }
  }
}
// ── 화면 정보 보내기 (각자 근처 것만) ──
const r2 = v => Math.round((v || 0) * 100) / 100;
function snapshots(t, night) {
  const ps = Object.values(G.on), f = fxs.splice(0), tm = Math.round(tday() * 1e5) / 1e5;
  for (const p of ps) {
    const near = (e, r) => Math.abs(e.x - p.x) < r && Math.abs(e.y - p.y) < r;
    const P = ps.filter(q => q === p || (q.inT === p.inT && (p.inT || near(q, VIEW * 1.6)))).map(q => ({ i: q.id, n: q.n, g: q.g, x: Math.round(p.inT ? q.ix : q.x), y: Math.round(p.inT ? q.iy : q.y), r: r2(q.r), j: Math.round(q.j || 0), a: q.a, sw: q.sw || 0, hp: Math.round(q.hp), hpM: maxHp(q), dead: q.dead ? 1 : 0, act: q.act ? q.act.k : 0, sl: q.sleep ? 1 : 0, hat: q.eq.hat || 0, top: q.eq.top || 0, pants: q.eq.pants || 0, bag: q.eq.bag || 0, sho: q.eq.shoes || undefined, acc: q.eq.acc || undefined, wpn: q.eq.wpn || 0, tl: q.act && q.act.k === 'chop' ? axeOf(q) || 'saxe' : q.act && q.act.k === 'pick' ? pickOf(q) || 'pick' : 0, rod: q.eq.rod || 0, cam: q.cam || 0,
      pet: q.pet && !q.pet.down ? { inT: q.inT ? 1 : 0, sp: q.pet.sp, st: q.pet.st, n: q.pet.n, x: Math.round(q.pet.x), y: Math.round(q.pet.y), r: r2(q.pet.r), v: Math.round(q.pet.v || 0), a: t - (q.pet.a || 0) < 300 ? 1 : 0, hp: Math.round(q.pet.hp), hpM: petStats(q.pet).hp } : null }));
    const s = { t: 's', P, tm, night: night ? 1 : 0, bm: bloodMoon() ? 1 : 0, day: G.day, wx: [G.wx.k, G.wx.i], slp: [ps.filter(q => q.sleep).length, ps.filter(q => !q.dead).length] };
    if (!p.inT) {
      s.A = G.A.filter(e => near(e, VIEW)).map(a => ({ i: a.id, sp: a.sp, x: Math.round(a.x), y: Math.round(a.y), r: r2(a.r), v: Math.round(a.v || 0), hp: Math.max(0, Math.round(a.hp)), hpM: a.hpM, ag: a.agro ? 1 : 0, a: t - (a.a || 0) < 350 ? 1 : 0, st: stOf(a, t) }));
      s.Z = G.Z.filter(e => near(e, VIEW)).map(z => ({ i: z.id, z: z.z, x: Math.round(z.x), y: Math.round(z.y), r: r2(z.r), v: Math.round(z.v || 0), hp: Math.max(0, Math.round(z.hp)), hpM: z.hpM, a: t - (z.a || 0) < 350 ? 1 : 0, b: z.burn ? 1 : 0, st: stOf(z, t) }));
      // 잘 안 바뀌는 것은 바뀌었을 때(또는 3초마다)만
      const slow = (k, v) => { const j = JSON.stringify(v); p._s = p._s || {}; const o = p._s[k]; if (!o || o[0] !== j || t - o[1] > 3000) { p._s[k] = [j, t]; s[k] = v; } };
      if (p._hv !== G.bv || t - (p._ht || 0) > 9000 || Math.hypot(p.x - (p._hx || 0), p.y - (p._hy || 0)) > 1500) { p._hv = G.bv; p._ht = t; p._hx = p.x; p._hy = p.y; s.HB = (G.hC || []).filter(q => Math.abs(q[2] - p.x) < 6000 && Math.abs(q[3] - p.y) < 6000); }
      slow('B', G.B.filter(b => !isH(b) && near(b, 10000)).map(b => ({ i: b.sid, t: b.t, x: b.x, y: b.y, r: b.r || 0, own: b.own, hp: b.hp && b.hp < 300 ? Math.round(b.hp / 15) : 0, gd: b.gd ? Math.round(Math.min(1, (t - b.gd) / GROW) * 100) / 100 : -1 })));
      const cx = Math.floor(p.x / T / W.CW), cy = Math.floor(p.y / T / W.CH);
      slow('D', Object.keys(G.dep).filter(id => { const [a, b] = id.split('_'); return Math.abs(a - cx) <= 3 && Math.abs(b - cy) <= 3; }).concat([...p.och].map(k => 'O_' + k)));
      slow('H', Object.keys(G.holes).filter(k => { const [a, b] = k.split(','); return Math.abs(a * T - p.x) < 1400 && Math.abs(b * T - p.y) < 1400; }));
      slow('G', G.drops.filter(e => near(e, 1600)).map(d => [d.id, d.it, Math.round(d.x), Math.round(d.y)]));
      s.fx = f.filter(e => near(e, e.k === 'bolt' || e.k === 'howl' || e.k === 'meteor' ? 9000 : 2400));
      if (t - (p._tT || 0) > 1000) { p._tT = t; slow('TT', G.B.filter(b => D.I[b.t].tent || ['workbench', 'campfire', 'garden', 'stbox', 'sbag', 'lean', 'furnace', 'radio', 'helipad', 'beacon'].includes(b.t)).map(b => [Math.round(b.x), Math.round(b.y), b.t, b.own, b.sid])); s.SE = ST.list(p); s.EV = G.ev.map(e => [e.id, e.k, Math.round(e.x), Math.round(e.y), e.k === 'trader' ? e.offers : e.n, e.shop || 0]); s.PL = ps.filter(q => q !== p).map(q => { const b = q.inT && G.B.find(b => b.sid === q.inT) || q; return [q.id, q.n, Math.round(b.x), Math.round(b.y), q.dead ? 1 : 0, q.inT ? 1 : 0]; }); } // 지도: 멀리 있는 친구 위치
    } else s.fx = [];
    to(p, s);
  }
}
const ST = FSTORY.make({ D, W, T, G: () => G, add: (...a) => add(...a), cnt, take, to, msg, all, fx, spawnZ, spawnA, jot, ri, dayNo, sendMe, sendV, syncB, saveAll, treasure, skip: f => { const n = Math.floor((now() - G.t0) / DAY), c = tday(); if (f <= 1 && c >= f) return; G.t0 = now() - (n + f) * DAY; G.day = dayNo(); all({ t: 'tm', t0: G.t0 - now() }); } });
window.FENG = { ST, DAY, start, connect, saveAll, get G() { return G; }, _dbg: { add, G: () => G, hurt, events, spawnA, spawnZ, weather, handle, migrate, tick } };
})();
