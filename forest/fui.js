// 예정의 숲: 첫 화면 · 화면 정보 · 창(가방·제작·펫·지도·메뉴·거래·보관함)
(function () {
const W = FW, D = FD, T = W.T, NET = FNET, S = FS, H = FH;
const $ = id => document.getElementById(id);
const ic = (k, s) => ficon(k, s || 28);
const nm = it => D.I[it] ? D.I[it].n : it;
const cnt = it => S.inv.reduce((s, x) => s + (x[0] === it ? x[1] : 0), 0);
const cntE = it => cnt(it) + (S.eq && Object.values(S.eq).includes(it) ? 1 : 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// ── 알림 ──
let craftBusy = 0;
H.toast = (m, c) => { if (c === '#ffb4b4') craftBusy = 0; const d = document.createElement('div'); d.className = 'tm'; d.style.color = c || '#fff'; d.textContent = m; const box = $('toast'); box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 3700); };
const SRC = { dig: '땅에서', gather: '', fish: '낚시', hunt: '사냥', zombie: '좀비', craft: '제작', chest: '보물상자', rare: '희귀!', garden: '텃밭', pick: '', bottle: '', wchest: '보물상자', shrine: '석상', ring: '버섯 고리', meteor: '별똥별', npc: '상인', dis: '분해' };
// 음식 표시: ⚡기력 ❤체력 + 효과 아이콘 / 테두리 색 (노랑=기력, 빨강=체력, 보라=특수 효과)
const isEat = it => { const d = D.I[it]; return !!d && (d.e != null || d.h != null) && d.k !== 'pfood'; };
const foodTag = it => { if (!isEat(it)) return ''; const d = D.I[it], b = d.bf && D.BF[d.bf[0]]; return `<span class="ft">${d.e ? `<em class="fe">⚡${d.e}</em>` : ''}${d.h ? `<em class="fh">❤${d.h}</em>` : ''}${b ? `<em class="fb">${b.ic}</em>` : ''}</span>`; };
const qsTag = it => { const d = D.I[it], b = d.bf && D.BF[d.bf[0]], main = (d.h || 0) > (d.e || 0) ? `<em class="fh">❤${d.h}</em>` : `<em class="fe">⚡${d.e || 0}</em>`; return `<span class="ft">${main}${b ? `<em class="fb">${b.ic}</em>` : ''}</span>`; };
const foodCls = it => { if (!isEat(it)) return ''; const d = D.I[it]; return d.bf ? 'fdb' : (d.h || 0) > (d.e || 0) ? 'fdh' : 'fde'; };
const encLv = it => (S.enc && S.enc[it]) || 0;
const nmE = it => nm(it) + (encLv(it) && D.encOk(it) ? ' +' + encLv(it) : '');
const statOf = it => { const d = D.I[it]; if (!d) return 0; const lv = D.encOk(it) ? encLv(it) : 0; return d.k === 'wpn' ? Math.round(d.atk * (1 + 0.12 * lv)) : d.def != null ? d.def + lv : d.slot || d.lv || 0; };
const better = it => { const d = D.I[it]; if (!d || d.st !== 1) return false; const sk = { wpn: 'wpn', hat: 'hat', top: 'top', pants: 'pants', bag: 'bag', shovel: 'shovel', rod: 'rod' }[d.k]; if (!sk) return false; const cur = S.eq[sk]; return !cur || statOf(it) > statOf(cur); };
// 제작 완료를 화면 가운데에 크게 알림
let doneT = null;
const showDone = (it, q) => { const el = $('done'); el.innerHTML = `${ic('i_' + it, 64)}<div>✔ ${esc(nm(it))}${q > 1 ? ' ×' + q : ''} 완성!</div><small>가방에 넣었어요 · 지금 ${cnt(it) + (S.eq && Object.values(S.eq).includes(it) ? 1 : 0)}개</small>`; el.className = 'on'; clearTimeout(doneT); doneT = setTimeout(() => { el.className = ''; }, 1600); };
H.got = (g, src) => {
  if (src === 'craft') { craftBusy = 0; setTimeout(() => g[0] && showDone(g[0][0], g[0][1]), 60); }
  if (src === 'craft' && craftWant && g[0] && g[0][0] === craftWant) { const it = craftWant; craftWant = null; const d = D.I[it];
    if (d && d.k === 'camp' && !S.inT) setTimeout(() => { H.startPlace(it); H.toast(`${d.n} 완성! 놓을 자리를 고르고 [여기에 놓기]를 누르세요`, '#b9f08a'); }, 150);
    else if (d && d.k === 'furn' && S.inT) setTimeout(() => H.startPlace(it), 150); } for (const [it, q] of g) { const d = document.createElement('div'); d.className = 'gt'; if (src === 'rare' || (D.I[it] && D.I[it].st === 1 && src !== 'craft')) d.style.background = 'rgba(120,80,10,.9)'; d.innerHTML = `${ic('i_' + it, 26)}<span>+${q} ${esc(nm(it))}</span>`; const box = $('gotl'); box.appendChild(d); while (box.children.length > 5) box.firstChild.remove(); setTimeout(() => d.remove(), 3100); } if (pnK === 'bag' || pnK === 'craft') safeRender(); };
// ── 첫 화면 ──
let gender = 'm';
const prof = (() => { try { return JSON.parse(localStorage.getItem('forest_profile') || '{}'); } catch (e) { return {}; } })();
if (prof.n) $('nm').value = prof.n; if (prof.g) gender = prof.g;
const selG = g => { gender = g; document.querySelectorAll('.gopt').forEach(o => o.classList.toggle('on', o.dataset.g === g)); };
document.querySelectorAll('.gopt').forEach(o => o.onclick = () => selG(o.dataset.g)); selG(gender);
const drawPv = () => { for (const [id, k] of [['pvm', 'm_d0'], ['pvf', 'f_d0']]) { const c = $(id); if (!c) continue; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; H.spr(x, k, 64, 160, 1.7); } };
if (H.IMG.complete) drawPv(); else H.IMG.addEventListener('load', drawPv);
const st = (m, c) => { $('netst').textContent = m || ''; $('netst').style.color = c || '#ffe08a'; };
const err = m => { $('lerr').textContent = m || ''; };
const lockL = on => document.querySelectorAll('#lbox button').forEach(b => b.disabled = on);
const needName = () => { const n = $('nm').value.replace(/\s+/g, ' ').trim().slice(0, 10); $('nm').value = n; if (!n) { err('먼저 이름을 적어 주세요'); $('nm').focus(); return null; } if (/[<>"'`]/.test(n)) { err('이름에 특수기호(< > " \' `)는 쓸 수 없어요'); return null; } err(''); try { localStorage.setItem('forest_profile', JSON.stringify({ n, g: gender })); } catch (e) { } return n; };
// 기기 열쇠: 같은 이름을 다른 사람이 가져가지 못하게 (바람의 대륙과 같은 방식)
let devKey = ''; try { devKey = localStorage.getItem('forest_key') || ''; if (!devKey) { devKey = 'k' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('forest_key', devKey); } } catch (e) { devKey = 'k' + Math.random().toString(36).slice(2); }
let loginTO = null, pendingN = null;
const enterGame = n => {
  // 입장 확인(welcome)이 올 때까지 첫 화면을 유지 → 실패하면 바로 다시 고칠 수 있음
  pendingN = n; st('숲으로 들어가는 중…'); NET.send({ t: 'login', n, g: gender, key: devKey });
  // 입장 신호가 중간에 사라져도 다시 보냄 (3초마다, 최대 20초)
  let tries = 0; clearInterval(H._lr); H._lr = setInterval(() => { if (S.ready || S._lf) { clearInterval(H._lr); return; } if (++tries >= 7) { clearInterval(H._lr); lockL(false); st('⚠ 서버가 대답하지 않아요. 아이패드 서버 화면을 새로고침한 뒤 다시 눌러 주세요', '#ff8a7a'); return; } NET.send({ t: 'login', n, g: gender, key: devKey }); }, 3000);
  S._lf = 0;
};
H.onReady = () => {
  // 서버가 예전 버전이면 화면 위에 계속 보이는 안내 (예전 서버는 스스로 못 바뀜)
  { const old = window.FV && (!S.srvV || S.srvV < window.FV); let bn = $('oldsrv'); if (old && NET.mode === 'client') { if (!bn) { bn = document.createElement('div'); bn.id = 'oldsrv'; bn.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(4px + env(safe-area-inset-top,0px));z-index:45;padding:8px 10px;border-radius:9px;background:#7a1f16;border:2px solid #ff8a7a;color:#fff;font-weight:800;font-size:12px;text-align:center;line-height:1.5'; document.body.appendChild(bn); } bn.innerHTML = '⚠ 아이패드 서버가 예전 버전이에요 — 보관함·석궁 등 새 기능이 안 돼요.<br>아이패드에서 서버 화면을 <u>새로고침</u>해 주세요 (저장은 그대로예요)'; bn.onclick = () => bn.remove(); } else if (bn) bn.remove(); }
  clearTimeout(loginTO); $('login').classList.add('hidden'); $('hud').classList.remove('hidden'); $('touch').classList.remove('hidden');
  // 이어하기 기록은 실제로 들어간 뒤에만 (실패한 이름이 남지 않게)
  try { localStorage.setItem('forest_last', JSON.stringify(NET.mode === 'solo' ? { role: 'solo', n: S.n } : { role: NET.mode === 'host' ? 'host' : 'guest', code: S.code, n: S.n })); } catch (e) { }
  try { const L = JSON.parse(localStorage.getItem('forest_chars') || '[]').filter(c => !(c.n === S.n && c.code === (S.code || ''))); L.unshift({ n: S.n, g: S.g, code: S.code || '', t: Date.now() }); localStorage.setItem('forest_chars', JSON.stringify(L.slice(0, 8))); } catch (e) { }
};
H.loginFail = m => { S._lf = 1; clearInterval(H._lr); clearTimeout(loginTO); lockL(false); connected = true; err(m); st(''); $('nm').focus(); };
let connected = false;
$('bSolo').onclick = () => { const n = needName(); if (!n) return; lockL(true); if (connected && NET.mode === 'solo') return enterGame(n); if (connected) { location.reload(); return; } NET.startSolo(FONMSG); connected = true; enterGame(n); };
async function doHost(n, code) {
  lockL(true); if (connected && NET.mode === 'host') return enterGame(n);
  try { const c = await NET.host(code, FONMSG, st); NET.hostName = n; S.code = c; connected = true; enterGame(n); H.toast(`방 코드 ${c} — 친구에게 알려 주세요`, '#ffe08a'); }
  catch (e) { lockL(false); if (e && e.srvroom) { st(`${e.code}번은 아이패드 서버 방이에요. 서버가 꺼져 있으면 켜 주세요 ([참가하기]로 들어가요). 혼자 하려면 [혼자 하기]`, '#ffe08a'); $('code').value = e.code; return; } if (e && e.busy) { st(`${e.code}번 방은 이미 열려 있어요 (${e.busy.n}). [참가하기]로 들어가세요`, '#ffe08a'); $('code').value = e.code; } else st('⚠ 중계 서버 연결 실패. 인터넷을 확인하거나 [혼자 하기]를 이용하세요', '#ff8a7a'); }
}
async function doJoin(n, code) {
  lockL(true); if (connected && NET.mode === 'client' && NET.code === code) return enterGame(n); if (connected) { location.hash = code; location.reload(); return; }
  try {
    await NET.join(code, FONMSG, st, (d, re) => { if (!d) { H.toast('서버와 연결이 잠깐 끊겼어요. 자동으로 다시 연결하는 중…', '#ffd166'); return; } if (d === 'back') { H.toast('다시 연결됐어요!', '#9fe8ff'); return; } if (re) { H.toast('서버가 다시 켜졌어요. 이어서 플레이!', '#9fe8ff'); NET.send({ t: 'login', n: S.n || n, g: gender, key: devKey }); } });
    S.code = code; connected = true; enterGame(n);
  } catch (e) { lockL(false); connected = false; NET.send = () => { };
    st(e === 'baram' ? `${code}번은 '바람의 대륙' 서버예요. 아이패드에서 [게임 선택 → 예정의 숲 → 서버 열기]를 하거나, 아이패드 서버 화면을 새로고침하면 같은 코드로 예정의 숲도 켜져요` : e === 'asleep' ? `${code}번 서버가 대답하지 않아요. 아이패드 화면이 켜져 있고 서버 화면이 앞에 떠 있는지 확인해 주세요` : e === 'nohost' ? `${code}번 예정의 숲 서버를 찾을 수 없어요. 아이패드에서 예정의 숲 서버가 켜져 있는지 확인하세요` : '⚠ 중계 서버 연결 실패. 인터넷을 확인하세요', '#ff8a7a'); }
}
$('bHost').onclick = () => { const n = needName(); if (!n) return; const c = $('code').value.trim(); doHost(n, /^\d{4}$/.test(c) ? c : null); };
$('bJoin').onclick = () => { const n = needName(); if (!n) return; const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) { err('방 코드 4자리를 적어 주세요'); return; } doJoin(n, c); };
$('toBaram').onclick = () => { location.href = '../index.html#pick'; };
// 이 기기에서 만든 캐릭터 (누르면 이름·성별 채움)
(() => { let L = []; try { L = JSON.parse(localStorage.getItem('forest_chars') || '[]'); } catch (e) { } if (!L.length) return;
  const box = document.createElement('div'); box.style.cssText = 'margin-top:8px'; box.innerHTML = `<div style="font-size:11px;color:var(--tx2);font-weight:700;margin-bottom:4px">내 캐릭터 (누르면 선택)</div><div style="display:flex;gap:5px;flex-wrap:wrap">${L.map((c, i) => `<span class="tab" data-ch="${i}" style="display:inline-flex;align-items:center;gap:3px">${c.g === 'f' ? '👧' : '👦'} ${esc(c.n)}${c.code ? ` <small style="color:var(--tx2)">${c.code}</small>` : ' <small style="color:var(--tx2)">혼자</small>'}</span>`).join('')}</div>`;
  $('nm').parentElement.after(box);
  box.querySelectorAll('[data-ch]').forEach(e => e.onclick = () => { const c = L[+e.dataset.ch]; $('nm').value = c.n; selG(c.g); if (c.code) $('code').value = c.code; err(''); st(c.code ? `${c.code}번 방 캐릭터 — [참가하기] 또는 [방 만들기]` : '혼자 하기 캐릭터 — [혼자 하기]'); });
})();
// 이어하기 (마지막으로 한 방식 그대로)
const last = (() => { try { return JSON.parse(localStorage.getItem('forest_last') || 'null'); } catch (e) { return null; } })();
const h0 = (location.hash || '').replace('#', '');
if (/^\d{4}$/.test(h0)) $('code').value = h0;
else if (last && last.code && last.role !== 'server') $('code').value = last.code;
if (last && last.n && last.role !== 'server') {
  const b = document.createElement('button'); b.className = 'btn pri'; b.style.cssText = 'width:100%;margin-top:10px;min-height:42px;font-size:14px;background:#b07a1e;border-color:#e0a63a';
  b.textContent = last.role === 'solo' ? `▶ 이어하기 · ${last.n} (혼자)` : last.role === 'host' ? `▶ 이어하기 · ${last.n} · 방 ${last.code}` : `▶ 이어하기 · ${last.n} · ${last.code}번 방 참가`;
  $('lbox').insertBefore(b, $('lbox').children[2]);
  b.onclick = () => { $('nm').value = last.n; const n = needName(); if (!n) return; if (last.role === 'solo') $('bSolo').onclick(); else if (last.role === 'host') doHost(n, last.code); else doJoin(n, last.code); };
  if (location.hash === '#cont') { try { history.replaceState(null, '', location.pathname); } catch (e) { } setTimeout(() => b.onclick(), 300); } // 게임 선택 화면의 [이어하기]로 왔으면 바로 들어감
}
// 아이패드는 서버 기기: 여기서 캐릭터를 만들지 않고 서버만 엶 (캐릭터는 각자 휴대폰에서)
(() => {
  const ua = navigator.userAgent || '';
  const isPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua));
  let play = false; try { play = localStorage.getItem('pad_play') === '1'; } catch (e) { }
  if (!isPad || play || /^#server/i.test(location.hash || '')) return;
  let fc = null; try { fc = localStorage.getItem('forest_srv'); } catch (e) { }
  const nc = String(1000 + Math.floor(Math.random() * 9000));
  $('lbox').innerHTML = `<div class="title">예정의 숲</div><div class="sub">이 아이패드는 게임 서버예요 · 캐릭터는 각자 휴대폰에서 만들어요</div>
    ${fc ? `<button class="btn pri" id="psC" style="width:100%;height:52px;font-size:16px;margin-top:8px">▶ 이어하기 · 서버 방 ${fc}</button>` : ''}
    <button class="btn" id="psN" style="width:100%;height:48px;font-size:15px;margin-top:8px">🆕 새 방 만들기 (서버)</button>
    <a class="back" id="psB">← 게임 선택</a><a class="back" id="psP" style="font-size:11px;opacity:.7">이 아이패드로 직접 플레이하기</a>`;
  const go = c => { location.hash = '#server' + c; location.reload(); };
  if ($('psC')) $('psC').onclick = () => go(fc);
  $('psN').onclick = () => go(nc);
  $('psB').onclick = () => { location.href = '../index.html#pick'; };
  $('psP').onclick = () => { try { localStorage.setItem('pad_play', '1'); } catch (e) { } location.reload(); };
})();
// 아이패드 서버: forest/index.html#server1234
const sm = (location.hash || '').match(/^#server(\d{4})?$/i);
if (sm) { NET.serverOnly = true; $('login').classList.add('hidden'); const sv = $('srv'); sv.classList.remove('hidden'); sv.innerHTML = '<h2>예정의 숲 서버 준비 중…</h2>';
  (async () => { try { const c = await NET.host(sm[1] || (() => { try { return localStorage.getItem('forest_srv'); } catch (e) { return null; } })() || null, () => { }, m => { sv.innerHTML = `<h2>${esc(m)}</h2>`; }); serverDash(c); } catch (e) { NET.busy = e && e.busy ? 1 : 0; sv.innerHTML = `<h2>서버를 열지 못했어요</h2><p>${e && e.busy ? `${sm[1] || ''} 코드로 이미 다른 화면(바람의 대륙 서버 화면 또는 다른 탭)에서 예정의 숲 서버가 켜져 있어요. 그 서버를 그대로 쓰면 돼요 — 이 화면은 닫아 주세요.` : '인터넷 연결을 확인하세요'}</p>`; if (!(e && e.busy)) setTimeout(() => location.reload(), 15000); } })(); }
let wl = null; const keepAwake = async () => { try { if ('wakeLock' in navigator && document.visibilityState === 'visible') wl = await navigator.wakeLock.request('screen'); } catch (e) { } };
function serverDash(code) {
  NET.onDup = () => { $('srv').innerHTML = `<h2>⚠ 같은 코드(${code})의 예정의 숲 서버가 다른 화면에서 먼저 켜져 있어요</h2><p>이 서버는 멈췄어요. 먼저 켜진 서버를 쓰면 돼요 — 이 화면은 닫아 주세요.</p>`; };
  if (window.top === window) { keepAwake(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); }); }
  const sv = $('srv'); if (window.top !== window) { sv.style.padding = '8px'; sv.style.fontSize = '11px'; } const draw = () => { const G = FENG.G; if (!G || NET.dup) return; const ps = Object.values(G.on); const f = ((Date.now() - G.t0) / 720000) % 1; sv.innerHTML = `<h2 style="margin:0">🌲 예정의 숲 서버</h2><div style="font-size:${window.top !== window ? 26 : 54}px;font-weight:900;letter-spacing:6px;color:#ffe08a">${code}</div><div>이 화면을 켜 두면 친구들이 휴대폰에서 [예정의 숲] → 방 코드 ${code} 로 들어올 수 있어요.</div><div style="margin-top:8px"><a href="../index.html#pick" style="color:#b9f08a">← 게임 선택 (서버 끄기)</a></div><p style="font-size:11px;opacity:.7">버전 ${window.FV || '-'}</p><p>${G.day}일째 · ${f >= 0.64 ? '🌙 밤 (좀비 출몰)' : '☀ 낮'} · 접속 ${ps.length}명 · 중계 ${(NET.mqs || []).filter(c => c.connected).length}/${(NET.mqs || []).length} 연결 · 텐트 ${G.B.filter(b => D.I[b.t].tent).length}개</p><div>${ps.map(p => `<div class="kv"><span>${esc(p.n)}</span><span>❤${Math.round(p.hp)} ⚡${Math.round(p.en)}${p.pet ? ' · 펫 ' + esc(p.pet.n) : ''}</span></div>`).join('') || '<i>아직 아무도 없어요</i>'}</div>`; };
  draw(); setInterval(draw, 2000);
}
// ── 화면 정보 갱신 ──
$('enIc').innerHTML = ic('u_energy', 18); $('zwIc').innerHTML = ic('u_zombie', 22);
$('mbBag').innerHTML = ic('u_bag', 30); $('mbCraft').innerHTML = ic('u_craft', 30); $('mbPet').innerHTML = ic('u_paw', 30); $('mbMap').innerHTML = ic('u_clock', 0);
$('mbMap').innerHTML = '<span style="font-size:24px;line-height:30px">🗺</span>';
const clockStr = tm => { const N0 = S.NIGHT0 || 0.7, h = tm < N0 ? 6 + tm / N0 * 13 : 19 + (tm - N0) / (1 - N0) * 11; const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 6) * 10; return `${hh < 12 ? '오전' : '오후'} ${(hh % 12) || 12}:${String(mm).padStart(2, '0')}`; };
let hudT = 0, lastAct = '', lastEat = '', deadT = 0;
const ov = document.createElement('div'); ov.id = 'ov'; ov.style.cssText = 'position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#fff;font-weight:900;font-size:20px;text-align:center;pointer-events:auto;transition:background .6s'; document.body.appendChild(ov);
H.morning = day => { ov.style.display = 'flex'; ov.style.background = 'rgba(255,240,200,.9)'; ov.innerHTML = `<div style="color:#5a3a10;font-size:26px">☀ ${day}일째 아침</div><div style="color:#7a5420;font-size:14px">푹 잤어요! 기력·체력이 가득해요</div>`; setTimeout(() => { ov.style.background = 'rgba(255,240,200,0)'; }, 1600); setTimeout(() => { ov.style.display = 'none'; }, 2300); };
H.frame = t => {
  if (t - hudT < 120) return; hudT = t;
  $('hpf').style.width = Math.max(0, S.hp / S.hpM * 100) + '%'; $('hpt').textContent = `${Math.round(S.hp)}/${S.hpM}`;
  $('enf').style.width = Math.max(0, S.en) + '%'; $('ent').textContent = `${Math.round(S.en)}`;
  const N0 = S.NIGHT0 || 0.7, night = S.tm >= N0; const ck = S.bm ? 'u_bmoon' : night ? 'u_moon' : 'u_sun'; if ($('ckIc').dataset.k !== ck) { $('ckIc').dataset.k = ck; $('ckIc').innerHTML = ic(ck, 22); } $('ckT').textContent = `${S.day}일째 ${clockStr(S.tm)}${S.bm ? ' 🩸핏빛 달' : ''}`;
  { const el = $('bfrow'), el2 = (performance.now() - (S.bfT || 0)) / 1000; const hb = Object.entries(S.bf || {}).map(([k, v]) => [k, v - el2]).filter(([k, v]) => v > 0 && D.BF[k]).map(([k, v]) => `<span class="bfi">${D.BF[k].ic} ${D.BF[k].n} ${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}</span>`).join(''); if (el.innerHTML !== hb) el.innerHTML = hb; }
  const zw = $('zwarn'); if (S.tm >= N0 - 0.08 && S.tm < N0) { zw.classList.remove('hidden'); zw.classList.add('blink'); zw.lastElementChild.textContent = (S.day % 3 === 0 ? '🩸 오늘 밤은 핏빛 달! ' : '') + '곧 밤이에요! 텐트나 모닥불 곁으로'; } else if (night) { zw.classList.remove('hidden', 'blink'); zw.lastElementChild.textContent = S.bm ? '🩸 핏빛 달 — 좀비 대량 출몰' : '좀비 출몰 중'; } else zw.classList.add('hidden');
  const tg = S.target; const key = tg ? tg.k + tg.label + tg.ic : '';
  if (key !== lastAct) { lastAct = key; $('actIc').innerHTML = tg ? ic(tg.ic, tg.k === 'hook' ? 40 : 34) : ''; $('actT').textContent = tg ? tg.label : ''; $('bAct').classList.toggle('bite', !!(tg && tg.k === 'hook')); }
  const f = bestFood(); const ek = f || ''; if (ek !== lastEat) { lastEat = ek; $('eatIc').innerHTML = f ? ic('i_' + f, 30) : '<span style="font-size:22px">🍽</span>'; }
  $('bAtk').style.display = S.inT ? 'none' : ''; $('bEat').style.display = '';
  if (S.dead) { $('actT').textContent = '쓰러짐…'; if (!deadT) deadT = t; const left = Math.max(0, 5 - Math.floor((t - deadT) / 1000)); ov.style.display = 'flex'; ov.style.background = 'rgba(60,0,0,.45)'; ov.innerHTML = `<div>쓰러졌어요…</div><div style="font-size:44px">${left}</div><div style="font-size:13px">우리 집 텐트(없으면 처음 장소)에서 깨어나요</div>`; }
  else if (deadT) { deadT = 0; ov.style.display = 'none'; }
  else if (S.sleepMe) { const [a, b] = S.slp || [1, 1]; ov.style.display = 'flex'; ov.style.background = 'rgba(8,10,30,.72)'; ov.innerHTML = `<div style="font-size:30px">Zzz…</div><div>잠자는 중</div><div style="font-size:13px;font-weight:700">${b > 1 ? `모두 잠들면 아침이 와요 (${a}/${b}명 잠듦)` : '곧 아침이 와요'}</div><button class="btn" id="wakeb">일어나기</button>`; const wb = $('wakeb'); if (wb) wb.onclick = () => NET.send({ t: 'wake' }); }
  else if (ov.innerHTML.includes('Zzz')) ov.style.display = 'none';
};
function bestFood() { let best = null, bs = -1e9; for (const [it] of S.inv) { const d = D.I[it]; if (!d || (d.e == null && d.h == null) || d.k === 'pfood') continue; const gain = (d.e || 0) + (S.hp < S.hpM * 0.5 ? (d.h || 0) * 1.5 : (d.h || 0) * 0.3); const over = Math.max(0, S.en + (d.e || 0) - 100); const sc = gain - over * 1.2 - (d.k === 'food' && S.en > 70 ? 15 : 0); if (sc > bs) { bs = sc; best = it; } } return best; }
// ── 음식 퀵슬롯 (4칸): 누르면 바로 먹기. 비어 있으면 가진 음식으로 자동 채움, 가방에서 직접 등록도 가능 ──
const isFood = it => { const d = D.I[it]; return d && (d.e != null || d.h != null) && d.k !== 'pfood'; };
let QS = [null, null, null, null], qsKey = '';
const qsLoad = () => { qsKey = 'forest_qs_' + (S.n || ''); try { const v = JSON.parse(localStorage.getItem(qsKey) || 'null'); if (Array.isArray(v)) QS = v.slice(0, 4).concat([null, null, null, null]).slice(0, 4); } catch (e) { } };
const qsSave = () => { try { localStorage.setItem(qsKey, JSON.stringify(QS)); } catch (e) { } };
H.qsSet = (i, it) => { QS = QS.map(x => x === it ? '' : x); QS[i] = it; qsSave(); drawQS(); H.toast(`${nm(it)} → 퀵슬롯 ${i + 1}번`, '#cfe'); };
function qsAuto() { // 빈 칸은 기력 많이 주는 음식부터 자동으로
  const have = S.inv.filter(x => isFood(x[0]) && !QS.includes(x[0])).map(x => x[0]).sort((a, b) => ((D.I[b].e || 0) + (D.I[b].h || 0) * 0.5) - ((D.I[a].e || 0) + (D.I[a].h || 0) * 0.5));
  let ch = false; for (let i = 0; i < 4; i++) if (QS[i] && !cnt(QS[i])) { QS[i] = ''; ch = true; } // 다 먹은 칸은 빈 칸으로
  for (let i = 0; i < 4 && have.length; i++) if (QS[i] == null) { QS[i] = have.shift(); ch = true; } if (ch) qsSave();
}
function drawQS() {
  const box = $('qs'); if (!box) return; qsAuto();
  box.innerHTML = QS.map((it, i) => it && cnt(it) ? `<div class="qs" data-q="${i}" style="border-color:${D.I[it].bf ? '#a874f0' : (D.I[it].h || 0) > (D.I[it].e || 0) ? '#c4574a' : '#b9962a'}"><i>${i + 1}</i>${ic('i_' + it, 34)}<b>${cnt(it)}</b>${qsTag(it)}</div>` : `<div class="qs e" data-q="${i}"><i>${i + 1}</i><span style="font-size:11px;opacity:.75;font-weight:800">빈 칸</span></div>`).join('');
  box.querySelectorAll('[data-q]').forEach(e => tapB(e, () => { const it = QS[+e.dataset.q];
    if (!it || !cnt(it)) { H.toast('빈 칸이에요 — 가방에서 음식을 누르고 [퀵슬롯 등록]을 하세요', '#ffe08a'); return; }
    NET.send({ t: 'use', it }); e.style.transform = 'scale(.85)'; setTimeout(() => e.style.transform = '', 120); }));
}
// ── 버튼 ──
const tapB = (el, fn) => { el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false }); el.addEventListener('mousedown', e => { e.stopPropagation(); fn(); }); };
H.action = () => {
  const tg = S.target; if (!tg || S.dead) return;
  switch (tg.k) {
    case 'dig': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { const lv = (D.I[S.eq.shovel || 'shovel1'] || { lv: 1 }).lv; S.act = { k: 'dig', t0: performance.now(), dur: [2600, 2000, 1500, 1000][lv - 1], pend: 1 }; NET.send({ t: 'dig', x: tg.x, y: tg.y, px: S.x, py: S.y }); pendCheck(); } break;
    case 'gather': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { S.act = { k: 'gather', t0: performance.now(), dur: 700, pend: 1 }; NET.send({ t: 'gather', id: tg.o.id, px: S.x, py: S.y }); pendCheck(); } break;
    case 'fish': NET.send({ t: 'cast' }); break;
    case 'hook': NET.send({ t: 'hook' }); S.act = null; break;
    case 'hookwait': NET.send({ t: 'hook' }); S.act = null; break;
    case 'enter': NET.send({ t: 'enter', sid: tg.b.i }); break;
    case 'craft': open('craft'); break;
    case 'open': case 'pray': case 'ring': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { S.act = { k: tg.k, t0: performance.now(), dur: tg.k === 'open' ? 1300 : 1500, pend: 1 }; NET.send({ t: tg.k, id: tg.o.id, px: S.x, py: S.y }); pendCheck(); } break;
    case 'mine': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { S.act = { k: 'mine', t0: performance.now(), dur: 2200, pend: 1 }; NET.send({ t: 'mine', id: tg.e[0] }); pendCheck(); } break;
    case 'trader': traderId = tg.e[0]; open('trader'); break;
    case 'box': boxMode = tg.b.i; NET.send({ t: 'bopen', sid: tg.b.i }); break;
    case 'plant': NET.send({ t: 'plant', sid: tg.b.i }); break;
    case 'harvest': NET.send({ t: 'harvest', sid: tg.b.i }); break;
    case 'wait': H.toast(`조금만 기다려요 (${Math.round(tg.b.gd * 100)}%)`); break;
    case 'feed': feedAt = tg.a.i; open('feed'); break;
    case 'exit': NET.send({ t: 'exit' }); S._tentSid = null; break;
    case 'furn': furnSel = tg.i; if (D.I[tg.f[0]].store || tg.f[0] === 'dresser') open('stash'); else if (tg.f[0] === 'stove') open('craft'); else NET.send({ t: 'tact', i: tg.i }); break;
  }
};
// 누르자마자 게이지가 차오르고, 서버 대답이 4초 넘게 없으면 알려줌
const pendCheck = () => { const a = S.act; setTimeout(() => { if (S.act === a && a && a.pend) { S.act = null; H.toast('서버 응답이 늦어요. 인터넷 연결을 확인해 주세요', '#ffb4b4'); } }, 4000); };
H.attack = () => { if (S.inT || S.dead) return; H.atk(); NET.send({ t: 'atk' }); };
tapB($('bAct'), H.action); tapB($('bAtk'), H.attack);
tapB($('bEat'), () => { const f = bestFood(); if (!f) { H.toast('먹을 것이 없어요. 열매를 채집하거나 요리해 보세요', '#ffb4b4'); return; } NET.send({ t: 'use', it: f }); });
document.querySelectorAll('.mb').forEach(b => tapB(b, () => open(b.dataset.p)));
// 짓기·놓기
H.startPlace = (it, move) => {
  S.place = { it }; close(); $('place').classList.remove('hidden'); $('plOk').style.display = '';
  if (S.inT) { S.place.room = 1; S.place.move = move == null ? -1 : move; const dv = [[0, 1], [-1, 0], [1, 0], [0, -1]][S.d]; S.place.rx = Math.round(S.ix + dv[0] * 70); S.place.ry = Math.round(S.iy + dv[1] * 60 - (dv[1] ? 0 : 10)); if (move != null) { const f = S.tent.furn[move]; S.place.rx = f[1]; S.place.ry = f[2]; S.place.flip = f[3]; } $('plFlip').classList.remove('hidden'); H.toast('방 안 원하는 곳을 누르거나 끌어서 자리를 고르고 [여기에 놓기]', '#ffe08a'); }
  else { $('plFlip').classList.add('hidden'); H.toast('캐릭터 앞에 놓여요. 움직여서 자리를 고르세요', '#ffe08a'); }
};
const endPlace = () => { S.place = null; $('place').classList.add('hidden'); };
H.endPlace = endPlace;
tapB($('plOk'), () => {
  if (S.place && S.place.room) { const P = S.place; if (!H.furnOk(P.it, P.rx, P.ry, P.move)) { H.toast('다른 가구나 벽·문에 걸려요. 다른 곳을 눌러 주세요', '#ffb4b4'); return; }
    if (P.move >= 0) { NET.send({ t: 'mvfurn', i: P.move, x: P.rx, y: P.ry }); const f = S.tent.furn[P.move]; if (!!f[3] !== !!P.flip) NET.send({ t: 'tact', i: P.move, flip: 1 }); }
    else { NET.send({ t: 'furn', it: P.it, x: P.rx, y: P.ry }); if (P.flip) setTimeout(() => { const i = S.tent && S.tent.furn.length - 1; if (i >= 0) NET.send({ t: 'tact', i, flip: 1 }); }, 400); }
    endPlace(); return; }
  const p = H.placeInfo(); if (!p) return; if (!p.ok) { H.toast('여기는 놓을 수 없어요', '#ffb4b4'); return; } NET.send({ t: 'build', it: p.it, x: p.x, y: p.y }); endPlace(); });
tapB($('plFlip'), () => { if (S.place) S.place.flip = S.place.flip ? 0 : 1; });
tapB($('plNo'), endPlace);
H.dragRoom = (sx, sy) => { if (!S.place || !S.place.room) return; const [x, y] = H.roomXY(sx, sy); S.place.rx = Math.round(x); S.place.ry = Math.round(y + 20); };
H.tapRoom = (sx, sy) => {
  if (S.place && S.place.room) return H.dragRoom(sx, sy);
  if (!S.tent) return; const [x, y] = H.roomXY(sx, sy); let best = -1, bd = 60;
  S.tent.furn.forEach((f, i) => { const sc = (D.FURN[f[0]] || { sc: 0.85 }).sc, r = FSPR[f[0]], hh = r ? r[5] * sc : 60, hw = (D.FSZ[f[0]] || [30])[0]; if (x > f[1] - hw && x < f[1] + hw && y > f[2] - hh && y < f[2] + 8) { const d = Math.abs(y - (f[2] - hh / 2)); if (d < bd + 100) { bd = d; best = i; } } });
  if (best >= 0) { furnSel = best; S.sel = best; open('furn'); }
};
H.tapWorld = (sx, sy) => {
  if (S.inT) return; const [wx, wy] = H.toWorld(sx, sy);
  // 동물을 누르면 그 자리에 [먹이 주기]·[사냥하기] 버튼
  for (const a of S.A.values()) { const hh = FSPR[a.sp + '_d'] ? FSPR[a.sp + '_d'][5] : 60; if (Math.abs(a.rx - wx) < 40 && wy < a.ry + 14 && wy > a.ry - hh - 14) { animalPop(sx, sy, a); return; } }
  for (const e of S.EV || []) if (e[1] === 'trader' && Math.abs(e[2] - wx) < 30 && wy < e[3] + 10 && wy > e[3] - 100) { traderId = e[0]; open('trader'); return; }
  for (const p of S.P.values()) if (p.i !== S.id && Math.abs(p.rx - wx) < 26 && wy < p.ry + 8 && wy > p.ry - 90) { tradeTo = p; open('player'); return; }
  for (const b of S.B) if (wx > b.tx * T - 10 && wx < (b.tx + b.w) * T + 10 && wy > b.y - 170 && wy < b.y + 14) { bSel = b; if (D.I[b.t].tent && Math.hypot(b.x - S.x, b.y - S.y) < 190) { NET.send({ t: 'enter', sid: b.i }); return; } if (b.t === 'stbox' && Math.hypot(b.x - S.x, b.y - S.y) < 170) { boxMode = b.i; NET.send({ t: 'bopen', sid: b.i }); return; } open(b.t === 'workbench' && Math.hypot(b.x - S.x, b.y - S.y) < 190 ? 'craft' : 'build'); return; } // 작업대는 누구 것이든 같이 씀
};
// ── 창 ──
let boxMode = 0, craftFilter = null, craftWant = null, pnK = null, bagSel = null, bagTab = '전체', craftTab = '캠프', feedAt = null, furnSel = null, tradeTo = null, bSel = null, trade = null, mapZ = 1, petConfirm = 0;
H.panelOpen = () => !!pnK;
const open = H.open = k => { if (k !== 'craft') craftFilter = null; closePop(); pnK = k; $('pn').classList.remove('hidden'); render(); };
const close = H.close = () => { boxMode = 0; closePop(); pnK = null; S.sel = null; $('pn').classList.add('hidden'); };
$('pnx').onclick = () => { if (pnK === 'trade') NET.send({ t: 'tcancel' }); close(); };
$('pn').addEventListener('mousedown', e => { if (e.target === $('pn')) { if (pnK === 'trade') return; close(); } });
$('pn').addEventListener('touchstart', e => { if (e.target === $('pn')) { e.preventDefault(); if (pnK === 'trade') return; close(); } }, { passive: false });
let meKey = '', pressing = false, pending = false;
$('pnb').addEventListener('pointerdown', () => { pressing = true; }); addEventListener('pointerup', () => { pressing = false; if (pending) { pending = false; setTimeout(render, 30); } }); addEventListener('pointercancel', () => { pressing = false; });
const safeRender = () => { if (pressing) { pending = true; return; } render(); };
H.onMe = () => { if (!qsKey || qsKey !== 'forest_qs_' + S.n) qsLoad(); drawQS(); const k = JSON.stringify([S.inv, S.eq, S.enc, S.pet && [S.pet.n, S.pet.xp, S.pet.down], S.sl, pnK === 'pet' ? S.pet && S.pet.hp : 0]); if (k === meKey) return; meKey = k; if (pnK && pnK !== 'map') safeRender(); };
H.onBox = () => { if (boxMode && S.box && S.box.sid === boxMode) { if (pnK === 'stash') safeRender(); else open('stash'); } };
H.onTent = () => { if (pnK === 'stash' || pnK === 'furn') safeRender(); };
const body = (title, html) => { $('pnt').innerHTML = title; $('pnb').innerHTML = html; };
function render() {
  const b = $('pnb'), sc = b.scrollTop;
  ({ bag: rBag, craft: rCraft, pet: rPet, map: rMap, menu: rMenu, feed: rFeed, stash: rStash, furn: rFurn, trade: rTrade, player: rPlayer, build: rBuild, help: rHelp, trader: rTrader }[pnK] || (() => { }))();
  b.scrollTop = sc;
}
const descOf = it => { const d = D.I[it]; if (!d) return ''; const a = []; if (d.e) a.push(`<b class="fe">⚡기력 +${d.e}</b>`); if (d.h) a.push(`<b class="fh">❤체력 +${d.h}</b>`); if (d.bf) { const B = D.BF[d.bf[0]]; a.push(`<b class="fb">${B.ic} ${B.n}: ${B.d} (${Math.round(d.bf[1] / 60 * 10) / 10}분)</b>`); } if (d.atk) a.push(`공격력 ${d.atk}${encLv(it) ? ` <b style="color:#ffe36a">(+${encLv(it)} 강화 → ${statOf(it)})</b>` : ''}${d.rng > 120 ? ' · 멀리 쏨' : d.rng ? ' · 긴 사거리' : ''}`); if (d.def) a.push(`방어력 ${d.def}${encLv(it) ? ` <b style="color:#ffe36a">(+${encLv(it)} 강화 → ${statOf(it)})</b>` : ''}`); if (it === 'estone' || it === 'estone2') a.push('작업대 [⚒ 강화]에서 장비를 강하게 · 장비를 분해하면 나와요'); if (it === 'charm') a.push('강화할 때 쓰면 실패해도 단계가 안 내려가고 안 부서져요'); if (d.slot) a.push(`가방 칸 +${d.slot}`); if (d.lv) a.push(d.k === 'shovel' ? `파는 속도·좋은 물건 ${d.lv}단계` : `낚시 ${d.lv}단계 (더 귀한 물고기)`); if (d.xp) a.push(`펫 성장 +${d.xp} · 동물에게 주면 50% 확률로 펫`); if (d.z) a.push('좀비에게서만 얻는 재료'); if (d.tent) a.push('안에서는 좀비에게 안전 · 가구를 놓을 수 있어요'); if (d.k === 'furn') a.push('텐트 안에 놓는 가구' + (d.rest ? ' · 텐트에서 기력 회복' : d.store ? ' · 물건 30칸 보관' : d.cook ? ' · 텐트 안에서 요리 가능' : '')); if (d.light) a.push('밤에 주변을 밝혀요'); if (it === 'campfire') a.push('약한 좀비가 다가오지 못해요'); if (it === 'workbench') a.push('모든 제작은 작업대 곁에서'); if (it === 'stbox') a.push('밖에 두는 보관함 · 40칸 · 누구나 같이 써요'); if (it === 'garden') a.push('씨앗을 심으면 채소가 자라요'); if (it === 'worm') a.push('낚시 미끼'); if (it === 'seed') a.push('텃밭에 심어요'); if (d.open) a.push('열어 보세요!'); return `${D.KN[d.k] || ''}${a.length ? ' · ' + a.join(' · ') : ''}`; };
const TABS = { '전체': () => true, '음식': d => d.e != null || d.h != null || d.k === 'pfood', '재료': d => ['mat', 'veg', 'raw', 'forage', 'fish', 'junk'].includes(d.k), '장비': d => d.st === 1 && d.k !== 'camp', '캠프': d => d.k === 'camp' || d.k === 'furn' };
function rBag() {
  const EQS = [['wpn', '무기'], ['hat', '모자'], ['top', '상의'], ['pants', '하의'], ['bag', '가방'], ['shovel', '삽'], ['rod', '낚싯대']];
  let h = `<div class="eqr">${EQS.map(([k, l]) => `<div class="eqs ${S.eq[k] ? 'f' : ''} ${bagSel === 'eq:' + k ? 'on' : ''}" data-eq="${k}">${S.eq[k] ? ic('i_' + S.eq[k], 34) : ''}${S.eq[k] && encLv(S.eq[k]) && D.encOk(S.eq[k]) ? `<span class="enb">+${encLv(S.eq[k])}</span>` : ''}<small>${l}</small></div>`).join('')}</div>`;
  const bf = Object.entries(S.bf || {}).filter(([k]) => H.bfNow(k)).map(([k]) => D.BF[k] ? D.BF[k].ic + D.BF[k].n : '').join(' ');
  h += `<div style="display:flex;justify-content:space-between;align-items:center;color:var(--tx2);font-size:12px;margin:-4px 0 6px;gap:6px"><span>⚔ 공격 <b style="color:#fff3c4">${S.atk || 5}</b> · 🛡 방어 <b style="color:#fff3c4">${S.def || 0}</b>${bf ? ` · <span style="color:#e2b8ff">${bf}</span>` : ''}</span><span style="display:flex;align-items:center;gap:6px;white-space:nowrap">${S.inv.length}/${S.sl}칸<button class="btn sm" id="bsort" style="height:28px;padding:0 10px">🧹 정리</button></span></div>`;
  const tc = k => S.inv.filter(s => D.I[s[0]] && TABS[k](D.I[s[0]])).length;
  h += `<div class="tabs">${Object.keys(TABS).map(k => `<div class="tab ${bagTab === k ? 'on' : ''}" data-tab="${k}">${k}${k === '전체' ? '' : ` <small style="opacity:.75">${tc(k)}</small>`}</div>`).join('')}</div><div class="grid">`;
  const list = S.inv.map((s, i) => [s, i]).filter(([s]) => D.I[s[0]] && TABS[bagTab](D.I[s[0]]));
  for (const [s, i] of list) { const it = s[0], lv = D.encOk(it) ? encLv(it) : 0; h += `<div class="sl nm ${foodCls(it)} ${bagSel === i ? 'on' : ''}" data-i="${i}">${ic('i_' + it, 34)}${s[1] > 1 ? `<b>${s[1]}</b>` : ''}${foodTag(it)}${lv ? `<span class="enb">+${lv}</span>` : ''}${better(it) ? '<span class="upa">▲</span>' : ''}<span class="nl">${esc(nm(it))}</span></div>`; }
  if (bagTab === '전체') for (let k = S.inv.length; k < S.sl; k++) h += `<div class="sl e"></div>`;
  h += '</div>';
  h += `<div class="det" style="color:var(--tx2);font-size:12px">물건을 누르면 할 수 있는 버튼(먹기·장착·강화·분해…)이 떠요 · <span class="fe">⚡기력</span> <span class="fh">❤체력</span> <span class="fb">보라 테두리 = 특수 효과 음식</span> · <span style="color:#8aff6a">▲</span> 지금 것보다 좋은 장비</div>`;
  body(`${ic('u_bag', 26)} 가방`, h);
  const B = $('pnb');
  B.querySelectorAll('[data-tab]').forEach(e => e.onclick = () => { bagTab = e.dataset.tab; bagSel = null; closePop(); render(); });
  $('bsort').onclick = () => { closePop(); bagSel = null; NET.send({ t: 'sort' }); H.toast('가방을 정리했어요 (같은 것 합치고 종류별로)', '#cfe'); };
  B.querySelectorAll('[data-i]').forEach(e => e.onclick = () => { const i = +e.dataset.i; if (!S.inv[i]) return; bagSel = i; B.querySelectorAll('.sl.on,.eqs.on').forEach(x => x.classList.remove('on')); e.classList.add('on'); itemPop(e, S.inv[i][0], null, S.inv[i][1]); });
  B.querySelectorAll('[data-eq]').forEach(e => e.onclick = () => { const k = e.dataset.eq; if (!S.eq[k]) return; bagSel = 'eq:' + k; B.querySelectorAll('.sl.on,.eqs.on').forEach(x => x.classList.remove('on')); e.classList.add('on'); itemPop(e, S.eq[k], k, 1); });
  if (bagSel != null && !$('ipop')) { const el = typeof bagSel === 'number' ? B.querySelector(`[data-i="${bagSel}"]`) : B.querySelector(`[data-eq="${bagSel.slice(3)}"]`); if (el) el.classList.add('on'); }
}
// 동물 누르면 뜨는 버튼
function animalPop(sx, sy, a) {
  closePop(); const A = D.ANI[a.sp], far = Math.hypot(a.rx - S.x, a.ry - S.y) > 110;
  const pf = S.inv.filter(x => D.I[x[0]].k === 'pfood');
  const p = document.createElement('div'); p.id = 'ipop';
  p.style.cssText = 'position:fixed;z-index:30;width:min(78vw,270px);padding:10px;border-radius:12px;background:#2e2216;border:2px solid #ff9ed8;box-shadow:0 10px 30px rgba(0,0,0,.65)';
  p.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${ic(a.sp + '_d', 40)}<div><div style="font-weight:900;font-size:15px;color:#ffd6f0">${A.n}</div><div style="font-size:11px;color:var(--tx2)">${A.carn ? '사나운 동물 · 공격하면 반격해요' : '순한 동물'} · 먹이를 주면 50% 확률로 펫${S.pet ? ` (지금 펫 ${esc(S.pet.n)}은 떠나요)` : ''}</div></div></div>
    ${far ? `<div style="font-size:11px;color:#ffb4a8;margin-bottom:6px">💡 조금 더 가까이 가야 먹이를 줄 수 있어요</div>` : ''}
    <div style="display:flex;flex-direction:column;gap:5px">${pf.length ? pf.map(x => `<button class="btn pri" data-af="${x[0]}" style="width:100%;height:40px;justify-content:flex-start">${ic('i_' + x[0], 26)} ${esc(nm(x[0]))} 주기 <small style="margin-left:auto;opacity:.8">${x[1]}개</small></button>`).join('') : `<div style="font-size:12px;color:#d2bf9f">펫 먹이가 없어요. 작업대 [펫 먹이] 탭에서 만들어요.</div><button class="btn" data-ago="craft" style="width:100%;height:38px">🔨 펫 먹이 만들러 가기</button>`}
    <button class="btn red" data-ago="atk" style="width:100%;height:38px">⚔ 사냥하기</button></div>`;
  document.body.appendChild(p);
  const pw = p.offsetWidth, ph = p.offsetHeight; p.style.left = Math.max(8, Math.min(innerWidth - pw - 8, sx - pw / 2)) + 'px'; p.style.top = Math.max(8, Math.min(innerHeight - ph - 8, sy - ph - 20)) + 'px';
  const tap = (b, fn) => { let d = false; const go = e => { e.preventDefault(); e.stopPropagation(); if (d) return; d = true; closePop(); fn(); }; b.addEventListener('touchend', go, { passive: false }); b.addEventListener('click', go); };
  p.querySelectorAll('[data-af]').forEach(b => tap(b, () => { const cur = S.A.get(a.i); if (!cur) return H.toast('동물이 사라졌어요', '#ffb4b4'); if (Math.hypot(cur.rx - S.x, cur.ry - S.y) > 120) return H.toast('동물 가까이 가서 주세요', '#ffb4b4'); NET.send({ t: 'feed', aid: a.i, it: b.dataset.af }); }));
  p.querySelectorAll('[data-ago]').forEach(b => tap(b, () => { if (b.dataset.ago === 'craft') { craftTab = '펫 먹이'; open('craft'); } else { const cur = S.A.get(a.i) || a; S.d = Math.abs(cur.rx - S.x) > Math.abs(cur.ry - S.y) ? (cur.rx < S.x ? 1 : 2) : (cur.ry < S.y ? 3 : 0); NET.send({ t: 'mv', x: S.x, y: S.y, d: S.d, a: 'i' }); H.attack(); } }));
  setTimeout(() => { const off = e => { if (!p.isConnected) return removeEventListener('pointerdown', off, true); if (!p.contains(e.target)) { closePop(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0);
}
// 아이템 누르면 그 옆에 뜨는 행동 버튼 (아이템 종류에 따라 다름)
function closePop() { const p = $('ipop'); if (p) p.remove(); }
function itemPop(anchor, it, eqk, q) {
  closePop(); const d = D.I[it]; if (!d) return; const bt = [];
  if (eqk) { if (eqk !== 'shovel') bt.push(['uneq', '벗기', '']); else bt.push(['', '삽은 늘 들고 있어요', 'x']); if (D.encOk(it)) bt.push(['ench', `⚒ 강화하기 (지금 +${encLv(it)})`, '']); }
  else {
    if ((d.e != null || d.h != null) && d.k !== 'pfood') bt.push(['use', `먹기 (${[d.e ? '⚡' + d.e : '', d.h ? '❤' + d.h : '', d.bf ? D.BF[d.bf[0]].ic + D.BF[d.bf[0]].n : ''].filter(Boolean).join(' ')})`, 'pri']);
    if (isFood(it)) bt.push(['qs', '퀵슬롯 등록', '']);
    if (d.open) bt.push(['use', '열기', 'pri']);
    if (['shovel', 'rod', 'wpn', 'hat', 'top', 'pants', 'bag'].includes(d.k)) bt.push(['equip', better(it) ? '장착하기 ▲ 더 좋아요' : '장착하기', 'pri']);
    if (D.encOk(it)) bt.push(['ench', `⚒ 강화하기 (지금 +${encLv(it)})`, '']);
    if (D.disOk(it)) bt.push(['dis', '🔧 분해하기 (강화석 얻기)', '']);
    if (d.k === 'pfood') { if (S.pet) bt.push(['petfeed', '펫에게 주기', 'pri']); bt.push(['', '동물 곁에서 [먹이 주기]로 길들여요', 'x']); }
    if (d.k === 'camp') bt.push(S.inT ? ['', '밖에서 지을 수 있어요', 'x'] : ['build', '짓기', 'pri']);
    if (d.k === 'furn') bt.push(S.inT ? ['furn', '텐트에 놓기', 'pri'] : ['', '텐트 안에서 놓을 수 있어요', 'x']);
    if (it === 'worm') bt.push(['', '낚싯대를 차고 물가에서 [낚시]', 'x']);
    if (it === 'seed') bt.push(['', '텃밭 곁에서 [씨앗 심기]', 'x']);
    if (d.k === 'mat' || d.k === 'veg' || d.k === 'fish' || d.k === 'raw' || d.k === 'forage') bt.push(['craftgo', '이걸로 만들 수 있는 것', '']);
    bt.push(['drop', '버리기 1', 'red']); if (q > 1) bt.push(['dropall', `모두 버리기 (${q})`, 'red']);
  }
  const p = document.createElement('div'); p.id = 'ipop';
  p.style.cssText = 'position:fixed;z-index:30;width:min(78vw,280px);padding:10px;border-radius:12px;background:#2e2216;border:2px solid #e0b45a;box-shadow:0 10px 30px rgba(0,0,0,.65)';
  p.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${ic('i_' + it, 40)}<div><div style="font-weight:900;font-size:15px;color:#fff3c4">${esc(d.n)}</div><div style="font-size:11px;color:var(--tx2);line-height:1.4">${descOf(it)}</div></div></div>
    <div style="display:flex;flex-direction:column;gap:5px">${bt.map(([a, l, c]) => c === 'x' ? `<div style="font-size:11px;color:#d2bf9f;padding:2px 4px">💡 ${l}</div>` : `<button class="btn ${c}" data-pa="${a}" style="width:100%;height:38px">${l}</button>`).join('')}</div>`;
  document.body.appendChild(p);
  const r = anchor.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  let x = r.left + r.width / 2 - pw / 2, y = r.bottom + 6; if (y + ph > innerHeight - 8) y = r.top - ph - 6; if (y < 8) y = 8;
  x = Math.max(8, Math.min(innerWidth - pw - 8, x)); p.style.left = x + 'px'; p.style.top = y + 'px';
  const act = a => { closePop();
    if (a === 'uneq') { NET.send({ t: 'unequip', s: eqk }); bagSel = null; }
    else if (a === 'use') NET.send({ t: 'use', it });
    else if (a === 'equip') { NET.send({ t: 'equip', it }); bagSel = null; H.toast(`${d.n} 장착!`, '#cfe'); }
    else if (a === 'petfeed') NET.send({ t: 'feed', aid: 'pet', it });
    else if (a === 'build' || a === 'furn') { H.startPlace(it); return; }
    else if (a === 'drop') NET.send({ t: 'drop', it, q: 1 });
    else if (a === 'dropall') { NET.send({ t: 'drop', it, q }); bagSel = null; }
    else if (a === 'qs') { const p2 = document.createElement('div'); p2.id = 'ipop'; p2.style.cssText = 'position:fixed;z-index:31;left:50%;top:40%;transform:translate(-50%,-50%);padding:12px;border-radius:12px;background:#2e2216;border:2px solid #e0b45a;box-shadow:0 10px 30px rgba(0,0,0,.65)';
      p2.innerHTML = `<div style="font-weight:900;margin-bottom:8px;text-align:center">${esc(d.n)} — 몇 번 칸에 넣을까요?</div><div style="display:flex;gap:8px">${QS.map((q2, i) => `<button class="btn" data-qi="${i}" style="width:56px;height:56px;flex-direction:column;gap:0">${q2 ? ic('i_' + q2, 26) : '🍽'}<small>${i + 1}</small></button>`).join('')}</div>`;
      document.body.appendChild(p2); p2.querySelectorAll('[data-qi]').forEach(b => b.onclick = () => { p2.remove(); H.qsSet(+b.dataset.qi, it); }); return; }
    else if (a === 'craftgo') { craftTab = '만들 수 있는 것'; craftFilter = it; open('craft'); return; }
    else if (a === 'ench' || a === 'dis') { craftTab = a === 'ench' ? '⚒ 강화' : '🔧 분해'; enchSel = it; open('craft'); return; }
  };
  p.querySelectorAll('[data-pa]').forEach(b => { let done = false; const go = e => { e.preventDefault(); e.stopPropagation(); if (done) return; done = true; act(b.dataset.pa); }; b.addEventListener('touchend', go, { passive: false }); b.addEventListener('click', go); });
  setTimeout(() => { const off = e => { if (!p.isConnected) return removeEventListener('pointerdown', off, true); if (!p.contains(e.target) && !e.target.closest('[data-i],[data-eq]')) { closePop(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0);
}
const nearB = (t, r) => S.B.some(b => b.t === t && Math.hypot(b.x - S.x, b.y - S.y) < r);
function canMake(r) { return Object.entries(r.inp).every(([it, q]) => cntE(it) >= q); }
let enchSel = null, enchCharm = false, disAsk = null, enchT0 = 0, enchRes = null;
function rEnchDis(h, bench) {
  const ench = craftTab === '⚒ 강화';
  if (ench) {
    const own = [...new Set(Object.values(S.eq).concat(S.inv.map(x => x[0])))].filter(it => D.encOk(it)).sort((a, b) => (Object.values(S.eq).includes(b) - Object.values(S.eq).includes(a)) || ((enchSel === b) - (enchSel === a)));
    h += `<div class="note">⚒ 강화석으로 무기·옷을 강하게! 단계가 오를수록 성공 확률이 낮아져요. <b class="risk">+4부터 실패하면 한 단계 내려가고, +7부터는 20% 확률로 부서져요.</b> 강화석은 장비 분해·보물상자·좀비·별똥별에서 얻어요.</div>
      <div class="row" style="margin:4px 0 8px;align-items:center"><label style="display:flex;align-items:center;gap:6px;font-weight:800;font-size:13px"><input type="checkbox" id="ech" ${enchCharm ? 'checked' : ''}> ${ic('i_charm', 22)} 보호 부적 쓰기 (${cnt('charm')}개)</label><span style="margin-left:auto;font-size:12px;color:var(--tx2)">${ic('i_estone', 18)}${cnt('estone')} ${ic('i_estone2', 18)}${cnt('estone2')}</span></div>`;
    if (!own.length) h += `<div style="color:var(--tx2);padding:10px">강화할 무기·옷이 없어요. 만들거나 찾아 보세요!</div>`;
    for (const it of own) {
      const d = D.I[it], lv = encLv(it), eqd = Object.values(S.eq).includes(it), max = lv >= 10, cost = max ? [] : D.encCost(lv), ok = cost.every(([c, q]) => cnt(c) >= q), rate = max ? 0 : Math.round(D.ENCH_RATE[lv] * 100);
      const nowS = d.k === 'wpn' ? `공격 ${statOf(it)}` : `방어 ${statOf(it)}`, nxt = max ? '' : d.k === 'wpn' ? `→ ${Math.round(d.atk * (1 + 0.12 * (lv + 1)))}` : `→ ${d.def + lv + 1}`;
      const risk = max ? '<span class="safe">최고 단계!</span>' : lv >= 7 ? '<span class="risk">실패: 한 단계 ↓ 또는 20% 부서짐</span>' : lv >= 4 ? '<span class="risk">실패: 한 단계 ↓</span>' : '<span class="safe">실패해도 그대로</span>';
      h += `<div class="enr" style="${enchSel === it ? 'border-color:#ffd84a' : ''}">${ic('i_' + it, 44)}<div style="flex:1;min-width:0"><div style="font-weight:900">${esc(d.n)} <span class="lv">+${lv}</span>${eqd ? ' <small style="color:#9fe8ff">착용 중</small>' : ''}</div>
        <div style="font-size:12px">${nowS} <b style="color:#b9f08a">${nxt}</b> · 성공 <b style="color:${rate >= 70 ? '#b9f08a' : rate >= 40 ? '#ffe36a' : '#ff9d8a'}">${rate}%</b></div>
        <div class="ri" style="display:flex;flex-wrap:wrap;gap:3px;margin-top:3px">${cost.map(([c, q]) => `<span class="chip ${cnt(c) >= q ? 'ok' : 'no'}">${ic('i_' + c, 18)}${esc(nm(c))} ${cnt(c)}/${q}</span>`).join('')}</div>${risk}</div>
        <button class="btn pri sm" data-en="${it}" style="${ok && !max && bench ? '' : 'opacity:.4'};min-width:64px">${max ? '최고' : '강화'}</button></div>`;
    }
    body(`${ic('u_craft', 26)} 강화`, h);
  } else {
    const gear = [...new Set(S.inv.map(x => x[0]))].filter(it => D.disOk(it));
    h += `<div class="note">🔧 쓰지 않는 장비를 분해하면 재료 일부와 <b>강화석</b>이 합성되어 나와요. 좋은 장비·강화된 장비일수록 많이 나오고, 높은 단계는 <b>빛나는 강화석</b>도 나와요. (차고 있는 장비는 먼저 벗어야 해요)</div>`;
    if (!gear.length) h += `<div style="color:var(--tx2);padding:10px">가방에 분해할 장비가 없어요.</div>`;
    for (const it of gear) {
      const d = D.I[it], lv = D.encOk(it) ? encLv(it) : 0, r = D.dis(it, lv);
      const out = r.mats.map(([k, q]) => `<span class="chip ok">${ic('i_' + k, 18)}${esc(nm(k))} ${q}</span>`).join('') + `<span class="chip ok" style="color:#7af0c0">${ic('i_estone', 18)}강화석 ${r.es}</span>` + (r.es2 ? `<span class="chip ok" style="color:#ffd84a">${ic('i_estone2', 18)}빛나는 강화석 ${r.es2}</span>` : '') + (r.es2p > 0 ? `<span class="chip" style="color:#ffd84a">${ic('i_estone2', 18)}+1 (${Math.round(r.es2p * 100)}%)</span>` : '');
      h += `<div class="enr">${ic('i_' + it, 44)}<div style="flex:1;min-width:0"><div style="font-weight:900">${esc(d.n)}${lv ? ` <span class="lv">+${lv}</span>` : ''} <small style="color:var(--tx2)">${cnt(it)}개</small></div><div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:3px">${out}</div></div>
        <button class="btn ${disAsk === it ? 'red' : ''} sm" data-dis="${it}" style="${bench ? '' : 'opacity:.4'};min-width:64px">${disAsk === it ? '정말?' : '분해'}</button></div>`;
    }
    body(`${ic('u_craft', 26)} 분해`, h);
  }
  const B = $('pnb');
  B.querySelectorAll('[data-tab]').forEach(e => e.onclick = () => { craftTab = e.dataset.tab; craftFilter = null; disAsk = null; render(); $('pnb').scrollTop = 0; });
  if ($('ech')) $('ech').onchange = e => { enchCharm = e.target.checked; };
  B.querySelectorAll('[data-en]').forEach(e => e.onclick = () => { const it = e.dataset.en, lv = encLv(it); if (lv >= 10) return;
    if (!bench) return H.toast('작업대 곁에서 강화할 수 있어요', '#ffb4b4');
    const cost = D.encCost(lv), miss = cost.filter(([c, q]) => cnt(c) < q); if (miss.length) return H.toast(`재료가 부족해요: ${miss.map(([c, q]) => `${nm(c)} ${q - cnt(c)}개`).join(', ')} 더 필요 (장비를 분해하면 강화석이 나와요)`, '#ffb4b4');
    if (performance.now() - enchT0 < 1500) return; enchSel = it; enchT0 = performance.now(); enchRes = null;
    const el = $('done'); el.className = 'on wait'; el.innerHTML = `${ic('i_' + it, 64)}<div>⚒ 강화하는 중… +${lv} → +${lv + 1}</div><small>성공 확률 ${Math.round(D.ENCH_RATE[lv] * 100)}%${enchCharm && cnt('charm') ? ' · 보호 부적 사용' : ''}</small>`; clearTimeout(doneT);
    NET.send({ t: 'ench', it, charm: enchCharm && cnt('charm') > 0 ? 1 : 0 }); });
  B.querySelectorAll('[data-dis]').forEach(e => e.onclick = () => { const it = e.dataset.dis; if (!bench) return H.toast('작업대 곁에서 분해할 수 있어요', '#ffb4b4');
    if (disAsk !== it) { disAsk = it; render(); setTimeout(() => { if (disAsk === it) { disAsk = null; if (pnK === 'craft') render(); } }, 3000); return; }
    disAsk = null; NET.send({ t: 'dis', it }); });
}
// 강화 결과: 조금 두근두근 기다렸다가 보여 줌
H.onEnch = m => { const wait = Math.max(0, 1100 - (performance.now() - enchT0)); setTimeout(() => { const el = $('done'), d = D.I[m.it] || { n: m.it };
  if (m.ok) { el.className = 'on gold'; el.innerHTML = `${ic('i_' + m.it, 64)}<div>✨ 강화 성공! ${esc(d.n)} +${m.lv}</div><small>${D.encBonus(m.it, m.lv)}</small>`; }
  else if (m.broke) { el.className = 'on bad'; el.innerHTML = `<div style="font-size:40px">💥</div><div>${esc(d.n)}이(가) 부서졌어요…</div><small>보호 부적을 쓰면 부서지지 않아요</small>`; }
  else if (m.saved) { el.className = 'on'; el.innerHTML = `${ic('i_charm', 56)}<div>실패… 하지만 부적이 지켜 줬어요</div><small>+${m.lv} 그대로</small>`; }
  else if (m.down) { el.className = 'on bad'; el.innerHTML = `${ic('i_' + m.it, 56)}<div>실패… +${m.lv}로 내려갔어요</div><small>다음엔 보호 부적을 써 보세요</small>`; }
  else { el.className = 'on bad'; el.innerHTML = `${ic('i_' + m.it, 56)}<div>실패… (+${m.lv} 그대로)</div><small>강화석만 사라졌어요</small>`; }
  clearTimeout(doneT); doneT = setTimeout(() => { el.className = ''; }, 2200); if (pnK === 'craft') safeRender(); }, wait); };
// 떠돌이 상인
let traderId = null;
function rTrader() {
  const e = (S.EV || []).find(x => x[0] === traderId); if (!e) { body('🧳 떠돌이 상인', '<div style="padding:10px;color:var(--tx2)">상인이 떠났어요.</div>'); return; }
  const far = Math.hypot(e[2] - S.x, e[3] - S.y) > 180;
  let h = `<div class="note">🧳 숲을 떠도는 상인이에요. 물건끼리 바꿔 줘요 (한 가지당 2번까지). 4분 뒤에 떠나요.${far ? ' <b class="risk">상인 가까이 가야 바꿀 수 있어요</b>' : ''}</div>`;
  e[4].forEach((o, i) => { const ok = o[0].every(([it, q]) => cnt(it) >= q);
    h += `<div class="enr"><div style="display:flex;flex-wrap:wrap;gap:3px;flex:1">${o[0].map(([it, q]) => `<span class="chip ${cnt(it) >= q ? 'ok' : 'no'}">${ic('i_' + it, 20)}${esc(nm(it))} ${cnt(it)}/${q}</span>`).join('')}</div><span style="font-size:20px">→</span>${ic('i_' + o[1][0], 40)}<div style="font-weight:800;font-size:12px;width:70px">${esc(nm(o[1][0]))}${o[1][1] > 1 ? ' ×' + o[1][1] : ''}</div><button class="btn pri sm" data-to="${i}" style="${ok && !far ? '' : 'opacity:.4'}">바꾸기</button></div>`; });
  body('🧳 떠돌이 상인', h);
  $('pnb').querySelectorAll('[data-to]').forEach(b => b.onclick = () => NET.send({ t: 'npc', id: traderId, i: +b.dataset.to }));
}
function rCraft() {
  const bench = nearB('workbench', 190) || (S.inT && S.tent && S.tent.furn.some(f => D.I[f[0]].cook));
  let h = bench ? '' : `<div class="note">🔨 작업대 곁에서 만들 수 있어요. 작업대는 나뭇조각 6개로 어디서나 만들 수 있어요 (캠프 탭).</div>`;
  h += `<div class="tabs">${['⚒ 강화', '🔧 분해', '만들 수 있는 것'].concat(D.RCATS).map(k => `<div class="tab ${craftTab === k ? 'on' : ''}" data-tab="${k}" ${k[0] === '⚒' || k[0] === '🔧' ? 'style="border-color:#c9a227"' : ''}>${k}</div>`).join('')}</div>`;
  if (craftTab === '⚒ 강화' || craftTab === '🔧 분해') return rEnchDis(h, bench);
  let list = craftFilter ? D.R.filter(r => r.inp[craftFilter]) : D.R.filter(r => craftTab === '만들 수 있는 것' ? canMake(r) : r.cat === craftTab);
  if (craftFilter) h += `<div class="note" style="display:flex;align-items:center;gap:6px">${ic('i_' + craftFilter, 22)} ${esc(nm(craftFilter))}(으)로 만드는 것 <button class="btn sm" id="cfx" style="margin-left:auto">✕ 전체 보기</button></div>`;
  list = list.slice().sort((a, b) => (canMake(b) - canMake(a)));
  if (!list.length) h += `<div style="color:var(--tx2);padding:10px">${craftTab === '만들 수 있는 것' ? '지금 재료로 만들 수 있는 것이 없어요. 땅을 파고 채집해 보세요!' : ''}</div>`;
  for (const r of list) {
    const ok = canMake(r), need = !r.free && !bench && !(r.cat === '요리' && S.inT);
    const chips = Object.entries(r.inp).map(([it, q]) => `<span class="chip ${cntE(it) >= q ? 'ok' : 'no'}">${ic('i_' + it, 18)}${esc(nm(it))} ${cntE(it)}/${q}</span>`).join('');
    h += `<div class="rc ${ok ? '' : 'no'}">${ic('i_' + r.out, 44)}<div style="flex:1;min-width:0"><div class="rn">${esc(nm(r.out))}${r.q > 1 ? ' ×' + r.q : ''}${r.free ? ' <span style="color:#b9f08a;font-size:11px">작업대 없이</span>' : ''}${r.fire ? ' <span style="color:#ffc07a;font-size:11px">모닥불 곁</span>' : ''}</div><div style="font-size:11px;color:var(--tx2)">${descOf(r.out)}${r.note ? ' · ' + r.note : ''}</div><div class="ri">${chips}</div></div>
      <div style="display:flex;flex-direction:column;gap:4px"><button class="btn pri sm" data-r="${r.id}" data-q="1" style="${ok && !need ? '' : 'opacity:.4'}">만들기</button>${ok && !need && D.I[r.out].st > 1 ? `<button class="btn sm" data-r="${r.id}" data-q="5">×5</button>` : ''}</div></div>`;
  }
  body(`${ic('u_craft', 26)} 제작 <span style="font-size:12px;color:var(--tx2)">(${D.R.length}가지 레시피)</span>`, h);
  const B = $('pnb');
  B.querySelectorAll('[data-tab]').forEach(e => e.onclick = () => { craftTab = e.dataset.tab; craftFilter = null; render(); $('pnb').scrollTop = 0; });
  if ($('cfx')) $('cfx').onclick = () => { craftFilter = null; render(); };
  B.querySelectorAll('[data-r]').forEach(e => e.onclick = () => {
    const r = D.R[+e.dataset.r];
    if (!canMake(r)) { const miss = Object.entries(r.inp).filter(([it, q]) => cntE(it) < q).map(([it, q]) => `${nm(it)} ${q - cntE(it)}개`).join(', '); H.toast(`재료가 부족해요: ${miss} 더 필요해요${miss.includes('나뭇조각') ? ' (땅파기·통나무 채집으로 얻어요)' : ''}`, '#ffb4b4'); return; }
    if (!r.free && !bench && !(r.cat === '요리' && S.inT)) { H.toast('작업대 곁에서 만들 수 있어요. 먼저 [캠프] 탭에서 작업대를 만들어 놓으세요', '#ffb4b4'); return; }
    if (craftBusy && performance.now() - craftBusy < 2500) { H.toast('만드는 중이에요…', '#ffe08a'); return; } // 두 번 눌려 두 개 만들어지지 않게
    craftBusy = performance.now(); e.textContent = '만드는 중…'; e.style.opacity = .6;
    craftWant = r.out; NET.send({ t: 'craft', r: r.id, out: r.out, inp: JSON.stringify(r.inp), q: +e.dataset.q }); });
}
function petPreview(sp, st) { setTimeout(() => { const c = $('petc'); if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); const baby = st < 2; H.spr(x, `${sp}${baby ? 'B' : ''}_d`, c.width / 2, c.height - 8, Math.min(2.2, FPETSC(sp, st) * 1.6)); }, 0); }
function rPet() {
  const p = S.pet;
  if (!p) { body(`${ic('u_paw', 26)} 펫`, `<div class="det"><div class="nm">아직 펫이 없어요</div><div class="ds">작업대에서 <b>펫 먹이</b>를 만들어 동물 가까이 가서 [먹이 주기]를 누르면 50% 확률로 친구가 돼요.<br>펫은 한 마리만 키울 수 있고, 새 펫을 들이면 지금 펫은 숲으로 떠나요.<br>펫은 주인을 따라다니며 좀비·사나운 동물과 같이 싸우고, 펫 먹이를 먹으면 아기 → 어린이 → 청년 → 어른으로 자라며 강해져요.</div></div><div class="grid" style="margin-top:8px">${Object.keys(D.ANI).map(k => `<div class="sl" style="flex-direction:column">${ic(k + '_d', 40)}<small style="font-size:10px">${D.ANI[k].n}</small></div>`).join('')}</div>`); return; }
  const stg = D.PET_ST, nx = stg[p.st + 1];
  const pf = S.inv.filter(s => D.I[s[0]].k === 'pfood');
  let h = `<div style="display:flex;gap:12px;align-items:center"><canvas id="petc" width="150" height="130" style="width:120px;height:104px;background:#2a1f15;border-radius:10px"></canvas><div style="flex:1"><div class="nm" style="font-size:18px;font-weight:900">${esc(p.n)} <span style="font-size:12px;color:var(--tx2)">${D.ANI[p.sp].n} · ${stg[p.st].n}</span></div>
    <div class="kv"><span>체력</span><b>${p.down ? '쉬는 중' : p.hp + '/' + p.hpM}</b></div><div class="kv"><span>공격력</span><b>${p.atk}</b></div>
    <div style="margin-top:6px;font-size:12px">성장 ${p.xp}${nx ? ' / ' + nx.xp + ' (다음: ' + nx.n + ')' : ' (다 자랐어요!)'}</div><div class="bar"><div class="bg"><div class="fg" style="width:${nx ? Math.min(100, (p.xp - stg[p.st].xp) / (nx.xp - stg[p.st].xp) * 100) : 100}%;background:linear-gradient(#ffb6e6,#e05aa8)"></div></div></div></div></div>
    <div class="row"><input id="petn" placeholder="새 이름" maxlength="8" style="flex:1" value="${esc(p.n)}"><button class="btn" id="petnb">이름 짓기</button></div>
    <div style="margin:10px 0 4px;font-weight:800">먹이 주기 (성장)</div><div class="grid">${pf.map(s => `<div class="sl" data-pf="${s[0]}">${ic('i_' + s[0], 38)}<b>${s[1]}</b></div>`).join('') || '<div style="grid-column:1/-1;color:var(--tx2);font-size:12px">펫 먹이가 없어요. 작업대 → 펫 먹이 탭에서 만들어요.</div>'}</div>
    <div style="margin-top:12px;text-align:right"><button class="btn red sm" id="petfree">${petConfirm ? '정말 놓아줄까요? 한 번 더 누르세요' : '숲으로 놓아주기'}</button></div>`;
  body(`${ic('u_paw', 26)} 펫`, h); petPreview(p.sp, p.st);
  $('petnb').onclick = () => NET.send({ t: 'petname', n: $('petn').value });
  $('pnb').querySelectorAll('[data-pf]').forEach(e => e.onclick = () => NET.send({ t: 'feed', aid: 'pet', it: e.dataset.pf }));
  $('petfree').onclick = () => { if (!petConfirm) { petConfirm = 1; render(); setTimeout(() => { petConfirm = 0; }, 3000); return; } petConfirm = 0; NET.send({ t: 'petfree' }); };
}
H.onTamed = m => { open('pet'); };
function rFeed() {
  const a = S.A.get(feedAt); const pf = S.inv.filter(s => D.I[s[0]].k === 'pfood');
  body(`${ic('fx_heart', 26)} ${a ? D.ANI[a.sp].n + '에게' : ''} 먹이 주기`, `<div class="ds" style="color:var(--tx2);margin-bottom:8px">50% 확률로 펫이 돼요.${S.pet ? ` 지금 펫(${esc(S.pet.n)})은 떠나게 돼요.` : ''}</div><div class="grid">${pf.map(s => `<div class="sl" data-pf="${s[0]}">${ic('i_' + s[0], 38)}<b>${s[1]}</b></div>`).join('')}</div>`);
  $('pnb').querySelectorAll('[data-pf]').forEach(e => e.onclick = () => { NET.send({ t: 'feed', aid: feedAt, it: e.dataset.pf }); close(); });
}
// 지도
const TC = ['#5d9a3a', '#b08a52', '#4f8a34', '#3b6a2a', '#3f8fc0', '#d9c48a', '#5b6a3a'];
const mapCache = new Map();
function chunkImg(cx, cy) { const k = cx * 1000 + cy; let c = mapCache.get(k); if (c) return c; const ch = W.chunk(cx, cy); c = document.createElement('canvas'); c.width = W.CW; c.height = W.CH; const x = c.getContext('2d'); const im = x.createImageData(W.CW, W.CH); for (let i = 0; i < W.CW * W.CH; i++) { let col = TC[ch.ty[i]]; if (ch.bl[i] && ch.ty[i] !== 4) col = '#2c4a20'; const v = parseInt(col.slice(1), 16); im.data[i * 4] = v >> 16; im.data[i * 4 + 1] = (v >> 8) & 255; im.data[i * 4 + 2] = v & 255; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); mapCache.set(k, c); return c; }
function rMap() {
  body('🗺 지도', `<div style="display:flex;gap:6px;margin-bottom:6px;align-items:center"><button class="btn sm" id="mz1">－</button><button class="btn sm" id="mz2">＋</button><span style="font-size:12px;color:var(--tx2)">가 본 곳만 보여요 · ${ic('u_tent', 18)} 텐트 · ${ic('i_workbench', 18)} 작업대 · 🗿석상 🍄버섯 고리 ⛺폐야영지 ⭐별똥별 🧳상인 · <span style="color:#ffe04a">●</span> 나 · <span style="color:#7ad0ff">●</span> 친구(멀리 있어도 보여요)</span></div><canvas id="mapc" style="width:100%;border-radius:8px;background:#16220f;touch-action:none"></canvas>`);
  const c = $('mapc'), wpx = c.clientWidth || 340, hpx = Math.min(innerHeight * 0.62, wpx * 1.25);
  const dpr = Math.min(2, devicePixelRatio || 1); c.width = wpx * dpr; c.height = hpx * dpr; c.style.height = hpx + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const ex = [...S.ex].map(k => [Math.floor(k / 100), k % 100]); const mcx = S.x / T / W.CW, mcy = S.y / T / W.CH;
  const sc = 5 * mapZ * dpr; // 칸당 화소
  const ox = c.width / 2 - mcx * W.CW * sc, oy = c.height / 2 - mcy * W.CH * sc;
  for (const [cx, cy] of ex) { const px = ox + cx * W.CW * sc, py = oy + cy * W.CH * sc; if (px > c.width || py > c.height || px + W.CW * sc < 0 || py + W.CH * sc < 0) continue; x.drawImage(chunkImg(cx, cy), px, py, W.CW * sc, W.CH * sc); }
  const pt = (wx, wy) => [ox + wx / T * sc, oy + wy / T * sc];
  // 작업대·모닥불·텃밭 (화면 밖이면 가장자리에)
  for (const tt of S.tents) { if (!['workbench', 'campfire', 'garden'].includes(tt[2])) continue; let [px, py] = pt(tt[0], tt[1]); const m = 12 * dpr, out = px < m || py < m || px > c.width - m || py > c.height - m; px = Math.max(m, Math.min(c.width - m, px)); py = Math.max(m, Math.min(c.height - m, py));
    const r = FSPR[tt[2] === 'workbench' ? 'i_workbench' : tt[2]] || FSPR[tt[2]], sz = (tt[2] === 'workbench' ? 24 : 18) * dpr; if (r) x.drawImage(H.IMG, r[0], r[1], r[2], r[3], px - sz / 2, py - sz * r[3] / r[2], sz, sz * r[3] / r[2]);
    if (tt[2] === 'workbench') { x.font = `800 ${10 * dpr}px Pretendard, sans-serif`; x.textAlign = px > c.width * 0.8 ? 'right' : px < c.width * 0.2 ? 'left' : 'center'; const lb = '작업대' + (out ? ' ' + Math.round(Math.hypot(tt[0] - S.x, tt[1] - S.y) / T) + '칸' : ''); x.lineWidth = 3 * dpr; x.strokeStyle = 'rgba(0,0,0,.8)'; const ly = py - sz * 0.9 - 3 * dpr; x.strokeText(lb, px, ly); x.fillStyle = '#ffe9a8'; x.fillText(lb, px, ly); } }
  for (const tt of S.tents) { if (!D.I[tt[2]].tent) continue; const [px, py] = pt(tt[0], tt[1]); const s = 22 * dpr; const r = FSPR.u_tent; if (r) x.drawImage(H.IMG, r[0], r[1], r[2], r[3], px - s / 2, py - s, s, s * r[3] / r[2]); if (tt[4] === S.home) { x.fillStyle = '#fff3c4'; x.font = `800 ${10 * dpr}px sans-serif`; x.textAlign = 'center'; x.fillText('우리 집', px, py + 11 * dpr); } }
  // 가 본 곳의 명소 (석상·버섯 고리·버려진 야영지)
  for (const [cx, cy] of ex) { const ch = W.chunk(cx, cy); if (!ch) continue; for (const o of ch.obj) { const em = o.t === 'shrine' ? '🗿' : o.t === 'mring' ? '🍄' : o.t === 'ruin' ? '⛺' : null; if (!em) continue; const [px, py] = pt(o.x, o.y); if (px < 0 || py < 0 || px > c.width || py > c.height) continue; x.font = `${13 * dpr}px sans-serif`; x.textAlign = 'center'; x.globalAlpha = S.dep.has(o.id) ? 0.5 : 1; x.fillText(em, px, py); x.globalAlpha = 1; } }
  // 별똥별·상인 (어디 있든 표시, 화면 밖이면 가장자리)
  for (const e of S.EV || []) { let [px, py] = pt(e[2], e[3]); const m = 14 * dpr, out = px < m || py < m || px > c.width - m || py > c.height - m; px = Math.max(m, Math.min(c.width - m, px)); py = Math.max(m, Math.min(c.height - m, py)); x.font = `${18 * dpr}px sans-serif`; x.textAlign = 'center'; x.fillText(e[1] === 'meteor' ? '⭐' : '🧳', px, py + 6 * dpr);
    x.font = `800 ${10 * dpr}px Pretendard, sans-serif`; const lb = (e[1] === 'meteor' ? '별똥별' : '상인') + (out ? ' ' + Math.round(Math.hypot(e[2] - S.x, e[3] - S.y) / T) + '칸' : ''); x.lineWidth = 3 * dpr; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(lb, px, py - 10 * dpr); x.fillStyle = e[1] === 'meteor' ? '#e6b8ff' : '#ffe08a'; x.fillText(lb, px, py - 10 * dpr); }
  // 친구 위치 (멀리 있어도 모두) + 이름, 화면 밖이면 가장자리에 화살표
  x.font = `800 ${11 * dpr}px Pretendard, sans-serif`; x.textAlign = 'center';
  // 근처에 보이는 사람 + 서버가 알려준 멀리 있는 사람 (둘을 합쳐서 빠짐없이)
  const ALL = new Map(); for (const q of S.P.values()) if (q.i !== S.id) ALL.set(q.i, [q.i, q.n, q.rx, q.ry, q.dead]); for (const e of (S.PL || [])) if (!ALL.has(e[0])) ALL.set(e[0], e);
  if (!ALL.size) { x.font = `700 ${12 * dpr}px Pretendard, sans-serif`; x.textAlign = 'center'; x.fillStyle = '#cfe'; x.fillText('지금 접속한 다른 사람이 없어요', c.width / 2, 22 * dpr); }
  for (const [id, n, wx, wy, dead] of ALL.values()) { let [px, py] = pt(wx, wy); const m = 14 * dpr, out = px < m || py < m || px > c.width - m || py > c.height - m; px = Math.max(m, Math.min(c.width - m, px)); py = Math.max(m, Math.min(c.height - m, py));
    x.fillStyle = dead ? '#999' : '#7ad0ff'; x.strokeStyle = '#000'; x.lineWidth = 2 * dpr; x.beginPath(); x.arc(px, py, 5 * dpr, 0, 6.283); x.fill(); x.stroke();
    const dist = Math.round(Math.hypot(wx - S.x, wy - S.y) / T); const lbl = `${n}${out ? ' ' + dist + '칸' : ''}`; x.textAlign = px > c.width * 0.8 ? 'right' : px < c.width * 0.2 ? 'left' : 'center'; x.lineWidth = 3 * dpr; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(lbl, px, py - 8 * dpr); x.fillStyle = '#d8f0ff'; x.fillText(lbl, px, py - 8 * dpr); }
  const [mx, my] = pt(S.x, S.y); x.fillStyle = '#ffe04a'; x.strokeStyle = '#000'; x.lineWidth = 2 * dpr; x.beginPath(); x.arc(mx, my, 5 * dpr, 0, 6.283); x.fill(); x.stroke();
  clearTimeout(H._mapT); H._mapT = setTimeout(() => { if (pnK === 'map') render(); }, 1000); // 1초마다 위치 갱신
  $('mz1').onclick = () => { mapZ = Math.max(0.35, mapZ / 1.5); render(); }; $('mz2').onclick = () => { mapZ = Math.min(4, mapZ * 1.5); render(); };
}
function rMenu() {
  const near = [...S.P.values()].filter(p => p.i !== S.id);
  body('☰ 메뉴', `<div class="kv"><span>버전</span><b style="font-size:11px">폰 ${window.FV || '-'} · 서버 ${S.srvV || '예전'}${window.FV && S.srvV && S.srvV >= window.FV ? ' ✔' : NET.mode === 'client' ? ' ⚠' : ''}</b></div><div class="kv"><span>방식</span><b>${NET.mode === 'solo' ? '혼자 하기' : NET.mode === 'host' ? '방장 · 코드 ' + S.code : '참가 · 코드 ' + S.code}</b></div>
    <div class="row"><input id="chat" placeholder="채팅 (근처 사람에게 보여요)" maxlength="60" style="flex:1"><button class="btn pri" id="chatb">보내기</button></div>
    <div style="margin:12px 0 4px;font-weight:800">근처 사람</div>${near.map(p => `<div class="kv"><span>${esc(p.n)}</span><button class="btn sm" data-tr="${p.i}">물건 거래</button></div>`).join('') || '<div style="color:var(--tx2);font-size:12px">근처에 아무도 없어요</div>'}
    <div style="margin:12px 0 4px;font-weight:800">소리</div><div class="tabs">${[['2', '🔊 전체'], ['1', '🔉 효과음만'], ['0', '🔇 끄기']].map(([v, l]) => `<div class="tab ${String(FSND.mode()) === v ? 'on' : ''}" data-snd="${v}">${l}</div>`).join('')}</div>
    <div style="font-size:11px;color:var(--tx2)">음악·효과음: 모두 CC0(퍼블릭 도메인) — Komiku, Beatscribe, Kenney · 땅파기·물·벌 소리는 직접 만든 소리</div>
    <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn" id="help">도움말</button><button class="btn" id="tobaram">게임 선택 (바람의 대륙)</button><button class="btn red" id="out">처음 화면</button></div>`);
  const sendChat = () => { const v = $('chat').value.trim(); if (v) NET.send({ t: 'chat', m: v }); $('chat').value = ''; };
  $('chatb').onclick = sendChat; $('chat').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
  $('pnb').querySelectorAll('[data-tr]').forEach(e => e.onclick = () => { NET.send({ t: 'treq', to: +e.dataset.tr }); close(); });
  $('pnb').querySelectorAll('[data-snd]').forEach(e => e.onclick = () => { FSND.setMode(+e.dataset.snd); render(); });
  $('help').onclick = () => open('help');
  $('tobaram').onclick = () => { try { FENG.saveAll && FENG.G && FENG.saveAll(); } catch (e) { } location.href = '../index.html#pick'; };
  $('out').onclick = () => { try { FENG.G && FENG.saveAll(); } catch (e) { } location.reload(); };
}
function rHelp() {
  body('도움말', `<div class="ds" style="line-height:1.7;font-size:13px">
  <b>움직이기</b> 화면 왼쪽을 누르고 끌기 (PC: WASD)<br>
  <b>초록 버튼</b> 앞에 있는 것에 맞춰 바뀌어요 — 땅파기 · 채집 · 낚시 · 들어가기 · 제작 (PC: 스페이스)<br>
  <b>땅파기</b> 삽으로 파면 재료·씨앗·지렁이·옷·무기가 나와요. 흙더미 자리는 더 좋아요. 삽은 작업대에서 강화해요.<br>
  <b>제작</b> 나뭇조각 6개로 작업대를 놓고, 그 곁에서 모든 것을 만들어요 (${D.R.length}가지).<br>
  <b>기력</b> 시간이 지나면 줄어요. 음식을 먹어 채우세요. 벌집을 털면 벌에 쏘일 수 있어요.<br>
  <b>낚시</b> 낚싯대를 장착하고 지렁이를 들고 물가에서. 찌가 흔들리면 바로 [당겨!]<br>
  <b>펫</b> 펫 먹이를 동물에게 주면 50% 확률로 친구가 돼요. 한 마리만 키울 수 있어요.<br>
  <b>밤</b> 좀비가 나와요 (3등급 + 좀비 왕). 텐트 안은 안전하고, 모닥불 곁에는 약한 좀비가 못 와요. 좀비 재료로 특별한 장비와 요새 텐트를 만들어요.<br>
  <b>텐트</b> 지도에 집 모양으로 보여요. 안에 가구를 놓을 수 있어요. 쓰러지면 우리 집 텐트에서 깨어나요.<br>
  <b>거래</b> 근처 사람을 누르거나 메뉴에서 — 돈 없이 물건끼리만 바꿔요.<br>
  <b>강화 ⚒</b> 작업대 [⚒ 강화] 탭 — 강화석으로 무기·옷을 +10까지. 높을수록 확률이 낮고, +4부터 실패하면 내려가고 +7부터는 부서질 수도! 보호 부적이 막아 줘요.<br>
  <b>분해 🔧</b> 안 쓰는 장비를 부수면 재료 일부 + 강화석이 나와요.<br>
  <b>탐험</b> 숲 곳곳에 보물상자(멀리 갈수록 철·황금 상자), 고대 석상(축복 또는 저주), 버섯 고리(선물·순간이동…), 버려진 야영지가 있어요. 상자 속에 좀비가 숨어 있기도 해요!<br>
  <b>뜻밖의 일</b> 밤엔 별똥별이 떨어지고(⭐ 좀비가 지켜요), 낮엔 떠돌이 상인·황금 토끼가 나타나요. 깊은 숲에선 늑대 무리가 습격하고, 아주 깊은 숲은 낮에도 좀비가 있어요. 사흘째 밤마다 🩸핏빛 달!<br>
  <b>음식</b> ⚡기력 ❤체력, 보라 테두리 음식은 특수 효과(💪힘 🛡튼튼 💨날쌤 💚회복 🍀행운 🍵든든)가 있어요. 화면 왼쪽 위에 남은 시간이 보여요.</div>`);
}
function rStash() {
  const ob = !S.inT && boxMode && S.box && S.box.sid === boxMode; const tn = ob ? S.box : S.tent; if (!tn) return close();
  let h = `<div style="font-weight:800;margin-bottom:4px">상자 안 (누르면 꺼내기)</div><div class="grid">${tn.stash.map(s => `<div class="sl" data-get="${s[0]}">${ic('i_' + s[0], 38)}<b>${s[1]}</b></div>`).join('') || '<div style="grid-column:1/-1;color:var(--tx2);font-size:12px">비어 있어요</div>'}</div>
  <div style="font-weight:800;margin:12px 0 4px">내 가방 (누르면 모두 넣기)</div><div class="grid">${S.inv.map(s => `<div class="sl" data-put="${s[0]}">${ic('i_' + s[0], 38)}${s[1] > 1 ? `<b>${s[1]}</b>` : ''}</div>`).join('')}</div>
  `;
  body(`${ic('i_chest', 26)} 보관함 <span style="font-size:12px;color:var(--tx2)">${ob ? `(${tn.stash.length}/${tn.cap}칸 · ${esc(tn.own)}님이 만듦 · 누구나 사용)` : '(상자 30칸 · 서랍장 20칸)'}</span>`, h);
  $('pnb').querySelectorAll('[data-get]').forEach(e => e.onclick = () => { const s = tn.stash.find(x => x[0] === e.dataset.get); NET.send({ t: 'stash', it: e.dataset.get, q: s ? s[1] : 1, put: 0, sid: ob ? tn.sid : 0 }); });
  $('pnb').querySelectorAll('[data-put]').forEach(e => e.onclick = () => NET.send({ t: 'stash', it: e.dataset.put, q: cnt(e.dataset.put), put: 1, sid: ob ? tn.sid : 0 }));
}
function rFurn() {
  const tn = S.tent; const f = tn && tn.furn[furnSel]; if (!f) return close(); const d = D.I[f[0]], U = D.FURN[f[0]] || {};
  body(`${ic('i_' + f[0], 26)} ${esc(d.n)}`, `<div class="ds" style="color:var(--tx2);margin-bottom:8px">${descOf(f[0])} · 아늑함 +${U.cz || 1}</div><div class="row" style="flex-wrap:wrap">${U.use ? `<button class="btn pri" id="fuse">${U.use}</button>` : ''}<button class="btn" id="fmv">옮기기</button><button class="btn" id="fflip">좌우 방향 바꾸기</button><button class="btn red" id="unf">거두기 (가방으로)</button></div>`);
  if ($('fuse')) $('fuse').onclick = () => { close(); H.action && (S.target = { k: 'furn', i: furnSel, f }) && H.action(); };
  $('fmv').onclick = () => H.startPlace(f[0], furnSel);
  $('fflip').onclick = () => NET.send({ t: 'tact', i: furnSel, flip: 1 });
  $('unf').onclick = () => { NET.send({ t: 'unfurn', i: furnSel }); close(); };
}
function rBuild() {
  const b = bSel; if (!b) return close(); const d = D.I[b.t], mine = b.own === S.n;
  body(`${ic('i_' + b.t, 26)} ${esc(d.n)}`, `<div class="ds" style="color:var(--tx2)">${esc(b.own)}님이 지었어요 · ${descOf(b.t)}${b.t === 'workbench' || b.t === 'campfire' || b.t === 'garden' ? ' · 누구나 같이 쓸 수 있어요' : ''}</div><div class="row" style="flex-wrap:wrap">${d.tent ? `<button class="btn pri" id="benter">🏕 들어가기</button>` : ''}${b.t === 'workbench' ? `<button class="btn pri" id="bcraft">🔨 제작하기</button>` : ''}${d.tent ? `<button class="btn pri" id="bhome">${S.home === b.i ? '✔ 우리 집' : '우리 집으로 정하기'}</button>` : ''}${mine ? `<button class="btn red" id="bun">거두기</button>` : ''}</div>`);
  if ($('bhome')) $('bhome').onclick = () => NET.send({ t: 'home', sid: b.i });
  if ($('benter')) $('benter').onclick = () => { if (Math.hypot(b.x - S.x, b.y - S.y) > 190) return H.toast('텐트 앞으로 조금 더 가까이 가세요', '#ffb4b4'); close(); NET.send({ t: 'enter', sid: b.i }); };
  if ($('bcraft')) $('bcraft').onclick = () => { if (Math.hypot(b.x - S.x, b.y - S.y) > 190) return H.toast('작업대 가까이 가세요', '#ffb4b4'); open('craft'); };
  if ($('bun')) $('bun').onclick = () => { NET.send({ t: 'unbuild', sid: b.i }); close(); };
}
function rPlayer() { const p = tradeTo; if (!p) return close(); body(esc(p.n), `<div class="row"><button class="btn pri" id="trq">물건 거래 신청</button></div>`); $('trq').onclick = () => { NET.send({ t: 'treq', to: p.i }); close(); }; }
// 거래
H.onTreq = m => { tradeFrom = m; pnK = 'treq'; $('pn').classList.remove('hidden'); body('거래 신청', `<div style="font-size:15px;margin-bottom:10px"><b>${esc(m.n)}</b>님이 물건 거래를 신청했어요.</div><div class="row"><button class="btn pri" id="tyes">수락</button><button class="btn red" id="tno">거절</button></div>`); $('tyes').onclick = () => NET.send({ t: 'tacc', from: m.from }); $('tno').onclick = close; };
let tradeFrom = null, offer = [];
H.onTrade = m => {
  if (m.cancel) { trade = null; offer = []; if (pnK === 'trade' || pnK === 'treq') close(); H.toast('거래가 취소됐어요', '#ffb4b4'); return; }
  if (m.done) { trade = null; offer = []; if (pnK === 'trade') close(); return; }
  trade = m; if (pnK !== 'trade') { offer = m.mine.map(x => x.slice()); open('trade'); } else render();
};
function rTrade() {
  const t = trade; if (!t) return close();
  const row = l => l.map(([it, q]) => `<div class="sl">${ic('i_' + it, 38)}<b>${q}</b></div>`).join('') || '<div style="grid-column:1/-1;color:var(--tx2);font-size:12px">아직 없어요</div>';
  body(`🤝 ${esc(t.with)}님과 거래`, `<div class="ds" style="color:var(--tx2)">돈 없이 물건끼리만 바꿔요. 내 가방 물건을 눌러 올리고 [확인]. 둘 다 확인하면 바뀌어요.</div>
   <div style="font-weight:800;margin:6px 0 4px">내가 줄 것 ${t.ok1 ? '✔' : ''}</div><div class="grid" id="myo">${offer.map(([it, q], i) => `<div class="sl" data-rm="${i}">${ic('i_' + it, 38)}<b>${q}</b></div>`).join('') || '<div style="grid-column:1/-1;color:var(--tx2);font-size:12px">아래 가방에서 눌러 올리세요</div>'}</div>
   <div style="font-weight:800;margin:10px 0 4px">${esc(t.with)}님이 줄 것 ${t.ok2 ? '✔' : ''}</div><div class="grid">${row(t.theirs)}</div>
   <div class="row" style="margin-top:10px"><button class="btn pri" id="tok" ${t.ok1 ? 'disabled' : ''}>확인</button><button class="btn red" id="tcan">취소</button></div>
   <div style="font-weight:800;margin:12px 0 4px">내 가방</div><div class="grid">${S.inv.map(s => `<div class="sl" data-add="${s[0]}">${ic('i_' + s[0], 38)}${s[1] > 1 ? `<b>${s[1]}</b>` : ''}</div>`).join('')}</div>`);
  const push = () => NET.send({ t: 'toffer', items: offer });
  $('pnb').querySelectorAll('[data-add]').forEach(e => e.onclick = () => { const it = e.dataset.add, o = offer.find(x => x[0] === it); if (o) { if (o[1] < cnt(it)) o[1]++; } else if (offer.length < 8) offer.push([it, 1]); push(); });
  $('pnb').querySelectorAll('[data-rm]').forEach(e => e.onclick = () => { const o = offer[+e.dataset.rm]; o[1]--; if (o[1] <= 0) offer.splice(+e.dataset.rm, 1); push(); });
  $('tok').onclick = () => NET.send({ t: 'tok' }); $('tcan').onclick = () => { NET.send({ t: 'tcancel' }); };
}
if (window.FV) setInterval(() => { fetch('index.html?ts=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => { const m = t.match(/window\.FV="(\d+)"/); if (!m || m[1] === window.FV) return; if (NET.serverOnly) { try { const on = Object.values(FENG.G.on); if (!on.length) { FENG.saveAll(); setTimeout(() => location.reload(), 800); } else if (!H._upd) { H._upd = 1; on.forEach(p => p.c.send({ t: 'msg', m: '🔧 1분 뒤 서버가 새 버전으로 바뀌어요. 잠깐 끊겼다가 자동으로 다시 들어가요 (저장됨)', c: '#ffd166' })); setTimeout(() => { FENG.saveAll(); setTimeout(() => location.reload(), 800); }, 60000); } } catch (e) { } return; } if (!S.ready) return location.reload(); if (!document.getElementById('newver')) { const d = document.createElement('div'); d.id = 'newver'; d.className = 'tm'; d.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:80;background:#3d7a1e;cursor:pointer;animation:none;pointer-events:auto'; d.textContent = '새 버전이 있어요 — 눌러서 적용'; d.onclick = () => { try { FENG.G && FENG.saveAll(); } catch (e) { } location.reload(); }; document.body.appendChild(d); } }).catch(() => { }); }, 60000);
})();
