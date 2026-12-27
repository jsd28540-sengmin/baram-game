// 예정의 숲: 아이템 · 레시피 · 드랍표 (방장과 손님이 같이 씀)
(function () {
const I = {};
// k: 종류  e: 기력 회복  h: 체력 회복  atk/def/slot/lv
const add = (k, list) => list.forEach(a => { const [id, n, o] = a; I[id] = Object.assign({ id, n, k }, o || {}); });
add('forage', [['apple', '사과', { e: 8 }], ['berry', '산열매', { e: 4 }], ['acorn', '도토리', { e: 2 }], ['mushroom', '버섯', { e: 3 }], ['herb', '약초', { h: 6 }], ['honey', '벌꿀', { e: 10 }]]);
add('mat', [['worm', '지렁이'], ['seed', '씨앗 주머니'], ['cloth', '텐트 천'], ['rope', '밧줄'], ['cotton', '목화솜'], ['plank', '나뭇조각'], ['stone', '돌멩이'], ['scrap', '고철 조각'], ['nails', '못'],
  ['jar', '유리병'], ['flint', '부싯돌'], ['leather', '가죽'], ['feather', '깃털'], ['bone', '뼈'], ['clay', '진흙'], ['candle', '양초'], ['lampkit', '랜턴'], ['crystal', '수정'],
  ['salt', '소금'], ['hide', '털가죽'], ['zcloth', '좀비 누더기', { z: 1 }], ['ztooth', '좀비 이빨', { z: 1 }], ['ooze', '좀비 점액', { z: 1 }], ['zbone', '저주받은 뼈', { z: 2 }], ['dcrystal', '어둠의 수정', { z: 3 }], ['estone', '강화석', { en: 1 }], ['estone2', '빛나는 강화석', { en: 2 }], ['charm', '보호 부적', { en: 3 }], ['crownpiece', '왕관 조각', { z: 4 }], ['ore', '철광석'], ['coal', '석탄'], ['ingot', '강철 주괴'], ['brick', '벽돌'], ['relic', '고대 유물', { en: 2 }], ['battery', '비상 배터리', { d: '무전기 부품' }], ['antenna', '안테나', { d: '무전기 부품' }], ['circuit', '회로판', { d: '무전기 부품' }]]);
add('veg', [['carrot', '당근', { e: 5 }], ['potato', '감자', { e: 4 }], ['pumpkin', '호박', { e: 6 }], ['wheat', '밀'], ['onion', '양파', { e: 2 }], ['egg', '새알', { e: 4 }]]);
add('raw', [['meat', '생고기', { e: 3 }], ['fillet', '생선살', { e: 3 }]]);
add('food', [ ['fruitstick', '과일 꼬치', { e: 25 }], ['mushsoup', '숲속 수프', { e: 40, h: 12 }], ['grillfish', '생선 구이', { e: 32, h: 6 }], ['fishstew', '생선 찌개', { e: 55, h: 15 }],
  ['meatstick', '고기 구이', { e: 35 }], ['meatstew', '고기 스튜', { e: 70, h: 20 }], ['apie', '과일 파이', { e: 60 }], ['honeycake', '견과 꿀 케이크', { e: 70, h: 10 }], ['herbtea', '약초 차', { e: 10, h: 30 }], ['legstew', '전설의 숲 스튜', { e: 100, h: 100 }], ['tonic', '숲의 물약', { h: 80 }], ['jerky', '육포', { e: 35, h: 5 }], ['bandage', '붕대', { h: 40 }], ['antidote', '해독제', { h: 15 }]]);
add('pfood', [['pf_berry', '열매 사료', { xp: 10 }], ['pf_jerky', '고기 간식', { xp: 20 }],
  ['pf_grow', '성장 사료', { xp: 70 }], ['pf_gold', '황금 뼈 간식', { xp: 160 }]]);
add('rod', [['rod1', '대나무 낚싯대', { lv: 1 }], ['rod2', '나무 낚싯대', { lv: 2 }], ['rod3', '철 낚싯대', { lv: 3 }], ['rod4', '황금 낚싯대', { lv: 4 }], ['rod5', '용왕의 낚싯대', { lv: 5, dr: 1 }]]);
add('wpn', [['club', '몽둥이', { atk: 6 }], ['knife', '사냥 칼', { atk: 8 }], ['saxe', '돌도끼', { atk: 9, d: '가방에만 있어도 나무를 벨 때 꺼내 써요' }], ['hammer', '망치', { atk: 10 }], ['machete', '정글도', { atk: 13 }], ['axe', '쇠도끼', { atk: 15, d: '나무를 벨 때 돌도끼보다 더 많이 얻어요' }], ['spear', '돌창', { atk: 17, rng: 140 }],
  ['crossbow', '석궁', { atk: 20, rng: 1500 }], ['sword', '강철 검', { atk: 25 }], ['pick', '곡괭이', { atk: 14, d: '가방에만 있어도 바위·광석을 두 배로 캐요' }], ['bow', '사냥 활', { atk: 13, rng: 1200 }], ['sspear', '강철 창', { atk: 26, rng: 150 }], ['mace', '가시 철퇴', { atk: 31 }], ['legblade', '숲의 전설검', { atk: 36, rng: 125 }],
  ['bdagger', '뼈 단검', { atk: 10 }], ['nclub', '못 박은 몽둥이', { atk: 12 }], ['sickle', '강철 낫', { atk: 16, rng: 120, fx: { gat: .25 }, d: '들고 채집하면 25% 확률로 하나 더' }], ['vdagger', '독니 단검', { atk: 18, wfx: 'psn' }], ['spick', '강철 곡괭이', { atk: 19, d: '가방에만 있어도 바위·광석을 세 배로 캐요' }], ['rcross', '연발 석궁', { atk: 18, rng: 1400, cd: 260, d: '두 배 가까이 빨리 쏴요' }], ['lbow', '장궁', { atk: 19, rng: 1550 }], ['fbow', '불화살 활', { atk: 24, rng: 1550, wfx: 'burn' }],
  ['baxe', '전투 도끼', { atk: 28, rng: 115, d: '가방에만 있어도 나무를 가장 많이 베요' }], ['fsword', '불꽃 검', { atk: 29, rng: 115, wfx: 'burn' }], ['ispear', '서리 창', { atk: 29, rng: 160, wfx: 'slow' }], ['scythe', '달빛 낫', { atk: 33, rng: 140, wfx: 'ls', fx: { gat: .25 } }], ['whammer', '전쟁 망치', { atk: 34, rng: 110, wfx: 'stun' }], ['tspear', '천둥 창', { atk: 40, rng: 165, wfx: 'bolt' }], ['gblade', '별빛 대검', { atk: 43, rng: 135, wfx: 'burn', fx: { hp: 10 } }],
   ['dr_sword', '용왕의 검', { atk: 50, rng: 145, dr: 1 }], ['dr_bow', '용왕의 활', { atk: 30, rng: 1700, dr: 1 }]]);
add('hat', [['h_straw', '밀짚 모자', { def: 1 }], ['h_beanie', '털모자', { def: 2 }], ['h_ranger', '레인저 모자', { def: 3 }], ['h_helmet', '철 투구', { def: 6 }], ['h_flower', '꽃 화관', { def: 1, fx: { reg: .2 } }], ['h_leather', '가죽 투구', { def: 4 }], ['h_miner', '광부 헬멧', { def: 6, fx: { lamp: 1 } }], ['h_wolf', '늑대 두건', { def: 5, fx: { atk: .04 } }], ['h_bone', '뼈 투구', { def: 7, fx: { zd: .06 } }], ['h_shadow', '그림자 모자', { def: 7, fx: { spd: .04 } }], ['h_royal', '왕의 투구', { def: 8, fx: { hp: 10 } }], ['dr_hat', '용왕의 투구', { def: 9, dr: 1 }]]);
add('top', [['t_shirt', '면 티셔츠', { def: 1 }], ['t_flannel', '체크 셔츠', { def: 2 }], ['t_leather', '가죽 재킷', { def: 4 }], ['t_armor', '숲 갑옷', { def: 8 }], ['t_fur', '모피 외투', { def: 5 }], ['t_miner', '광부 작업복', { def: 6 }], ['t_wolf', '늑대 외투', { def: 8, fx: { atk: .04 } }], ['t_bone', '뼈 갑옷', { def: 10, fx: { zd: .08 } }], ['t_shadow', '그림자 재킷', { def: 9, fx: { spd: .04 } }], ['t_royal', '왕의 갑옷', { def: 11, fx: { hp: 15 } }], ['dr_top', '용비늘 갑옷', { def: 12, dr: 1 }]]);
add('pants', [['p_jeans', '청바지', { def: 1 }], ['p_cargo', '카고 바지', { def: 2 }], ['p_leather', '가죽 바지', { def: 3 }], ['p_armor', '철판 바지', { def: 6 }], ['p_fur', '모피 바지', { def: 4 }], ['p_miner', '광부 바지', { def: 4 }], ['p_wolf', '늑대 바지', { def: 5, fx: { spd: .03 } }], ['p_bone', '뼈 바지', { def: 7, fx: { zd: .06 } }], ['p_shadow', '그림자 바지', { def: 7, fx: { spd: .04 } }], ['p_royal', '왕의 바지', { def: 8, fx: { hp: 10 } }], ['dr_pants', '용비늘 바지', { def: 9, dr: 1 }]]);
add('bag', [['b_pouch', '허리 주머니', { slot: 10 }], ['b_canvas', '캔버스 가방', { slot: 20 }], ['b_hiking', '등산 배낭', { slot: 35 }], ['b_legend', '전설의 배낭', { slot: 60 }], ['b_fur', '모피 배낭', { slot: 28 }], ['b_frame', '탐험가 배낭', { slot: 48, fx: { spd: .03 } }], ['b_royal', '보물 사냥꾼 배낭', { slot: 75, fx: { luck: 1 } }], ['dr_bag', '용궁 배낭', { slot: 90, dr: 1 }]]);
add('shoes', [['s_straw', '짚신', { def: 1, fx: { spd: .03 } }], ['s_leather', '가죽 장화', { def: 2, fx: { spd: .05 } }], ['s_hike', '등산화', { def: 2, fx: { spd: .08 } }], ['s_fur', '모피 장화', { def: 2, fx: { spd: .04 } }], ['s_steel', '강철 장화', { def: 4 }], ['s_wind', '바람 신발', { def: 2, fx: { spd: .16 } }], ['s_shadow', '그림자 장화', { def: 3, fx: { spd: .1 } }]]);
add('acc', [['a_tooth', '이빨 목걸이', { fx: { atk: .06 } }], ['a_feather', '깃털 부적', { fx: { spd: .05 } }], ['a_crystal', '수정 목걸이', { fx: { reg: .3 } }], ['a_clover', '행운 부적', { fx: { luck: 1, gat: .1 } }], ['a_bone', '뼈 부적', { fx: { zd: .12 } }], ['a_warm', '온기 주머니'], ['a_lamp', '허리 랜턴', { fx: { lamp: 1 } }],
  ['a_hunter', '사냥꾼의 목걸이', { fx: { atk: .12, spd: .06 } }], ['a_guard', '수호의 목걸이', { fx: { zd: .2, hp: 20, reg: .3 } }], ['a_hero', '영웅의 목걸이', { fx: { atk: .15, spd: .08, zd: .2, hp: 25, reg: .4 } }]]);
add('fish', [['minnow', '피라미', { e: 2 }], ['trout', '송어', { e: 3 }], ['carp', '잉어', { e: 3 }], ['char', '곤들매기', { e: 3 }], ['catfish', '메기', { e: 4 }], ['rtrout', '무지개송어', { e: 4 }], ['crayfish', '가재', { e: 3 }], ['eel', '뱀장어', { e: 4 }], ['perch', '농어', { e: 3 }],
  ['pike', '강꼬치고기', { e: 5 }], ['sturgeon', '철갑상어', { e: 6 }], ['koi', '비단잉어'], ['ghostfish', '유령 물고기'], ['moonfish', '달빛 물고기']]);
add('junk', [['boot', '낡은 장화'], ['tincan', '빈 깡통'], ['fchest', '물속 보물상자', { open: 1 }], ['msgbottle', '편지 든 병', { open: 1 }], ['tmap', '보물 지도', { open: 1 }]]);
add('camp', [['workbench', '작업대', { fp: [2, 1] }], ['campfire', '모닥불', { fp: [1, 1], light: 190 }], ['garden', '텃밭', { fp: [3, 2] }], ['tent1', '작은 텐트', { fp: [3, 2], tent: 1, light: 70 }], ['tent2', '오두막 텐트', { fp: [3, 2], tent: 2, light: 90 }], ['tent3', '요새 텐트', { fp: [4, 2], tent: 3, light: 120 }], ['stbox', '보관함', { fp: [2, 1], box: 40 }], ['lean', '나뭇가지 움막', { fp: [2, 2], d: '비를 피하고 잠을 잘 수 있는 가장 쉬운 잠자리. 쓰러지면 여기서 깨어나요' }], ['radio', '무전기', { fp: [1, 1], d: '구조대와 이야기할 수 있어요' }], ['beacon', '봉화', { fp: [2, 2], d: '구조대에게 자리를 알리는 연기' }], ['helipad', '착륙장', { fp: [4, 4], light: 120, d: '구조 헬기가 내릴 자리' }]]);
add('house', [['hkit', '오두막 꾸러미', { d: '2칸x2칸 오두막을 한 번에 지어요 (바닥·벽·문·창문·지붕)' }], ['hfloor', '나무 바닥', { d: '은신처의 시작. 울퉁불퉁한 땅도 평평하게' }], ['hwall', '나무 벽', { d: '칸 모서리에 딱 붙어요' }], ['hwin', '창문 벽', { d: '밖을 볼 수 있는 벽' }], ['hdoor', '나무 문', { d: '여닫는 문. 좀비는 못 열고 부수려 해요' }], ['hstone', '벽돌 벽', { d: '나무 벽보다 3배 튼튼' }], ['hroof', '지붕', { d: '벽 위에 올려요. 비와 추위를 막아 줘요' }],
  ['fence', '통나무 울타리', { d: '좀비와 짐승을 막아요' }], ['gate', '울타리 문', { d: '여닫는 울타리 문' }], ['spikes', '가시 덫', { d: '밟은 좀비·맹수가 다쳐요' }], ['torch', '횃불', { d: '주위를 밝히고 좀비가 생기지 않게 해요' }], ['turret', '자동 석궁대', { d: '가까이 온 좀비·맹수를 스스로 쏴요 (한 사람 4대)' }], ['barrel', '빗물통', { d: '맑은 물을 마셔 기력과 체력 회복' }], ['furnace', '화로', { d: '철광석을 녹이고 벽돌을 구워요. 곁은 따뜻해요' }], ['sbag', '침낭', { d: '여기를 집으로 삼아요. 쓰러지면 여기서 깨어나요' }]]);
add('furn', [['bed', '나무 침대', { rest: 1 }], ['table', '식탁'], ['chair', '의자'], ['chest', '보관 상자', { store: 1 }], ['stove', '무쇠 난로', { cook: 1 }], ['lantern', '스탠드 랜턴'],
  ['rug', '둥근 러그', { flat: 1 }], ['bookshelf', '책장'], ['fernpot', '고사리 화분'], ['shelf', '꿀단지 선반'], ['petbed', '펫 바구니'], ['dresser', '서랍장']]);
// 음식 효과(버프): [종류, 초] — 음식마다 능력이 달라 고르는 재미
const BF = { atk: { n: '힘', ic: '💪', d: '공격력 +20%' }, pow: { n: '용기', ic: '🔥', d: '공격력 +35%' }, def: { n: '튼튼', ic: '🛡', d: '방어력 +5' }, spd: { n: '날쌤', ic: '💨', d: '이동 속도 +25%' },
  regen: { n: '회복', ic: '💚', d: '체력이 계속 차요' }, luck: { n: '행운', ic: '🍀', d: '뒤지기 두 배·상자 더 좋게' }, calm: { n: '든든', ic: '🍵', d: '배고픔이 천천히 와요' } };
const FBUF = { meatstick: ['atk', 120], meatstew: ['atk', 240], legstew: ['pow', 240], herbtea: ['calm', 300], fruitstick: ['spd', 150], apie: ['spd', 240], mushsoup: ['regen', 150], grillfish: ['def', 120], fishstew: ['def', 240], honeycake: ['luck', 240] };
for (const k in FBUF) if (I[k]) I[k].bf = FBUF[k];
// 장비의 특별한 힘. fx: 차고만 있으면 되는 힘(여러 장비의 값을 더함) · wfx: 무기로 때렸을 때의 힘
const FXN = { spd: v => `이동 +${Math.round(v * 100)}%`, atk: v => `공격 +${Math.round(v * 100)}%`, hp: v => `최대 체력 +${v}`, reg: v => `체력이 더 빨리 참`, zd: v => `좀비에게 받는 피해 -${Math.round(v * 100)}%`, gat: v => `채집 ${Math.round(v * 100)}% 확률로 하나 더`, luck: () => '행운 (짐 더미·보물이 좋아짐)', lamp: () => '밤과 동굴에서 훨씬 밝은 불빛' };
const WFX = { burn: ['🔥 불', '맞은 적이 3초 동안 불타요'], psn: ['☠ 독', '맞은 적이 6초 동안 독에 걸려요'], slow: ['❄ 서리', '맞은 적이 3초 동안 느려져요'], stun: ['💫 기절', '30% 확률로 적이 잠깐 멈춰요'], ls: ['🩸 흡혈', '준 피해의 12%만큼 체력을 되찾아요'], bolt: ['⚡ 번개', '25% 확률로 둘레의 적까지 번개가 튀어요'] };
const EQK = ['wpn', 'hat', 'top', 'pants', 'shoes', 'bag', 'acc', 'rod'];
const fxSum = (eq, k) => { let v = 0; for (const s of EQK) { const d = I[(eq || {})[s]]; if (d && d.fx && d.fx[k]) v += d.fx[k]; } return v; };
const AXES = ['baxe', 'axe', 'saxe'], PICKS = ['spick', 'pick'];
// 없어진 음식·재료 → 지금 있는 비슷한 것으로 (예전 가방·보관함을 바꿔 줌)
const OLDI = { blueberry: 'berry', chestnut: 'acorn', pinenut: 'acorn', corn: 'potato', tomato: 'carrot', jam: 'herbtea', porridge: 'herbtea', honeytea: 'herbtea', roastmush: 'meatstick', roastchest: 'meatstick', bakedpotato: 'meatstick', roastmeat: 'meatstew', bakedapple: 'fruitstick', bpie: 'apie', cornsoup: 'mushsoup', pumpkinsoup: 'mushsoup', salad: 'mushsoup', smokefish: 'fishstew', honeytoast: 'honeycake', nutcookie: 'honeycake', smores: 'honeycake', fishfeast: 'legstew', pf_carrot: 'pf_berry', pf_nut: 'pf_berry', pf_fish: 'pf_jerky', pf_biscuit: 'pf_grow', pf_feast: 'pf_grow' };
// 강화: 무기·모자·상의·하의. 단계별 성공 확률과 재료
const ENCH_RATE = [0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12];
const encOk = it => I[it] && ['wpn', 'hat', 'top', 'pants', 'shoes'].includes(I[it].k);
const encCost = lv => lv < 3 ? [['estone', 1]] : lv < 5 ? [['estone', 2]] : lv < 7 ? [['estone', 3], ['estone2', 1]] : lv < 9 ? [['estone', 3], ['estone2', 2]] : [['estone2', 3], ['dcrystal', 1]];
const encBonus = (it, lv) => !lv ? '' : I[it].k === 'wpn' ? `공격력 +${Math.round(I[it].atk * 0.12 * lv)}` : `방어력 +${lv}`;
// 분해: 장비를 부수면 재료 일부 + 강화석(합성되어 나옴)
const disOk = it => I[it] && EQK.includes(I[it].k);
function dis(it, lv) {
  const d = I[it], r = R.find(x => x.out === it), mats = [];
  if (r) for (const [k, q] of Object.entries(r.inp)) { if (!I[k] || I[k].st === 1) continue; const n = Math.floor(q * 0.4); if (n > 0) mats.push([k, n]); }
  const tv = d.atk ? d.atk / 5 : d.def ? d.def * 0.9 : d.lv ? d.lv * 1.4 : d.slot ? d.slot / 10 : it === 'a_hero' ? 7 : ['a_hunter', 'a_guard'].includes(it) ? 4 : 1.5;
  const es = Math.max(1, Math.round(tv)) + (lv || 0), es2 = (r && (r.inp.dcrystal || r.inp.crownpiece) ? 1 : 0) + ((lv || 0) >= 5 ? 1 : 0), es2p = Math.max(0, Math.min(0.9, (tv - 3) / 5));
  return { mats: mats.slice(0, 3), es, es2, es2p };
}
for (const k in I) { const it = I[k]; it.ic = 'i_' + k; it.st = EQK.includes(it.k) || it.k === 'camp' || k === 'hkit' ? 1 : (it.k === 'furn' ? 10 : 99); } // 한 칸에 99개까지
const EQ = { wpn: '무기', hat: '모자', top: '상의', pants: '하의', shoes: '신발', bag: '가방', acc: '장신구', rod: '낚싯대' };
const KN = { forage: '채집물', mat: '재료', veg: '채소', raw: '날것', food: '요리', pfood: '펫 먹이', rod: '낚싯대', wpn: '무기', hat: '모자', top: '상의', pants: '하의', bag: '가방', shoes: '신발', acc: '장신구', fish: '물고기', junk: '건진 물건', camp: '캠프', house: '은신처', furn: '가구' };

// ── 레시피: [결과, 개수, {재료:개수}, 분류]  (모두 작업대에서. 작업대·모닥불은 맨손 제작)
const R = [];
const r = (cat, out, q, inp, o) => R.push(Object.assign({ id: R.length, cat, out, q, inp }, o || {}));
// 재료
r('재료', 'rope', 1, { cotton: 2 });
r('재료', 'cloth', 1, { cotton: 3 });
r('재료', 'nails', 3, { scrap: 1 });
r('재료', 'leather', 1, { hide: 1, salt: 1 });
r('재료', 'candle', 2, { honey: 1, cotton: 1 });
r('재료', 'lampkit', 1, { jar: 1, candle: 1, scrap: 1 });
r('재료', 'jar', 1, { clay: 2, flint: 1 });
r('재료', 'flint', 1, { stone: 2 });
r('재료', 'scrap', 2, { tincan: 1 });
r('재료', 'leather', 1, { boot: 1 });
r('재료', 'plank', 2, { acorn: 3, rope: 1 }, { note: '도토리 껍질 압착' });
r('재료', 'seed', 2, { pumpkin: 1 });
r('재료', 'salt', 1, { ooze: 1, stone: 1 }, { note: '좀비 점액을 졸여서' });
r('재료', 'crystal', 1, { dcrystal: 1, herb: 2 }, { note: '어둠을 씻어낸 수정' });
r('재료', 'estone', 1, { scrap: 3, crystal: 1 }, { note: '장비를 분해해도 나와요' });
r('재료', 'estone2', 1, { estone: 4, dcrystal: 1 }, { note: '높은 단계 강화에 필요' });
r('재료', 'charm', 1, { estone: 2, feather: 2, candle: 1 }, { note: '강화 실패해도 단계가 안 내려가고 안 부서져요' });
// 생선 손질
[['minnow', 1], ['trout', 2], ['carp', 2], ['char', 2], ['catfish', 3], ['rtrout', 2], ['crayfish', 1], ['eel', 2], ['perch', 2], ['pike', 3], ['sturgeon', 5]].forEach(([f, n]) => r('손질', 'fillet', n, { [f]: 1 }));
// 요리 (모닥불 곁에서도 됨): 효과마다 한두 가지씩만. 재료는 여러 가지로 만들 수 있음
r('요리', 'meatstick', 1, { meat: 1, plank: 1 }, { free: 1, fire: 1, note: '나뭇가지에 꿰어 굽기' });
r('요리', 'meatstew', 1, { meat: 2, potato: 1, carrot: 1, onion: 1 });
r('요리', 'legstew', 1, { sturgeon: 1, meat: 3, mushroom: 2, crystal: 1 });
r('요리', 'herbtea', 1, { herb: 2 });
r('요리', 'fruitstick', 1, { apple: 1, berry: 2 });
r('요리', 'apie', 1, { apple: 2, berry: 2, wheat: 2, egg: 1 });
r('요리', 'mushsoup', 1, { mushroom: 3 });
r('요리', 'mushsoup', 1, { pumpkin: 1, onion: 1 });
r('요리', 'grillfish', 1, { fillet: 1 });
r('요리', 'fishstew', 1, { fillet: 2, potato: 1, carrot: 1 });
r('요리', 'honeycake', 1, { honey: 1, wheat: 2, acorn: 2, egg: 1 });
r('요리', 'jerky', 2, { meat: 1, salt: 1 });
r('요리', 'tonic', 1, { herb: 2, jar: 1, crystal: 1 });
r('요리', 'tonic', 1, { ghostfish: 1, jar: 1 });
r('요리', 'bandage', 2, { cotton: 2, herb: 1 }, { free: 1 });
r('요리', 'bandage', 1, { cloth: 1 }, { free: 1, note: '천을 찢어서' });
r('요리', 'antidote', 1, { herb: 2, mushroom: 1 });
// 펫 먹이 (동물에게 주면 50% 확률로 펫, 펫에게 주면 성장)
r('펫 먹이', 'pf_berry', 1, { berry: 3 });
r('펫 먹이', 'pf_berry', 1, { acorn: 3 });
r('펫 먹이', 'pf_berry', 1, { carrot: 2 });
r('펫 먹이', 'pf_jerky', 1, { meat: 1 });
r('펫 먹이', 'pf_jerky', 1, { fillet: 1 });
r('펫 먹이', 'pf_grow', 1, { pf_jerky: 2, crystal: 1 });
r('펫 먹이', 'pf_grow', 1, { pf_berry: 2, honey: 1, egg: 1 });
r('펫 먹이', 'pf_gold', 1, { moonfish: 1, bone: 2, honey: 2 });
r('펫 먹이', 'pf_gold', 1, { koi: 1, crownpiece: 1, bone: 2 });
// 도구 (낚싯대는 전 단계를 재료로 강화)
r('도구', 'saxe', 1, { plank: 2, stone: 2, rope: 1 }, { free: 1 });
r('도구', 'rod1', 1, { plank: 2, rope: 1 });
r('도구', 'rod2', 1, { rod1: 1, plank: 2, rope: 1, scrap: 1 });
r('도구', 'rod3', 1, { rod2: 1, scrap: 3, nails: 2, rope: 1 });
r('도구', 'rod4', 1, { rod3: 1, crystal: 2, feather: 3, dcrystal: 1 });
// 무기
r('무기', 'club', 1, { plank: 3 });
r('무기', 'knife', 1, { scrap: 2, plank: 1 });
r('무기', 'hammer', 1, { stone: 2, plank: 2, nails: 1 });
r('무기', 'machete', 1, { scrap: 3, plank: 1, leather: 1 });
r('도구', 'axe', 1, { scrap: 3, stone: 2, plank: 2, rope: 1 });
r('무기', 'spear', 1, { plank: 2, flint: 2, rope: 1, feather: 1 });
r('무기', 'crossbow', 1, { plank: 3, rope: 2, scrap: 2, nails: 2 });
r('무기', 'sword', 1, { scrap: 6, leather: 1, ztooth: 4 });
r('무기', 'legblade', 1, { sword: 1, dcrystal: 3, crownpiece: 1, crystal: 3 });
// 옷
r('옷', 'h_straw', 1, { wheat: 4, rope: 1 });
r('옷', 'h_beanie', 1, { cotton: 3, hide: 1 });
r('옷', 'h_ranger', 1, { leather: 2, feather: 2 });
r('옷', 'h_helmet', 1, { scrap: 5, nails: 2, zbone: 2 });
r('옷', 't_shirt', 1, { cotton: 4 });
r('옷', 't_flannel', 1, { cloth: 3, cotton: 2 });
r('옷', 't_leather', 1, { leather: 3, nails: 2 });
r('옷', 't_armor', 1, { leather: 3, scrap: 4, zcloth: 4, zbone: 2 });
r('옷', 'p_jeans', 1, { cloth: 3 });
r('옷', 'p_cargo', 1, { cloth: 3, rope: 1, nails: 1 });
r('옷', 'p_leather', 1, { leather: 3 });
r('옷', 'p_armor', 1, { scrap: 4, leather: 2, zbone: 2 });
r('가방', 'b_pouch', 1, { leather: 1, rope: 1 });
r('가방', 'b_canvas', 1, { cloth: 4, rope: 2 });
r('가방', 'b_hiking', 1, { cloth: 4, leather: 2, nails: 2, rope: 2 });
r('가방', 'b_legend', 1, { leather: 4, dcrystal: 2, crownpiece: 1, lampkit: 1 });
// 캠프
r('캠프', 'workbench', 1, { plank: 6 }, { free: 1 });
r('캠프', 'campfire', 1, { plank: 3, stone: 4, flint: 1 }, { free: 1 });
r('캠프', 'lean', 1, { plank: 8, rope: 1 }, { free: 1, note: '가장 쉬운 잠자리' });
r('캠프', 'radio', 1, { battery: 1, antenna: 1, circuit: 1, scrap: 4, nails: 4, rope: 1 }, { note: '이야기에 필요해요' });
r('캠프', 'helipad', 1, { plank: 12, stone: 12, cloth: 3, torch: 4 }, { note: '이야기에 필요해요' });
r('캠프', 'stbox', 1, { plank: 5, stone: 2 }, {});
r('캠프', 'garden', 1, { plank: 4, seed: 1, clay: 1 });
r('캠프', 'tent1', 1, { rope: 2, lampkit: 1, cloth: 4, cotton: 3 });
r('캠프', 'tent2', 1, { tent1: 1, plank: 6, nails: 4, cloth: 2, lampkit: 1 });
r('캠프', 'tent3', 1, { zcloth: 6, zbone: 4, dcrystal: 2, crownpiece: 1, plank: 8, scrap: 6 }, { note: '좀비 재료로만 만드는 특별한 큰 텐트' });
// 은신처 (칸 = 2.4m)
r('은신처', 'hkit', 1, { plank: 26, rope: 2, cotton: 4 }, { note: '처음 짓는 사람에게 좋아요 · 한 번에 완성' });
r('은신처', 'hfloor', 2, { plank: 3 });
r('은신처', 'hwall', 2, { plank: 4 });
r('은신처', 'hwin', 1, { plank: 3 });
r('은신처', 'hdoor', 1, { plank: 4, nails: 1 });
r('은신처', 'hroof', 2, { plank: 3, cotton: 1 });
r('은신처', 'hstone', 1, { brick: 4 });
r('은신처', 'fence', 2, { plank: 3 });
r('은신처', 'gate', 1, { plank: 4, rope: 1 });
r('은신처', 'torch', 2, { plank: 1, cotton: 1 }, { free: 1 });
r('은신처', 'spikes', 1, { plank: 4, rope: 1 });
r('은신처', 'sbag', 1, { cloth: 2, cotton: 2 });
r('은신처', 'barrel', 1, { plank: 5, scrap: 1 });
r('은신처', 'furnace', 1, { stone: 8, clay: 3 });
r('은신처', 'turret', 1, { plank: 4, ingot: 2, nails: 2, rope: 1 });
r('재료', 'ingot', 1, { ore: 2, coal: 1 }, { kiln: 1, note: '화로 곁에서' });
r('재료', 'ingot', 1, { scrap: 4, coal: 1 }, { kiln: 1, note: '화로 곁에서' });
r('재료', 'brick', 4, { clay: 2, stone: 2 }, { kiln: 1, note: '화로 곁에서' });
r('재료', 'jar', 2, { stone: 2, coal: 1 }, { kiln: 1, note: '화로 곁에서' });
r('도구', 'pick', 1, { plank: 2, stone: 4, rope: 1 }, { note: '돌·광석을 두 배로 캐요' });
r('무기', 'bow', 1, { plank: 3, rope: 2, feather: 1 });
r('무기', 'sspear', 1, { spear: 1, ingot: 3, leather: 1 });
r('무기', 'mace', 1, { hammer: 1, ingot: 4, zbone: 2 });
r('무기', 'sword', 1, { ingot: 4, leather: 1 });
r('옷', 't_fur', 1, { hide: 5, rope: 1, leather: 1 });
r('옷', 'p_fur', 1, { hide: 4, rope: 1 });
r('옷', 'h_helmet', 1, { ingot: 3, leather: 1 });
// ── 조합 장비: 가진 장비에 재료나 다른 장비를 더해 새 장비로 (강화 단계는 이어짐) ──
r('무기', 'bdagger', 1, { bone: 3, rope: 1 });
r('무기', 'nclub', 1, { club: 1, nails: 4 });
r('무기', 'sickle', 1, { ingot: 2, plank: 2, rope: 1 });
r('무기', 'vdagger', 1, { bdagger: 1, ztooth: 3, ooze: 3 });
r('무기', 'vdagger', 1, { knife: 1, ztooth: 4, ooze: 3 });
r('도구', 'spick', 1, { pick: 1, ingot: 3 });
r('무기', 'lbow', 1, { bow: 1, ingot: 1, leather: 1, feather: 3 });
r('무기', 'fbow', 1, { lbow: 1, coal: 5, crystal: 2, candle: 2 });
r('무기', 'rcross', 1, { crossbow: 1, ingot: 4, nails: 6, rope: 2 });
r('무기', 'baxe', 1, { axe: 1, ingot: 4, leather: 1 });
r('무기', 'mace', 1, { nclub: 1, ingot: 4, zbone: 2 });
r('무기', 'fsword', 1, { sword: 1, coal: 6, crystal: 2, candle: 2 });
r('무기', 'ispear', 1, { sspear: 1, crystal: 4, estone: 2 });
r('무기', 'whammer', 1, { mace: 1, ingot: 5, stone: 10 });
r('무기', 'scythe', 1, { sickle: 1, dcrystal: 2, zbone: 3, crystal: 2 });
r('무기', 'tspear', 1, { ispear: 1, whammer: 1, dcrystal: 2, estone2: 2 });
r('무기', 'gblade', 1, { legblade: 1, fsword: 1, relic: 2, estone2: 3 });
r('옷', 'h_flower', 1, { herb: 4, rope: 1 });
r('옷', 'h_leather', 1, { leather: 3, rope: 1 });
r('옷', 'h_miner', 1, { h_leather: 1, ingot: 2, lampkit: 1 });
r('옷', 'h_wolf', 1, { h_beanie: 1, hide: 3, bone: 2 });
r('옷', 'h_bone', 1, { h_leather: 1, bone: 4, zbone: 3 });
r('옷', 'h_shadow', 1, { h_ranger: 1, zcloth: 4, dcrystal: 2 });
r('옷', 'h_royal', 1, { h_helmet: 1, crownpiece: 1, crystal: 3 });
r('옷', 't_miner', 1, { t_flannel: 1, leather: 2, ingot: 1 });
r('옷', 't_wolf', 1, { t_fur: 1, bone: 4, leather: 2 });
r('옷', 't_bone', 1, { t_leather: 1, bone: 6, zbone: 4 });
r('옷', 't_shadow', 1, { t_leather: 1, zcloth: 6, dcrystal: 3 });
r('옷', 't_royal', 1, { t_armor: 1, crownpiece: 1, crystal: 4, ingot: 3 });
r('옷', 'p_miner', 1, { p_cargo: 1, leather: 2, nails: 3 });
r('옷', 'p_wolf', 1, { p_fur: 1, bone: 3, leather: 1 });
r('옷', 'p_bone', 1, { p_leather: 1, bone: 4, zbone: 3 });
r('옷', 'p_shadow', 1, { p_leather: 1, zcloth: 5, dcrystal: 2 });
r('옷', 'p_royal', 1, { p_armor: 1, crownpiece: 1, crystal: 3 });
r('신발', 's_straw', 1, { wheat: 3, rope: 1 });
r('신발', 's_leather', 1, { leather: 2, rope: 1 });
r('신발', 's_leather', 1, { boot: 1, leather: 1 });
r('신발', 's_hike', 1, { s_leather: 1, nails: 4, rope: 2 });
r('신발', 's_fur', 1, { s_leather: 1, hide: 3 });
r('신발', 's_steel', 1, { s_leather: 1, ingot: 3 });
r('신발', 's_wind', 1, { s_hike: 1, feather: 8, crystal: 3 });
r('신발', 's_shadow', 1, { s_fur: 1, zcloth: 4, dcrystal: 2 });
r('가방', 'b_fur', 1, { b_canvas: 1, hide: 4, rope: 1 });
r('가방', 'b_frame', 1, { b_hiking: 1, ingot: 2, leather: 3, rope: 3 });
r('가방', 'b_royal', 1, { b_legend: 1, b_frame: 1, relic: 2, crystal: 3 });
r('장신구', 'a_tooth', 1, { ztooth: 4, rope: 1 });
r('장신구', 'a_tooth', 1, { bone: 4, rope: 1 });
r('장신구', 'a_feather', 1, { feather: 5, rope: 1 });
r('장신구', 'a_crystal', 1, { crystal: 2, rope: 1 });
r('장신구', 'a_clover', 1, { herb: 6, jar: 1, estone: 1 });
r('장신구', 'a_bone', 1, { zbone: 2, bone: 3, rope: 1 });
r('장신구', 'a_warm', 1, { coal: 3, leather: 1, rope: 1 });
r('장신구', 'a_lamp', 1, { lampkit: 1, leather: 1 });
r('장신구', 'a_hunter', 1, { a_tooth: 1, a_feather: 1, estone2: 1 });
r('장신구', 'a_guard', 1, { a_bone: 1, a_crystal: 1, estone2: 1 });
r('장신구', 'a_hero', 1, { a_hunter: 1, a_guard: 1, relic: 2, dcrystal: 2 });
// 가구 (나뭇조각으로)
r('가구', 'bed', 1, { plank: 6, cotton: 4, cloth: 2 });
r('가구', 'table', 1, { plank: 5, nails: 2 });
r('가구', 'chair', 1, { plank: 3, nails: 1, cotton: 1 });
r('가구', 'chest', 1, { plank: 5, nails: 2, scrap: 1 });
r('가구', 'stove', 1, { scrap: 5, stone: 4, plank: 2 });
r('가구', 'lantern', 1, { lampkit: 1, plank: 2 });
r('가구', 'rug', 1, { cotton: 4, cloth: 2 });
r('가구', 'bookshelf', 1, { plank: 6, nails: 2, feather: 2 });
r('가구', 'fernpot', 1, { clay: 2, herb: 2, seed: 1 });
r('가구', 'shelf', 1, { plank: 2, jar: 3, nails: 1 });
r('가구', 'petbed', 1, { cotton: 3, cloth: 2, rope: 1 });
r('가구', 'dresser', 1, { plank: 6, nails: 3, scrap: 1 });
// 가구: 방 꾸미기 게임처럼 캐릭터(키 88) 대비 크기 — sc 그림 배율, d 바닥 깊이, cz 아늑함
const FURN = { bed: { sc: 1.18, d: 40, cz: 3, use: '잠자기' }, table: { sc: 0.92, d: 26, cz: 2 }, chair: { sc: 0.62, d: 16, cz: 1, use: '앉아 쉬기' }, chest: { sc: 0.74, d: 20, cz: 1, use: '보관 상자' },
  stove: { sc: 0.9, d: 24, cz: 3, use: '요리하기' }, lantern: { sc: 0.66, d: 14, cz: 2 }, rug: { sc: 1.3, d: 30, cz: 2 }, bookshelf: { sc: 1.02, d: 20, cz: 3, use: '책 읽기' },
  fernpot: { sc: 0.66, d: 16, cz: 2, use: '약초 따기' }, shelf: { sc: 0.85, d: 14, cz: 2, use: '꿀 꺼내기' }, petbed: { sc: 0.76, d: 22, cz: 2, use: '펫 쉬게 하기' }, dresser: { sc: 0.92, d: 20, cz: 2, use: '서랍 정리' } };
// 가구 자리: 가운데 기준 반폭(칸 72 = 1m). 방향을 돌리면 가로·세로가 바뀜 (서버·폰 같은 규칙)
const FSZ = { bed: [82, 38], table: [68, 29], chair: [18, 17], chest: [40, 26], stove: [40, 29], lantern: [13, 13], rug: [122, 76], bookshelf: [66, 13], fernpot: [30, 30], shelf: [63, 10], petbed: [61, 45], dresser: [62, 21] };
const ROOM = { 1: [7, 5], 2: [9, 6], 3: [11, 7] }, CELL = 72;
const fbox = (it, r) => { const b = FSZ[it] || [30, 22]; return (r | 0) % 2 ? [b[1], b[0]] : b; };
function furnOk(list, tent, it, x, y, r, skip) { const [rw, rh] = ROOM[tent] || ROOM[1], w = rw * CELL, h = rh * CELL, [a, b] = fbox(it, r), flat = !!I[it].flat;
  if (x - a < 8 || x + a > w - 8 || y - b < 8 || y + b > h - 8) return false; if (!flat && y + b > h - 80 && Math.abs(x - w / 2) < 60 + a) return false; // 문 앞은 비움
  for (let i = 0; i < list.length; i++) { if (i === skip) continue; const f = list[i]; if (!!I[f[0]].flat !== flat) continue; const [c, d] = fbox(f[0], f[3]); if (Math.abs(f[1] - x) < a + c - 3 && Math.abs(f[2] - y) < b + d - 3) return false; } return true; }
// 아늑함: 같은 가구는 2개까지만 점수
function cozy(furn) { const c = {}; let s = 0; for (const f of furn) { c[f[0]] = (c[f[0]] || 0) + 1; if (c[f[0]] <= 2) s += (FURN[f[0]] || { cz: 1 }).cz; } return { s, lv: s >= 22 ? 5 : s >= 16 ? 4 : s >= 10 ? 3 : s >= 6 ? 2 : s >= 3 ? 1 : 0 }; }
// 옷의 따뜻함 (추위를 덜 탐)
const WARM = { s_leather: 1, s_hike: 1, s_fur: 4, s_shadow: 2, s_steel: 1, a_warm: 6, h_flower: 0, h_leather: 1, h_miner: 1, h_wolf: 5, h_bone: 1, h_shadow: 2, h_royal: 1, t_miner: 3, t_wolf: 8, t_bone: 3, t_shadow: 4, t_royal: 4, p_miner: 2, p_wolf: 6, p_bone: 2, p_shadow: 3, p_royal: 2, b_fur: 3, dr_hat: 3, dr_top: 5, dr_pants: 4, t_fur: 6, p_fur: 5, h_beanie: 3, h_ranger: 1, h_helmet: 1, t_shirt: 0, t_flannel: 2, t_leather: 3, t_armor: 2, p_jeans: 1, p_cargo: 1, p_leather: 2, p_armor: 1 };
const RCATS = ['캠프', '은신처', '재료', '요리', '손질', '펫 먹이', '도구', '무기', '옷', '신발', '장신구', '가방', '가구'];

// ── 버려진 짐 더미를 뒤지면 나오는 것: [아이템, 가중치, 최소 단계(날이 갈수록 좋아짐)]
const JUNK = [['cloth', 20, 1], ['rope', 16, 1], ['nails', 18, 1], ['scrap', 26, 1], ['cotton', 9, 1], ['jar', 8, 1], ['tincan', 6, 1], ['salt', 6, 1], ['candle', 5, 1], ['clay', 5, 1], ['bone', 4, 1], ['potato', 4, 1], ['carrot', 3, 1], ['onion', 3, 1], ['seed', 5, 1], ['worm', 4, 1], ['feather', 3, 1], ['coal', 3, 1], ['bandage', 4, 1], ['jerky', 3, 1], ['leather', 3, 2], ['lampkit', 2, 2], ['crystal', 1.2, 2], ['estone', 1.6, 2], ['ingot', 1.5, 3],
  ['h_straw', .6, 1], ['s_straw', .5, 1], ['s_leather', .35, 2], ['t_shirt', .6, 1], ['p_jeans', .6, 1], ['b_pouch', .5, 1], ['knife', .8, 1], ['hammer', .7, 1], ['h_beanie', .4, 2], ['t_flannel', .4, 2], ['p_cargo', .4, 2], ['b_canvas', .35, 2], ['machete', .3, 3], ['h_ranger', .25, 3], ['t_leather', .2, 3], ['p_leather', .2, 3], ['b_hiking', .12, 3]];
// 낚시 드랍표: [아이템, 가중치, 최소 낚싯대 단계]
const FISH = [['minnow', 26, 1], ['perch', 18, 1], ['carp', 14, 1], ['crayfish', 10, 1], ['trout', 12, 1], ['boot', 6, 1], ['tincan', 6, 1], ['char', 8, 2], ['catfish', 8, 2], ['rtrout', 7, 2], ['eel', 6, 2],
  ['pike', 5, 3], ['sturgeon', 2.5, 3], ['koi', 2, 2], ['msgbottle', 1.6, 1], ['fchest', 1.2, 1], ['ghostfish', 0.9, 3], ['moonfish', 0.6, 4]];
// 초희귀 '용왕의 보물': 낚시로만 얻음. 한 번 낚을 때 나올 확률(낚싯대 단계별)과, 아무리 안 나와도 꼭 나오는 횟수
const DRAGON = ['dr_sword', 'dr_bow', 'dr_hat', 'dr_top', 'dr_pants', 'dr_bag', 'rod5'], DRP = [.006, .01, .016, .025, .035], DRPITY = 80;
// 물속 보물상자: 최상급 장비(낮은 확률) 포함
const CHEST = [['crystal', 20], ['scrap', 18], ['nails', 12], ['leather', 10], ['lampkit', 8], ['h_helmet', 2.5], ['t_armor', 2], ['p_armor', 2.5], ['b_hiking', 3], ['b_legend', 0.8], ['sword', 2.5], ['crossbow', 3], ['legblade', 0.6], ['dcrystal', 4]];
// 숲 곳곳 보물상자: 1 나무(가까운 곳) · 2 철(조금 먼 곳) · 3 황금(아주 먼 곳)
const WCH = { 1: [['scrap', 20], ['plank', 18], ['rope', 12], ['cloth', 10], ['nails', 10], ['estone', 14], ['candle', 6], ['jar', 6], ['honey', 6], ['h_straw', 2], ['knife', 2], ['bdagger', 2], ['s_straw', 2], ['s_leather', 1.5], ['a_tooth', 1.5], ['b_pouch', 2], ['seed', 6], ['tmap', 5]],
  2: [['scrap', 14], ['nails', 10], ['leather', 12], ['estone', 22], ['crystal', 10], ['lampkit', 6], ['estone2', 4], ['charm', 4], ['machete', 3], ['t_leather', 2], ['p_leather', 2], ['crossbow', 1.5], ['bow', 3], ['ingot', 8], ['bandage', 6], ['b_canvas', 3], ['h_ranger', 2], ['h_beanie', 2], ['h_leather', 2], ['sickle', 2], ['s_hike', 1.5], ['a_crystal', 1.5], ['a_warm', 1.5], ['tmap', 7]],
  3: [['relic', 8], ['ingot', 12], ['mace', 1.5], ['sspear', 2.5], ['estone', 20], ['estone2', 14], ['crystal', 12], ['dcrystal', 8], ['charm', 9], ['sword', 3], ['h_helmet', 3], ['t_armor', 2.5], ['p_armor', 3], ['b_hiking', 3], ['b_legend', 0.8], ['legblade', 0.6], ['crossbow', 3]] };
// 떠돌이 상인: 물건끼리 바꾸기 (나타날 때마다 3가지)
const TRADE = [[[['meat', 4]], ['estone', 1]], [[['fillet', 4]], ['estone', 1]], [[['plank', 12]], ['estone', 1]], [[['honey', 3]], ['crystal', 1]], [[['hide', 4]], ['leather', 3]], [[['estone', 5]], ['estone2', 1]],
  [[['crystal', 3]], ['charm', 1]], [[['ztooth', 6]], ['estone2', 1]], [[['berry', 10]], ['b_pouch', 1]], [[['scrap', 8]], ['crossbow', 1]], [[['cotton', 10]], ['b_canvas', 1]], [[['pumpkin', 3], ['wheat', 4]], ['honeycake', 2]],
  [[['stone', 10]], ['nails', 6]], [[['zcloth', 6]], ['estone', 2]], [[['mushroom', 8]], ['tonic', 1]], [[['relic', 1]], ['estone2', 3]], [[['relic', 2]], ['b_legend', 1]], [[['relic', 1]], ['sword', 1]], [[['jerky', 3]], ['ingot', 2]], [[['ore', 6]], ['estone', 2]], [[['plank', 15]], ['ingot', 3]]];
// 채집 대상 (월드 물건)
// [아이템, 최소, 최대] — 최소가 음수면 가끔만 나옴 (예: -2~1 이면 넷 중 한 번)
const GATHER = { apple: { get: [['apple', 2, 3], ['plank', 0, 1]], re: 150 }, oak: { get: [['acorn', 1, 3], ['plank', 1, 2]], re: 120 }, pine: { get: [['acorn', 1, 2], ['plank', 1, 2]], re: 150 }, pineau: { get: [['acorn', 2, 3], ['plank', 1, 1]], re: 150 },
  hive: { get: [['honey', 1, 2]], re: 220, bee: 1 }, berryR: { get: [['berry', 2, 4]], re: 110 }, berryB: { get: [['berry', 2, 4]], re: 110 }, mush: { get: [['mushroom', 1, 3], ['worm', -1, 1]], re: 140 },
  flowers: { get: [['herb', 1, 2], ['cotton', -1, 1], ['wheat', -2, 2]], re: 100 }, log: { get: [['plank', 2, 3], ['worm', -1, 2]], re: 260 }, dead: { get: [['plank', 1, 2], ['rope', -3, 1]], re: 200 }, reed: { get: [['cotton', 1, 2], ['clay', 0, 2]], re: 130 }, fern: { get: [['herb', 1, 1], ['seed', -1, 1], ['worm', -1, 1]], re: 160 },
  rocks3: { get: [['stone', 1, 3], ['flint', 0, 1]], re: 200 }, stump: { get: [['plank', 1, 2], ['mushroom', 0, 1], ['worm', 0, 2]], re: 220 },
  fir: { get: [['acorn', 0, 2], ['plank', 1, 2]], re: 170 }, sfir: { get: [['acorn', 0, 2], ['plank', 1, 2]], re: 170 }, giant: { get: [['plank', 2, 4], ['mushroom', 0, 1]], re: 280 }, birch: { get: [['plank', 1, 2], ['rope', -1, 1]], re: 170 },
  willow: { get: [['rope', 1, 2], ['plank', 0, 1]], re: 240 }, bamboo: { get: [['plank', 2, 3], ['rope', -2, 1]], re: 200 }, boulder: { get: [['stone', 2, 3], ['flint', 0, 1], ['clay', -2, 1]], re: 240 }, crag: { get: [['stone', 2, 4], ['flint', 0, 2], ['salt', -1, 2], ['scrap', -1, 1]], re: 300 },
  bush: { get: [['berry', 0, 2], ['seed', -1, 1], ['potato', -3, 2], ['carrot', -3, 2], ['onion', -3, 2], ['cotton', -1, 1]], re: 170 },
  biglog: { get: [['plank', 3, 4], ['mushroom', 0, 2], ['worm', 0, 3]], re: 300 }, bones: { get: [['bone', 1, 2]], re: 420 }, crys: { get: [['crystal', 1, 2]], re: 1200, slow: 1800 }, scrapheap: { get: [['scrap', 3, 5], ['nails', 1, 3]], re: 600, slow: 1500 },
  ore: { get: [['ore', 1, 3], ['stone', 0, 1]], re: 700, slow: 1600 }, coal: { get: [['coal', 1, 3], ['stone', 0, 1]], re: 700, slow: 1400 }, nest: { get: [['egg', 1, 3], ['feather', 1, 2]], re: 600 }, digspot: { get: [['cloth', 1, 1]], junk: 1, re: 800, slow: 1300 } };
// 재료를 어디서 얻는지 (제작·가방에서 안내)
const FROM = { plank: '나무·통나무·그루터기 (도끼가 있으면 더 많이)', stone: '바위·돌멩이 (곡괭이가 있으면 두 배)', flint: '바위·돌멩이', rope: '버드나무·자작나무, 짐 더미, 목화솜 2개로 제작', cloth: '버려진 짐 더미, 목화솜 3개로 제작', cotton: '물가의 갈대, 꽃, 덤불', clay: '물가의 갈대, 큰 바위', scrap: '촬영 버스 옆·비행기·마차 잔해의 고철, 짐 더미', nails: '고철 1개로 제작, 짐 더미', herb: '꽃·고사리', seed: '고사리·덤불', worm: '통나무·그루터기·버섯 밑', salt: '바위 절벽, 짐 더미', jar: '버려진 짐 더미, 진흙으로 제작', feather: '새 둥지', egg: '새 둥지', bone: '뼈 무더기, 짐승', hide: '짐승 사냥', meat: '짐승 사냥', leather: '털가죽 + 소금으로 제작', ore: '철광석 바위 (바위 산·광산)', coal: '석탄 바위 (바위 산·광산)', ingot: '화로에서 철광석을 녹여서', brick: '화로에서 진흙과 돌로', crystal: '수정 동굴, 운석', honey: '벌집 (벌 조심)', wheat: '꽃 들판, 텃밭', potato: '덤불, 텃밭', carrot: '덤불, 텃밭', onion: '덤불, 텃밭', berry: '열매 덤불', acorn: '참나무·소나무·전나무', pumpkin: '텃밭', lampkit: '유리병 + 양초 + 고철로 제작', candle: '꿀 + 목화솜으로 제작', battery: '이야기를 따라가면 찾아요', antenna: '이야기를 따라가면 찾아요', circuit: '이야기를 따라가면 찾아요', dcrystal: '거대 좀비, 제단', crownpiece: '좀비 왕', zbone: '거대 좀비', zcloth: '좀비', ztooth: '좀비', ooze: '좀비', estone: '명소 발견, 상자, 장비 분해', torch: '나뭇조각 + 목화솜으로 제작' };
// 잃어버린 배낭
const LOST = [['jerky', 14], ['bandage', 14], ['antidote', 6], ['rope', 10], ['cloth', 8], ['nails', 10], ['lampkit', 5], ['tmap', 6], ['estone', 10], ['coal', 6], ['ingot', 4], ['bow', 2], ['pick', 3], ['h_ranger', 2], ['t_flannel', 2], ['p_cargo', 2], ['relic', 2]];
// 동물
const ANI = { // spd: 달리는 빠르기(40 = 1초에 1m), ag: 먼저 덤비는 거리, rg: 무는 거리, h: 키(화면 표시용 m)
  rabbit: { n: '토끼', hp: 20, atk: 0, spd: 215, flee: 1, see: 330, drop: [['meat', 1, 1], ['hide', 0, 1]], h: .5 },
  squirrel: { n: '다람쥐', hp: 14, atk: 0, spd: 215, flee: 1, see: 260, drop: [['meat', 1, 1], ['acorn', 1, 2]], h: .4 },
  deer: { n: '사슴', hp: 45, atk: 0, spd: 262, flee: 1, see: 520, drop: [['meat', 2, 3], ['hide', 1, 2], ['bone', 0, 1]], h: 1.7 },
  raccoon: { n: '너구리', hp: 30, atk: 0, spd: 180, flee: 1, see: 240, drop: [['meat', 1, 1], ['hide', 1, 1]], h: .5 },
  boar: { n: '멧돼지', hp: 95, atk: 6, spd: 205, carn: 1, ag: 170, rg: 62, drop: [['meat', 2, 3], ['hide', 1, 1]], h: 1 },
  fox: { n: '여우', hp: 60, atk: 4, spd: 215, carn: 1, ag: 0, rg: 52, drop: [['meat', 1, 1], ['hide', 1, 2]], h: .7 },
  wolf: { n: '늑대', hp: 105, atk: 7, spd: 235, carn: 1, ag: 380, rg: 64, drop: [['meat', 2, 2], ['hide', 1, 2], ['bone', 1, 1]], h: 1.1 },
  bear: { n: '곰', hp: 260, atk: 12, spd: 222, carn: 1, ag: 330, rg: 88, drop: [['meat', 4, 5], ['hide', 2, 3], ['bone', 1, 2]], h: 1.4 },
  snake: { n: '독사', hp: 24, atk: 5, spd: 95, carn: 1, ag: 120, rg: 58, psn: 1, nopet: 1, drop: [['meat', 1, 1], ['leather', 0, 1]], h: .35 },
  grabbit: { n: '황금 토끼', hp: 34, atk: 0, spd: 245, flee: 1, shy: 1, see: 420, drop: [['estone2', 1, 1], ['estone', 1, 2], ['crystal', 1, 1]], nopet: 1, h: .5 },
  awolf: { n: '우두머리 늑대', hp: 320, atk: 13, spd: 240, carn: 1, ag: 520, rg: 74, drop: [['hide', 2, 3], ['bone', 1, 2], ['estone', 1, 2], ['meat', 2, 3]], nopet: 1, big: 1.25, h: 1.4 } };
// 숲마다 사는 동물 [이름, 비중] · 한 구역(32m)에 있을 확률
const BIOA = { forest: [.5, { rabbit: 8, squirrel: 8, deer: 7, raccoon: 5, boar: 5, fox: 5, wolf: 1.5, snake: .7 }], deep: [.55, { deer: 5, squirrel: 5, raccoon: 3, boar: 6, wolf: 5, bear: 3, fox: 3, snake: 1.5 }], meadow: [.7, { rabbit: 12, deer: 9, fox: 5, boar: 3, wolf: 1 }], birch: [.5, { deer: 8, rabbit: 7, squirrel: 6, fox: 4, wolf: 1.5 }], autumn: [.55, { squirrel: 9, deer: 7, raccoon: 6, boar: 6, bear: 2, fox: 3, snake: .8 }],
  swamp: [.5, { snake: 8, raccoon: 6, boar: 5, wolf: 2 }], snow: [.38, { wolf: 7, deer: 5, rabbit: 5, bear: 2.5, fox: 4 }], rocky: [.35, { bear: 3, wolf: 5, snake: 5, deer: 3, fox: 3 }], haunted: [.25, { wolf: 5, snake: 4, raccoon: 3 }], bamboo: [.5, { rabbit: 5, raccoon: 7, boar: 5, snake: 4, deer: 4 }] };
const PET_ST = [{ n: '아기', xp: 0, m: 1 }, { n: '어린이', xp: 40, m: 1.6 }, { n: '청년', xp: 140, m: 2.4 }, { n: '어른', xp: 340, m: 3.4 }];
// 좀비 3등급 + 좀비왕
const ZOM = {
  z1: { n: '썩은 좀비', hp: 75, atk: 9, spd: 108, rg: 60, h: 1.85, drop: [['zcloth', 1, 2], ['ooze', 0, 1], ['ztooth', 0, 1]] },
  z2: { n: '붉은 두건 좀비', hp: 160, atk: 14, spd: 172, rg: 62, h: 1.95, drop: [['zcloth', 1, 2], ['ztooth', 1, 2], ['ooze', 1, 1], ['scrap', 0, 2], ['estone', 0, 1]] },
  z3: { n: '거대 좀비', hp: 420, atk: 24, spd: 118, rg: 84, h: 2.6, drop: [['zbone', 1, 2], ['dcrystal', 0, 1], ['ztooth', 1, 3], ['estone', 1, 2]], gear: 0.08 },
  zk: { n: '좀비 왕', hp: 1800, atk: 36, spd: 150, rg: 100, h: 3.1, drop: [['crownpiece', 1, 1], ['dcrystal', 1, 2], ['zbone', 2, 3], ['estone2', 1, 2]], gear: 0.5 } };
const ZGEAR = ['h_helmet', 't_armor', 'p_armor', 'sword', 'crossbow', 'b_hiking', 'b_legend', 'legblade'];
// 처음 장소 둘레에 흩어진 촬영 짐 16개: 무기와 입을 것·먹을 것을 골고루 (사람마다 똑같이 받음)
const OLDC = [[['club', 1], ['jerky', 2], ['apple', 2]], [['knife', 1], ['t_shirt', 1], ['mushsoup', 1]], [['saxe', 1], ['rope', 3], ['cloth', 2]], [['spear', 1], ['b_pouch', 1], ['meatstick', 2]], [['h_ranger', 1], ['t_flannel', 1], ['fruitstick', 2]], [['bow', 1], ['h_beanie', 1], ['grillfish', 2]], [['machete', 1], ['p_cargo', 1], ['herbtea', 1]], [['torch', 4], ['bandage', 2], ['fruitstick', 1]],
  [['h_straw', 1], ['estone', 2], ['bandage', 2]], [['t_leather', 1], ['meatstew', 1]], [['p_leather', 1], ['mushsoup', 2]], [['tent1', 1], ['bed', 1]], [['b_canvas', 1], ['herbtea', 1], ['nails', 6]], [['rod1', 1], ['worm', 10]], [['pick', 1], ['tonic', 1], ['coal', 3]], [['lampkit', 2], ['charm', 1], ['tmap', 1]]];
// ── 탐험 유튜버: 영상 평가 기준 (분야마다 0~100점, 가중치) ──
const VCAT = { rare: ['희귀함', '좀처럼 못 보는 것 — 황금 토끼, 별똥별, 우두머리 늑대, 좀비 왕, 명소', 1.35], fear: ['무서움', '밤·좀비·맹수·추격·핏빛 달·폭풍', 1.15], beauty: ['아름다움', '해돋이·노을·별밤·온천·거목·수정 동굴·계절 숲', 1.1], act: ['액션', '싸움·보물 찾기·낚시·아슬아슬한 순간', 1], cute: ['귀여움', '토끼·다람쥐·사슴·내 펫', .95], fresh: ['새로움', '내 채널에서 처음 보여 주는 것', 1.2], collab: ['합방·소통', '친구와 함께 찍기, 셀카로 얼굴 보여 주기', .9] };
const trend = d => ['fear', 'cute', 'beauty', 'rare', 'act', 'collab'][((d * 5 + 1) % 6 + 6) % 6]; // 오늘의 인기 주제 (하트 1.6배)
const SUBT = [[0, '새내기 탐험가', 1], [100, '동네 유튜버', 1.25], [500, '떠오르는 유튜버', 1.6], [2000, '실버 버튼', 2.1], [8000, '골드 버튼', 2.8], [30000, '다이아 버튼', 3.8]];
const subT = n => { let r = SUBT[0]; for (const q of SUBT) if (n >= q[0]) r = q; return r; };
// 코인 상점 (떠돌이 상인): [물건, 개수, 코인]  앞 6개는 늘 팔고, 나머지는 올 때마다 바뀜
const SHOP = [['meatstew', 1, 12], ['bandage', 3, 12], ['plank', 20, 15], ['stone', 15, 10], ['rope', 5, 12], ['torch', 4, 10], ['hkit', 1, 60], ['tent1', 1, 70], ['tent2', 1, 180], ['jerky', 3, 12], ['pick', 1, 35], ['bow', 1, 60], ['crossbow', 1, 130], ['sword', 1, 170], ['sspear', 1, 190], ['mace', 1, 260], ['t_leather', 1, 80], ['t_fur', 1, 120], ['p_fur', 1, 100], ['t_armor', 1, 240], ['p_armor', 1, 200], ['h_helmet', 1, 170], ['b_canvas', 1, 80], ['b_hiking', 1, 180], ['b_legend', 1, 600], ['rod3', 1, 90], ['turret', 1, 140], ['brick', 12, 40], ['ingot', 4, 50], ['nails', 15, 25], ['cloth', 6, 30], ['estone', 3, 45], ['estone2', 1, 70], ['charm', 1, 55], ['tmap', 1, 40], ['tonic', 2, 45], ['antidote', 2, 15], ['legstew', 1, 60], ['pf_gold', 1, 80], ['pf_grow', 1, 45], ['crystal', 3, 60], ['legblade', 1, 900], ['lampkit', 2, 20]];
// ── 탐험 일지: 목표 (위에서부터 차례로 화면에 안내). [id, 이름, 안내, 재는 것, 목표 수, 보상, 코인] ──
const GOALS = [['g2', '모자·상의·하의 갖춰 입기', '가방에서 옷을 눌러 [장착하기]', 'wear', 3, [['estone', 2]], 5], ['g3', '숲에서 20번 채집하기', '나무·바위·풀·짐 더미 곁에서 초록 버튼', 'gat', 20, [['nails', 5]], 10], ['g4', '첫 영상 올리기', '[핸드폰] → 빨간 버튼 → 내 채널에서 업로드', 'up', 1, [['meatstew', 2]], 15], ['g5', '시청자 보급품 받기', '영상을 올리면 하트에 따라 보급품이 떨어져요', 'sup', 1, [['estone', 2]], 10], ['g6', '텐트 치기', '제작 → 캠프 (촬영 짐에서도 나와요)', 'tent', 1, [['cloth', 3], ['nails', 4]], 10], ['g7', '텐트에서 하룻밤 자기', '텐트 안에 침대를 놓고 누르기', 'sleep', 1, [['mushsoup', 2]], 10], ['g8', '명소 3곳 찾기', '지도의 ? 표시를 따라가기', 'lm', 3, [['tmap', 1]], 15], ['g9', '서로 다른 숲 4곳 밟기', '멀리 걸어가면 숲의 모습이 바뀌어요', 'bio', 4, [['estone', 3]], 10], ['g10', '물고기 3마리 낚기', '낚싯대를 차고 물가에서 [낚시]', 'fish', 3, [['worm', 10]], 10], ['g11', '좀비 5마리 물리치기', '밤에 나타나요. 모닥불 곁이 안전해요', 'zom', 5, [['charm', 1]], 15], ['g12', '동물 친구 만들기', '동물을 눌러 먹이 주기 (절반 확률)', 'tame', 1, [['pf_berry', 3]], 15],
  ['g13', '보물 찾기', '보물 지도를 펼치고 ✖ 자리로 가기', 'tre', 1, [['estone2', 1]], 20], ['g14', '촬영 짐 16개 모두 찾기', '처음 장소 둘레를 샅샅이', 'och', 16, [['charm', 1], ['estone', 3]], 20], ['g15', '장비 +3 강화하기', '작업대 → 강화', 'ench', 3, [['estone', 5]], 20], ['g16', '세트 옷 갖춰 입기', '일지 → 세트에서 짝을 확인', 'set', 1, [['estone2', 1]], 25], ['g17', '물고기 5종류 낚기', '좋은 낚싯대일수록 귀한 물고기', 'fishk', 5, [['pf_gold', 1]], 25], ['g18', '동물 8종류 만나기', '가까이 가면 도감에 적혀요', 'ani', 8, [['pf_berry', 5]], 25], ['g19', '명소 12곳 찾기', '전망대에 오르면 넓게 보여요', 'lm', 12, [['tmap', 2], ['charm', 1]], 40], ['g20', '열 가지 숲 모두 밟기', '눈 고원·죽은 숲은 준비를 단단히', 'bio', 10, [['estone2', 2]], 50], ['g21', '구독자 500명 모으기', '오늘의 인기 주제를 노리세요', 'sub', 500, [['charm', 2]], 50], ['g22', '좀비 40마리 물리치기', '가시 함정과 자동 석궁대도 도움이 돼요', 'zom', 40, [['estone2', 2]], 60], ['g23', '명소 12종류 도감 채우기', '아직 못 본 명소를 찾아서', 'lmk', 12, [['estone2', 2], ['charm', 1]], 80], ['g24', '물고기 12종류 낚기', '황금 낚싯대와 끈기', 'fishk', 12, [['pf_gold', 2]], 80], ['g25', '좀비 왕 쓰러뜨리기', '핏빛 달이 뜨는 밤', 'zk', 1, [['crystal', 3], ['estone2', 3]], 150]];
// ── 세트 옷: 짝을 맞춰 입으면 생기는 힘 ──
const SETS = [{ k: 'farm', n: '들판 나들이', hat: ['h_straw'], top: ['t_shirt'], pants: ['p_jeans', 'p_cargo'], d: '채집할 때 20% 확률로 하나 더' }, { k: 'expl', n: '숲 탐험가', hat: ['h_ranger'], top: ['t_flannel'], pants: ['p_jeans', 'p_cargo'], d: '짐 더미를 뒤질 때 하나 더' }, { k: 'hunt', n: '사냥꾼', hat: ['h_ranger', 'h_beanie'], top: ['t_leather'], pants: ['p_leather'], d: '사나운 동물이 35% 늦게 알아챔' }, { k: 'snow', n: '설원 여행자', hat: ['h_beanie'], top: ['t_fur'], pants: ['p_fur'], d: '추위를 절반만 느낌' }, { k: 'knight', n: '숲의 기사', hat: ['h_helmet'], top: ['t_armor'], pants: ['p_armor'], d: '받는 피해 20% 줄어듦' }, { k: 'miner', n: '광산의 일꾼', hat: ['h_miner'], top: ['t_miner'], pants: ['p_miner'], d: '바위·광석에서 하나 더' }, { k: 'wolf', n: '늑대의 후예', hat: ['h_wolf'], top: ['t_wolf'], pants: ['p_wolf'], d: '이동 속도 +10% · 공격력 +10%' }, { k: 'bone', n: '무덤지기', hat: ['h_bone'], top: ['t_bone'], pants: ['p_bone'], d: '좀비에게 받는 피해 25% 줄어듦' }, { k: 'shadow', n: '그림자 추적자', hat: ['h_shadow'], top: ['t_shadow'], pants: ['p_shadow'], d: '좀비와 맹수가 절반 거리에서야 알아챔' }, { k: 'royal', n: '왕의 기사', hat: ['h_royal'], top: ['t_royal'], pants: ['p_royal'], d: '받는 피해 25% 줄어듦 · 최대 체력 +30' }, { k: 'dragon', n: '바다의 용왕', hat: ['dr_hat'], top: ['dr_top'], pants: ['dr_pants'], d: '받는 피해 35% 줄어듦 · 용왕의 보물을 낚을 확률 1.5배' }];
const setOf = eq => SETS.find(s => ['hat', 'top', 'pants'].every(k => s[k].includes((eq || {})[k]))) || null;
const KEY = ['battery', 'antenna', 'circuit']; // 무전기 부품: 잃어버리면 이야기가 막히므로 떨어뜨리지 않음
for (const k of DRAGON) FROM[k] = '낚시로만 (좋은 낚싯대일수록 잘 나와요)';
window.FD = { FXN, WFX, EQK, fxSum, AXES, PICKS, OLDI, DRAGON, DRP, DRPITY, KEY, GOALS, SETS, setOf, VCAT, trend, SUBT, subT, SHOP, OLDC, LOST, FURN, FSZ, ROOM, CELL, fbox, furnOk, cozy, I, EQ, KN, R, RCATS, JUNK, FROM, FISH, CHEST, GATHER, ANI, BIOA, WARM, PET_ST, ZOM, ZGEAR, BASE_SLOTS: 60, BF, ENCH_RATE, encOk, encCost, encBonus, disOk, dis, WCH, TRADE };
})();
