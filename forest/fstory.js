// 예정의 숲: 조난 이야기 — 장(1~6)·할 일·흩어진 스태프·무전기·봉화·마지막 밤·구조 헬기 (글은 폰과 방장이 같이 쓰고, 판정은 방장에서)
(function () {
// 스태프: g 성별, o 옷
const CREW = {
  sua: { n: '수아', job: '카메라 감독', g: 'f', o: { hat: 'h_ranger', top: 't_flannel', pants: 'p_cargo' } },
  jaei: { n: '재이', job: '드론 조종사', g: 'm', o: { hat: 'h_beanie', top: 't_leather', pants: 'p_jeans' } },
  minho: { n: '민호', job: 'PD', g: 'm', o: { top: 't_flannel', pants: 'p_cargo', bag: 'b_canvas' } } };
// 할 일: [id, 이름, 안내, 재는 것, 목표 수, 보상, (먼저 끝나야 하는 것)]
// 재는 것: ev 센 것 / have 가진 것 / build 지은 것 / wear 장착 / och 짐 / spot 찾은 곳 / night 새 아침
const CH = [
  { n: '조난', sub: '첫째 날', L: ['구독자 10만 기념 특집, 「예정의 숲 7일 생존」.', '촬영 버스가 산길에서 굴러떨어졌다. 눈을 뜨니 스태프는 아무도 없다.', '전화는 먹통. 카메라의 위성 송신기로 영상만 겨우 올라간다.', '「여러분… 이거 방송 아니에요. 진짜예요.」'],
    end: '불이 붙었다. 오늘 밤은 어떻게든 버틸 수 있을 것 같다.', S: [
      ['bus', '부서진 촬영 버스 뒤지기', '바로 옆에 쓰러진 버스로 가서 초록 버튼', { spot: 'bus' }, 1, [['apple', 2]]],
      ['bags', '흩어진 촬영 짐 3개 찾기', '지도의 상자 표시 — 옷·무기·먹을 것이 들어 있어요', { och: 1 }, 3, [['bandage', 1]]],
      ['wood', '나뭇조각 6개 모으기', '쓰러진 통나무·그루터기·나무 곁에서 초록 버튼', { have: ['plank'] }, 6, [['rope', 1]]],
      ['tool', '돌도끼 만들기', '[제작] → 도구. 작업대 없이도 만들 수 있어요', { have: ['saxe', 'axe'] }, 1, [['flint', 1], ['stone', 3]], 'wood'],
      ['fire', '모닥불 피우기', '[제작] → 캠프 → 모닥불. 돌은 바위 곁에 있어요', { build: ['campfire'] }, 1, [['dwater', 2]], 'wood'],
      ['water', '강물 떠서 끓이기', '물가에서 [물 뜨기] → 모닥불 곁에서 제작 → 요리 → 끓인 물', { ev: 'boil' }, 1, [['jerky', 2]], 'fire']] },
  { n: '첫날 밤', sub: '해가 지기 전에', L: ['해가 기운다. 숲속에서 짐승 소리 말고… 다른 소리가 들린다.', '비를 피할 곳과 무기가 필요하다. 불이 꺼지면 그것들이 온다.'],
    end: '살아남았다. 댓글 창이 난리다. 「저거 진짜 좀비 아니야?」', S: [
      ['bench', '작업대 만들기', '[제작] → 캠프. 나뭇조각 6개면 돼요', { build: ['workbench'] }, 1, [['nails', 4], ['cloth', 2]]],
      ['shelter', '잠잘 곳 만들기', '나뭇가지 움막(제작 → 캠프)이 가장 쉬워요. 텐트나 오두막도 좋아요', { build: ['lean', 'tent1', 'tent2', 'tent3', 'hroof'] }, 1, [['cotton', 3]]],
      ['weapon', '무기 들기', '촬영 짐에서 찾거나 작업대에서 만들어 [장착하기]', { wear: 'wpn' }, 1, [['bandage', 2]]],
      ['night', '첫날 밤 버티기', '움막·텐트에서 자거나, 모닥불 곁에서 아침까지', { night: 1 }, 1, [['roastmeat', 2], ['estone', 2]], 'shelter']] },
  { n: '사라진 스태프', sub: '구조 요청 신호', L: ['무전기에서 지직거리는 소리. 「…여기요… 다리를… 다쳤어요…」', '스태프들이 살아 있다. 숲 어딘가에 흩어져서.', '붕대와 먹을 것을 챙겨 찾으러 가자.'],
    end: '모닥불에 둘러앉은 사람이 셋으로 늘었다. 이제 돌아갈 방법을 찾아야 한다.', S: [
      ['kit', '붕대 2개 준비하기', '약초 + 목화솜 → 제작 → 요리 → 붕대', { have: ['bandage'] }, 2, [['jerky', 2]]],
      ['sua', '카메라 감독 수아 구하기', '지도의 느낌표를 따라가세요 (붕대 1개 필요)', { spot: 'sua' }, 1, [['estone', 3]]],
      ['cook', '함께 먹을 요리 3번 하기', '모닥불이나 작업대 곁에서 제작 → 요리', { ev: 'cook' }, 3, [['salt', 3], ['jar', 1]]],
      ['jaei', '드론 조종사 재이 구하기', '지도의 느낌표를 따라가세요 (붕대 1개 필요)', { spot: 'jaei' }, 1, [['lampkit', 1], ['estone', 3]], 'sua']] },
  { n: '신호를 보내라', sub: '무전기 만들기', L: ['재이가 말한다. 「드론 송신기를 고치면 무전기를 만들 수 있어요. 부품만 있으면.」', '배터리, 안테나, 회로판. 숲에 버려진 것들 속에 있을 것이다.', '부품이 있는 곳에는 그것들도 있다. 준비하고 가자.'],
    end: '「…여기는 구조대. 위치를 알 수 없다. 봉화를 올려라. 연기가 보이면 간다.」', S: [
      ['battery', '배터리 찾기', '느낌표를 따라가 [수색하기]. 지키는 것이 있어요', { spot: 'battery' }, 1, [['bandage', 2]]],
      ['antenna', '안테나 찾기', '높은 곳이나 무너진 탑에 있을 거예요', { spot: 'antenna' }, 1, [['ingot', 2]]],
      ['circuit', '회로판 찾기', '버려진 광산·마을 쪽이에요. 횃불과 붕대를 챙기세요', { spot: 'circuit' }, 1, [['estone', 4]]],
      ['radio', '무전기 세우기', '작업대 → 캠프 → 무전기', { build: ['radio'] }, 1, [['roastmeat', 2]], 'circuit'],
      ['call', '구조 요청하기', '무전기 앞에서 초록 버튼', { spot: 'call' }, 1, [['charm', 1]], 'radio']] },
  { n: '봉화', sub: '연기를 올려라', L: ['봉화 세 개. 셋이 이어지면 구조대가 우리 자리를 잡을 수 있다.', '연기를 올리면 구조대만 보는 게 아니다. 숲도 우리를 본다.', '그리고 PD 민호. 신호탄은 그 사람이 갖고 있었다.'],
    end: '세 줄기 연기가 하늘로 오른다. 「확인했다. 내일 새벽, 헬기가 간다. 밤을 버텨라.」', S: [
      ['minho', 'PD 민호 구하기', '느낌표를 따라가세요 (붕대 2개 필요)', { spot: 'minho' }, 1, [['estone2', 1]]],
      ['b1', '첫 번째 봉화 올리기', '나뭇조각 8 · 텐트 천 1 · 석탄 1을 들고 느낌표로', { spot: 'b1' }, 1, [['tonic', 1]]],
      ['b2', '두 번째 봉화 올리기', '나뭇조각 8 · 텐트 천 1 · 석탄 1', { spot: 'b2' }, 1, [['tonic', 1]], 'b1'],
      ['b3', '세 번째 봉화 올리기', '나뭇조각 8 · 텐트 천 1 · 석탄 1', { spot: 'b3' }, 1, [['estone2', 1]], 'b2']] },
  { n: '마지막 밤', sub: '새벽에 헬기가 온다', L: ['헬기가 내릴 자리를 만들고, 밤을 버티면 된다.', '민호가 신호탄을 건넨다. 「쏘면 헬기가 출발해요. 대신… 숲 전체가 몰려올 겁니다.」', '카메라 배터리는 아직 남아 있다. 끝까지 찍자.'],
    end: '', S: [
      ['fort', '방어 시설 8개 짓기', '울타리·가시 덫·횃불·자동 석궁대·벽 — 제작 → 은신처', { ev: 'fort' }, 8, [['ingot', 3], ['bandage', 3]]],
      ['pad', '헬기 착륙장 만들기', '작업대 → 캠프 → 착륙장을 만들어 들고, 표시된 빈터로', { build: ['helipad'] }, 1, [['legstew', 1], ['tonic', 2]]],
      ['wave', '신호탄을 쏘고 버티기', '착륙장에서 초록 버튼. 쏘면 밤이 와요. 무리 3번을 막아요', { spot: 'wave' }, 1, [['estone2', 2]], 'pad'],
      ['heli', '헬기에 타기', '착륙장으로!', { spot: 'heli' }, 1, [['charm', 2]], 'wave']] }];
const KK = ['z1', 'z2', 'z3'];
// 찾아갈 곳: k 고를 명소, m 모양, a 단추 글, need 필요한 것, amb 지키는 것, L 대사
const SP = {
  sua: { k: ['cabin', 'ruincamp', 'wagon', 'circle', 'spring', 'elder'], min: 100, crew: 'sua', a: '치료해 주기', need: [['bandage', 1]], amb: ['wolf', 2], L: ['으… 살아 있었어요? 다행이다…', '굴러떨어지면서 발목을 삐었어요. 붕대 고마워요. 카메라는… 지켰어요.', '재이 씨는 저쪽으로 갔어요. 높은 데서 신호를 잡아 본다고.', '먼저 캠프로 가 있을게요. 먹을 건 제가 맡을 테니 매일 들러요.'] },
  jaei: { k: ['tower', 'lookout', 'plane', 'mine', 'den'], min: 160, crew: 'jaei', a: '치료해 주기', need: [['bandage', 1]], amb: ['z1', 3], L: ['쉿! …갔나? 그 비틀거리는 것들이 밤새 돌아다녔어요.', '드론은 박살 났는데 송신기는 멀쩡해요. 부품만 있으면 무전기로 만들 수 있어요.', '캠프로 갈게요. 매일 주변을 살펴서 쓸 만한 자리를 지도에 표시해 드릴게요.'] },
  battery: { k: ['plane', 'wagon', 'village', 'ruincamp'], min: 200, m: 'P_case', a: '수색하기', give: [['battery', 1]], amb: ['z2', 2], n: '비상 전원 상자' },
  antenna: { k: ['lookout', 'tower', 'circle', 'cabin'], min: 220, m: 'P_case', a: '수색하기', give: [['antenna', 1]], amb: ['awolf', 1], n: '측량 장비 상자' },
  circuit: { k: ['mine', 'village', 'cave', 'grave', 'cabin'], min: 260, m: 'P_case', a: '수색하기', give: [['circuit', 1]], amb: ['z3', 1], n: '연구용 장비 상자' },
  minho: { k: ['village', 'grave', 'cave', 'altar', 'bearden', 'tower'], min: 280, crew: 'minho', a: '치료해 주기', need: [['bandage', 2]], amb: ['z2', 3], L: ['…카메라 돌고 있어요? 그래, 끝까지 찍어야지.', '이 숲, 답사 때는 이렇지 않았어요. 누군가 오래전에 여기서 뭔가를 깨운 거예요.', '신호탄은 내가 갖고 있어요. 준비되면 말해요. 한 발뿐이니까.', '캠프로 갈게요. 재료는 내가 모아 두죠.'] },
  b1: { k: null, min: 180, m: 'P_bpile', a: '봉화 올리기', need: [['plank', 8], ['cloth', 1], ['coal', 1]], bea: 1, amb: ['z1', 5], n: '봉화 자리' },
  b2: { k: null, min: 260, m: 'P_bpile', a: '봉화 올리기', need: [['plank', 8], ['cloth', 1], ['coal', 1]], bea: 1, amb: ['z2', 4], n: '봉화 자리' },
  b3: { k: null, min: 340, m: 'P_bpile', a: '봉화 올리기', need: [['plank', 8], ['cloth', 1], ['coal', 1]], bea: 1, amb: ['z3', 2], n: '봉화 자리' } };
const TALK = {
  sua: ['불 곁에서 고기를 구우면 훨씬 든든해요. 재료만 있으면 작업대 없이도 돼요.', '강물은 꼭 끓여 드세요. 그냥 마시면 배탈 나요.', '아까 그 장면 찍었어요? 무서운 장면일수록 하트가 많아요. 하트가 많으면 보급품도 좋아지고요.', '비 오는 날엔 움직이지 말고 지붕 밑에 있어요. 체온이 금방 떨어져요.'],
  jaei: ['시청자들이 드론으로 보급품을 보내 준대요. 영상을 올리면 돼요!', '전망대에 올라가면 지도가 한꺼번에 밝혀져요.', '도끼랑 곡괭이는 가방에만 있어도 알아서 꺼내 써요.', '사흘째 밤마다 달이 붉어져요. 그날은 캠프에 있어요.'],
  minho: ['횃불을 둘러 세우면 그것들이 가까이서 솟아나지 않아요.', '제단은 건드리지 마요. 준비됐을 때만.', '가시 덫은 문 앞에. 석궁대는 등 뒤에. 이건 방송 짬밥이에요.', '살아 나가면… 이거 다큐로 만듭시다.'] };
const GIFT = { sua: [['roastmeat', 1], ['mushsoup', 1], ['cwater', 2]], jaei: [['torch', 2], ['tmap', 1]], minho: [['plank', 10], ['stone', 6], ['nails', 4]] };
// 시청자 보급품: 하트가 많을수록 좋은 상자
const SUP = [[['bandage', 1, 2], ['cwater', 2, 3], ['jerky', 1, 2], ['rope', 1, 3], ['cloth', 1, 3], ['nails', 2, 5], ['torch', 1, 3], ['plank', 4, 8]],
  [['bandage', 2, 3], ['meatstew', 1, 2], ['cloth', 2, 4], ['nails', 4, 8], ['lampkit', 1, 1], ['coal', 1, 3], ['ingot', 1, 2], ['estone', 1, 3], ['leather', 1, 2]],
  [['tonic', 1, 2], ['legstew', 1, 1], ['ingot', 2, 4], ['estone', 3, 5], ['estone2', 1, 1], ['charm', 1, 1], ['turret', 1, 1], ['crystal', 1, 3], ['coal', 2, 4]]];
const WAVES = [[['z1', 8]], [['z1', 6], ['z2', 4]], [['z2', 4], ['z3', 2], ['zk', 1]]];

function make(E) {
  const { D, W, T } = E, now = () => Date.now(), G = () => E.G(), St = () => G().st, on = () => Object.values(G().on), msgAll = (m, c) => E.all({ t: 'msg', m, c });
  const fresh = s => ({ s: s || 1, c: 0, d: {}, n: {}, day0: E.dayNo(), spots: {}, got: {}, used: [], crew: {}, log: [], done: 0, nx: 0, k: 0 });
  function init() { const g = G(); if (!g.st || !g.st.d) g.st = fresh(); g.sup = []; g.st.w = null; g.st.heli = 0; _camp = null; }
  const steps = () => St().done ? [] : (CH[St().c] || { S: [] }).S, open = q => !q[6] || St().d[q[6]];
  const val = q => { const s = St(), v = q[3], P = on(); if (s.d[q[0]]) return q[4]; if (v.ev) return s.n[v.ev] || 0; if (v.och) return Math.max(0, ...P.map(p => p.och.size)); if (v.have) return Math.max(0, ...P.map(p => v.have.reduce((a, k) => a + E.cnt(p, k), 0) + (v.have.includes(p.eq.wpn) ? 1 : 0))); if (v.build) return G().B.filter(b => v.build.includes(b.t)).length; if (v.wear) return P.some(p => p.eq[v.wear]) ? 1 : 0; if (v.spot) return s.got[v.spot] ? 1 : 0; if (v.night) return E.dayNo() > s.day0 ? 1 : 0; return 0; };
  // 사건 세기 (이번 장이 시작된 뒤부터)
  const count = (k, n) => { const s = G() && St(); if (s && !s.done) s.n[k] = (s.n[k] || 0) + (n || 1); };
  // ── 찾아갈 곳 고르기: 처음 장소에서 가까운 순서, 한 번 쓴 명소는 빼고 ──
  const okAt = (x, y) => !W.hitC(x, y, 26) && W.hPx(x, y) > .5 && W.slope(x / T, y / T) < .75;
  function place(key) {
    const s = St(), o = SP[key]; if (s.spots[key]) return s.spots[key]; const c = W.CM * T, far = (s.s - 1) * 260, all = W.landmarksNear(c, c, 72000).filter(L => !s.used.includes(L.id)).map(L => [L, Math.hypot(L.x - W.CM, L.y - W.CM)]).sort((a, b) => a[1] - b[1]);
    const pick = all.find(([L, d]) => d > o.min + far && (!o.k || o.k.includes(L.k)) && (o.k || !['cave', 'bearden', 'mine', 'village'].includes(L.k)) && d < 1500) || all.find(([L, d]) => d > o.min) || all[0]; if (!pick) return null; const L = pick[0]; let q = null;
    for (let r = L.R + 2.5; r < L.R + 16 && !q; r += 1.5) for (let a = 0; a < 16 && !q; a++) { const an = a / 16 * 6.283 + r, x = (L.x + Math.cos(an) * r) * T, y = (L.y + Math.sin(an) * r) * T; if (okAt(x, y)) q = [Math.round(x), Math.round(y)]; }
    if (!q) q = W.unstick(L.x * T, (L.y + L.R + 3) * T).map(Math.round); s.used.push(L.id); return s.spots[key] = { x: q[0], y: q[1], l: L.n };
  }
  // ── 캠프(스태프가 모이는 곳): 모닥불 → 텐트·움막 → 버스 순서 ──
  let _camp = null; function camp() { const g = G(), k = g.bv + ':' + g.B.length; if (_camp && _camp.k === k) return _camp; const b = g.B.find(b => b.t === 'campfire') || g.B.find(b => D.I[b.t] && (D.I[b.t].tent || b.t === 'lean')); const [bx, by] = W.busAt(), x = b ? b.x : bx * T, y = b ? b.y : by * T, C = { k, x, y, p: {} }; let i = 0; for (const c in CREW) { let q = null; for (let r = 92; r < 420 && !q; r += 30) for (let a = 0; a < 10 && !q; a++) { const an = i * 2.1 + .6 + a * .63, X = x + Math.cos(an) * r, Y = y + Math.sin(an) * r; if (okAt(X, Y) && !Object.values(C.p).some(v => Math.hypot(v[0] - X, v[1] - Y) < 50)) q = [Math.round(X), Math.round(Y)]; } C.p[c] = q || [Math.round(x + 90), Math.round(y + 40 * i)]; i++; } return _camp = C; }
  // 헬기가 내릴 만한 빈터: 캠프에서 가까운 순서로, 둘레 6m에 나무가 없고 평평한 곳
  function padAt() { const s = St(); if (s.pad !== undefined) return s.pad; const C = camp(), free = (x, y, m) => { if (W.hPx(x, y) < .8 || W.slope(x / T, y / T) > .3 || W.hitC(x, y, 60)) return false; for (const R of [120, 215]) { if (R > m) continue; for (let a = 0; a < 12; a++) { const X = x + Math.cos(a / 12 * 6.283) * R, Y = y + Math.sin(a / 12 * 6.283) * R; if (W.hitC(X, Y, R > 200 ? 34 : 56) || Math.abs(W.hPx(X, Y) - W.hPx(x, y)) > .9) return false; } } return true; };
    for (const m of [999, 130]) for (let i = 0; i < 2600; i++) { const a = i * 2.39996, r = 420 + Math.sqrt(i) * 190, x = Math.round(C.x + Math.cos(a) * r), y = Math.round(C.y + Math.sin(a) * r); if (free(x, y, m)) return s.pad = [x, y]; } return s.pad = 0; }
  // 처음 장소에서 가장 가까운 물가
  function waterAt() { const s = St(); if (s.wat !== undefined) return s.wat; for (let r = 20; r < 900; r += 4) for (let a = 0; a < 48; a++) { const c = Math.cos(a / 48 * 6.283), d = Math.sin(a / 48 * 6.283); if (W.height(W.CM + c * r, W.CM + d * r) < -.35) { let k = r; while (k > 10 && W.height(W.CM + c * k, W.CM + d * k) < .02) k -= .5; return s.wat = [Math.round((W.CM + c * k) * T), Math.round((W.CM + d * k) * T)]; } } return s.wat = 0; }
  const bus = () => { const [x, y] = W.busAt(); return [Math.round(x * T), Math.round(y * T)]; };
  // ── 화면에 보낼 것: [표시·할 수 있는 일] ──
  function list(p) {
    const s = St(), g = G(), L = [], act = new Set(steps().filter(q => q[3].spot && open(q) && !s.d[q[0]]).map(q => q[3].spot));
    if (act.has('bus')) { const [x, y] = bus(); L.push({ i: 'bus', x, y, r: 110, a: '버스 뒤지기', n: '촬영 버스', q: 1, d: 1800, h: 1.2 }); }
    if (s.c === 0 && !s.done && s.d.fire && !s.d.water && !E.cnt(p, 'dwater')) { const q = waterAt(); if (q) L.push({ i: 'wtr', x: q[0], y: q[1], r: 10, a: '', n: '물가', q: 1, d: 0, h: .3, off: 1 }); }
    for (const k of act) if (SP[k]) { const q = place(k), o = SP[k]; if (q) L.push({ i: k, x: q.x, y: q.y, r: 12, a: o.a, m: o.m || 0, c: o.crew || 0, hurt: o.crew ? 1 : 0, n: o.crew ? CREW[o.crew].n : o.n, q: 1, d: o.bea ? 2600 : 2000, h: o.crew ? .6 : .7, need: o.need || 0 }); }
    for (const c in CREW) if (s.crew[c]) { const q = camp().p[c]; L.push({ i: 'c_' + c, x: q[0], y: q[1], r: 10, a: (p.cg || {})[c] === g.day ? '이야기하기' : '물건 받기', c, n: CREW[c].n, d: 300, h: 1.4, gift: (p.cg || {})[c] === g.day ? 0 : 1 }); }
    const rad = g.B.find(b => b.t === 'radio'); if (rad) L.push({ i: 'radio', x: rad.x, y: rad.y, r: 26, a: act.has('call') ? '구조 요청' : '무전 듣기', n: '무전기', q: act.has('call') ? 1 : 0, d: act.has('call') ? 3000 : 600, h: 1 });
    const pad = g.B.find(b => b.t === 'helipad'); if (!pad && s.c === 5 && !s.done && !s.d.pad) { const q = padAt(); if (q) L.push({ i: 'padq', x: q[0], y: q[1], r: 60, a: '착륙장 만들기', n: '착륙장 자리', m: 'P_bpile', q: 1, d: 3000, h: .6, need: [['helipad', 1]] }); }
    if (pad && act.has('wave')) L.push({ i: 'pad', x: pad.x, y: pad.y, r: 60, a: s.w ? `버티기 ${s.w.i + 1}/3` : '신호탄 쏘기', n: s.w ? `무리 ${s.w.i + 1}/3` : '착륙장', q: 1, d: 1500, h: .4, off: s.w ? 1 : 0 });
    if (pad && act.has('heli')) L.push({ i: 'heli', x: pad.x, y: pad.y, r: 90, a: '헬기 타기', n: '구조 헬기', q: 1, d: 2200, h: 1.4, m: 'heli', t0: s.heli ? now() - s.heli : 0 });
    for (const q of g.sup) L.push({ i: q.i, x: q.x, y: q.y, r: 24, a: '보급품 열기', m: 'sup', n: '시청자 보급품', q: 2, d: 1200, h: .7, t0: now() - q.t });
    if (p.qst) L.push({ i: 'qst', x: p.qst.x, y: p.qst.y, r: 20, a: '보물 찾기', m: 'P_xmark', n: '보물', q: 0, d: 2200, h: .3 });
    return L;
  }
  const no = (p, t) => { E.to(p, { t: 'actno', k: 'sr' }); E.msg(p, t, '#ffb4b4'); };
  const miss = (p, need) => (need || []).filter(([k, q]) => E.cnt(p, k) < q);
  function onSr(p, m) {
    if (p.act && p.act.end && now() > p.act.end + 1500) p.act = null; if (p.act || p.inT) return; const o = list(p).find(o => o.i === m.id); if (!o) return no(p, '이미 끝난 곳이에요'); if (Math.hypot(o.x - p.x, o.y - p.y) > o.r + 190) return no(p, '조금 더 가까이 가세요');
    if (o.off) return no(p, '몰려오는 무리를 먼저 막아야 해요!'); const L = miss(p, o.need); if (L.length) return no(p, `${L.map(([k, q]) => `${D.I[k].n} ${q - E.cnt(p, k)}개`).join(', ')} 더 필요해요`); if (o.m === 'heli' && o.t0 < 0) return no(p, '헬기가 내려오고 있어요. 조금만 더!'); if (o.m === 'sup' && o.t0 < 11000) return no(p, '낙하산이 아직 내려오는 중이에요');
    p.act = { k: 'sr', end: now() + o.d, id: o.i }; p.a = 'g'; E.to(p, { t: 'act', k: 'sr', dur: o.d });
  }
  const say = (w, L, p) => { const o = { t: 'talk', w, L }; p ? E.to(p, o) : E.all(o); };
  function ambush(p, q, amb) { const [k, n0] = amb, n = k === 'awolf' || k === 'z3' ? n0 : n0 + Math.max(0, on().length - 1); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 420 + Math.random() * 260, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r; if (k[0] === 'z') { const z = E.spawnZ(k, x, y, p); z.sun = now() + 240000; } else E.spawnA(k, x, y, { agro: p, ev: 1, until: now() + 240000 }); } if (k === 'awolf') E.spawnA('wolf', q.x + 500, q.y, { agro: p, ev: 1, until: now() + 240000 }); E.fx(k[0] === 'z' ? 'moan' : 'howl', q.x, q.y); E.msg(p, k[0] === 'z' ? '⚠ 신음 소리… 이쪽으로 와요!' : '⚠ 짐승들이 냄새를 맡았어요!', '#ff8a8a'); }
  function finishSr(p) {
    const id = p.act.id, s = St(), g = G(); p.act = null; p.a = 'i'; const o = list(p).find(o => o.i === id); if (!o || miss(p, o.need).length) return; (o.need || []).forEach(([k, q]) => E.take(p, k, q)); const got = L => { L.forEach(([k, q]) => E.add(p, k, q)); E.to(p, { t: 'got', g: L, src: 'story' }); };
    if (id === 'bus') { s.got.bus = 1; got([['bandage', 2], ['cwater', 2], ['cloth', 2], ['rope', 2]]); say('', ['운전석은 비어 있다. 핏자국도 없다. 다들 어디로 간 걸까.', '비상 상자에서 붕대와 물을 찾았다. 짐은 비탈을 따라 흩어졌다.'], p); }
    else if (id.startsWith('c_')) { const c = id.slice(2); p.cg = p.cg || {}; if (p.cg[c] !== g.day) { p.cg[c] = g.day; got(GIFT[c]); } const L = TALK[c]; p.tk = (p.tk || 0) + 1; say(c, [L[(p.tk + g.day) % L.length]], p); }
    else if (id === 'radio') { if (o.q) { s.got.call = 1; say('무전', ['치직… 「들립니까? 여기는 산악 구조대.」', '「살아 있는 사람이 있다고? 그 숲은 지도에 길이 없다. 위치를 못 잡겠다.」', '「높은 곳에 봉화를 올려라. 세 개면 방향을 잡을 수 있다.」']); } else say('무전', [s.c < 4 ? '치직… 치지직…' : s.c === 4 ? '「연기를 찾고 있다. 봉화를 올려라.」' : '「헬기 대기 중. 착륙할 자리를 만들고 신호탄을 쏴라.」'], p); }
    else if (id === 'padq') { g.B.push({ sid: g.sid++, t: 'helipad', x: o.x, y: o.y, r: .4, own: p.n, furn: [], stash: [] }); E.syncB(); E.fx('build', o.x, o.y); msgAll('착륙장을 만들었어요! 준비가 되면 신호탄을 쏘세요', '#b9f08a'); }
    else if (id === 'pad') { E.skip(.645); s.w = { i: 0, t: now() + 7000, q: null, k: 0, n: 0 }; E.fx('meteor', o.x, o.y); E.all({ t: 'flare', x: o.x, y: o.y }); msgAll('🔥 신호탄이 올랐어요! 곧 숲이 몰려와요. 착륙장을 지키세요!', '#ffb0a4'); }
    else if (id === 'heli') { s.got.heli = 1; ending(p); }
    else if (id === 'qst') { E.treasure(p); }
    else if (o.m === 'sup') { const q = g.sup.find(q => q.i === id); if (!q) return; g.sup.splice(g.sup.indexOf(q), 1); const pool = SUP[q.v].slice(), L = []; for (let i = 0; i < 3 + (q.v > 0 ? 1 : 0) && pool.length; i++) { const [k, a, b] = pool.splice(E.ri(0, pool.length - 1), 1)[0]; L.push([k, E.ri(a, b)]); } got(L); E.jot(p, 'sup'); E.fx('spark', o.x, o.y); E.msg(p, '“꼭 살아 돌아와요!” 시청자가 보낸 쪽지가 들어 있어요', '#ffd0c8'); }
    else if (SP[id]) { const o2 = SP[id]; s.got[id] = 1; if (o2.give) { got(o2.give); E.msg(p, `${D.I[o2.give[0][0]].n}을(를) 찾았어요!`.replace(/(.)을\(를\)/, (m, c) => c + ((c.charCodeAt(0) - 0xAC00) % 28 ? '을' : '를')), '#ffe08a'); } if (o2.crew) { s.crew[o2.crew] = 1; say(o2.crew, o2.L); E.fx('heart', o.x, o.y); } if (o2.bea) { g.B.push({ sid: g.sid++, t: 'beacon', x: o.x, y: o.y, r: 0, own: '', furn: [], stash: [] }); E.syncB(); E.fx('bolt', o.x, o.y); msgAll(`🔥 ${p.n}님이 봉화를 올렸어요!`, '#ffe08a'); } if (o2.amb) ambush(p, o, o2.amb); }
    E.sendMe(p); tick(1); E.saveAll();
  }
  // ── 마지막 밤: 무리 3번 ──
  function waves(t) {
    const s = St(), w = s.w, g = G(); if (!w) return; const pad = g.B.find(b => b.t === 'helipad'), P = on().filter(p => !p.dead); if (!pad) { s.w = null; return; } const alive = g.Z.filter(z => z.sw && !z.dead).length, near = P.filter(p => !p.inT && Math.hypot(p.x - pad.x, p.y - pad.y) < 2600);
    if (!w.q) { if (t < w.t) return; const m = 1 + .5 * Math.max(0, on().length - 1); w.q = []; for (const [k, n] of WAVES[w.i]) for (let i = 0; i < (k === 'zk' ? 1 : Math.round(n * m)); i++) w.q.push(k); w.n = w.q.length; w.k = 0; msgAll(`⚠ ${['첫 번째', '두 번째', '마지막'][w.i]} 무리가 몰려와요!${w.i === 2 ? ' 좀비 왕이 있어요!' : ''}`, '#ff8a8a'); E.fx('moan', pad.x, pad.y); }
    if (!near.length) { if (!w.aw) w.aw = t; if (t - w.aw > 45000) { g.Z = g.Z.filter(z => !z.sw); s.w = null; msgAll('착륙장을 비운 사이 신호가 끊겼어요. 다시 신호탄을 쏴야 해요', '#ffb4b4'); } return; } w.aw = 0;
    for (let i = 0; i < 2 && w.q.length && alive + i < 11; i++) { const k = w.q.shift(), a = Math.random() * 6.283, r = 900 + Math.random() * 400, z = E.spawnZ(k, pad.x + Math.cos(a) * r, pad.y + Math.sin(a) * r, near[E.ri(0, near.length - 1)]); z.sw = 1; z.sun = t + 900000; z.am = Math.min(z.am, 1.3); z.hp = z.hpM = Math.round(D.ZOM[k].hp * (1.1 + .25 * (s.s - 1))); if (k === 'zk') z.hp = z.hpM = 700 + 300 * (on().length - 1) + 200 * (s.s - 1); }
    if (!w.q.length && !alive) { if (w.k < w.n * .5) { w.q = null; w.t = t + 4000; return; } if (w.i < 2) { w.i++; w.q = null; w.t = t + 14000; msgAll('막아냈어요! 14초 뒤에 다음 무리가 와요. 치료하고 자리를 잡으세요', '#b9f08a'); } else { s.w = null; s.got.wave = 1; s.heli = t + 14000; E.skip(1.012); g.Z.forEach(z => { z.burn = z.burn || t + 2500; }); msgAll('🚁 동이 터요. 멀리서 헬기 소리가 들려요! 착륙장으로!', '#ffe08a'); E.all({ t: 'heli' }); } }
  }
  const onKill = e => { const s = G() && St(); if (!s) return; s.k++; if (e.sw && s.w) s.w.k++; };
  function ending(p) { const s = St(); for (const q of steps()) if (!s.d[q[0]]) { s.d[q[0]] = 1; s.log.push(s.s + ':' + q[0]); } s.done = 1; s.w = null; const P = on(); for (const q of P) { q.v.sub += 3000; q.v.coin += 300; E.sendV(q); } E.all({ t: 'end', day: E.dayNo(), k: s.k, crew: Object.keys(s.crew).length, s: s.s, who: P.map(q => q.n), sub: Math.max(0, ...P.map(q => q.v.sub)) }); E.saveAll(); }
  function season(p) { const s = St(); if (!s.done) return; const n = fresh(s.s + 1); n.log = s.log; G().st = n; G().B = G().B.filter(b => !['radio', 'helipad', 'beacon'].includes(b.t)); E.syncB(); for (const q of on()) q._st = ''; msgAll(`새 시즌이 시작됐어요! 시즌 ${n.s} — 더 멀고, 더 위험해요`, '#ffe08a'); tick(1); E.saveAll(); }
  // ── 시청자 보급품 ──
  function supply(p, h) { const g = G(); if (p.inT && 0) return; if (p.supT > now()) return; p.supT = now() + 150000; let q = null; for (let i = 0; i < 40 && !q; i++) { const a = Math.random() * 6.283, r = 320 + Math.random() * 420, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (okAt(x, y)) q = [Math.round(x), Math.round(y)]; } if (!q) return; const v = h >= 320 ? 2 : h >= 120 ? 1 : 0; if (g.sup.length > 5) g.sup.shift(); g.sup.push({ i: 'sup' + now() % 1e7, x: q[0], y: q[1], v, t: now() }); msgAll(`📦 시청자들이 ${p.n}님에게 보급품을 보냈어요! ${['', '하트가 많아서 좋은 상자예요', '하트가 아주 많아서 최고급 상자예요'][v]}`.trim(), '#ffd0c8'); }
  // ── 1초마다 ──
  function tick(force) {
    const s = St(), t = now(), g = G(); if (!s) return; g.sup = g.sup.filter(q => t - q.t < 480000); waves(t);
    if (!s.done && on().length) {
      const L = steps(); for (const q of L) if (!s.d[q[0]] && open(q) && val(q) >= q[4]) { s.d[q[0]] = 1; s.log.push(s.s + ':' + q[0]); E.all({ t: 'stp', id: q[0], c: s.c }); }
      if (L.length && L.every(q => s.d[q[0]]) && s.c < CH.length - 1) { if (!s.nx) { s.nx = t + 6000; say('', [CH[s.c].end]); } else if (t > s.nx) { s.c++; s.nx = 0; s.n = {}; s.day0 = E.dayNo(); E.saveAll(); } }
    }
    for (const p of on()) { // 할 일 보상(나중에 들어온 사람도) · 장 소개 · 바뀐 것만 보내기
      p.sl = p.sl || []; const nw = s.log.filter(k => !p.sl.includes(k)); if (nw.length) { const mg = new Map(); for (const k of nw) { p.sl.push(k); for (const c of CH) for (const q of c.S) if (q[0] === k.split(':')[1]) for (const [it, n] of q[5]) mg.set(it, (mg.get(it) || 0) + n); } for (const [k, n] of mg) E.add(p, k, n); if (mg.size) E.to(p, { t: 'got', g: [...mg], src: 'story' }); E.sendMe(p); }
      const key = s.s * 10 + s.c; if (p.sch !== key && !s.done && !s.nx) { p.sch = key; E.to(p, { t: 'ch', c: s.c, s: s.s }); }
      const o = { t: 'st', s: s.s, c: s.c, done: s.done, L: steps().map(q => [q[0], Math.min(q[4], val(q)), s.d[q[0]] ? 2 : open(q) ? 1 : 0]), w: s.w ? [s.w.i, s.w.n - s.w.k] : 0 }, j = JSON.stringify(o); if (p._st !== j || force === 2) { p._st = j; E.to(p, o); }
    }
  }
  return { init, tick, count, list, onSr, finishSr, onKill, supply, season, say, fresh, place, camp, val };
}
window.FSTORY = { CH, SP, CREW, make };
})();
