// 예정의 숲: 방장(서버) 규칙 — 모든 판정은 여기서
(function () {
const W = window.FW, D = window.FD, T = W.T;
const DAY = 12 * 60000, NIGHT0 = 0.64; // 하루 12분, 0.64부터 밤 (난이도: 밤이 더 김)
const now = () => Date.now();
const jo = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? a : b); };
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
let G = null, saver = null, conns = new Set(), nid = 1;
const ck = (x, y) => Math.floor(x / T / W.CW) * 100 + Math.floor(y / T / W.CH);
function fresh(seed) { return { seed, t0: now() - DAY * 0.08, day: 1, players: {}, B: [], dep: {}, sid: 1 }; }
function start(save, sv) {
  saver = sv; G = save && save.seed ? save : fresh((Math.random() * 4e9) >>> 0);
  G.players = G.players || {}; G.B = G.B || []; G.dep = G.dep || {};
  if (save && save.tday != null) G.t0 = now() - save.tday * DAY; // 저장된 시각 이어가기
  W.setSeed(G.seed); W.DYN.clear(); G.B.forEach(b => occupy(b, 1)); G.day = dayNo(); // 다시 켤 때 '아침이 밝았어요' 잘못 알림 방지
  G.on = {}; G.A = []; G.Z = []; G.drops = []; G.holes = {}; G.trades = {}; G.kingNight = -1; G.ev = [];
  setInterval(tick, 100); setInterval(saveAll, 15000);
}
const tday = () => ((now() - G.t0) / DAY) % 1, dayNo = () => 1 + Math.floor((now() - G.t0) / DAY);
const isNight = () => tday() >= NIGHT0;
function saveAll() {
  if (!G || !saver) return;
  for (const id in G.on) { const p = G.on[id]; G.players[p.n] = pack(p); }
  saver.save({ seed: G.seed, tday: tday() + Math.floor((now() - G.t0) / DAY), players: G.players, B: G.B, dep: G.dep, sid: G.sid });
}
function pack(p) { return { key: p.key || '', g: p.g, x: Math.round(p.x), y: Math.round(p.y), inv: p.inv, eq: p.eq, hp: Math.round(p.hp), en: Math.round(p.en), pet: p.pet ? { sp: p.pet.sp, n: p.pet.n, xp: p.pet.xp } : null, ex: [...p.ex], home: p.home || null, enc: p.enc || {} }; }
// ── 시설이 막는 칸 ──
function occupy(b, on) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const k = (b.tx + i) + ',' + (b.ty + j); if (on) W.DYN.set(k, b.sid); else W.DYN.delete(k); } }
// ── 가방 ──
const slots = p => D.BASE_SLOTS + (p.eq.bag ? D.I[p.eq.bag].slot : 0);
const cnt = (p, it) => p.inv.reduce((s, x) => s + (x[0] === it ? x[1] : 0), 0);
const owns = (p, it) => cnt(p, it) > 0 || Object.values(p.eq).includes(it);
function canAdd(p, it, q) { const st = D.I[it].st; let room = 0; for (const s of p.inv) if (s[0] === it) room += st - s[1]; room += (slots(p) - p.inv.length) * st; return room >= q; }
function add(p, it, q, nodrop) {
  if (!D.I[it] || q <= 0) return 0; const st = D.I[it].st; let left = q;
  for (const s of p.inv) if (left && s[0] === it && s[1] < st) { const k = Math.min(st - s[1], left); s[1] += k; left -= k; }
  while (left && p.inv.length < slots(p)) { const k = Math.min(st, left); p.inv.push([it, k]); left -= k; }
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
  const p = { key: (s && s.key) || key, id: nid++, n, c, g: s ? s.g : (m.g === 'f' ? 'f' : 'm'), x: s ? s.x : sx + rnd(-30, 30), y: s ? s.y : sy, d: 0, a: 'i', hp: s ? s.hp : 100, en: s ? s.en : 100,
    inv: s ? s.inv : [], eq: s ? s.eq : { shovel: 'shovel1' }, ex: new Set(s && s.ex || []), home: s && s.home || null, enc: (s && s.enc) || {}, bf: {}, act: null, lastMv: now(), atkT: 0, hitT: 0, dead: 0, inT: null, dirty: 1 };
  if (!s) { p.inv.push(['apple', 3], ['worm', 2], ['plank', 3]); }
  if (!p.eq.shovel) p.eq.shovel = 'shovel1';
  if (p.hp <= 0) p.hp = 60; [p.x, p.y] = W.unstick(p.x, p.y);
  if (s && s.pet) p.pet = mkPet(p, s.pet.sp, s.pet.n, s.pet.xp);
  G.on[p.id] = p; G.players[n] = pack(p);
  to(p, { t: 'welcome', v: window.FV || '', isNew: !s, id: p.id, seed: G.seed, n, g: p.g, t0: G.t0 - now(), DAY, NIGHT0 });
  sendMe(p); to(p, { t: 'pos', x: p.x, y: p.y });
  all({ t: 'msg', m: `${n}님이 숲에 들어왔어요`, c: '#cfe' });
  if (!s) msg(p, '삽으로 땅을 파서 재료를 모으고, 나뭇조각 6개로 작업대를 만들어 보세요!', '#ffe08a');
  return p;
}
function sendMe(p) {
  p.dirty = 0; const st = p.pet ? petStats(p.pet) : null;
  to(p, { t: 'me', inv: p.inv, eq: p.eq, hp: Math.round(p.hp), hpM: maxHp(p), en: Math.round(p.en), sl: slots(p), def: def(p), atk: atk(p),
    pet: p.pet ? { sp: p.pet.sp, n: p.pet.n, xp: p.pet.xp, st: p.pet.st, hp: Math.round(p.pet.hp), hpM: st.hp, atk: st.atk, down: p.pet.down ? 1 : 0 } : null, ex: [...p.ex], home: p.home, inT: p.inT, sleep: p.sleep ? 1 : 0, enc: p.enc, bf: bfLeft(p) });
}
const encOf = (p, it) => (p.enc && p.enc[it]) || 0;
const bfOn = (p, k) => !!(p.bf && p.bf[k] > now());
const bfLeft = p => { const o = {}, t = now(); for (const k in p.bf || {}) if (p.bf[k] > t) o[k] = Math.ceil((p.bf[k] - t) / 1000); return o; };
const gdef = p => ['hat', 'top', 'pants'].reduce((s, k) => s + (p.eq[k] ? D.I[p.eq[k]].def + encOf(p, p.eq[k]) : 0), 0); // 옷 방어력 (+강화)
const def = p => gdef(p) + (bfOn(p, 'def') ? 5 : 0);
const atk = p => Math.round((5 + (p.eq.wpn ? D.I[p.eq.wpn].atk * (1 + 0.12 * encOf(p, p.eq.wpn)) : 0)) * (bfOn(p, 'pow') ? 1.35 : bfOn(p, 'atk') ? 1.2 : 1));
const maxHp = p => 100 + gdef(p) * 4;
const bloodMoon = () => isNight() && dayNo() % 3 === 0; // 사흘째 밤마다 핏빛 달
// ── 펫 ──
function mkPet(p, sp, n, xp) { const pet = { sp, n: n || D.ANI[sp].n, xp: xp || 0, st: 0, x: p.x - 30, y: p.y + 10, d: 0, a: 'i', atkT: 0, tg: null }; pet.st = petStage(pet.xp); pet.hp = petStats(pet).hp; return pet; }
const petStage = xp => { let s = 0; D.PET_ST.forEach((v, i) => { if (xp >= v.xp) s = i; }); return s; };
function petStats(pet) { const a = D.ANI[pet.sp], m = D.PET_ST[pet.st].m; return { hp: Math.round((40 + a.hp * 0.6) * m), atk: Math.round((4 + a.atk * 0.8 + a.hp / 25) * m) }; }
// ── 행동 처리 ──
function handle(p, m) {
  if (p.dead && !['chat'].includes(m.t)) return;
  switch (m.t) {
    case 'mv': return onMove(p, m);
    case 'dig': return onDig(p, m);
    case 'gather': return onGather(p, m);
    case 'cast': return onCast(p);
    case 'hook': return onHook(p);
    case 'atk': return onAttack(p);
    case 'use': return onUse(p, m.it);
    case 'equip': return onEquip(p, m.it);
    case 'unequip': { const s = m.s; if (!p.eq[s] || s === 'shovel') return; if (s === 'bag' && p.inv.length > D.BASE_SLOTS) return msg(p, '가방을 벗으려면 가방 칸을 먼저 비워 주세요', '#ffb4b4'); if (!canAdd(p, p.eq[s], 1)) return msg(p, '가방에 빈 칸이 없어요', '#ffb4b4'); const it = p.eq[s]; delete p.eq[s]; add(p, it, 1); return sendMe(p); }
    case 'drop': { const q = Math.max(1, Math.min(+m.q || 1, cnt(p, m.it))); if (!take(p, m.it, q)) return; G.drops.push({ id: nid++, it: m.it, q, x: p.x + rnd(-14, 14), y: p.y + 18, t: now() - 4000, own: '', lock: now() + 2500, by: p.n }); return sendMe(p); }
    case 'craft': return onCraft(p, m);
    case 'build': return onBuild(p, m);
    case 'unbuild': return onUnbuild(p, m);
    case 'enter': return onEnter(p, m);
    case 'exit': if (p.inT) { const b = G.B.find(b => b.sid === p.inT); p.inT = null; if (b) { p.x = b.x; p.y = b.y + 22; [p.x, p.y] = W.unstick(p.x, p.y); } to(p, { t: 'pos', x: p.x, y: p.y }); sendMe(p); } return;
    case 'ipos': if (p.inT && !p.sleep) { p.ix = +m.x || 0; p.iy = +m.y || 0; p.d = m.d | 0; p.a = m.a === 'w' ? 'w' : 'i'; } return;
    case 'furn': return onFurn(p, m);
    case 'unfurn': return onUnfurn(p, m);
    case 'mvfurn': return onMvFurn(p, m);
    case 'sleep': return onSleep(p, m);
    case 'tact': return onTact(p, m);
    case 'wake': if (p.sleep) { p.sleep = null; msg(p, '잠에서 깼어요', '#cfe'); sendMe(p); } return;
    case 'stash': return onStash(p, m);
    case 'bopen': { const b = G.B.find(x => x.sid === m.sid && x.t === 'stbox'); if (!b || Math.hypot(b.x - p.x, b.y - p.y) > 170) return msg(p, '보관함 가까이 가세요', '#ffb4b4'); p.boxSid = b.sid; return sendBox(p, b); }
    case 'feed': return onFeed(p, m);
    case 'petname': if (p.pet) { p.pet.n = String(m.n || '').trim().slice(0, 8) || p.pet.n; sendMe(p); msg(p, `펫 이름을 '${p.pet.n}'(이)라고 지었어요`, '#ffd6f0'); } return;
    case 'petfree': if (p.pet) { msg(p, `${jo(p.pet.n, '이', '가')} 숲으로 돌아갔어요`, '#ffd6f0'); fx('leaf', p.pet.x, p.pet.y); p.pet = null; sendMe(p); } return;
    case 'plant': return onPlant(p, m);
    case 'harvest': return onHarvest(p, m);
    case 'chat': { const t = String(m.m || '').slice(0, 60); if (t) all({ t: 'chat', i: p.id, n: p.n, m: t }); return; }
    case 'treq': case 'tacc': case 'toffer': case 'tok': case 'tcancel': return onTrade(p, m);
    case 'ench': return onEnch(p, m);
    case 'dis': return onDis(p, m);
    case 'sort': return onSort(p);
    case 'open': case 'pray': case 'ring': return onSpot(p, m);
    case 'mine': return onMine(p, m);
    case 'npc': return onNpc(p, m);
    case 'home': { const b = G.B.find(b => b.sid === m.sid && D.I[b.t].tent); if (b) { p.home = b.sid; msg(p, '이 텐트를 우리 집으로 정했어요. 쓰러지면 여기서 깨어나요', '#cfe'); sendMe(p); } return; }
  }
}
function onMove(p, m) {
  if (p.inT) return;
  const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return;
  const dt = Math.max(0.05, (now() - p.lastMv) / 1000); p.lastMv = now();
  const d = Math.hypot(x - p.x, y - p.y);
  // 위치 되돌림 연쇄 방지: 막힌 곳이거나 순간이동 수준일 때만 되돌림 (지연으로 조금 앞선 위치는 받아줌)
  if ((W.hit(x, y) && d > 40) || d > 420) { if (now() - (p.corrT || 0) > 400) { p.corrT = now(); to(p, { t: 'pos', x: p.x, y: p.y }); } return; }
  if (d > 14 && p.act && p.act.k !== 'fishwait') p.act = null; // 진짜로 걸어가면 파기 취소 (작은 어긋남은 무시)
  if (d > 6 && p.act && p.act.k === 'fishwait') { p.act = null; to(p, { t: 'fishend' }); }
  p.x = x; p.y = y; p.d = m.d | 0; p.a = m.a === 'w' ? 'w' : 'i';
  for (const [ox, oy] of [[0, 0], [-600, 0], [600, 0], [0, -800], [0, 800]]) { const k = ck(x + ox, y + oy); if (!p.ex.has(k)) p.ex.add(k); } // 화면에 보이는 둘레 구역도 지도에
}
// ── 땅파기 ──
const DIGT = [2600, 2000, 1500, 1000];
// 파기·채집 요청에 폰 위치를 같이 받아 서버 위치를 먼저 맞춤 (마지막 이동이 늦게 와서 취소되는 일 방지)
function syncPos(p, m) { const x = +m.px, y = +m.py; if (isFinite(x) && isFinite(y) && Math.hypot(x - p.x, y - p.y) < 260 && !W.hit(x, y)) { p.x = x; p.y = y; p.lastMv = now(); } }
function onDig(p, m) {
  syncPos(p, m);
  const no = t => { to(p, { t: 'actno' }); return msg(p, t, '#ffb4b4'); };
  if (p.act && p.act.k === 'fishwait') { p.act = null; to(p, { t: 'fishend' }); }
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; // 끝난 행동이 남아 막지 않게
  if (p.act) return to(p, { t: 'act', k: p.act.k, dur: Math.max(200, (p.act.end || now()) - now()) });
  if (p.en < 1) return no('기력이 없어요. 뭔가 먹어야 해요');
  let tx = Math.floor(m.x / T), ty = Math.floor(m.y / T);
  // 폰과 서버 위치가 조금 어긋나도 (인터넷 지연) 내 발밑에서 파게 함
  if (Math.hypot((tx + 0.5) * T - p.x, (ty + 0.5) * T - p.y) > 90) { tx = Math.floor(p.x / T); ty = Math.floor(p.y / T); }
  const g = W.tileAt(tx, ty); if (g < 0 || g === W.G.WATER) return no('물에서는 팔 수 없어요');
  const again = G.holes[tx + ',' + ty] > now(); // 판 자리도 또 팔 수 있음 (조금 덜 나옴)
  const lv = D.I[p.eq.shovel || 'shovel1'].lv, dur = DIGT[lv - 1];
  // 근처 흙더미(보물 자리)
  const c = W.chunk(Math.floor(tx / W.CW), Math.floor(ty / W.CH)); let spot = null;
  if (c) for (const o of c.obj) if (o.t === 'digspot' && !(G.dep[o.id] > now()) && Math.abs(o.x - (tx + 0.5) * T) < 34 && Math.abs(o.y - (ty + 1) * T) < 34) spot = o;
  p.act = { k: 'dig', end: now() + dur, tx, ty, spot: spot && spot.id, again }; p.a = 'd';
  to(p, { t: 'act', k: 'dig', dur });
}
const BIODIG = { deep: { crystal: 2.2, estone: 2, gear: 1.7, bone: 2 }, swamp: { clay: 2.5, salt: 2, jar: 2, worm: 1.5 }, meadow: { potato: 2.2, carrot: 2.2, onion: 2, seed: 1.8, egg: 2 }, lake: { flint: 2.2, jar: 2, clay: 1.6, stone: 1.4 }, forest: { plank: 1.3, feather: 1.8, cotton: 1.3 } };
function digLoot(p, lv, bonus) {
  const c = W.chunk(Math.floor(p.x / T / W.CW), Math.floor(p.y / T / W.CH)), bm = (c && BIODIG[c.bio]) || {};
  const ws = D.DIG.filter(x => x[2] <= lv).map(([it, w]) => {
    let k = w * (1 + (lv - 1) * (D.I[it].k === 'mat' ? 0 : 0.35)) * (bonus && D.I[it].k !== 'mat' ? 2.5 : 1) * (bm[it] || (D.I[it].st === 1 ? bm.gear || 1 : 1));
    const c = cnt(p, it), isGear = D.I[it].st === 1;
    if (isGear) k *= owns(p, it) ? 0.05 : 0.6; // 이미 있는 장비는 거의 안 나옴
    else if (c >= 20) k *= 0.12; else if (c >= 10) k *= 0.4; // 쓸모없이 쌓이지 않게
    return [it, k];
  });
  let s = ws.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [it, k] of ws) { r -= k; if (r <= 0) return it; } return 'worm';
}
function finishDig(p) {
  const a = p.act; p.act = null; p.a = 'i'; p.en = Math.max(0, p.en - 2);
  G.holes[a.tx + ',' + a.ty] = now() + 6 * 60000;
  const lv = D.I[p.eq.shovel || 'shovel1'].lv; const got = [];
  const n = a.spot ? ri(2, 3) : a.again ? 1 : (Math.random() < 0.06 + lv * 0.04 + (bfOn(p, 'luck') ? 0.3 : 0) ? 2 : 1);
  for (let i = 0; i < n; i++) { const it = digLoot(p, lv, !!a.spot); const q = D.I[it].k === 'mat' && Math.random() < 0.25 + lv * 0.1 ? 2 : 1; add(p, it, q); got.push([it, q]); }
  if (a.spot) G.dep[a.spot] = now() + 10 * 60000;
  fx('dirt', (a.tx + 0.5) * T, (a.ty + 0.8) * T); to(p, { t: 'got', g: got, src: 'dig' }); sendMe(p);
}
// ── 채집 ──
function findObj(id) { const [cx, cy] = String(id).split('_').map(Number); const c = W.chunk(cx, cy); return c && c.obj.find(o => o.id === id); }
function onGather(p, m) {
  syncPos(p, m);
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return; const o = findObj(m.id); if (!o) return; const g = D.GATHER[o.t]; if (!g) return;
  if (Math.hypot(o.x - p.x, o.y - p.y) > 130) { to(p, { t: 'actno' }); return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); }
  if (G.dep[o.id] > now()) { to(p, { t: 'actno' }); return msg(p, '아직 다시 자라는 중이에요', '#ffb4b4'); }
  p.act = { k: 'gather', end: now() + 700, id: o.id }; p.a = 'g'; to(p, { t: 'act', k: 'gather', dur: 700 });
}
function finishGather(p) {
  const a = p.act; p.act = null; p.a = 'i'; const o = findObj(a.id); if (!o || G.dep[o.id] > now()) return; const g = D.GATHER[o.t];
  G.dep[o.id] = now() + g.re * 1000 * rnd(1.2, 1.7); // 난이도: 열매가 더 늦게 다시 열림
  if (g.bee && Math.random() < 0.6) { p.en = Math.max(0, p.en - 12); p.hp = Math.max(1, p.hp - 6); fx('bees', o.x, o.y - 120); msg(p, '앗, 벌에 쏘였어요! 기력 -8', '#ffb4b4'); }
  give(p, g.get, 'gather'); fx('leaf', o.x, o.y - 40); sendMe(p);
}
// ── 낚시 ──
function onCast(p) {
  if (p.act) return; if (!p.eq.rod) return msg(p, '낚싯대가 필요해요 (작업대에서 만들기)', '#ffb4b4');
  if (!take(p, 'worm', 1)) return msg(p, '미끼(지렁이)가 없어요. 땅을 파면 나와요', '#ffb4b4');
  const w = W.nearWater(p.x, p.y, 2); if (!w) { add(p, 'worm', 1); return msg(p, '물가에서 낚시할 수 있어요', '#ffb4b4'); }
  const lv = D.I[p.eq.rod].lv; p.en = Math.max(0, p.en - 0.5);
  p.act = { k: 'fishwait', bite: now() + rnd(2500, 7000) - lv * 500, wx: w[0], wy: w[1] }; p.a = 'f';
  to(p, { t: 'act', k: 'fish', wx: w[0], wy: w[1] }); sendMe(p);
}
function onHook(p) {
  const a = p.act; if (!a || a.k !== 'fishwait') return;
  p.act = null; p.a = 'i';
  if (!a.bitten || now() > a.bitten + 1150) { to(p, { t: 'fishend', miss: 1 }); return msg(p, a.bitten ? '놓쳤어요! 찌가 움직일 때 바로 당기세요' : '너무 일찍 당겼어요', '#ffb4b4'); }
  const lv = D.I[p.eq.rod].lv;
  const ws = D.FISH.filter(f => f[2] <= lv).map(([it, w]) => [it, w * (['koi', 'ghostfish', 'moonfish', 'sturgeon', 'pike', 'fchest'].includes(it) ? 1 + (lv - 1) * 0.5 : 1) * (cnt(p, it) >= 15 ? 0.3 : 1)]);
  let s = ws.reduce((x, y) => x + y[1], 0), r = Math.random() * s, got = 'minnow'; for (const [it, k] of ws) { r -= k; if (r <= 0) { got = it; break; } }
  add(p, got, 1); fx('splash', a.wx, a.wy); to(p, { t: 'fishend', got }); to(p, { t: 'got', g: [[got, 1]], src: 'fish' }); sendMe(p);
}
// ── 쓰기(먹기·열기) ──
function onUse(p, it) {
  const d = D.I[it]; if (!d || cnt(p, it) < 1) return;
  if (d.open) {
    if (it === 'fchest') { take(p, it, 1); const g = []; for (let i = 0; i < 2; i++) { let s = D.CHEST.reduce((a, b) => a + b[1] * (D.I[b[0]].st === 1 && owns(p, b[0]) ? 0.2 : 1), 0), r = Math.random() * s; for (const [k, w] of D.CHEST) { r -= w * (D.I[k].st === 1 && owns(p, k) ? 0.2 : 1); if (r <= 0) { g.push([k, 1]); break; } } } g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'chest' }); return sendMe(p); }
    if (it === 'msgbottle') { take(p, it, 1); const tips = ['"좀비 왕의 왕관 조각으로 요새 텐트를 지을 수 있다…"', '"황금 낚싯대라면 달빛 물고기를 낚을 수 있다…"', '"흙더미를 파면 더 좋은 것이 나온다…"', '"모닥불 곁에는 약한 좀비가 다가오지 못한다…"', '"펫에게 성장 사료를 주면 빨리 큰다…"']; msg(p, '편지: ' + tips[ri(0, tips.length - 1)], '#ffe08a'); return give(p, [['crystal', 0, 1], ['rope', 1, 2], ['candle', 0, 1]], 'bottle') && sendMe(p); }
  }
  if (d.e == null && d.h == null) return;
  take(p, it, 1); p.en = Math.min(100, p.en + (d.e || 0)); p.hp = Math.min(maxHp(p), p.hp + (d.h || 0));
  if (d.bf) { const [k, sec] = d.bf, B = D.BF[k]; p.bf = p.bf || {}; p.bf[k] = Math.max(p.bf[k] || 0, now()) + sec * 1000; if (p.bf[k] - now() > 600000) p.bf[k] = now() + 600000; msg(p, `${B.ic} ${B.n}! ${Math.round(sec / 60 * 10) / 10}분 동안 ${B.d}`, '#ffe08a'); }
  fx('eat', p.x, p.y - 96); sendMe(p);
}
const SLOTOF = k => ({ shovel: 'shovel', rod: 'rod', wpn: 'wpn', hat: 'hat', top: 'top', pants: 'pants', bag: 'bag' })[k];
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
  if (!r.free && !near(p, 'workbench', 190) && !(r.cat === '요리' && inTentWith(p, 'cook'))) return msg(p, '작업대 가까이에서 만들 수 있어요', '#ffb4b4');
  if (r.fire && !near(p, 'campfire', 170)) return msg(p, '모닥불 곁에서 만들 수 있어요', '#ffb4b4');
  let made = 0;
  for (let k = 0; k < times; k++) {
    const have = (it, q) => cnt(p, it) >= q || (q === 1 && Object.values(p.eq).includes(it));
    if (!Object.entries(r.inp).every(([it, q]) => have(it, q))) break;
    let freed = null; // 장착 중인 삽·낚싯대를 재료로 쓰면 새 것을 바로 장착
    Object.entries(r.inp).forEach(([it, q]) => { if (cnt(p, it) >= q) take(p, it, q); else { const s = Object.keys(p.eq).find(k => p.eq[k] === it); delete p.eq[s]; freed = s; } });
    const os = SLOTOF(D.I[r.out].k); if (freed && os === freed && !p.eq[os]) p.eq[os] = r.out; else add(p, r.out, r.q); made++;
    if (!p.eq.shovel) { const sh = p.inv.find(x => D.I[x[0]].k === 'shovel'); if (sh) { take(p, sh[0], 1); p.eq.shovel = sh[0]; } else p.eq.shovel = 'shovel1'; }
  }
  if (!made) return msg(p, '재료가 부족해요', '#ffb4b4');
  to(p, { t: 'got', g: [[r.out, r.q * made]], src: 'craft' }); fx('leaf', p.x, p.y - 70); sendMe(p);
}
// ── 시설 짓기 ──
function onBuild(p, m) {
  const it = m.it, d = D.I[it], bd = W.BUILD[it]; if (!d || !bd || cnt(p, it) < 1 || p.inT) return;
  const [w, h] = bd.fp; const tx0 = Math.round(m.x / T - w / 2), ty1 = Math.floor(m.y / T); const ty0 = ty1 - h + 1;
  if (Math.hypot((tx0 + w / 2) * T - p.x, (ty1 + 1) * T - p.y) > 600) return msg(p, '너무 멀어요', '#ffb4b4');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = tx0 + i, Y = ty0 + j, g = W.tileAt(X, Y);
    if (g < 0 || g === W.G.WATER || W.blockedT(X, Y)) return msg(p, '여기는 막혀 있어 지을 수 없어요', '#ffb4b4');
    if (g === W.G.PATH) return msg(p, '길 위에는 지을 수 없어요 (길이 막히지 않게)', '#ffb4b4');
  }
  if (W.covered(tx0, ty1, w)) return msg(p, '바로 앞에 나무가 있어 가려져요. 다른 자리를 고르세요', '#ffb4b4');
  if (!W.buildClear(tx0, ty0, w, h)) return msg(p, '다른 시설이나 나무와 너무 붙어 있어요. 한 칸 띄워 주세요', '#ffb4b4');
  if (!W.placeOK(it, tx0, ty0, w, h, G.B)) return msg(p, '나무·바위·다른 시설과 그림이 겹쳐요. 조금 떨어진 곳에 지어 주세요', '#ffb4b4');
  // 사람·동물이 그 자리에 있으면 안 됨
  const box = { x0: tx0 * T - 12, x1: (tx0 + w) * T + 12, y0: ty0 * T - 8, y1: (ty1 + 1) * T + 8 };
  const inside = e => e.x > box.x0 && e.x < box.x1 && e.y > box.y0 && e.y < box.y1;
  if (Object.values(G.on).some(q => !q.inT && inside(q))) return msg(p, '그 자리에 사람이 있어요', '#ffb4b4');
  // 시설 앞(입구)은 비워 둠
  for (let i = 0; i < w; i++) if (W.blockedT(tx0 + i, ty1 + 1) && i === (w >> 1)) return msg(p, '입구 앞이 막혀 있어요', '#ffb4b4');
  take(p, it, 1);
  const b = { sid: G.sid++, t: it, tx: tx0, ty: ty0, w, h, x: (tx0 + w / 2) * T, y: (ty1 + 1) * T - 4, own: p.n, furn: [], stash: [] };
  if (it === 'garden') b.gd = null;
  if (it === 'stbox') b.stash = [];
  G.B.push(b); occupy(b, 1);
  if (d.tent && !p.home) p.home = b.sid;
  fx('leaf', b.x, b.y - 30); msg(p, `${jo(d.n, '을', '를')} 지었어요!`, '#cfe'); sendMe(p); saveAll();
}
function onUnbuild(p, m) {
  const b = G.B.find(b => b.sid === m.sid); if (!b) return; if (b.own !== p.n) return msg(p, '지은 사람만 거둘 수 있어요', '#ffb4b4');
  if (Math.hypot(b.x - p.x, b.y - p.y) > 160) return;
  if (Object.values(G.on).some(q => q.inT === b.sid)) return msg(p, '안에 사람이 있어요', '#ffb4b4');
  if (b.t === 'stbox' && b.stash.length) return msg(p, '보관함을 먼저 비워 주세요', '#ffb4b4');
  const back = [[b.t, 1]].concat(b.furn.map(f => [f[0], 1])).concat(b.stash);
  if (!back.every(([it, q]) => canAdd(p, it, q))) { if (!canAdd(p, b.t, 1)) return msg(p, '가방 칸이 부족해요', '#ffb4b4'); }
  occupy(b, 0); G.B.splice(G.B.indexOf(b), 1); back.forEach(([it, q]) => add(p, it, q));
  for (const id in G.on) if (G.on[id].home === b.sid) G.on[id].home = null;
  msg(p, `${jo(D.I[b.t].n, '을', '를')} 거뒀어요`, '#cfe'); sendMe(p); saveAll();
}
// ── 텐트 안 ──
const ROOM = { 1: [7, 5], 2: [9, 6], 3: [11, 7] };
function onEnter(p, m) {
  const b = G.B.find(b => b.sid === m.sid); if (!b || !D.I[b.t].tent) return;
  if (Math.hypot(b.x - p.x, b.y - p.y) > 190) return msg(p, '텐트 입구(앞쪽)로 조금 더 가까이 가세요', '#ffb4b4');
  if (p.act) p.act = null; p.inT = b.sid; const [rw, rh] = ROOM[D.I[b.t].tent]; p.ix = rw / 2 * 72; p.iy = rh * 72 - 30;
  sendTent(p, b); sendMe(p);
}
function sendTent(p, b) { const [rw, rh] = ROOM[D.I[b.t].tent]; to(p, { t: 'tent', sid: b.sid, tt: b.t, own: b.own, rw, rh, furn: b.furn, stash: b.stash, x: p.ix, y: p.iy }); }
function tentOf(p) { return p.inT && G.B.find(b => b.sid === p.inT); }
const CELLP = 72;
function furnOk(b, it, x, y, skip) {
  const [rw, rh] = ROOM[D.I[b.t].tent], W2 = rw * CELLP, H2 = rh * CELLP, [hw, dp] = D.FSZ[it] || [30, 22], flat = D.I[it].flat;
  if (x - hw < 6 || x + hw > W2 - 6 || y - dp < CELLP * 1.2 || y > H2 - 6) return false;
  if (!flat && y > H2 - CELLP * 0.85 && Math.abs(x - W2 / 2) < CELLP * 0.9 + hw) return false; // 문 앞은 비움
  for (let i = 0; i < b.furn.length; i++) { if (i === skip) continue; const f = b.furn[i], F = D.FSZ[f[0]] || [30, 22]; if (!!D.I[f[0]].flat !== !!flat) continue; if (Math.abs(f[1] - x) < F[0] + hw - 4 && Math.abs(f[2] - y) < Math.max(F[1], dp) + 2) return false; }
  return true;
}
function onFurn(p, m) {
  const b = tentOf(p); if (!b) return msg(p, '가구는 텐트 안에서 놓을 수 있어요', '#ffb4b4'); const d = D.I[m.it]; if (!d || d.k !== 'furn' || cnt(p, m.it) < 1) return;
  const x = Math.round(+m.x), y = Math.round(+m.y); if (!isFinite(x) || !isFinite(y)) return;
  if (b.furn.length >= 40) return msg(p, '가구를 더 놓을 수 없어요', '#ffb4b4');
  if (!furnOk(b, m.it, x, y, -1)) return msg(p, '거기는 다른 가구나 벽·문에 걸려요', '#ffb4b4');
  take(p, m.it, 1); b.furn.push([m.it, x, y]); for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b); sendMe(p);
}
function onMvFurn(p, m) {
  const b = tentOf(p); if (!b) return; const i = m.i | 0, f = b.furn[i]; if (!f) return;
  const x = Math.round(+m.x), y = Math.round(+m.y); if (!furnOk(b, f[0], x, y, i)) return msg(p, '거기는 다른 가구나 벽·문에 걸려요', '#ffb4b4');
  f[1] = x; f[2] = y; for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b);
}
// ── 잠자기: 밤에 침대에서 자면 아침 (모두 자면) ──
function onSleep(p, m) {
  const b = tentOf(p); if (!b) return; const f = b.furn.find(f => D.I[f[0]].rest && Math.hypot(f[1] - p.ix, f[2] - p.iy) < 110); if (!f) return msg(p, '침대 가까이에서 잘 수 있어요', '#ffb4b4');
  const td = tday(); if (td < 0.6) return msg(p, '아직 졸리지 않아요. 저녁(오후 5시쯤)부터 잘 수 있어요', '#ffe08a');
  p.sleep = { x: f[1], y: f[2] }; p.ix = f[1]; p.iy = f[2] - 8; msg(p, '잠자리에 들었어요… Zzz', '#cfe'); sendMe(p);
}
function onTact(p, m) {
  const b = tentOf(p); if (!b) return; const i = m.i | 0, f = b.furn[i]; if (!f || Math.hypot(f[1] - p.ix, f[2] - p.iy) > 120) return; const t = now(); f[4] = f[4] || 0;
  const cz = D.cozy(b.furn).lv;
  if (m.flip) { f[3] = f[3] ? 0 : 1; for (const id in G.on) if (G.on[id].inT === b.sid) sendTent(G.on[id], b); return; }
  switch (f[0]) {
    case 'bed': return onSleep(p, m);
    case 'chair': p.en = Math.min(100, p.en + 3 + cz); p.hp = Math.min(maxHp(p), p.hp + 2 + cz); fx('heart', p.ix, p.iy - 90); msg(p, '의자에 앉아 잠깐 쉬었어요', '#cfe'); return sendMe(p);
    case 'bookshelf': if (t < (p.readT || 0)) return msg(p, `조금 이따 또 읽어요 (${Math.ceil((p.readT - t) / 1000)}초)`, '#ffe08a'); p.readT = t + 120000; p.bf = p.bf || {}; p.bf.calm = t + 300000; { const tips = ['밤에는 기력이 덜 줄어요… 책 덕분에 5분 동안 배고픔이 천천히 와요', '흙더미 자리를 파면 좋은 물건이 2~3개!', '달빛 물고기는 황금 낚싯대로만 낚인대요', '좀비 왕의 왕관 조각으로 요새 텐트와 전설 장비를 만들어요', '펫 바구니에서 쉬게 하면 펫이 쑥쑥 자라요', '아늑한 텐트일수록 더 빨리 회복돼요']; msg(p, '📖 ' + tips[ri(0, tips.length - 1)], '#ffe08a'); } return;
    case 'fernpot': if (t < f[4]) return msg(p, `아직 자라는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 300000; give(p, [['herb', 1, 2]], 'gather'); fx('leaf', f[1], f[2] - 50); return sendMe(p);
    case 'shelf': if (t < f[4]) return msg(p, `잼이 익는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 600000; give(p, [['jam', 1, 1]], 'gather'); return sendMe(p);
    case 'petbed': if (!p.pet) return msg(p, '펫이 없어요', '#ffb4b4'); if (t < f[4]) return msg(p, `${jo(p.pet.n, '이', '가')} 아직 쉬는 중 (${Math.ceil((f[4] - t) / 1000)}초)`, '#ffe08a'); f[4] = t + 120000; p.pet.down = 0; p.pet.xp += 6 + cz * 2; p.pet.st = petStage(p.pet.xp); p.pet.hp = petStats(p.pet).hp; fx('heart', f[1], f[2] - 50); msg(p, `${jo(p.pet.n, '이', '가')} 바구니에서 푹 쉬었어요 (성장 +${6 + cz * 2})`, '#ffd6f0'); return sendMe(p);
  }
}
function sleepCheck() {
  const ps = Object.values(G.on).filter(p => !p.dead); if (!ps.length) return;
  for (const p of ps) if (p.sleep && (!p.inT || p.dead)) p.sleep = null;
  if (tday() < 0.6 || !ps.every(p => p.sleep)) return;
  const di = Math.floor((now() - G.t0) / DAY); G.t0 = now() - (di + 1) * DAY - DAY * 0.01;
  G.day = dayNo(); G.Z.forEach(z => { z.burn = now(); });
  for (const p of ps) { const tb = tentOf(p); if (tb && D.cozy(tb.furn).lv >= 3) { p.bf = p.bf || {}; p.bf.pow = now() + 180000; msg(p, '아늑한 텐트에서 자서 상쾌해요! 🔥 3분 동안 공격력 +35%', '#ffe08a'); } p.sleep = null; p.en = Math.min(100, p.en + 50); p.hp = maxHp(p); if (p.pet) p.pet.hp = petStats(p.pet).hp; to(p, { t: 'morning', day: G.day }); sendMe(p); }
  all({ t: 'msg', m: `푹 자고 일어났어요! ${G.day}일째 아침이에요`, c: '#ffe08a' }); saveAll();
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
  if (m.sid) { b = G.B.find(x => x.sid === m.sid && x.t === 'stbox'); if (!b || p.inT || Math.hypot(b.x - p.x, b.y - p.y) > 170) return msg(p, '보관함 가까이 가세요', '#ffb4b4'); cap = D.I.stbox.box; }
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
  const b = G.B.find(b => b.sid === m.sid && b.t === 'garden'); if (!b || Math.hypot(b.x - p.x, b.y - p.y) > 150) return;
  if (b.gd) return msg(p, '이미 무언가 자라고 있어요', '#ffb4b4'); if (!take(p, 'seed', 1)) return msg(p, '씨앗 주머니가 필요해요 (땅파기로 얻어요)', '#ffb4b4');
  b.gd = now(); msg(p, '씨앗을 심었어요. 4분 뒤에 거둘 수 있어요', '#cfe'); sendMe(p);
}
function onHarvest(p, m) {
  const b = G.B.find(b => b.sid === m.sid && b.t === 'garden'); if (!b || !b.gd || Math.hypot(b.x - p.x, b.y - p.y) > 150) return;
  if (now() - b.gd < GROW) return msg(p, '아직 덜 자랐어요', '#ffb4b4');
  const veg = ['carrot', 'potato', 'corn', 'pumpkin', 'wheat', 'tomato', 'onion']; const g = [];
  for (let i = 0; i < 3; i++) g.push([veg[ri(0, veg.length - 1)], 1, 2]); if (Math.random() < 0.35) g.push(['egg', 1, 1]); if (Math.random() < 0.5) g.push(['cotton', 1, 2]);
  b.gd = null; give(p, g, 'garden'); fx('leaf', b.x, b.y - 40); sendMe(p);
}
// ── 동물 먹이·길들이기 ──
function onFeed(p, m) {
  const it = m.it, d = D.I[it]; if (!d || d.k !== 'pfood' || cnt(p, it) < 1) return;
  if (m.aid === 'pet') {
    if (!p.pet) return; take(p, it, 1); const st0 = p.pet.st; p.pet.xp += d.xp; if (it === 'pf_gold' && p.pet.st < 3) p.pet.xp = Math.max(p.pet.xp, D.PET_ST[p.pet.st + 1].xp);
    p.pet.st = petStage(p.pet.xp); p.pet.hp = petStats(p.pet).hp; fx('heart', p.pet.x, p.pet.y - 60);
    if (p.pet.st > st0) msg(p, `${jo(p.pet.n, '이', '가')} '${D.PET_ST[p.pet.st].n}' 단계로 자랐어요! 더 강해졌어요`, '#ffd6f0'); else msg(p, `${jo(p.pet.n, '이', '가')} 맛있게 먹었어요 (성장 +${d.xp})`, '#ffd6f0');
    return sendMe(p);
  }
  const a = G.A.find(a => a.id === m.aid); if (!a || Math.hypot(a.x - p.x, a.y - p.y) > 110) return msg(p, '동물 가까이에서 주세요', '#ffb4b4');
  if (D.ANI[a.sp].nopet) return msg(p, '이 동물은 길들일 수 없어요', '#ffb4b4');
  take(p, it, 1);
  if (Math.random() < 0.5) {
    if (p.pet) { msg(p, `${jo(p.pet.n, '이', '가')} 떠났어요…`, '#ffd6f0'); fx('leaf', p.pet.x, p.pet.y); }
    G.A.splice(G.A.indexOf(a), 1); p.pet = mkPet(p, a.sp); p.pet.x = a.x; p.pet.y = a.y; fx('heart', a.x, a.y - 50);
    msg(p, `${jo(D.ANI[a.sp].n, '이', '가')} 친구가 되었어요! 펫 창에서 이름을 지어 주세요`, '#ffd6f0'); to(p, { t: 'tamed', sp: a.sp });
  } else { a.flee = now() + 3500; a.fx = p.x; a.fy = p.y; a.calm = now() + 9000; msg(p, '먹이만 먹고 도망갔어요 (확률 50%)', '#ffb4b4'); }
  sendMe(p);
}
// ── 공격 ──
function onAttack(p) {
  if (now() - p.atkT < 450 || p.inT) return; p.atkT = now(); p.en = Math.max(0, p.en - 0.5); p.a = 'a'; p.aT = now();
  const wp = p.eq.wpn ? D.I[p.eq.wpn] : null, range = (wp && wp.rng) || 64, ranged = range > 120;
  const dv = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.d] || [0, 1];
  // 자동 조준: 사거리 안에서 가장 가까운 적 (좀비 먼저). 석궁은 어느 방향이든, 근접은 앞쪽 넓게
  let best = null, bs = 1e9;
  for (const e of G.Z.concat(G.A)) {
    if (e.dead || e.burn) continue; const dx = e.x - p.x, dy = (e.y - p.y), dd = Math.hypot(dx, dy); if (dd > range + 20) continue;
    const dot = (dx * dv[0] + dy * dv[1]) / (dd || 1); if (!ranged && dd > 44 && dot < -0.1) continue;
    const sc = dd - (dot > 0.5 ? 30 : 0) - (e.z ? 60 : 0) - (e.agro === p ? 40 : 0); if (sc < bs) { bs = sc; best = e; }
  }
  if (best) { const dx = best.x - p.x, dy = best.y - p.y; p.d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0); } // 적 쪽으로 돌아섬
  const dv2 = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.d] || [0, 1];
  fx('swing', p.x + dv2[0] * 30, p.y + dv2[1] * 24 - 30, { d: p.d, r: ranged ? 1 : 0, by: p.id, tx: best ? Math.round(best.x) : 0, ty: best ? Math.round(best.y - 30) : 0 });
  to(p, { t: 'face', d: p.d });
  if (!best) return;
  const dmg = atk(p) + ri(0, 2);
  if (ranged) { const e = best, dl = Math.min(400, Math.hypot(e.x - p.x, e.y - p.y) * 1.2); setTimeout(() => { if (!e.dead && e.hp > 0) hurt(e, dmg, p); }, dl); } // 화살이 날아가는 시간
  else hurt(best, dmg, p);
  if (p.pet && !p.pet.down) p.pet.tg = best;
}
function hurt(e, dmg, by) {
  e.hp -= dmg; e.hitT = now(); fx('dmg', e.x, e.y - (e.z ? 100 : 60), { v: dmg });
  if (e.sp) { if (D.ANI[e.sp].flee) { e.flee = now() + 4000; e.fx = by.x; e.fy = by.y; } else e.agro = by.owner || by; }
  else if (e.z && !e.tg) e.tg = by.owner || by;
  if (e.hp <= 0) {
    e.dead = 1; const killer = by.owner || by;
    if (e.sp) { G.A.splice(G.A.indexOf(e), 1); if (killer.n) give(killer, D.ANI[e.sp].drop, 'hunt'); }
    else { G.Z.splice(G.Z.indexOf(e), 1); const z = D.ZOM[e.z]; if (killer.n) { const g = give(killer, z.drop.concat(bloodMoon() && Math.random() < 0.45 ? [['estone', 1, 1]] : []), 'zombie'); if (z.gear && Math.random() < z.gear) { const it = D.ZGEAR[ri(0, D.ZGEAR.length - 1)]; add(killer, it, 1); to(killer, { t: 'got', g: [[it, 1]], src: 'rare' }); } if (e.z === 'zk') all({ t: 'msg', m: `${killer.n}님이 좀비 왕을 쓰러뜨렸어요!`, c: '#ffe08a' }); } }
    fx('poof', e.x, e.y - 30); if (killer.n) sendMe(killer);
  }
}
// ── 강화 (확률) ── 작업대 곁에서. 실패하면 4단계부터 한 단계 내려가고, 7단계부터는 부서질 수도 있음 (보호 부적이 막아 줌)
function onEnch(p, m) {
  const it = m.it, d = D.I[it]; if (!D.encOk(it) || !owns(p, it)) return;
  if (!near(p, 'workbench', 190)) return msg(p, '작업대 곁에서 강화할 수 있어요', '#ffb4b4');
  p.enc = p.enc || {}; const lv = encOf(p, it); if (lv >= 10) return msg(p, '이미 최고 단계(+10)예요', '#ffe08a');
  const cost = D.encCost(lv); if (!cost.every(([c, q]) => cnt(p, c) >= q)) return msg(p, `재료가 부족해요: ${cost.map(([c, q]) => D.I[c].n + ' ' + q + '개').join(', ')}`, '#ffb4b4');
  const charm = !!m.charm && cnt(p, 'charm') > 0;
  cost.forEach(([c, q]) => take(p, c, q)); if (charm) take(p, 'charm', 1);
  const r = { t: 'ench', it, from: lv };
  if (Math.random() < D.ENCH_RATE[lv]) { p.enc[it] = lv + 1; r.ok = 1; r.lv = lv + 1; fx('spark', p.x, p.y - 60); if (lv + 1 >= 6) all({ t: 'msg', m: `✨ ${p.n}님이 ${d.n} +${lv + 1} 강화에 성공했어요!`, c: '#ffe08a' }); }
  else if (charm) { r.lv = lv; r.saved = 1; if (cnt(p, 'charm') < 1 && m.charm) r.noCharm = 1; }
  else if (lv >= 7 && Math.random() < 0.2) { // 부서짐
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
  if (!near(p, 'workbench', 190)) return msg(p, '작업대 곁에서 분해할 수 있어요', '#ffb4b4');
  const r = D.dis(it, encOf(p, it)); take(p, it, 1); const got = [];
  for (const [k, q] of r.mats) { add(p, k, q); got.push([k, q]); }
  add(p, 'estone', r.es); got.push(['estone', r.es]);
  const e2 = r.es2 + (Math.random() < r.es2p ? 1 : 0); if (e2) { add(p, 'estone2', e2); got.push(['estone2', e2]); }
  if (!owns(p, it) && p.enc) delete p.enc[it];
  fx('spark', p.x, p.y - 50); to(p, { t: 'got', g: got, src: 'dis' }); sendMe(p);
}
// ── 가방 정리: 같은 것 합치고 종류별로 ──
const SORTK = ['wpn', 'hat', 'top', 'pants', 'bag', 'shovel', 'rod', 'food', 'forage', 'veg', 'raw', 'fish', 'pfood', 'mat', 'junk', 'camp', 'furn'];
function onSort(p) {
  const m2 = new Map(); for (const [it, q] of p.inv) if (D.I[it]) m2.set(it, (m2.get(it) || 0) + q);
  const ord = it => { const d = D.I[it], i = SORTK.indexOf(d.k); return (i < 0 ? 99 : i) * 1000 + (d.en ? 0 : 500); };
  const list = [...m2].sort((a, b) => ord(a[0]) - ord(b[0]) || D.I[a[0]].n.localeCompare(D.I[b[0]].n));
  p.inv = []; for (const [it, q] of list) { let left = q; const st = D.I[it].st; while (left > 0) { const k = Math.min(st, left); p.inv.push([it, k]); left -= k; } }
  sendMe(p);
}
// ── 숲 곳곳: 보물상자 열기 · 석상에 기도 · 버섯 고리 ──
const SPOTK = { open: 'wchest', pray: 'shrine', ring: 'mring' };
function onSpot(p, m) {
  syncPos(p, m); if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return;
  const o = findObj(m.id); if (!o || o.t !== SPOTK[m.t]) return; const no = t => { to(p, { t: 'actno' }); return msg(p, t, '#ffb4b4'); };
  if (Math.hypot(o.x - p.x, o.y - p.y) > 130) return no('조금 더 가까이 가세요');
  if (G.dep[o.id] > now()) return no(o.t === 'wchest' ? '빈 상자예요. 시간이 지나면 다시 채워져요' : o.t === 'shrine' ? '석상이 쉬고 있어요. 나중에 다시 와요' : '버섯 고리의 힘이 아직 돌아오지 않았어요');
  const dur = o.t === 'wchest' ? 1300 : 1500; p.act = { k: m.t, end: now() + dur, id: o.id }; p.a = 'g'; to(p, { t: 'act', k: m.t, dur });
}
function rollW(list, n, p) { const g = []; for (let i = 0; i < n; i++) { const ws = list.map(([k, w]) => [k, w * (D.I[k].st === 1 && owns(p, k) ? 0.25 : 1)]); let s = ws.reduce((a, b) => a + b[1], 0), r = Math.random() * s; for (const [k, w] of ws) { r -= w; if (r <= 0) { g.push([k, D.I[k].st === 1 ? 1 : ri(1, k === 'estone2' || k === 'dcrystal' || k === 'charm' ? 1 : 3)]); break; } } } const mg = new Map(); for (const [k, q] of g) mg.set(k, (mg.get(k) || 0) + q); return [...mg]; }
function spawnZ(k, x, y, tg) { const z = D.ZOM[k], mul = 1 + Math.min(1.5, (dayNo() - 1) * 0.12); const [zx, zy] = W.unstick(x, y); const e = { id: 'z' + nid++, z: k, x: zx, y: zy, d: 0, hp: Math.round(z.hp * mul), hpM: Math.round(z.hp * mul), am: mul, born: now(), wt: 0, tg, dz: 1, sun: now() + 120000 }; G.Z.push(e); return e; }
function spawnA(sp, x, y, o) { const [ax, ay] = W.unstick(x, y); const a = Object.assign({ id: 'a' + nid++, sp, x: ax, y: ay, d: 0, hp: D.ANI[sp].hp, hpM: D.ANI[sp].hp, ck: ck(ax, ay), born: now(), wt: 0, vx: 0, vy: 0 }, o || {}); G.A.push(a); return a; }
function finishSpot(p) {
  const a = p.act; p.act = null; p.a = 'i'; const o = findObj(a.id); if (!o || G.dep[o.id] > now()) return;
  const t = now(), lucky = bfOn(p, 'luck');
  if (o.t === 'wchest') {
    G.dep[o.id] = t + 25 * 60000; const tier = o.tier || 1;
    const g = rollW(D.WCH[tier], [2, 3, 3][tier - 1] + (tier === 3 && Math.random() < 0.5 ? 1 : 0) + (lucky ? 1 : 0), p);
    g.forEach(([k, q]) => add(p, k, q)); to(p, { t: 'got', g, src: 'wchest' }); fx('spark', o.x, o.y - 40);
    if (Math.random() < [0.06, 0.13, 0.2][tier - 1] + (isNight() ? 0.08 : 0)) { spawnZ(tier >= 3 ? 'z3' : 'z2', o.x + 30, o.y + 20, p); msg(p, '😱 상자 속에 숨어 있던 좀비가 튀어나왔어요!', '#ff8a8a'); }
    return sendMe(p);
  }
  if (o.t === 'shrine') {
    G.dep[o.id] = t + 15 * 60000; fx('spark', o.x, o.y - 80);
    if (Math.random() < 0.75) { const k = ['atk', 'def', 'regen', 'luck', 'spd'][ri(0, 4)], B = D.BF[k]; p.bf = p.bf || {}; p.bf[k] = Math.max(p.bf[k] || 0, t) + 240000; msg(p, `🗿 석상이 빛나요! ${B.ic} ${B.n} — 4분 동안 ${B.d}`, '#b9f08a'); if (Math.random() < 0.5) give(p, [['estone', 1, 1]], 'shrine'); }
    else if (isNight()) { for (let i = 0; i < 2; i++) spawnZ('z2', o.x + rnd(-120, 120), o.y + rnd(60, 140), p); msg(p, '🗿 석상이 노했어요! 어둠 속에서 좀비가 다가와요', '#ff8a8a'); }
    else { for (let i = 0; i < 2; i++) spawnA('wolf', o.x + rnd(-160, 160), o.y + rnd(80, 160), { agro: p }); msg(p, '🗿 석상이 노했어요! 늑대가 달려들어요', '#ff8a8a'); }
    return sendMe(p);
  }
  if (o.t === 'mring') {
    G.dep[o.id] = t + 15 * 60000; fx('spark', o.x, o.y - 20); const r = Math.random();
    if (r < 0.35) { give(p, [['estone', 1, 2], ['crystal', 0, 1], ['honey', 1, 2], ['mushroom', 2, 3]], 'ring'); msg(p, '🍄 요정이 선물을 두고 갔어요!', '#ffd6f0'); }
    else if (r < 0.55) { p.en = Math.min(100, p.en + 40); p.hp = Math.min(maxHp(p), p.hp + 30); fx('heart', p.x, p.y - 90); msg(p, '🍄 요정이 기운을 나눠 줬어요 (기력 +40 · 체력 +30)', '#ffd6f0'); }
    else if (r < 0.75) { // 순간이동
      let x = p.x, y = p.y; for (let tr = 0; tr < 20; tr++) { const an = Math.random() * 6.283, rr = rnd(3, 6) * W.CW * T; const nx = p.x + Math.cos(an) * rr, ny = p.y + Math.sin(an) * rr; if (nx < T * 4 || ny < T * 4 || nx > W.WN * W.CW * T - T * 4 || ny > W.WN * W.CH * T - T * 4 || W.hit(nx, ny)) continue; x = nx; y = ny; break; }
      [p.x, p.y] = W.unstick(x, y); p.lastMv = t; if (p.pet) { p.pet.x = p.x - 30; p.pet.y = p.y; } to(p, { t: 'pos', x: p.x, y: p.y }); msg(p, '🍄 빙글빙글… 정신을 차려 보니 낯선 곳이에요! (지도를 열어 보세요)', '#ffd6f0');
    }
    else if (r < 0.88) { p.bf = p.bf || {}; p.bf.luck = Math.max(p.bf.luck || 0, t) + 300000; msg(p, '🍄 네잎클로버 냄새가 나요! 🍀 5분 동안 행운', '#b9f08a'); }
    else { for (let i = 0; i < 2; i++) spawnA('fox', o.x + rnd(-140, 140), o.y + rnd(60, 140), { agro: p }); msg(p, '🍄 버섯 독에 어지러워요… 여우가 덤벼요!', '#ff8a8a'); }
    return sendMe(p);
  }
}
// ── 별똥별 캐기 ──
function onMine(p, m) {
  if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act) return;
  const e = G.ev.find(e => e.id === m.id && e.k === 'meteor'); if (!e) return; if (Math.hypot(e.x - p.x, e.y - p.y) > 140) { to(p, { t: 'actno' }); return msg(p, '조금 더 가까이 가세요', '#ffb4b4'); }
  p.act = { k: 'mine', end: now() + 2200, id: e.id }; p.a = 'd'; to(p, { t: 'act', k: 'mine', dur: 2200 });
}
function finishMine(p) {
  const a = p.act; p.act = null; p.a = 'i'; const e = G.ev.find(e => e.id === a.id); if (!e || e.n <= 0) return;
  e.n--; give(p, [['crystal', 1, 2], ['estone', 1, 2], ['dcrystal', 0, 1]].concat(Math.random() < 0.4 ? [['estone2', 1, 1]] : []), 'meteor'); fx('spark', e.x, e.y - 30);
  if (e.n <= 0) all({ t: 'msg', m: '⭐ 별똥별 조각을 모두 캤어요', c: '#e6b8ff' }); sendMe(p);
}
// ── 떠돌이 상인 ──
function onNpc(p, m) {
  const e = G.ev.find(e => e.id === m.id && e.k === 'trader'); if (!e) return msg(p, '상인이 떠났어요', '#ffb4b4');
  if (Math.hypot(e.x - p.x, e.y - p.y) > 180) return msg(p, '상인 가까이 가세요', '#ffb4b4');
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
  const around = (p, r0, r1) => { for (let tr = 0; tr < 16; tr++) { const an = Math.random() * 6.283, rr = rnd(r0, r1), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; if (!W.hit(x, y) && W.tileAt(Math.floor(x / T), Math.floor(y / T)) !== W.G.WATER) return [x, y]; } return null; };
  // 핏빛 달 알림
  if (bloodMoon() && G.bmAnn !== dayNo()) { G.bmAnn = dayNo(); all({ t: 'msg', m: '🩸 핏빛 달이 떴어요! 좀비가 훨씬 많아요 — 대신 강화석을 자주 떨어뜨려요', c: '#ff8a8a' }); }
  // 별똥별 (밤)
  if (night && !G.ev.some(e => e.k === 'meteor') && Math.random() < 1 / 140) { const p = rp(), q = around(p, 420, 700); if (q) {
    const e = { id: 'e' + nid++, k: 'meteor', x: q[0], y: q[1], n: 3, until: t + 300000 }; G.ev.push(e); fx('meteor', q[0], q[1]);
    all({ t: 'msg', m: '⭐ 별똥별이 숲에 떨어졌어요! 지도에 ⭐로 보여요 (좀비가 지키고 있어요)', c: '#e6b8ff' });
    for (let i = 0; i < 2; i++) spawnZ(dayNo() >= 3 && i === 0 ? 'z3' : 'z2', q[0] + rnd(-90, 90), q[1] + rnd(-40, 70), null); } }
  // 떠돌이 상인 (낮)
  if (!night && !G.ev.some(e => e.k === 'trader') && Math.random() < 1 / 200) { const p = rp(), q = around(p, 220, 340); if (q) {
    const pool = D.TRADE.slice(), offers = []; while (offers.length < 3 && pool.length) offers.push(pool.splice(ri(0, pool.length - 1), 1)[0]);
    G.ev.push({ id: 'e' + nid++, k: 'trader', x: q[0], y: q[1], offers, until: t + 240000 }); all({ t: 'msg', m: `🧳 떠돌이 상인이 ${p.n}님 근처에 나타났어요! (4분 동안 머물러요)`, c: '#ffe08a' }); } }
  // 황금 토끼 (낮)
  if (!night && !G.A.some(a => a.sp === 'grabbit') && Math.random() < 1 / 150) { const p = rp(), q = around(p, 260, 380); if (q) { spawnA('grabbit', q[0], q[1], { until: t + 75000, ev: 1 }); msg(p, '✨ 황금 토끼가 나타났어요! 빨라요 — 잡으면 귀한 강화석!', '#ffe08a'); } }
  for (const p of ps) {
    const c = W.chunk(Math.floor(p.x / T / W.CW), Math.floor(p.y / T / W.CH)); if (!c) continue; const far = Math.abs(c.cx - W.OX) + Math.abs(c.cy - W.OY);
    // 늑대 무리 습격 (낮, 둘째 날부터, 깊은 숲·숲)
    if (!night && G.day >= 2 && far >= 2 && (c.bio === 'deep' || c.bio === 'forest') && t > (p.wolfT || 0) && !nearFire(p.x, p.y, 260) && Math.random() < 1 / 420) {
      p.wolfT = t + 6 * 60000; const q = around(p, 300, 380); if (q) { spawnA('awolf', q[0], q[1], { agro: p, ev: 1 }); for (let i = 0; i < 2; i++) { const q2 = around(p, 280, 380); if (q2) spawnA('wolf', q2[0], q2[1], { agro: p, ev: 1 }); } msg(p, '🐺 늑대 무리가 둘러쌌어요! 우두머리를 쓰러뜨리면 강화석을 얻어요', '#ff8a8a'); }
    }
    // 깊은 숲 먼 곳은 낮에도 어두워서 좀비가 돌아다님
    if (!night && c.bio === 'deep' && far >= 4 && Math.random() < 0.05 && G.Z.filter(z => z.dz && dist(z, p) < 700).length < 2 + Math.min(3, Math.floor(far / 4))) { const q = around(p, 380, 520); if (q && !nearFire(q[0], q[1], 220)) spawnZ(Math.random() < 0.3 ? 'z2' : 'z1', q[0], q[1], null); }
  }
}
// ── 거래 (물건끼리만, 돈 없음) ──
function onTrade(p, m) {
  if (m.t === 'treq') { const q = Object.values(G.on).find(x => x.id === m.to); if (!q || q === p) return; if (dist(p, q) > 260 || p.inT !== q.inT) return msg(p, '가까이 있는 사람과만 거래할 수 있어요', '#ffb4b4'); if (G.trades[q.id] || G.trades[p.id]) return msg(p, '상대가 이미 거래 중이에요', '#ffb4b4'); q.treq = p.id; to(q, { t: 'treq', from: p.id, n: p.n }); return msg(p, `${q.n}님에게 거래를 신청했어요`, '#cfe'); }
  if (m.t === 'tacc') { const q = G.on[m.from]; if (!q || p.treq !== q.id || G.trades[q.id]) return; delete p.treq; const tr = { a: q, b: p, oa: [], ob: [], ka: 0, kb: 0 }; G.trades[p.id] = G.trades[q.id] = tr; return syncTrade(tr); }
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
  if (dn !== G.day) { G.day = dn; all({ t: 'msg', m: `${dn}일째 아침이 밝았어요`, c: '#ffe08a' }); }
  for (const p of ps) {
    if (p.act && p.act.end && t >= p.act.end) { const k = p.act.k; if (k === 'dig') finishDig(p); else if (k === 'gather') finishGather(p); else if (k === 'open' || k === 'pray' || k === 'ring') finishSpot(p); else if (k === 'mine') finishMine(p); }
    if (p.act && p.act.k === 'fishwait' && !p.act.bitten && t >= p.act.bite) { p.act.bitten = t; to(p, { t: 'bite' }); }
    if (p.act && p.act.k === 'fishwait' && p.act.bitten && t > p.act.bitten + 1250) { p.act = null; p.a = 'i'; to(p, { t: 'fishend', miss: 1 }); msg(p, '물고기가 도망갔어요', '#ffb4b4'); }
    if (p.a === 'a' && t - p.aT > 350) p.a = 'i';
    if (p.dead) { if (t > p.dead) respawn(p); continue; }
    // 줍기
    for (let i = G.drops.length - 1; i >= 0; i--) { const d = G.drops[i]; if (!p.inT && Math.hypot(d.x - p.x, d.y - p.y) < 34 && !(d.lock > t && d.by === p.n) && canAdd(p, d.it, d.q)) { G.drops.splice(i, 1); add(p, d.it, d.q); to(p, { t: 'got', g: [[d.it, d.q]], src: 'pick' }); } }
  }
  if (secT >= 1) { secT -= 1; perSecond(t, night); sleepCheck(); }
  animals(dt, t, ps); zombies(dt, t, ps, night); pets(dt, t, ps);
  for (const k in G.holes) if (G.holes[k] < t) delete G.holes[k];
  for (let i = G.drops.length - 1; i >= 0; i--) if (t - G.drops[i].t > 5 * 60000) G.drops.splice(i, 1);
  if (t - snapT >= 100) { snapT = t; snapshots(t, night); }
}
function perSecond(t, night) {
  for (const p of Object.values(G.on)) {
    if (p.dead) continue;
    const rest = p.inT && inTentWith(p, 'rest'); const tb = p.inT && tentOf(p), czk = tb ? 1 + D.cozy(tb.furn).lv * 0.25 : 1;
    if (p.sleep) p.en = Math.min(100, p.en + 2 * czk); else if (rest) p.en = Math.min(100, p.en + 0.6 * czk); else if (p.inT) p.en = Math.max(0, p.en - 0.04); else p.en = Math.max(0, p.en - (bfOn(p, 'calm') ? 0.09 : 0.17)); // 난이도: 배가 더 빨리 고픔
    if (p.en <= 0) { p.hp -= 0.5; if (!p._enW || t - p._enW > 15000) { p._enW = t; msg(p, '배가 너무 고파요! 음식을 먹으세요', '#ffb4b4'); } }
    else if (p.en > 30 && p.hp < maxHp(p)) p.hp = Math.min(maxHp(p), p.hp + (p.inT ? czk * 0.7 : 0.1) + (bfOn(p, 'regen') ? 0.8 : 0));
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
  const st = p.inv.filter(x => D.I[x[0]].st > 1); for (let k = 0; k < 3 && st.length; k++) { const s0 = st.splice(ri(0, st.length - 1), 1)[0], q = Math.ceil(s0[1] / 2); if (take(p, s0[0], q)) G.drops.push({ id: nid++, it: s0[0], q, x: p.x + rnd(-24, 24), y: p.y + rnd(-10, 16), t: now() + 5 * 60000, own: p.n }); }
}
function die(p) { if (!p.inT) dropOnDeath(p); p.dead = now() + 5000; p.hp = 0; p.act = null; p.inT = null; cancelTrade(p); msg(p, '쓰러졌어요… 가진 물건 일부를 그 자리에 떨어뜨렸어요 (10분 안에 주우러 가세요). 5초 뒤에 텐트(또는 처음 장소)에서 깨어나요', '#ffb4b4'); sendMe(p); }
function respawn(p) {
  p.dead = 0; p.hp = Math.round(maxHp(p) * 0.6); p.en = Math.max(p.en, 50);
  const b = p.home && G.B.find(b => b.sid === p.home); let x, y; if (b) { x = b.x; y = b.y + 24; } else[x, y] = W.spawnPoint();
  [p.x, p.y] = W.unstick(x, y); if (p.pet) { p.pet.x = p.x - 30; p.pet.y = p.y; } to(p, { t: 'pos', x: p.x, y: p.y }); sendMe(p);
}
// ── 동물 ──
function spawnAnimals(t) {
  const want = new Map();
  for (const p of Object.values(G.on)) { if (p.inT || p.dead) continue; const cx = Math.floor(p.x / T / W.CW), cy = Math.floor(p.y / T / W.CH); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) want.set((cx + i) * 100 + cy + j, [cx + i, cy + j]); }
  G.A = G.A.filter(a => want.has(a.ck) || t - a.born < 20000 || (a.ev && a.until && a.until > t));
  for (const [k, [cx, cy]] of want) {
    const c = W.chunk(cx, cy); if (!c) continue; const have = G.A.filter(a => a.ck === k).length;
    const cap = c.bio === 'meadow' ? 3 : c.bio === 'deep' ? 3 : 2; if (have >= cap || Math.random() > 0.08) continue;
    const ws = Object.entries(D.ANI).map(([sp, a]) => [sp, a.w * (c.bio === 'deep' && a.carn ? 2 : 1) * (c.bio === 'meadow' && !a.carn ? 1.8 : 1)]);
    let s = ws.reduce((x, y) => x + y[1], 0), r = Math.random() * s, sp = 'rabbit'; for (const [k2, w] of ws) { r -= w; if (r <= 0) { sp = k2; break; } }
    for (let tr = 0; tr < 10; tr++) {
      const x = (cx * W.CW + 1 + Math.random() * (W.CW - 2)) * T, y = (cy * W.CH + 1 + Math.random() * (W.CH - 2)) * T;
      if (W.hit(x, y) || Object.values(G.on).some(p => Math.hypot(p.x - x, p.y - y) < 260)) continue;
      G.A.push({ id: 'a' + nid++, sp, x, y, d: 0, hp: D.ANI[sp].hp, hpM: D.ANI[sp].hp, ck: k, born: t, wt: 0, vx: 0, vy: 0 }); break;
    }
  }
}
function stepE(e, vx, vy, dt) { const [nx, ny] = W.moveSlide(e.x, e.y, vx * dt, vy * dt); const moved = Math.hypot(nx - e.x, ny - e.y); e.x = nx; e.y = ny; if (Math.abs(vx) > Math.abs(vy)) e.d = vx < 0 ? 1 : 2; else if (vy) e.d = vy < 0 ? 3 : 0; e.mv = moved > 0.5 ? 1 : 0; return moved; }
function animals(dt, t, ps) {
  for (let i = G.A.length - 1; i >= 0; i--) { const a = G.A[i]; if (a.until && t > a.until) { fx('poof', a.x, a.y - 20); G.A.splice(i, 1); } }
  for (const a of G.A) {
    const A = D.ANI[a.sp];
    if (A.shy && !(a.flee > t)) for (const p of ps) if (!p.inT && dist(p, a) < 190) { a.flee = t + 1600; a.fx = p.x; a.fy = p.y; break; }
    if (a.flee > t) { const dx = a.x - a.fx, dy = a.y - a.fy, l = Math.hypot(dx, dy) || 1; stepE(a, dx / l * A.spd * 1.2, dy / l * A.spd * 1.2, dt); continue; }
    if (a.agro && G.on[a.agro.id] === a.agro && !a.agro.dead && !a.agro.inT && dist(a, a.agro) < 420) {
      const p = a.agro, dd = dist(a, p);
      if (dd > 38) { stepE(a, (p.x - a.x) / dd * A.spd, (p.y - a.y) / dd * A.spd, dt); }
      else if (t - (a.atkT || 0) > 1050) { a.atkT = t; const dmg = Math.max(2, Math.round(A.atk * 1.7) - def(p)); p.hp -= dmg; p.dirty = 1; fx('dmg', p.x, p.y - 96, { v: dmg, me: 1 }); if (p.hp <= 0) die(p); }
      continue;
    } else a.agro = null;
    if (t > a.wt) { a.wt = t + rnd(1500, 4500); if (Math.random() < 0.55) { const an = Math.random() * 6.283; a.vx = Math.cos(an) * A.spd * 0.35; a.vy = Math.sin(an) * A.spd * 0.35; } else a.vx = a.vy = 0; }
    if (a.vx || a.vy) { if (stepE(a, a.vx, a.vy, dt) < 0.1) { a.vx = -a.vx; a.vy = -a.vy; } } else a.mv = 0;
  }
}
// ── 좀비 (밤) ──
function spawnZombies(t) {
  const dn = dayNo();
  for (const p of Object.values(G.on)) {
    if (p.inT || p.dead) continue;
    const bm = bloodMoon(), near = G.Z.filter(z => dist(z, p) < 700).length, cap = Math.min(10, 3 + Math.floor(dn / 2)) + (bm ? 4 : 0);
    if (near >= cap || Math.random() > (bm ? 0.4 : 0.24)) continue;
    let k = 'z1'; const r = Math.random();
    if (dn >= 2 && G.kingNight !== dn && Math.random() < 0.012 * Math.min(4, dn)) { k = 'zk'; G.kingNight = dn; all({ t: 'msg', m: '⚠ 땅이 울려요… 좀비 왕이 나타났어요!', c: '#ff8a8a' }); }
    else if (dn >= 2 && r < Math.min(0.3, 0.06 + dn * 0.03) * (bm ? 1.5 : 1)) k = 'z3'; else if (r < (dn >= 2 ? 0.5 : 0.35)) k = 'z2';
    for (let tr = 0; tr < 12; tr++) {
      const an = Math.random() * 6.283, rr = rnd(360, 520), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr;
      if (W.hit(x, y) || nearFire(x, y, 220) || Object.values(G.on).some(q => dist(q, { x, y }) < 300)) continue;
      const z = D.ZOM[k], mul = 1 + Math.min(1.5, (dn - 1) * 0.12); G.Z.push({ id: 'z' + nid++, z: k, x, y, d: 0, hp: Math.round(z.hp * mul), hpM: Math.round(z.hp * mul), am: mul, born: t, wt: 0 }); break; // 날이 갈수록 강해짐
    }
  }
}
const deepAt = e => { const c = W.chunk(Math.floor(e.x / T / W.CW), Math.floor(e.y / T / W.CH)); return c && c.bio === 'deep'; };
const nearFire = (x, y, r) => G.B.some(b => (b.t === 'campfire' || D.I[b.t].tent) && Math.hypot(b.x - x, b.y - y) < (b.t === 'campfire' ? r : r * 0.7));
function zombies(dt, t, ps, night) {
  for (let i = G.Z.length - 1; i >= 0; i--) {
    const z = G.Z[i], Z = D.ZOM[z.z];
    if (!night && !z.burn && !(z.dz && (z.sun > t || deepAt(z)))) { z.burn = t + 2500; }
    if (z.burn && t > z.burn) { fx('poof', z.x, z.y - 40); G.Z.splice(i, 1); continue; }
    if (z.burn) { z.hp -= dt * z.hpM * 0.3; continue; }
    if (!ps.some(p => dist(p, z) < 1100)) { G.Z.splice(i, 1); continue; }
    let tg = z.tg && G.on[z.tg.id] === z.tg && !z.tg.dead && !z.tg.inT ? z.tg : null;
    if (!tg) { let bd = 460; for (const p of ps) { if (p.dead || p.inT) continue; const d = dist(p, z); if (d < bd) { bd = d; tg = p; } } z.tg = tg; }
    if (tg) {
      const d = dist(tg, z);
      // 모닥불 근처에는 약한 좀비(1·2등급)가 들어오지 못함
      const fireBlock = (z.z === 'z1' || z.z === 'z2') && nearFire(tg.x, tg.y, 150);
      if (fireBlock) { z.tg = null; const b = G.B.find(b => b.t === 'campfire' && Math.hypot(b.x - z.x, b.y - z.y) < 260); if (b) { const l = Math.hypot(z.x - b.x, z.y - b.y) || 1; stepE(z, (z.x - b.x) / l * Z.spd, (z.y - b.y) / l * Z.spd, dt); } continue; }
      if (d > 36) stepE(z, (tg.x - z.x) / d * Z.spd, (tg.y - z.y) / d * Z.spd, dt);
      else if (t - (z.atkT || 0) > 1100) { z.atkT = t; z.a = t; const dmg = Math.max(2, Math.round(Z.atk * (z.am || 1)) - def(tg)); tg.hp -= dmg; tg.dirty = 1; fx('dmg', tg.x, tg.y - 96, { v: dmg, me: 1 }); if (tg.hp <= 0) die(tg); }
    } else { if (t > z.wt) { z.wt = t + rnd(2000, 4000); const an = Math.random() * 6.283; z.vx = Math.cos(an) * Z.spd * 0.4; z.vy = Math.sin(an) * Z.spd * 0.4; } stepE(z, z.vx || 0, z.vy || 0, dt); }
  }
}
// ── 펫: 주인 따라다니며 같이 싸움 ──
function pets(dt, t, ps) {
  for (const p of ps) {
    const pet = p.pet; if (!pet || pet.down) continue; const S = petStats(pet), spd = 175;
    if (p.inT || p.dead) { pet.x = p.x - 26; pet.y = p.y + 6; continue; }
    if (dist(pet, p) > 520) { pet.x = p.x - 30; pet.y = p.y + 8; [pet.x, pet.y] = W.unstick(pet.x, pet.y); }
    if (pet.tg && (pet.tg.dead || pet.tg.hp <= 0 || dist(pet.tg, p) > 400)) pet.tg = null;
    if (!pet.tg) { let bd = 230; for (const z of G.Z) { if (z.burn) continue; const d = dist(z, p); if (d < bd) { bd = d; pet.tg = z; } } for (const a of G.A) if (a.agro === p && dist(a, p) < 230) pet.tg = a; }
    if (pet.tg) {
      const e = pet.tg, d = dist(pet, e);
      if (d > 40) stepE(pet, (e.x - pet.x) / d * spd, (e.y - pet.y) / d * spd, dt);
      else if (t - pet.atkT > 900) { pet.atkT = t; pet.a = t; hurt(e, S.atk, { owner: p, x: pet.x, y: pet.y }); }
      // 좀비가 펫을 때림
      if (e.z && d < 44 && t - (e.patk || 0) > 1500) { e.patk = t; pet.hp -= Math.max(1, D.ZOM[e.z].atk * (e.am || 1) * 0.6); if (pet.hp <= 0) { pet.down = t + 20000; pet.tg = null; msg(p, `${jo(pet.n, '이', '가')} 지쳐서 쉬고 있어요 (20초)`, '#ffb4b4'); fx('poof', pet.x, pet.y - 20); } }
    } else {
      // 주인 뒤쪽을 따라감
      const back = [[0, -1], [1, 0], [-1, 0], [0, 1]][p.d] || [0, -1];
      const gx = p.x + back[0] * 46 + (back[1] ? 22 : 0), gy = p.y + back[1] * 34 + 4, d = Math.hypot(gx - pet.x, gy - pet.y);
      if (d > 14) { const sp = Math.min(spd * (d > 120 ? 1.4 : 1), d / dt); stepE(pet, (gx - pet.x) / d * sp, (gy - pet.y) / d * sp, dt); } else pet.mv = 0;
    }
  }
}
// ── 화면 정보 보내기 (각자 근처 것만) ──
function snapshots(t, night) {
  const ps = Object.values(G.on), f = fxs.splice(0), tm = tday();
  const tents = G.B.filter(b => D.I[b.t].tent || b.t === 'workbench' || b.t === 'campfire' || b.t === 'garden').map(b => [Math.round(b.x), Math.round(b.y), b.t, b.own, b.sid]); // 지도: 텐트·작업대·모닥불·텃밭
  for (const p of ps) {
    const nearE = e => Math.abs(e.x - p.x) < 900 && Math.abs(e.y - p.y) < 1100;
    const P = ps.filter(q => q === p || (q.inT === p.inT && (p.inT || nearE(q)))).map(q => ({ i: q.id, n: q.n, g: q.g, x: Math.round(p.inT ? q.ix : q.x), y: Math.round(p.inT ? q.iy : q.y), d: q.d, a: q.a, hp: Math.round(q.hp), hpM: maxHp(q), dead: q.dead ? 1 : 0, act: q.act ? q.act.k : 0, sl: q.sleep ? 1 : 0, hat: q.eq.hat || 0, top: q.eq.top || 0, pants: q.eq.pants || 0, wpn: q.eq.wpn || 0,
      pet: q.pet && !q.pet.down ? { inT: q.inT ? 1 : 0, sp: q.pet.sp, st: q.pet.st, n: q.pet.n, x: Math.round(q.pet.x), y: Math.round(q.pet.y), d: q.pet.d, mv: q.pet.mv, a: t - (q.pet.a || 0) < 300 ? 1 : 0, hp: Math.round(q.pet.hp), hpM: petStats(q.pet).hp } : null }));
    const s = { t: 's', P, tm, night: night ? 1 : 0, bm: bloodMoon() ? 1 : 0, day: G.day, slp: [ps.filter(q => q.sleep).length, ps.filter(q => !q.dead).length] };
    if (!p.inT) {
      s.A = G.A.filter(nearE).map(a => ({ i: a.id, sp: a.sp, x: Math.round(a.x), y: Math.round(a.y), d: a.d, mv: a.mv, hp: Math.max(0, Math.round(a.hp)), hpM: a.hpM, ag: a.agro ? 1 : 0 }));
      s.Z = G.Z.filter(nearE).map(z => ({ i: z.id, z: z.z, x: Math.round(z.x), y: Math.round(z.y), d: z.d, mv: z.mv, hp: Math.max(0, Math.round(z.hp)), hpM: z.hpM, a: t - (z.a || 0) < 300 ? 1 : 0, b: z.burn ? 1 : 0 }));
      s.B = G.B.filter(b => Math.abs(b.x - p.x) < 1300 && Math.abs(b.y - p.y) < 1500).map(b => ({ i: b.sid, t: b.t, x: b.x, y: b.y, tx: b.tx, ty: b.ty, w: b.w, h: b.h, own: b.own, gd: b.gd ? Math.min(1, (t - b.gd) / GROW) : -1 }));
      const cx = Math.floor(p.x / T / W.CW), cy = Math.floor(p.y / T / W.CH);
      s.D = Object.keys(G.dep).filter(id => { const [a, b] = id.split('_'); return Math.abs(a - cx) <= 1 && Math.abs(b - cy) <= 1; });
      s.H = Object.keys(G.holes).filter(k => { const [a, b] = k.split(','); return Math.abs(a * T - p.x) < 900 && Math.abs(b * T - p.y) < 1100; });
      s.G = G.drops.filter(nearE).map(d => [d.id, d.it, Math.round(d.x), Math.round(d.y)]);
      s.fx = f.filter(nearE);
      if (t - (p._tT || 0) > 1000) { p._tT = t; s.TT = tents; s.EV = G.ev.map(e => [e.id, e.k, Math.round(e.x), Math.round(e.y), e.k === 'trader' ? e.offers : e.n]); s.PL = ps.filter(q => q !== p).map(q => [q.id, q.n, Math.round(q.inT ? (G.B.find(b => b.sid === q.inT) || q).x : q.x), Math.round(q.inT ? (G.B.find(b => b.sid === q.inT) || q).y : q.y), q.dead ? 1 : 0]); } // 지도: 멀리 있는 친구 위치
    } else s.fx = [];
    to(p, s);
  }
}
window.FENG = { start, connect, saveAll, get G() { return G; }, _dbg: { add, G: () => G, hurt, events, spawnA, spawnZ } };
})();
