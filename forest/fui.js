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
H.toast = (m, c) => { if (c === '#ffb4b4') craftBusy = 0; const d = document.createElement('div'); d.className = 'tm'; d.style.color = c || '#fff'; d.textContent = m; const box = $('toast'); box.appendChild(d); while (box.children.length > (pnK ? 1 : VP.h < 430 ? 2 : 3)) box.firstChild.remove(); setTimeout(() => d.remove(), 3700); };
const SRC = { story: '', gather: '', fish: '낚시', dragon: '초희귀!', hunt: '사냥', zombie: '좀비', craft: '제작', chest: '보물상자', rare: '희귀!', garden: '텃밭', pick: '', bottle: '', wchest: '보물상자', shrine: '석상', ring: '버섯 고리', meteor: '별똥별', npc: '상인', dis: '분해', find: '발견' };
// 음식 표시: ⚡기력 ❤체력 + 효과 아이콘 / 테두리 색 (노랑=기력, 빨강=체력, 보라=특수 효과)
const isEat = it => { const d = D.I[it]; return !!d && (d.e != null || d.h != null) && d.k !== 'pfood'; };
const foodTag = it => { if (!isEat(it)) return ''; const d = D.I[it], b = d.bf && D.BF[d.bf[0]]; return `<span class="ft">${d.e ? `<em class="fe">⚡${d.e}</em>` : ''}${d.h ? `<em class="fh">❤${d.h}</em>` : ''}${b ? `<em class="fb">${b.ic}</em>` : ''}</span>`; };
const qsTag = it => { const d = D.I[it], b = d.bf && D.BF[d.bf[0]], main = (d.h || 0) > (d.e || 0) ? `<em class="fh">❤${d.h}</em>` : `<em class="fe">⚡${d.e || 0}</em>`; return `<span class="ft">${main}${b ? `<em class="fb">${b.ic}</em>` : ''}</span>`; };
const foodCls = it => { if (!isEat(it)) return ''; const d = D.I[it]; return d.bf ? 'fdb' : (d.h || 0) > (d.e || 0) ? 'fdh' : 'fde'; };
const encLv = it => (S.enc && S.enc[it]) || 0;
const nmE = it => nm(it) + (encLv(it) && D.encOk(it) ? ' +' + encLv(it) : '');
const statOf = it => { const d = D.I[it]; if (!d) return 0; const lv = D.encOk(it) ? encLv(it) : 0; return d.k === 'wpn' ? Math.round(d.atk * (1 + 0.12 * lv)) : d.def != null ? d.def + lv : d.slot || d.lv || 0; };
const better = it => { const d = D.I[it]; if (!d || d.st !== 1) return false; const sk = D.EQK.includes(d.k) ? d.k : null; if (!sk) return false; if (sk === 'acc') return !S.eq.acc || (['a_hunter', 'a_guard', 'a_hero'].indexOf(it) > ['a_hunter', 'a_guard', 'a_hero'].indexOf(S.eq.acc)); const cur = S.eq[sk]; return !cur || statOf(it) > statOf(cur); };
// 제작 완료를 화면 가운데에 크게 알림
let doneT = null;
const showDone = (it, q) => { const el = $('done'); el.innerHTML = `${ic('i_' + it, 64)}<div>✔ ${esc(nm(it))}${q > 1 ? ' ×' + q : ''} 완성!</div><small>가방에 넣었어요 · 지금 ${cnt(it) + (S.eq && Object.values(S.eq).includes(it) ? 1 : 0)}개</small>`; el.className = 'on'; clearTimeout(doneT); doneT = setTimeout(() => { el.className = ''; }, 1600); };
H.got = (g, src) => {
  if (src === 'dragon' && g[0]) { const it = g[0][0], el = $('done'); el.innerHTML = `${ic('i_' + it, 96)}<div style="color:#7ff0e0">초희귀! ${esc(nm(it))}</div><small>낚시로만 얻는 용왕의 보물 · 가방에 넣었어요</small>`; el.className = 'on'; clearTimeout(doneT); doneT = setTimeout(() => { el.className = ''; }, 5000); }
  if (src === 'craft') { craftBusy = 0; setTimeout(() => g[0] && showDone(g[0][0], g[0][1]), 60); }
  if (src === 'craft' && craftWant && g[0] && g[0][0] === craftWant) { const it = craftWant; craftWant = null; const d = D.I[it];
    if (d && (d.k === 'camp' || d.k === 'house') && !S.inT) setTimeout(() => { H.startPlace(it); H.toast(`${d.n} 완성! 놓을 자리를 고르고 [여기에 놓기]를 누르세요`, '#b9f08a'); }, 150);
    else if (d && d.k === 'furn' && S.inT) setTimeout(() => H.startPlace(it), 150); } for (const [it, q] of g) { const d = document.createElement('div'); d.className = 'gt'; if (src === 'rare' || src === 'dragon' || (D.I[it] && D.I[it].st === 1 && src !== 'craft')) d.style.background = 'rgba(92,72,26,.9)'; d.innerHTML = `${ic('i_' + it, 22)}<span>+${q} ${esc(nm(it))}</span>`; const box = $('gotl'); box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 3100); } if (pnK === 'bag' || pnK === 'craft') safeRender(); };
// ── 첫 화면 ──
let gender = 'm';
const prof = (() => { try { return JSON.parse(localStorage.getItem('forest_profile') || '{}'); } catch (e) { return {}; } })();
if (prof.n) $('nm').value = prof.n; if (prof.g) gender = prof.g;
const selG = g => { gender = g; document.querySelectorAll('.gopt').forEach(o => o.classList.toggle('on', o.dataset.g === g)); };
document.querySelectorAll('.gopt').forEach(o => o.onclick = () => selG(o.dataset.g)); selG(gender);
const drawPv = () => { for (const [id, k] of [['pvm', 'm'], ['pvf', 'f']]) { const c = $(id); if (c && FR.ready) FR.portrait(c, { g: k, eq: k === 'm' ? {} : { }, yaw: k === 'm' ? .35 : -.35 }); } };
H.on3D = drawPv; if (FR.ready) drawPv();
const st = (m, c) => { $('netst').textContent = m || ''; $('netst').style.color = c || '#ffe08a'; };
const err = m => { $('lerr').textContent = m || ''; };
const lockL = on => document.querySelectorAll('#lbox button').forEach(b => b.disabled = on);
const needName = () => { const n = $('nm').value.replace(/\s+/g, ' ').trim().slice(0, 10); $('nm').value = n; if (!n) { err('먼저 이름을 적어 주세요'); $('nm').focus(); return null; } if (/[<>"'`]/.test(n)) { err('이름에 특수기호(< > " \' `)는 쓸 수 없어요'); return null; } err(''); try { localStorage.setItem('forest_profile', JSON.stringify({ n, g: gender })); } catch (e) { } return n; };
// 기기 열쇠: 같은 이름을 다른 사람이 가져가지 못하게 (바람의 대륙과 같은 방식)
let devKey = ''; try { devKey = localStorage.getItem('forest_key') || ''; if (!devKey) { devKey = 'k' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('forest_key', devKey); } } catch (e) { devKey = 'k' + Math.random().toString(36).slice(2); }
let loginTO = null, pendingN = null;
const enterGame = n => { VP.land();
  // 입장 확인(welcome)이 올 때까지 첫 화면을 유지 → 실패하면 바로 다시 고칠 수 있음
  pendingN = n; st('숲으로 들어가는 중…'); NET.send({ t: 'login', n, g: gender, key: devKey });
  // 입장 신호가 중간에 사라져도 다시 보냄 (3초마다, 최대 20초)
  let tries = 0; clearInterval(H._lr); H._lr = setInterval(() => { if (S.ready || S._lf) { clearInterval(H._lr); return; } if (++tries >= 7) { clearInterval(H._lr); lockL(false); st('⚠ 서버가 대답하지 않아요. 아이패드 서버 화면을 새로고침한 뒤 다시 눌러 주세요', '#ff8a7a'); return; } NET.send({ t: 'login', n, g: gender, key: devKey }); }, 3000);
  S._lf = 0;
};
H.onReady = () => {
  // 서버가 예전 버전이면 화면 위에 계속 보이는 안내 (예전 서버는 스스로 못 바뀜)
  { const old = window.FV && (!S.srvV || S.srvV < window.FV); let bn = $('oldsrv'); if (old && NET.mode === 'client') { if (!bn) { bn = document.createElement('div'); bn.id = 'oldsrv'; bn.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(4px + env(safe-area-inset-top,0px));z-index:45;padding:8px 10px;border-radius:9px;background:#7a1f16;border:2px solid #ff8a7a;color:#fff;font-weight:800;font-size:12px;text-align:center;line-height:1.5'; document.body.appendChild(bn); } bn.innerHTML = '⚠ 아이패드 서버가 예전 버전이에요 — 새 3D 숲은 서버도 새 버전이어야 해요.<br>아이패드에서 서버 화면을 <u>새로고침</u>해 주세요 (저장은 그대로예요)'; bn.onclick = () => bn.remove(); } else if (bn) bn.remove(); }
  clearTimeout(loginTO); qsKey = ''; $('login').classList.add('hidden'); document.activeElement && document.activeElement.blur && document.activeElement.blur(); VP.want = 1; VP.upd(); dispatchEvent(new Event('resize')); $('hud').classList.remove('hidden'); $('touch').classList.remove('hidden');
  // 이어하기 기록은 실제로 들어간 뒤에만 (실패한 이름이 남지 않게)
  try { localStorage.setItem('forest_last', JSON.stringify(NET.mode === 'solo' ? { role: 'solo', n: S.n } : { role: NET.mode === 'host' ? 'host' : 'guest', code: S.code, n: S.n })); } catch (e) { }
  try { const L = JSON.parse(localStorage.getItem('forest_chars') || '[]').filter(c => !(c.n === S.n && c.code === (S.code || ''))); L.unshift({ n: S.n, g: S.g, code: S.code || '', t: Date.now() }); localStorage.setItem('forest_chars', JSON.stringify(L.slice(0, 8))); } catch (e) { }
};
H.loginFail = m => { S._lf = 1; VP.want = 0; VP.upd(); dispatchEvent(new Event('resize')); clearInterval(H._lr); clearTimeout(loginTO); lockL(false); connected = true; err(m); st(''); $('nm').focus(); };
let connected = false;
$('bSolo').onclick = () => { const n = needName(); if (!n) return; VP.land(); lockL(true); if (connected && NET.mode === 'solo') return enterGame(n); if (connected) { location.reload(); return; } NET.startSolo(FONMSG); connected = true; enterGame(n); };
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
$('bHost').onclick = () => { const n = needName(); if (!n) return; const c = $('code').value.trim(); VP.land(); doHost(n, /^\d{4}$/.test(c) ? c : null); };
$('bJoin').onclick = () => { const n = needName(); if (!n) return; const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) { err('방 코드 4자리를 적어 주세요'); return; } VP.land(); doJoin(n, c); };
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
  const b = document.createElement('button'); b.className = 'btn pri'; b.style.cssText = 'width:100%;margin-top:10px;min-height:42px;font-size:14px;background:linear-gradient(180deg,#d6ae62,#a2772f);border-color:rgba(255,236,190,.5)';
  b.textContent = last.role === 'solo' ? `▶ 이어하기 · ${last.n} (혼자)` : last.role === 'host' ? `▶ 이어하기 · ${last.n} · 방 ${last.code}` : `▶ 이어하기 · ${last.n} · ${last.code}번 방 참가`;
  $('lbox').insertBefore(b, $('lbox').children[2]);
  b.onclick = () => { $('nm').value = last.n; const n = needName(); if (!n) return; VP.land(); if (last.role === 'solo') $('bSolo').onclick(); else if (last.role === 'host') doHost(n, last.code); else doJoin(n, last.code); };
  if (location.hash === '#cont') { try { history.replaceState(null, '', location.pathname); } catch (e) { } setTimeout(() => b.onclick(), 300); } // 게임 선택 화면의 [이어하기]로 왔으면 바로 들어감
}
// 아이패드는 서버 기기: 여기서 캐릭터를 만들지 않고 서버만 엶 (캐릭터는 각자 휴대폰에서)
(() => {
  const ua = navigator.userAgent || '';
  const isPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua));
  let play = false; try { play = localStorage.getItem('pad_play') === '1'; } catch (e) { }
  if (!isPad || play || /^#server/i.test(location.hash || '')) return;
  $('lbox').innerHTML = `<div class="sub">이 아이패드는 게임 서버예요 · 캐릭터는 각자 휴대폰에서 만들어요</div><div id="psR"></div><a class="back" id="psP" style="font-size:11px;opacity:.7">이 아이패드로 직접 플레이하기</a>`;
  ROOMS.panel($('psR'), 'forest', c => { location.hash = '#server' + c; location.reload(); }, () => { location.href = '../index.html#pick'; }); // 지난 방 목록에서 고르기 · 번호로 찾기 · 새 방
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
  const sv = $('srv'); if (window.top !== window) { sv.style.padding = '8px'; sv.style.fontSize = '11px'; } const draw = () => { const G = FENG.G; if (!G || NET.dup) return; const ps = Object.values(G.on); const f = ((Date.now() - G.t0) / FENG.DAY) % 1; sv.innerHTML = `<h2 style="margin:0">🌲 예정의 숲 서버</h2><div style="font-size:${window.top !== window ? 26 : 54}px;font-weight:900;letter-spacing:6px;color:#ffe08a">${code}</div><div>이 화면을 켜 두면 친구들이 휴대폰에서 [예정의 숲] → 방 코드 ${code} 로 들어올 수 있어요.</div><div style="margin-top:8px"><a href="../index.html#pick" style="color:#b9f08a">← 게임 선택 (서버 끄기)</a></div><p style="font-size:11px;opacity:.7">버전 ${window.FV || '-'}</p><p>${G.day}일째 · ${f >= 0.64 ? '🌙 밤 (좀비 출몰)' : '☀ 낮'} · 접속 ${ps.length}명 · 중계 ${(NET.mqs || []).filter(c => c.connected).length}/${(NET.mqs || []).length} 연결 · 텐트 ${G.B.filter(b => D.I[b.t].tent).length}개</p><div>${ps.map(p => `<div class="kv"><span>${esc(p.n)}</span><span>❤${Math.round(p.hp)} ⚡${Math.round(p.en)}${p.pet ? ' · 펫 ' + esc(p.pet.n) : ''}</span></div>`).join('') || '<i>아직 아무도 없어요</i>'}</div>`; };
  draw(); setInterval(draw, 2000);
}
// ── 화면 정보 갱신 ──
$('enIc').innerHTML = ic('u_energy', 18); $('zwIc').innerHTML = ic('u_zombie', 22);
$('mbBag').innerHTML = ic('i_b_hiking', 38); $('mbCraft').innerHTML = ic('i_workbench', 38); $('mbPet').innerHTML = ic('i_petbed', 38); $('mbMenu').innerHTML = ic('i_lampkit', 36); $('jumpIc').innerHTML = ic('i_boot', 34); // 단추 그림도 게임 속 3D 물건으로

const clockStr = tm => { const N0 = S.NIGHT0 || 0.7, h = tm < N0 ? 6 + tm / N0 * 13 : 19 + (tm - N0) / (1 - N0) * 11; const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 6) * 10; return `${hh < 12 ? '오전' : '오후'} ${(hh % 12) || 12}:${String(mm).padStart(2, '0')}`; };
let hudT = 0, lastAct = '', lastEat = '', deadT = 0;
const ov = document.createElement('div'); ov.id = 'ov'; ov.style.cssText = 'position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#fff;font-weight:900;font-size:20px;text-align:center;pointer-events:auto;transition:background .6s'; document.body.appendChild(ov);
H.morning = day => { ov.style.display = 'flex'; ov.style.background = 'rgba(255,240,200,.9)'; ov.innerHTML = `<div style="color:#5a3a10;font-size:26px">☀ 조난 ${day}일째 아침</div><div style="color:#7a5420;font-size:14px">무사히 밤을 넘겼어요</div>`; setTimeout(() => { ov.style.background = 'rgba(255,240,200,0)'; }, 1600); setTimeout(() => { ov.style.display = 'none'; }, 2300); };
H.frame = t => {
  if (t - hudT < 120) return; hudT = t;
  $('hpf').style.width = Math.max(0, S.hp / S.hpM * 100) + '%'; $('hpt').textContent = `${Math.round(S.hp)}/${S.hpM}`;
  $('enf').style.width = Math.max(0, S.en) + '%'; $('ent').textContent = `${Math.round(S.en)}`;
  { const tp = S.tp == null ? 100 : S.tp, el = $('tprow'), on = tp < 97 || S.psn; el.classList.toggle('hidden', !on); if (on) { $('tpf').style.width = tp + '%'; $('tpt').textContent = S.psn ? '독!' : tp < 25 ? '추워요' : '체온'; const q = S.psn ? '☠' : tp < 25 ? '🥶' : '🌡'; if (H._tp !== q) { H._tp = q; $('tpi').textContent = q; } } }
  document.body.classList.toggle('r4', !$('tprow').classList.contains('hidden'));
  const N0 = S.NIGHT0 || 0.7, night = S.tm >= N0; const ck = S.bm ? 'u_bmoon' : night ? 'u_moon' : 'u_sun'; if ($('ckIc').dataset.k !== ck) { $('ckIc').dataset.k = ck; $('ckIc').innerHTML = ic(ck, 19); } { const ck2 = `조난 ${S.day}일째 ${clockStr(S.tm)}${{ clear: '', cloud: ' ☁', fog: ' 🌫', rain: ' 🌧', storm: ' ⛈', snow: ' ❄' }[S.wx && S.wx[0]] || ''}${S.bm ? ' 🩸' : ''}`; if (H._ck !== ck2) { H._ck = ck2; $('ckT').textContent = ck2; } }
  { const el = $('bfrow'), el2 = (performance.now() - (S.bfT || 0)) / 1000; const hb = Object.entries(S.bf || {}).map(([k, v]) => [k, v - el2]).filter(([k, v]) => v > 0 && D.BF[k]).map(([k, v]) => `<span class="bfi">${D.BF[k].ic} ${D.BF[k].n} ${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}</span>`).join(''); if (el._h !== hb) { el._h = hb; el.innerHTML = hb; } }
  const zw = $('zwarn'); if (S.inT) zw.classList.add('hidden'); /* 텐트 안은 안전 */ else if (S.tm >= N0 - 0.08 && S.tm < N0) { zw.classList.remove('hidden'); zw.classList.add('blink'); const zt = (S.day % 3 === 0 ? '🩸 오늘 밤은 핏빛 달! ' : '') + '곧 밤이에요! 텐트나 모닥불 곁으로'; if (zw._t !== zt) { zw._t = zt; zw.lastElementChild.textContent = zt; } } else if (night) { zw.classList.remove('hidden', 'blink'); const zt = S.bm ? '🩸 핏빛 달 — 좀비 대량 출몰' : '좀비 출몰 중'; if (zw._t !== zt) { zw._t = zt; zw.lastElementChild.textContent = zt; } } else zw.classList.add('hidden');
  const tg = S.target; const key = tg ? tg.k + tg.label + tg.ic : '';
  if (key !== lastAct) { lastAct = key; $('actIc').innerHTML = tg ? ic(tg.ic, GLY.K[tg.ic] ? 34 : 52) : ''; $('actT').textContent = tg ? tg.label : ''; $('bAct').classList.toggle('bite', !!(tg && tg.k === 'hook')); }
  { const k = S.eq.wpn || ''; if (H._ak !== k) { H._ak = k; $('atkIc').innerHTML = ic('i_' + (S.eq.wpn || 'club'), 46); } } drawMini(t);
  const f = bestFood(); const ek = f || ''; if (ek !== lastEat) { lastEat = ek; $('eatIc').innerHTML = f ? ic('i_' + f, 34) : '<span style="font-size:22px">🍽</span>'; }
  for (const k of ['bAtk', 'bJump']) $(k).style.display = S.inT ? 'none' : ''; $('bEat').style.display = ''; { const f = !!S.inT && !S.sleepMe; if (H._fn !== f) { H._fn = f; $('bFun').style.display = f ? '' : 'none'; } if (f && S.night && H._fd !== S.day) { H._fd = S.day; H.toast('긴 밤엔 [놀거리]! 라이브 방송·통기타·카드놀이를 할 수 있어요', '#ffe08a'); } } { const L = S.dead ? [] : nearP(), k = L.length ? L.length > 1 ? `거래 (${L.length}명)` : '거래' : ''; if (H._trd !== k) { H._trd = k; $('bTrd').style.display = k ? '' : 'none'; $('trdT').textContent = k; } }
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
  box.innerHTML = QS.map((it, i) => it && cnt(it) ? `<div class="qs" data-q="${i}" style="border-color:${D.I[it].bf ? 'rgba(182,150,226,.8)' : (D.I[it].h || 0) > (D.I[it].e || 0) ? 'rgba(226,130,108,.75)' : 'rgba(227,192,122,.65)'}"><i>${i + 1}</i>${ic('i_' + it, 37)}<b>${cnt(it)}</b>${qsTag(it)}</div>` : `<div class="qs e" data-q="${i}"><i>${i + 1}</i><span style="font-size:11px;opacity:.75;font-weight:800">빈 칸</span></div>`).join('');
  box.querySelectorAll('[data-q]').forEach(e => tapB(e, () => { H.qsUse(+e.dataset.q); e.style.transform = 'scale(.85)'; setTimeout(() => e.style.transform = '', 120); }));
}
H.qsUse = i => { const it = QS[i];
    if (!it || !cnt(it)) { H.toast('빈 칸이에요 — 가방에서 음식을 누르고 [퀵슬롯 등록]을 하세요', '#ffe08a'); return; }
    NET.send({ t: 'use', it }); };
// ── 버튼 ──
const tapB = (el, fn) => { el.addEventListener('touchstart', e => { e.preventDefault(); if (el.id !== 'bAtk' && el.id !== 'bAct') e.stopPropagation(); fn(); }, { passive: false }); el.addEventListener('mousedown', e => { e.stopPropagation(); fn(); }); };
H.action = () => {
  const tg = S.target; if (!tg || S.dead) return; if (S.act && S.act.k === 'recall') S.act = null;
  switch (tg.k) {
    case 'sr': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { const e = tg.se, L = (e.need || []).filter(([it, q]) => cnt(it) < q); if (L.length) { H.toast(`${e.need.map(([it, q]) => `${nm(it)} ${cnt(it)}/${q}`).join(' · ')} — 재료를 챙겨 오세요`, '#ffb4b4'); break; } S.act = { k: 'sr', t0: performance.now(), dur: e.d || 1500, pend: 1, lb: e.a + '…' }; NET.send({ t: 'sr', id: e.i, px: S.x, py: S.y }); pendCheck(); } break;
    case 'rest': NET.send({ t: 'sleep', sid: tg.b.i }); break;
    case 'home': NET.send({ t: 'home', sid: tg.b.i }); break;
    case 'gather': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { const wk = H.toolFor(tg.o); S.act = { k: wk, t0: performance.now(), dur: wk !== 'gather' ? 1500 : (D.GATHER[tg.o.t] || {}).slow || 800, pend: 1, at: [tg.mx, tg.my, W.PROP[tg.o.t].tree ? .9 : .4, (W.PROP[tg.o.t].c || .3) * T * tg.o.s] }; NET.send({ t: 'gather', id: tg.o.id, px: S.x, py: S.y }); pendCheck(); } break;
    case 'fish': if (performance.now() - (S.castT || 0) > 700) { S.castT = performance.now(); NET.send({ t: 'cast', px: Math.round(S.x), py: Math.round(S.y), r: Math.round(S.yaw * 100) / 100 }); } break;
    case 'hook': H.hook(); break; case 'hooked': break;
    case 'none': H.toast('나무·바위·풀·짐 더미 가까이 가 보세요', '#ffe08a'); break;
    case 'hookwait': if (performance.now() - S.act.t0 > 900) H.toast('아직이에요. 찌가 쑥 들어가고 [당겨!]가 뜨면 누르세요', '#ffe08a'); break;
    case 'enter': if (H.doorOk()) NET.send({ t: 'enter', sid: tg.b.i }); break;
    case 'craft': open('craft'); break;
    case 'door': case 'fix': case 'drink': NET.send({ t: tg.k, sid: tg.b.i }); if (tg.k === 'door') H.snd && H.snd('door'); break;
    case 'kiln': craftTab = '재료'; open('craft'); break;
    case 'open': case 'pray': case 'ring': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { S.act = { k: tg.k, t0: performance.now(), dur: tg.k === 'open' ? 1300 : 1500, pend: 1 }; NET.send({ t: tg.k, id: tg.o.id, px: S.x, py: S.y }); pendCheck(); } break;
    case 'mine': if (S.act && !S.act.pend && performance.now() - S.act.t0 > S.act.dur) S.act = null; if (!S.act) { S.act = { k: 'mine', t0: performance.now(), dur: 2200, pend: 1 }; NET.send({ t: 'mine', id: tg.e[0] }); pendCheck(); } break;
    case 'trader': traderId = tg.e[0]; open('trader'); break;
    case 'box': boxMode = tg.b.i; NET.send({ t: 'bopen', sid: tg.b.i }); break;
    case 'plant': NET.send({ t: 'plant', sid: tg.b.i }); break;
    case 'harvest': NET.send({ t: 'harvest', sid: tg.b.i }); break;
    case 'wait': H.toast(`조금만 기다려요 (${Math.round(tg.b.gd * 100)}%)`); break;
    case 'feed': feedAt = tg.a.i; open('feed'); break;
    case 'exit': if (H.doorOk()) NET.send({ t: 'exit' }); break;
    case 'furn': furnSel = tg.i; if (D.I[tg.f[0]].store || tg.f[0] === 'dresser') open('stash'); else if (tg.f[0] === 'stove') open('craft'); else NET.send({ t: 'tact', i: tg.i }); break;
  }
};
// 누르자마자 게이지가 차오르고, 서버 대답이 4초 넘게 없으면 알려줌
const pendCheck = () => { const a = S.act; setTimeout(() => { if (S.act === a && a && a.pend) { S.act = null; H.toast('서버 응답이 늦어요. 인터넷 연결을 확인해 주세요', '#ffb4b4'); } }, 4000); };
H.attack = () => { if (H.hook && H.hook()) return; if (S.inT || S.dead || S.place || performance.now() - (S.atkT || 0) < ((D.I[S.eq.wpn] || {}).cd || 440)) return; H.atk(); H.snd && H.snd('swing'); if (S.act && S.act.k !== 'fish') S.act = null; NET.send({ t: 'atk', p: Math.round(S.pitch * 100) / 100, r: Math.round(S.yaw * 100) / 100, px: Math.round(S.x), py: Math.round(S.y) }); };
tapB($('bAct'), H.action); tapB($('bAtk'), H.attack); tapB($('bJump'), H.jump); 
{ let hold = null; const off = () => { clearInterval(hold); hold = null; }; $('bAtk').addEventListener('touchstart', () => { off(); hold = setInterval(H.attack, 470); }); for (const k of ['touchend', 'touchcancel']) addEventListener(k, e => { if (hold && ![...e.touches].some(t => $('bAtk').contains(t.target))) off(); }); } // 누르고 있으면 계속 공격
tapB($('bFun'), () => open('fun')); $('trdIc').innerHTML = GLY.svg('trader', '#fff', 26, 1.9); tapB($('bTrd'), () => { const L = nearP(); if (L.length === 1) askTrade(L[0]); else open('who'); });
tapB($('bEat'), () => { const f = bestFood(); if (!f) { H.toast('먹을 것이 없어요. 열매를 채집하거나 요리해 보세요', '#ffb4b4'); return; } NET.send({ t: 'use', it: f }); });
document.querySelectorAll('.mb[data-p]').forEach(b => tapB(b, () => open(b.dataset.p)));
// 짓기·놓기
H.startPlace = (it, move) => {
  S.place = { it, rot: 0 }; close(); document.body.classList.add('placing'); $('place').classList.remove('hidden'); $('plOk').style.display = ''; $('plFlip').classList.remove('hidden');
  if (S.inT) { S.place.room = 1; S.place.move = move == null ? -1 : move; if (move != null) { const f = S.tent.furn[move]; S.place.rot = f[3] || 0; } H.toast('방을 둘러보며 자리를 고르고 [여기에 놓기]', '#ffe08a'); }
};
const endPlace = () => { S.place = null; document.body.classList.remove('placing'); $('place').classList.add('hidden'); };
H.endPlace = endPlace;
tapB($('plOk'), () => {
  if (S.place && S.place.room) { const P = S.place, r = (P.rot || 0) & 3; if (!P.ok) { H.toast('다른 가구나 벽·문에 걸려요. 다른 곳을 바라보세요', '#ffb4b4'); return; } NET.send(P.move >= 0 ? { t: 'mvfurn', i: P.move, x: P.rx, y: P.ry, r } : { t: 'furn', it: P.it, x: P.rx, y: P.ry, r }); endPlace(); return; }
  const p = H.placeInfo(); if (!p) return; if (!p.ok) { H.toast(p.bad || '여기는 놓을 수 없어요', '#ffb4b4'); return; } NET.send({ t: 'build', it: p.it, x: p.x, y: p.y, r: Math.round(p.r * 1000) / 1000, f: p.f || 0 }); const left = (S.inv.find(q => q[0] === p.it) || [0, 0])[1] - 1; if (W.BUILD[p.it].h && p.it !== 'hkit' && left > 0) { S.place._k = null; H.toast(`${D.I[p.it].n} ${left}개 남음 — 이어서 놓으세요`, '#cfe'); } else endPlace(); }); // 벽·바닥은 이어서 놓기
tapB($('plFlip'), () => { if (S.place) S.place.rot = (S.place.rot || 0) + 1; });
tapB($('plNo'), endPlace);
H.tapWorld = (sx, sy) => {
  if (S.place || S.dead || !S.ready) return; const q = H.pick(sx, sy), g = S.target; if (!q) { if (!S.inT && g && g.mx != null && g.k !== 'dig') { const p = FR.proj(g.mx / T, W.hPx(g.mx, g.my) + g.mh, g.my / T); if (p && Math.hypot(p[0] - sx, p[1] - sy) < 70) H.action(); } return; }
  if (q.k === 'furn') { furnSel = q.i; S.sel = q.i; return open('furn'); }
  if (q.k === 'animal') return animalPop(sx, sy, q.a); if (q.k === 'trader') { traderId = q.e[0]; return open('trader'); } if (q.k === 'player') { tradeTo = q.p; return open('player'); }
  const b = q.b, d = Math.hypot(b.x - S.x, b.y - S.y), R = W.BUILD[b.t].r; if (d > R + 420) return; bSel = b; if (b.t === 'stbox' && d < 190) { boxMode = b.i; NET.send({ t: 'bopen', sid: b.i }); return; } open(b.t === 'workbench' && d < 230 ? 'craft' : 'build'); // 작업대는 누구 것이든 같이 씀
};
// ── 창 ──
let boxMode = 0, craftFilter = null, craftWant = null, pnK = null, bagSel = null, bagTab = '전체', craftTab = '캠프', feedAt = null, furnSel = null, tradeTo = null, bSel = null, trade = null, mapZ = 1, petConfirm = 0;
H.panelOpen = () => !!pnK; // 창이 열리면 뒤쪽 버튼은 숨기고, 알림은 창 위에 보임
const open = H.open = k => { H.unlock && H.unlock(); if (k !== 'craft') craftFilter = null; closePop(); if (!pnK) $('toast').innerHTML = ''; pnK = k; document.body.classList.add('pn'); $('pn').classList.remove('hidden'); render(); };
const close = H.close = () => { H.phoneOff && H.phoneOff(); boxMode = 0; closePop(); pnK = null; S.sel = null; document.body.classList.remove('pn'); $('pn').classList.add('hidden'); };
$('pnx').onclick = () => { if (pnK === 'trade') NET.send({ t: 'tcancel' }); close(); };
$('pn').addEventListener('mousedown', e => { if (e.target === $('pn')) { if (pnK === 'trade') return; close(); } });
$('pn').addEventListener('touchstart', e => { if (e.target === $('pn')) { e.preventDefault(); if (pnK === 'trade') return; close(); } }, { passive: false });
let meKey = '', pressing = false, pending = false;
$('pnb').addEventListener('pointerdown', () => { pressing = true; }); addEventListener('pointerup', () => { pressing = false; if (pending) { pending = false; setTimeout(render, 30); } }); addEventListener('pointercancel', () => { pressing = false; });
$('pnb').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); });
const safeRender = () => { if (pressing) { pending = true; return; } render(); };
H.onMe = () => { if (!qsKey || qsKey !== 'forest_qs_' + S.n) qsLoad(); drawQS(); const k = JSON.stringify([S.inv, S.eq, S.enc, S.pet && [S.pet.n, S.pet.xp, S.pet.down], S.sl, pnK === 'pet' ? S.pet && S.pet.hp : 0]); if (k === meKey) return; meKey = k; if (pnK && pnK !== 'map') safeRender(); };
H.onBox = () => { if (boxMode && S.box && S.box.sid === boxMode) { if (pnK === 'stash') safeRender(); else open('stash'); } };
H.onTent = () => { if (pnK === 'stash' || pnK === 'furn') safeRender(); };
const body = (title, html) => { $('pnt').innerHTML = title; $('pnb').innerHTML = html; };
function render() {
  const b = $('pnb'), sc = b.scrollTop;
  ({ bag: rBag, craft: rCraft, pet: rPet, map: rMap, menu: rMenu, feed: rFeed, stash: rStash, furn: rFurn, trade: rTrade, player: rPlayer, who: rWho, fun: () => H.rFun && H.rFun(), build: rBuild, help: rHelp, jour: rJour, trader: rTrader, phone: () => H.rPhone && H.rPhone() }[pnK] || (() => { }))();
  b.scrollTop = sc;
}
const descOf = it => { const d = D.I[it]; if (!d) return ''; const a = []; if (d.d) a.push(d.d); if (d.e) a.push(`<b class="fe">⚡기력 +${d.e}</b>`); if (d.h) a.push(`<b class="fh">❤체력 +${d.h}</b>`); if (d.bf) { const B = D.BF[d.bf[0]]; a.push(`<b class="fb">${B.ic} ${B.n}: ${B.d} (${Math.round(d.bf[1] / 60 * 10) / 10}분)</b>`); } if (d.atk) a.push(`공격력 ${d.atk}${encLv(it) ? ` <b style="color:#ffe36a">(+${encLv(it)} 강화 → ${statOf(it)})</b>` : ''}${d.rng > 400 ? ' · 멀리 쏨' : d.rng ? ' · 긴 사거리' : ''}`); if (d.wfx) a.push(`<b style="color:#ffb86a">${D.WFX[d.wfx][0]}: ${D.WFX[d.wfx][1]}</b>`); if (d.fx) for (const k in d.fx) a.push(`<b style="color:#a9e08a">${D.FXN[k](d.fx[k])}</b>`); { const s = D.SETS.find(s => ['hat', 'top', 'pants'].some(k => s[k].includes(it))); if (s) a.push(`세트 '${s.n}'`); } if (D.WARM[it]) a.push(`따뜻함 +${D.WARM[it]}`); if (it === 'tmap') a.push('펼치면 보물 자리 ✖가 나침반에 나타나요'); if (d.def) a.push(`방어력 ${d.def}${encLv(it) ? ` <b style="color:#ffe36a">(+${encLv(it)} 강화 → ${statOf(it)})</b>` : ''}`); if (it === 'estone' || it === 'estone2') a.push('작업대 [⚒ 강화]에서 장비를 강하게 · 장비를 분해하면 나와요'); if (it === 'charm') a.push('강화할 때 쓰면 실패해도 단계가 안 내려가고 안 부서져요'); if (d.slot) a.push(`가방 칸 +${d.slot}`); if (d.lv) a.push(`낚시 ${d.lv}단계 (더 귀한 물고기) · 초희귀 장비가 낚일 확률 ${D.DRP[d.lv - 1] * 100}%`.replace(/(\d\.\d)\d+%/, '$1%')); if (d.dr) a.push('<b style="color:#7ff0e0">초희귀</b> · 강화하다 부서지지 않음'); if (D.FROM[it]) a.push(`<span style="color:var(--acc)">얻는 곳: ${D.FROM[it]}</span>`); if (d.xp) a.push(`펫 성장 +${d.xp} · 동물에게 주면 50% 확률로 펫`); if (d.z) a.push('좀비에게서만 얻는 재료'); if (d.tent) a.push('안에서는 좀비에게 안전 · 가구를 놓을 수 있어요'); if (d.k === 'furn') a.push('텐트 안에 놓는 가구' + (d.rest ? ' · 텐트에서 기력 회복' : d.store ? ' · 물건 30칸 보관' : d.cook ? ' · 텐트 안에서 요리 가능' : '')); if (d.light) a.push('밤에 주변을 밝혀요'); if (it === 'campfire') a.push('약한 좀비가 다가오지 못해요'); if (it === 'workbench') a.push('모든 제작은 작업대 곁에서'); if (it === 'stbox') a.push('밖에 두는 보관함 · 40칸 · 누구나 같이 써요'); if (it === 'garden') a.push('씨앗을 심으면 채소가 자라요'); if (it === 'worm') a.push('낚시 미끼'); if (it === 'seed') a.push('텃밭에 심어요'); if (d.open) a.push('열어 보세요!'); return `${D.KN[d.k] || ''}${a.length ? ' · ' + a.join(' · ') : ''}`; };
const TABS = { '전체': () => true, '음식': d => d.e != null || d.h != null || d.k === 'pfood', '재료': d => ['mat', 'veg', 'raw', 'forage', 'fish', 'junk'].includes(d.k), '장비': d => d.st === 1 && d.k !== 'camp', '캠프': d => d.k === 'camp' || d.k === 'furn' || d.k === 'house' };
// ── 착용 모습 (끌면 돌아감) ──
let pvYaw = .45, pvK = '', pvC = null; const pvEq = () => ({ hat: S.eq.hat, top: S.eq.top, pants: S.eq.pants, bag: S.eq.bag, shoes: S.eq.shoes, acc: S.eq.acc });
function eqPv() { const c = $('eqpv'); if (!c || !FR.ready) return; const dr = () => { const e = pvEq(), k = JSON.stringify([e, S.g, pvYaw.toFixed(2), S.eq.wpn, FR.wv]); if (k !== pvK || !pvC) { pvC = pvC || Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); try { FR.portrait(pvC, { g: S.g === 'f' ? 'f' : 'm', eq: e, wpn: S.eq.wpn, yaw: pvYaw, full: 1 }); pvK = k; } catch (x) { return; } } const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(pvC, 0, 0); }; dr(); let wv = FR.wv, n = 0; const iv = setInterval(() => { if (!c.isConnected || ++n > 40) return clearInterval(iv); if (FR.wv !== wv) { wv = FR.wv; dr(); } }, 250);
  let sx = null, y0 = 0, q = 0; c.onpointerdown = e => { sx = e.clientX + e.clientY; y0 = pvYaw; try { c.setPointerCapture(e.pointerId); } catch (x) { } e.stopPropagation(); }; c.onpointermove = e => { if (sx == null) return; const rot = document.body.classList.contains('rot'), v = e.clientX + e.clientY; pvYaw = y0 + (v - sx) * .014; if (!q) q = requestAnimationFrame(() => { q = 0; dr(); }); }; c.onpointerup = c.onpointercancel = () => { sx = null; }; }
// ── 탐험 일지: 목표 · 도감 · 세트 ──
let jTab = '이야기'; const FISHK = () => Object.keys(D.I).filter(k => D.I[k].k === 'fish');
const jnow = () => S.jn ? D.GOALS.filter(g => !S.jn.d.includes(g[0])) : [];
// 왼쪽 위 칸: 지금 할 일(이야기). 이야기를 끝낸 뒤에는 탐험 목표
const stNow = () => { const s = S.story; if (!s || s.done) return null; const C = FSTORY.CH[s.c]; if (!C) return null; for (const [id, v, d] of s.L) if (d === 1) { const q = C.S.find(q => q[0] === id); if (q) return { q, v, C, s }; } return null; };
function goalChip() { const el = $('goalc'); if (!el) return; let h = ''; const n = stNow(), g = !n && S.story && S.story.done && jnow()[0]; if (n) { const w = n.q[0] === 'wave' && n.s.w ? n.s.w : null, m = w ? 0 : n.q[4]; h = `<span>${esc(n.q[1])}</span><span class="gn">${w ? `${w[0] + 1}/3 · 남은 ${Math.max(0, w[1])}` : m > 1 ? `${n.v}/${m}` : ''}</span><small>${esc(n.q[2])}</small><div class="gb"><i style="width:${n.s.L.filter(q => q[2] === 2).length / n.s.L.length * 100}%"></i></div>`; } else if (g) { const v = Math.min(g[4], S.jn.v[g[3]] || 0); h = `<span>${esc(g[1])}</span><span class="gn">${v}/${g[4]}</span><small>${esc(g[2])}</small><div class="gb"><i style="width:${v / g[4] * 100}%"></i></div>`; } if (!h) { el.className = ''; el._h = ''; return; } if (el._h !== h) { el._h = h; el.innerHTML = h; } el.classList.add('on'); }
{ const el = $('goalc'); if (el) el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); jTab = S.story && S.story.done ? '목표' : '이야기'; open('jour'); }); }
H.onSt = () => { goalChip(); if (pnK === 'jour') safeRender(); };
H.onJn = () => { goalChip(); if (pnK === 'jour') safeRender(); };
H.onGoal = m => { const L = m.L.map(k => D.GOALS.find(g => g[0] === k)).filter(Boolean); if (!L.length) return; const el = $('find'); el.innerHTML = `<small>목표 달성!${m.coin ? ` · 코인 +${m.coin}` : ''}</small><b>${esc(L.length > 1 ? `${L[0][1]} 외 ${L.length - 1}개` : L[0][1])}</b>`; el.className = 'on'; clearTimeout(findT); findT = setTimeout(() => { el.className = ''; }, 3600); H.snd && H.snd('find'); const c = $('goalc'); if (c) { c.classList.add('ok'); setTimeout(() => c.classList.remove('ok'), 2500); } };
H.onDex = m => H.toast(`도감에 적었어요: ${m.k === 'a' ? D.ANI[m.id].n : nm(m.id)}`, '#ffe9a8');
function rJour() {
  const J = S.jn || { d: [], a: [], f: [], v: {} }, T3 = ['이야기', '목표', '도감', '세트']; let h = `<div class="tabs">${T3.map(k => `<div class="tab ${jTab === k ? 'on' : ''}" data-jt="${k}">${k}${k === '목표' ? ` <small style="opacity:.75">${J.d.filter(k => D.GOALS.some(g => g[0] === k)).length}/${D.GOALS.length}</small>` : ''}</div>`).join('')}</div>`;
  if (jTab === '이야기') { const s = S.story; if (!s) h += '<div class="det">이야기를 불러오는 중…</div>'; else { if (s.done) h += `<div class="det"><b>구조됐어요!</b><div style="font-size:12.5px;color:var(--tx2);margin:4px 0 8px">지금은 자유롭게 지내는 중이에요. 준비되면 더 멀고 위험한 다음 시즌을 시작할 수 있어요. (무전기·착륙장·봉화는 사라지고, 집과 물건은 그대로예요)</div><button class="btn pri" id="seab">시즌 ${s.s + 1} 시작하기</button></div>`; FSTORY.CH.forEach((c, i) => { const past = s.done || i < s.c, now = !s.done && i === s.c; h += `<div class="chp ${now ? 'on' : past ? 'dn' : 'lk'}"><div class="cht"><b>${i + 1}장 · ${past || now ? esc(c.n) : '???'}</b><small>${past ? '✔ 지나옴' : now ? esc(c.sub) : ''}</small></div>${now ? c.S.map(q => { const L = s.L.find(x => x[0] === q[0]) || [0, 0, 0], d = L[2]; return `<div class="stq ${d === 2 ? 'dn' : d ? '' : 'lk'}"><i>${d === 2 ? '✔' : ''}</i><div><b>${d ? esc(q[1]) : '앞의 일을 먼저 끝내세요'}</b>${d === 1 ? `<small>${esc(q[2])}</small>` : ''}</div>${d === 1 && q[4] > 1 ? `<em>${L[1]}/${q[4]}</em>` : ''}${d === 1 ? `<span>${q[5].map(([k, n]) => ic('i_' + k, 20) + n).join(' ')}</span>` : ''}</div>`; }).join('') : ''}</div>`; }); } }
  else if (jTab === '목표') { const row = (g, dn) => { const v = dn ? g[4] : Math.min(g[4], J.v[g[3]] || 0); return `<div class="goal ${dn ? 'dn' : ''}"><div class="gi"><b>${esc(g[1])}</b><small>${dn ? '이뤘어요' : esc(g[2])}</small>${dn ? '' : `<div class="gb"><i style="width:${v / g[4] * 100}%"></i></div>`}</div><div class="gr">${dn ? '✔' : `<span style="color:var(--tx)">${v} / ${g[4]}</span><span>${g[5].map(([k, q]) => ic('i_' + k, 20) + q).join(' ')}</span><span>코인 ${g[6]}</span>`}</div></div>`; }; const L = jnow(); h += L.slice(0, 6).map(g => row(g)).join('') || `<div class="det">모든 목표를 이뤘어요! 이제 이 숲은 당신의 숲이에요.</div>`; if (L.length > 6) h += `<div class="det" style="color:var(--tx2);font-size:12px;margin:4px 0 10px">이루면 다음 목표가 나와요 (${L.length - 6}개 더)</div>`; h += D.GOALS.filter(g => J.d.includes(g[0])).reverse().map(g => row(g, 1)).join(''); }
  else if (jTab === '도감') { const cell = (n, on, im) => `<div class="${on ? '' : 'no'}">${on ? im : '<b style="font-size:20px">?</b>'}<span>${on ? esc(n) : '???'}</span></div>`, sec = (t, a, b, x) => `<b style="font-size:13px">${t} <span style="color:var(--gold)">${a}/${b}</span></b><div class="dex">${x}</div>`, ak = Object.keys(D.ANI), fk = FISHK(), lk = new Set([...(S.lm || [])].filter(k => k[0] === 'L').map(k => (FW.lmById(k) || {}).k)), bk = new Set([...(S.lm || [])].filter(k => k[0] === 'B').map(k => k.slice(1))), lks = Object.keys(FW.LMN);
    { const dk = D.DRAGON; h += sec('용왕의 보물 · 낚시로만', dk.filter(k => J.f.includes(k)).length, dk.length, dk.map(k => cell(nm(k), J.f.includes(k), ic('i_' + k, 38))).join('')) + `<div style="font-size:12px;color:var(--tx2);margin:-4px 0 10px">안 나와도 ${Math.max(1, D.DRPITY - (S.fl || 0))}번 더 낚으면 꼭 하나 나와요</div>`; }
    h += sec('동물', J.a.length, ak.length, ak.map(k => cell(D.ANI[k].n, J.a.includes(k), `<canvas data-an="${k}" width="76" height="76"></canvas>`)).join('')) + sec('물고기', fk.filter(k => J.f.includes(k)).length, fk.length, fk.map(k => cell(nm(k), J.f.includes(k), ic('i_' + k, 38))).join('')) + sec('명소', lks.filter(k => lk.has(k)).length, lks.length, lks.map(k => cell(FW.LMN[k], lk.has(k), '')).join('')) + sec('숲', FW.BIO.filter(k => bk.has(k)).length, FW.BIO.length, FW.BIO.map(k => cell(FW.BIOKR[k], bk.has(k), '')).join('')); }
  else { const cur = D.setOf(S.eq); h += D.SETS.map(s => `<div class="goal" style="${cur === s ? 'border-color:var(--gold)' : ''}"><div class="gi"><b>${s.n}</b>${cur === s ? ' <span style="color:var(--gold);font-size:11px">입고 있어요</span>' : ''}<small>${s.d}</small></div><div class="gr"><span>${['hat', 'top', 'pants'].map(k => { const on = s[k].includes(S.eq[k]), has = s[k].find(i => S.inv.some(x => x[0] === i)); return `<span style="opacity:${on ? 1 : has ? .75 : .3}">${ic('i_' + (on ? S.eq[k] : has || s[k][0]), 30)}</span>`; }).join('')}</span></div></div>`).join('') + `<div class="det" style="color:var(--tx2);font-size:12px">모자·상의·하의를 짝맞춰 입으면 힘이 생겨요. 흐린 그림은 아직 없는 옷이에요</div>`; }
  body(`탐험 일지`, h); const B = $('pnb'); { const b = $('seab'); if (b) b.onclick = () => { NET.send({ t: 'season' }); H.close(); }; } B.querySelectorAll('[data-jt]').forEach(e => e.onclick = () => { jTab = e.dataset.jt; B.scrollTop = 0; render(); }); const cs = [...B.querySelectorAll('[data-an]')]; const nx = () => { const c = cs.shift(); if (!c || !c.isConnected) return; const im = AN[c.dataset.an]; if (im) c.getContext('2d').drawImage(im, 0, 0); else { try { if (!FR.portrait(c, { sp: c.dataset.an, st: 3, yaw: .6 })) { setTimeout(nx, 400); cs.push(c); return; } const q = document.createElement('canvas'); q.width = q.height = 76; q.getContext('2d').drawImage(c, 0, 0); AN[c.dataset.an] = q; } catch (x) { } } setTimeout(nx, 16); }; nx();
}
const AN = {};
function rBag() {
  const EQS = [['phone', '핸드폰'], ['wpn', '무기'], ['hat', '모자'], ['top', '상의'], ['pants', '하의'], ['shoes', '신발'], ['bag', '가방'], ['acc', '장신구'], ['rod', '낚싯대']];
  let h = `<div class="eqw"><canvas id="eqpv" width="208" height="276"></canvas><div class="eqr">${EQS.map(([k, l]) => `<div class="eqs ${k === 'phone' || S.eq[k] ? 'f' : ''} ${bagSel === 'eq:' + k ? 'on' : ''}" data-eq="${k}">${k === 'phone' ? ic('i_phone', 34) : S.eq[k] ? ic('i_' + S.eq[k], 34) : ''}${S.eq[k] && encLv(S.eq[k]) && D.encOk(S.eq[k]) ? `<span class="enb">+${encLv(S.eq[k])}</span>` : ''}<small>${l}</small></div>`).join('')}</div></div>`; { const st = D.setOf(S.eq); if (st) h += `<div class="setl">✨ <b>${st.n}</b> 세트 · ${st.d}</div>`; }
  const bf = Object.entries(S.bf || {}).filter(([k]) => H.bfNow(k)).map(([k]) => D.BF[k] ? D.BF[k].ic + D.BF[k].n : '').join(' ');
  h += `<div style="display:flex;justify-content:space-between;align-items:center;color:var(--tx2);font-size:12px;margin:-4px 0 6px;gap:6px"><span>⚔ 공격 <b style="color:#fff3c4">${S.atk || 5}</b> · 🛡 방어 <b style="color:#fff3c4">${S.def || 0}</b>${bf ? ` · <span style="color:#e2b8ff">${bf}</span>` : ''}</span><span style="display:flex;align-items:center;gap:6px;white-space:nowrap">${S.inv.length}/${S.sl}칸<button class="btn sm" id="bsort" style="height:28px;padding:0 10px">🧹 정리</button></span></div>`;
  const tc = k => S.inv.filter(s => D.I[s[0]] && TABS[k](D.I[s[0]])).length;
  h += `<div class="tabs">${Object.keys(TABS).map(k => `<div class="tab ${bagTab === k ? 'on' : ''}" data-tab="${k}">${k}${k === '전체' ? '' : ` <small style="opacity:.75">${tc(k)}</small>`}</div>`).join('')}</div><div class="grid">`;
  const list = S.inv.map((s, i) => [s, i]).filter(([s]) => D.I[s[0]] && TABS[bagTab](D.I[s[0]]));
  for (const [s, i] of list) { const it = s[0], lv = D.encOk(it) ? encLv(it) : 0; h += `<div class="sl nm ${foodCls(it)} ${bagSel === i ? 'on' : ''}" data-i="${i}">${ic('i_' + it, 34)}${s[1] > 1 ? `<b>${s[1]}</b>` : ''}${foodTag(it)}${lv ? `<span class="enb">+${lv}</span>` : ''}${better(it) ? '<span class="upa">▲</span>' : ''}<span class="nl">${esc(nm(it))}</span></div>`; }
  if (bagTab === '전체') for (let k = S.inv.length; k < S.sl; k++) h += `<div class="sl e"></div>`;
  h += '</div>';
  h += `<div class="det" style="color:var(--tx2);font-size:12px">물건을 누르면 할 수 있는 버튼(먹기·장착·강화·분해…)이 떠요 · <span class="fe">⚡기력</span> <span class="fh">❤체력</span> <span class="fb">보라 테두리 = 특수 효과 음식</span> · <span style="color:#8aff6a">▲</span> 지금 것보다 좋은 장비</div>`;
  body(`${ic('u_bag', 26)} 가방`, h); eqPv();
  const B = $('pnb');
  B.querySelectorAll('[data-tab]').forEach(e => e.onclick = () => { bagTab = e.dataset.tab; bagSel = null; closePop(); render(); });
  $('bsort').onclick = () => { closePop(); bagSel = null; NET.send({ t: 'sort' }); H.toast('가방을 정리했어요 (같은 것 합치고 종류별로)', '#cfe'); };
  B.querySelectorAll('[data-i]').forEach(e => e.onclick = () => { const i = +e.dataset.i; if (!S.inv[i]) return; bagSel = i; B.querySelectorAll('.sl.on,.eqs.on').forEach(x => x.classList.remove('on')); e.classList.add('on'); itemPop(e, S.inv[i][0], null, S.inv[i][1]); });
  B.querySelectorAll('[data-eq]').forEach(e => e.onclick = () => { const k = e.dataset.eq; if (!S.eq[k]) return; bagSel = 'eq:' + k; B.querySelectorAll('.sl.on,.eqs.on').forEach(x => x.classList.remove('on')); e.classList.add('on'); itemPop(e, S.eq[k], k, 1); });
  if (bagSel != null && !$('ipop')) { const el = typeof bagSel === 'number' ? B.querySelector(`[data-i="${bagSel}"]`) : B.querySelector(`[data-eq="${bagSel.slice(3)}"]`); if (el) el.classList.add('on'); }
}
// 동물 누르면 뜨는 버튼
function animalPop(sx, sy, a) {
  closePop(); const A = D.ANI[a.sp], far = Math.hypot(a.rx - S.x, a.ry - S.y) > 185;
  const pf = S.inv.filter(x => D.I[x[0]].k === 'pfood');
  const p = document.createElement('div'); p.id = 'ipop';
  p.style.cssText = 'position:fixed;z-index:30;width:270px;padding:10px;border-radius:12px;background:var(--pop);border:1px solid var(--line2);box-shadow:0 10px 30px rgba(0,0,0,.65)';
  p.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${ic(a.sp + '_d', 40)}<div><div style="font-weight:900;font-size:15px;color:#ffd6f0">${A.n}</div><div style="font-size:11px;color:var(--tx2)">${A.carn ? '사나운 동물 · 공격하면 반격해요' : '순한 동물'} · 먹이를 주면 50% 확률로 펫${S.pet ? ` (지금 펫 ${esc(S.pet.n)}은 떠나요)` : ''}</div></div></div>
    ${far ? `<div style="font-size:11px;color:#ffb4a8;margin-bottom:6px">💡 조금 더 가까이 가야 먹이를 줄 수 있어요</div>` : ''}
    <div style="display:flex;flex-direction:column;gap:5px">${pf.length ? pf.map(x => `<button class="btn pri" data-af="${x[0]}" style="width:100%;height:40px;justify-content:flex-start">${ic('i_' + x[0], 26)} ${esc(nm(x[0]))} 주기 <small style="margin-left:auto;opacity:.8">${x[1]}개</small></button>`).join('') : `<div style="font-size:12px;color:var(--tx2)">펫 먹이가 없어요. 작업대 [펫 먹이] 탭에서 만들어요.</div><button class="btn" data-ago="craft" style="width:100%;height:38px">🔨 펫 먹이 만들러 가기</button>`}
    <button class="btn red" data-ago="atk" style="width:100%;height:38px">⚔ 사냥하기</button></div>`;
  document.body.appendChild(p);
  const pw = p.offsetWidth, ph = p.offsetHeight; p.style.left = Math.max(8, Math.min(VP.w - pw - 8, sx - pw / 2)) + 'px'; p.style.top = Math.max(8, Math.min(VP.h - ph - 8, sy - ph - 20)) + 'px';
  const tap = (b, fn) => { let d = false; const go = e => { e.preventDefault(); e.stopPropagation(); if (d) return; d = true; closePop(); fn(); }; b.addEventListener('touchend', go, { passive: false }); b.addEventListener('click', go); };
  p.querySelectorAll('[data-af]').forEach(b => tap(b, () => { const cur = S.A.get(a.i); if (!cur) return H.toast('동물이 사라졌어요', '#ffb4b4'); if (Math.hypot(cur.rx - S.x, cur.ry - S.y) > 190) return H.toast('동물 가까이 가서 주세요', '#ffb4b4'); NET.send({ t: 'feed', aid: a.i, it: b.dataset.af }); }));
  p.querySelectorAll('[data-ago]').forEach(b => tap(b, () => { if (b.dataset.ago === 'craft') { craftTab = '펫 먹이'; open('craft'); } else { const cur = S.A.get(a.i) || a; S.yaw = Math.atan2(-(cur.rx - S.x), -(cur.ry - S.y)); H.attack(); } }));
  setTimeout(() => { const off = e => { if (!p.isConnected) return removeEventListener('pointerdown', off, true); if (!p.contains(e.target)) { closePop(); removeEventListener('pointerdown', off, true); } }; addEventListener('pointerdown', off, true); }, 0);
}
// 아이템 누르면 그 옆에 뜨는 행동 버튼 (아이템 종류에 따라 다름)
function closePop() { const p = $('ipop'); if (p) p.remove(); }
function itemPop(anchor, it, eqk, q) {
  closePop(); const d = D.I[it]; if (!d) return; const bt = [];
  if (eqk) { bt.push(['uneq', '벗기', '']); if (D.encOk(it)) bt.push(['ench', `⚒ 강화하기 (지금 +${encLv(it)})`, '']); }
  else {
    if ((d.e != null || d.h != null) && d.k !== 'pfood') bt.push(['use', `먹기 (${[d.e ? '⚡' + d.e : '', d.h ? '❤' + d.h : '', d.bf ? D.BF[d.bf[0]].ic + D.BF[d.bf[0]].n : ''].filter(Boolean).join(' ')})`, 'pri']);
    if (isFood(it)) bt.push(['qs', '퀵슬롯 등록', '']);
    if (d.open) bt.push(['use', '열기', 'pri']);
    if (D.EQK.includes(d.k)) bt.push(['equip', better(it) ? '장착하기 ▲ 더 좋아요' : '장착하기', 'pri']);
    if (D.encOk(it)) bt.push(['ench', `⚒ 강화하기 (지금 +${encLv(it)})`, '']);
    if (D.disOk(it)) bt.push(['dis', '🔧 분해하기 (강화석 얻기)', '']);
    if (d.k === 'pfood') { if (S.pet) bt.push(['petfeed', '펫에게 주기', 'pri']); bt.push(['', '동물 곁에서 [먹이 주기]로 길들여요', 'x']); }
    if (d.k === 'camp' || d.k === 'house') bt.push(S.inT ? ['', '밖에서 지을 수 있어요', 'x'] : ['build', '짓기', 'pri']);
    if (d.k === 'furn') bt.push(S.inT ? ['furn', '텐트에 놓기', 'pri'] : ['', '텐트 안에서 놓을 수 있어요', 'x']);
    if (it === 'worm') bt.push(['', '낚싯대를 차고 물가에서 [낚시]', 'x']);
    if (it === 'seed') bt.push(['', '텃밭 곁에서 [씨앗 심기]', 'x']);
    if (D.EQK.includes(d.k) && D.R.some(r => r.inp[it])) bt.push(['craftgo', '✦ 이 장비로 조합하기', '']); if (d.k === 'mat' || d.k === 'veg' || d.k === 'fish' || d.k === 'raw' || d.k === 'forage') bt.push(['craftgo', '이걸로 만들 수 있는 것', '']);
    bt.push(['drop', '버리기 1', 'red']); if (q > 1) bt.push(['dropall', `모두 버리기 (${q})`, 'red']);
  }
  const p = document.createElement('div'); p.id = 'ipop';
  p.style.cssText = 'position:fixed;z-index:30;width:290px;padding:10px;border-radius:12px;background:var(--pop);border:1px solid var(--line2);box-shadow:0 10px 30px rgba(0,0,0,.65)';
  p.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${ic('i_' + it, 40)}<div><div style="font-weight:900;font-size:15px;color:#fff3c4">${esc(d.n)}</div><div style="font-size:11px;color:var(--tx2);line-height:1.4">${descOf(it)}</div></div></div>
    <div style="display:flex;flex-direction:column;gap:5px">${bt.map(([a, l, c]) => c === 'x' ? `<div style="font-size:11px;color:var(--tx2);padding:2px 4px">💡 ${l}</div>` : `<button class="btn ${c}" data-pa="${a}" style="width:100%;height:38px">${l}</button>`).join('')}</div>`;
  document.body.appendChild(p);
  const r = VP.rect(anchor), pw = p.offsetWidth, ph = p.offsetHeight;
  let x = r.left + r.width / 2 - pw / 2, y = r.bottom + 6; if (y + ph > VP.h - 8) y = r.top - ph - 6; if (y < 8) y = 8;
  x = Math.max(8, Math.min(VP.w - pw - 8, x)); p.style.left = x + 'px'; p.style.top = y + 'px';
  const act = a => { closePop();
    if (a === 'uneq') { NET.send({ t: 'unequip', s: eqk }); bagSel = null; }
    else if (a === 'use') NET.send({ t: 'use', it });
    else if (a === 'equip') { NET.send({ t: 'equip', it }); bagSel = null; H.toast(`${d.n} 장착!`, '#cfe'); }
    else if (a === 'petfeed') NET.send({ t: 'feed', aid: 'pet', it });
    else if (a === 'build' || a === 'furn') { H.startPlace(it); return; }
    else if (a === 'drop') NET.send({ t: 'drop', it, q: 1 });
    else if (a === 'dropall') { NET.send({ t: 'drop', it, q }); bagSel = null; }
    else if (a === 'qs') { const p2 = document.createElement('div'); p2.id = 'ipop'; p2.style.cssText = 'position:fixed;z-index:31;left:50%;top:40%;transform:translate(-50%,-50%);padding:12px;border-radius:12px;background:var(--pop);border:1px solid var(--line2);box-shadow:0 10px 30px rgba(0,0,0,.65)';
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
  const far = Math.hypot(e[2] - S.x, e[3] - S.y) > 260;
  const V = S.V || { coin: 0 }; let h = `<div class="note" style="display:flex;align-items:center;gap:8px"><b style="font-size:16px;color:#ffe08a">● ${V.coin} 코인</b><span style="font-size:12px">영상을 올려 하트를 받으면 코인이 쌓여요</span></div><div class="shp">${(e[5] || []).map(o => `<div class="shi ${V.coin >= o[2] && !far ? '' : 'no'}" data-buy="${o[0]}">${ic('i_' + o[0], 44)}<b>${esc(nm(o[0]))}${o[1] > 1 ? ' ×' + o[1] : ''}</b><em>● ${o[2]}</em></div>`).join('')}</div><div style="font-weight:800;margin:10px 0 4px">물건끼리 바꾸기</div><div class="note">물건끼리도 바꿔 줘요 (한 가지당 2번까지). 6분 뒤에 떠나요.${far ? ' <b class="risk">상인 가까이 가야 바꿀 수 있어요</b>' : ''}</div>`;
  e[4].forEach((o, i) => { const ok = o[0].every(([it, q]) => cnt(it) >= q);
    h += `<div class="enr"><div style="display:flex;flex-wrap:wrap;gap:3px;flex:1">${o[0].map(([it, q]) => `<span class="chip ${cnt(it) >= q ? 'ok' : 'no'}">${ic('i_' + it, 20)}${esc(nm(it))} ${cnt(it)}/${q}</span>`).join('')}</div><span style="font-size:20px">→</span>${ic('i_' + o[1][0], 40)}<div style="font-weight:800;font-size:12px;width:70px">${esc(nm(o[1][0]))}${o[1][1] > 1 ? ' ×' + o[1][1] : ''}</div><button class="btn pri sm" data-to="${i}" style="${ok && !far ? '' : 'opacity:.4'}">바꾸기</button></div>`; });
  body('🧳 떠돌이 상인', h);
  $('pnb').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const o = (e[5] || []).find(o => o[0] === b.dataset.buy); if (V.coin < o[2]) return H.toast(`코인이 ${o[2] - V.coin}개 더 필요해요`, '#ffb4b4'); NET.send({ t: 'buy', id: traderId, it: o[0] }); });
  $('pnb').querySelectorAll('[data-to]').forEach(b => b.onclick = () => NET.send({ t: 'npc', id: traderId, i: +b.dataset.to }));
}
function rCraft() {
  const camp = nearB('campfire', 200), bench = nearB('workbench', 230) || (S.inT && S.tent && S.tent.furn.some(f => D.I[f[0]].cook));
  let h = bench ? '' : `<div class="note">🔨 ${camp ? '모닥불 곁이라 요리는 바로 할 수 있어요. 나머지는 작업대 곁에서 만들어요.' : '작업대 곁에서 만들 수 있어요. [작업대 없이] 표시가 있는 것은 어디서나 돼요.'}</div>`;
  h += `<div class="tabs">${['⚒ 강화', '🔧 분해', '만들 수 있는 것'].concat(D.RCATS).map(k => `<div class="tab ${craftTab === k ? 'on' : ''}" data-tab="${k}" ${k[0] === '⚒' || k[0] === '🔧' ? 'style="border-color:#c9a227"' : ''}>${k}</div>`).join('')}</div>`;
  if (craftTab === '⚒ 강화' || craftTab === '🔧 분해') return rEnchDis(h, bench);
  let list = craftFilter ? D.R.filter(r => r.inp[craftFilter]) : D.R.filter(r => craftTab === '만들 수 있는 것' ? canMake(r) : r.cat === craftTab);
  if (craftFilter) h += `<div class="note" style="display:flex;align-items:center;gap:6px">${ic('i_' + craftFilter, 22)} ${esc(nm(craftFilter))}(으)로 만드는 것 <button class="btn sm" id="cfx" style="margin-left:auto">✕ 전체 보기</button></div>`;
  list = list.slice().sort((a, b) => (canMake(b) - canMake(a)));
  if (!list.length) h += `<div style="color:var(--tx2);padding:10px">${craftTab === '만들 수 있는 것' ? '지금 재료로 만들 수 있는 것이 없어요. 나무·바위·짐 더미를 뒤져 보세요!' : ''}</div>`;
  for (const r of list) {
    const ok = canMake(r), kiln = r.kiln && nearB('furnace', 230), need = r.kiln ? !kiln : r.fire && !camp && !S.inT ? true : !r.free && !bench && !(r.cat === '요리' && (S.inT || camp));
    const chips = Object.entries(r.inp).map(([it, q]) => `<span class="chip ${cntE(it) >= q ? 'ok' : 'no'}">${ic('i_' + it, 18)}${esc(nm(it))} ${cntE(it)}/${q}</span>`).join('');
    h += `<div class="rc ${ok ? '' : 'no'}">${ic('i_' + r.out, 44)}<div style="flex:1;min-width:0"><div class="rn">${esc(nm(r.out))}${r.q > 1 ? ' ×' + r.q : ''}${r.free ? ' <span style="color:#b9f08a;font-size:11px">작업대 없이</span>' : ''}${r.kiln ? ' <span style="color:#ffc07a;font-size:11px">화로 곁</span>' : ''}${r.fire ? ' <span style="color:#ffc07a;font-size:11px">모닥불 곁</span>' : ''}${Object.keys(r.inp).some(k => D.EQK.includes((D.I[k] || {}).k)) ? ' <span style="color:#e2b8ff;font-size:11px">✦ 장비 조합</span>' : ''}</div><div style="font-size:11px;color:var(--tx2)">${descOf(r.out)}${r.note ? ' · ' + r.note : ''}</div><div class="ri">${chips}</div></div>
      <div style="display:flex;flex-direction:column;gap:4px"><button class="btn pri sm" data-r="${r.id}" data-q="1" style="${ok && !need ? '' : 'opacity:.4'}">만들기</button>${ok && !need && D.I[r.out].st > 1 ? `<button class="btn sm" data-r="${r.id}" data-q="5">×5</button>` : ''}</div></div>`;
  }
  body(`${ic('u_craft', 26)} 제작 <span style="font-size:12px;color:var(--tx2)">(${D.R.length}가지 레시피)</span>`, h);
  const B = $('pnb');
  B.querySelectorAll('[data-tab]').forEach(e => e.onclick = () => { craftTab = e.dataset.tab; craftFilter = null; render(); $('pnb').scrollTop = 0; });
  if ($('cfx')) $('cfx').onclick = () => { craftFilter = null; render(); };
  B.querySelectorAll('[data-r]').forEach(e => e.onclick = () => {
    const r = D.R[+e.dataset.r];
    if (!canMake(r)) { const miss = Object.entries(r.inp).filter(([it, q]) => cntE(it) < q).map(([it, q]) => `${nm(it)} ${q - cntE(it)}개`).join(', '); H.toast(`재료가 부족해요: ${miss} 더 필요해요${(() => { const k = Object.keys(r.inp).find(it => cntE(it) < r.inp[it] && D.FROM[it]); return k ? ` — ${nm(k)}: ${D.FROM[k]}` : ''; })()}`, '#ffb4b4'); return; }
    if (r.fire && !camp && !S.inT) { H.toast('모닥불 곁에서 만들 수 있어요', '#ffb4b4'); return; }
    if (!r.free && !bench && !(r.cat === '요리' && (S.inT || camp))) { H.toast('작업대 곁에서 만들 수 있어요. 먼저 [캠프] 탭에서 작업대를 만들어 놓으세요', '#ffb4b4'); return; }
    if (craftBusy && performance.now() - craftBusy < 2500) { H.toast('만드는 중이에요…', '#ffe08a'); return; } // 두 번 눌려 두 개 만들어지지 않게
    craftBusy = performance.now(); e.textContent = '만드는 중…'; e.style.opacity = .6;
    craftWant = r.out; NET.send({ t: 'craft', r: r.id, out: r.out, inp: JSON.stringify(r.inp), q: +e.dataset.q }); });
}
function petPreview(sp, st) { setTimeout(() => { const c = $('petc'); if (c) FR.portrait(c, { sp, st, yaw: .6 }); }, 0); }
function rPet() {
  const p = S.pet;
  if (!p) { body(`${ic('u_paw', 26)} 펫`, `<div class="det"><div class="nm">아직 펫이 없어요</div><div class="ds">작업대에서 <b>펫 먹이</b>를 만들어 동물 가까이 가서 [먹이 주기]를 누르면 50% 확률로 친구가 돼요.<br>펫은 한 마리만 키울 수 있고, 새 펫을 들이면 지금 펫은 숲으로 떠나요.<br>펫은 주인을 따라다니며 좀비·사나운 동물과 같이 싸우고, 펫 먹이를 먹으면 아기 → 어린이 → 청년 → 어른으로 자라며 강해져요.</div></div><div class="grid" style="margin-top:8px">${Object.keys(D.ANI).map(k => `<div class="sl" style="flex-direction:column">${ic(k + '_d', 40)}<small style="font-size:10px">${D.ANI[k].n}</small></div>`).join('')}</div>`); return; }
  const stg = D.PET_ST, nx = stg[p.st + 1];
  const pf = S.inv.filter(s => D.I[s[0]].k === 'pfood');
  let h = `<div style="display:flex;gap:12px;align-items:center"><canvas id="petc" width="300" height="260" style="width:120px;height:104px;background:radial-gradient(ellipse at 50% 30%,rgba(210,220,170,.2),rgba(0,0,0,.16));border-radius:16px"></canvas><div style="flex:1"><div class="nm" style="font-size:18px;font-weight:900">${esc(p.n)} <span style="font-size:12px;color:var(--tx2)">${D.ANI[p.sp].n} · ${stg[p.st].n}</span></div>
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
const BC = [[96, 132, 62], [58, 94, 52], [150, 172, 84], [140, 160, 92], [186, 112, 54], [92, 104, 66], [226, 232, 240], [142, 136, 124], [104, 92, 88], [128, 164, 78]], mapCache = new Map(), MR = 24;
function chunkImg(cx, cy) { const k = cx * 1000 + cy; let c = mapCache.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = MR; const x = c.getContext('2d'), im = x.createImageData(MR, MR), st = W.CW / MR; for (let j = 0; j < MR; j++) for (let i = 0; i < MR; i++) { const X = (cx * W.CW) + (i + .5) * st, Y = (cy * W.CH) + (j + .5) * st, h = W.height(X, Y); let q; if (h < -.1) { const d = Math.min(1, -h / 4); q = [86 - 40 * d, 148 - 46 * d, 186 - 30 * d]; } else { const b = W.biomeI(X, Y, h), s = (W.height(X + 2, Y + 2) - W.height(X - 2, Y - 2)) / 5.6, sh = Math.max(.55, Math.min(1.35, 1 - s * .62)); q = BC[b].map(v => v * sh); if (b !== 6) { const cv = W.cover(X, Y, b); q = q.map(v => v * (1 - .16 * W.ss(.3, .6, cv))); } const tr = W.trail(X, Y); if (tr > 0) q = q.map((v, n) => v + ([190, 162, 114][n] - v) * Math.min(1, tr * 1.25)); } const e = (j * MR + i) * 4; im.data[e] = q[0]; im.data[e + 1] = q[1]; im.data[e + 2] = q[2]; im.data[e + 3] = 255; } x.putImageData(im, 0, 0); mapCache.set(k, c); return c; }
let mapO = null, mapT = 0, mapSeed = 0; const MBZ = []; // 지도 끌기
function rMap() {
  const rc = Math.max(0, Math.ceil(((S.rcT || 0) - performance.now()) / 1000)), nL = [...S.lm].filter(k => k[0] === 'L').length;
  if (!$('mapc') || pnK !== 'map') { body('🗺 지도', `<div style="display:flex;gap:6px;margin-bottom:6px;align-items:center;flex-wrap:wrap"><button class="btn sm" id="mz1">－</button><button class="btn sm" id="mz2">＋</button><button class="btn sm" id="mz3">◎ 나</button><button class="btn sm" id="mhome">🏠 집으로</button><span id="mfr" style="display:flex;gap:4px;flex-wrap:wrap"></span></div><canvas id="mapc" style="width:100%;border-radius:8px;background:#1b241a;touch-action:none"></canvas><div style="font-size:11px;color:var(--tx2);margin-top:5px" id="mapi"></div>`); mapO = null; $('mz1').onclick = () => { mapZ = Math.max(.12, mapZ / 1.6); drawMap(); }; $('mz2').onclick = () => { mapZ = Math.min(5, mapZ * 1.6); drawMap(); }; $('mz3').onclick = () => { mapO = null; drawMap(); }; $('mhome').onclick = () => { NET.send({ t: 'recall' }); close(); };
    const c = $('mapc'); let p0 = null, pd = 0; c.onpointerdown = e => { MBZ.push(e.pointerId); try { c.setPointerCapture(e.pointerId); } catch (_) { } if (MBZ.length === 1) p0 = [e.clientX, e.clientY, mapO ? mapO[0] : S.x, mapO ? mapO[1] : S.y]; else p0 = null; }; c.onpointermove = e => { if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; if (!mapO && Math.hypot(dx, dy) < 6) return; const s = 2.2 * mapZ; mapO = [p0[2] - dx / s * T, p0[3] - dy / s * T]; drawMap(); }; c.onpointerup = c.onpointercancel = e => { MBZ.length = 0; p0 = null; }; c.addEventListener('touchmove', e => { if (e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pd) { mapZ = Math.max(.12, Math.min(5, mapZ * d / pd)); drawMap(); } pd = d; e.preventDefault(); } }, { passive: false }); c.addEventListener('touchend', () => { pd = 0; }); }
  $('mhome').textContent = rc ? `🏠 ${rc}초` : '🏠 집으로'; const fr = (S.PL || []).filter(e => !e[4]).map(e => `<button class="btn sm" data-gf="${e[0]}">👣 ${esc(e[1])}에게</button>`).join(''); if ($('mfr').dataset.k !== fr) { $('mfr').dataset.k = fr; $('mfr').innerHTML = fr; $('mfr').querySelectorAll('[data-gf]').forEach(b => b.onclick = () => { NET.send({ t: 'gof', id: +b.dataset.gf }); close(); }); }
  $('mapi').innerHTML = `가 본 곳 ${(S.ex.size * W.CW * W.CH / 1e6).toFixed(2)}km² · 발견한 명소 <b style="color:#ffe08a">${nL}</b>곳 · 끌어서 움직이기 · ❔ 아직 안 가 본 명소(가까운 곳만)`; drawMap();
  clearTimeout(H._mapT); H._mapT = setTimeout(() => { if (pnK === 'map') rMap(); }, 1000);
}
function drawMap() {
  const c = $('mapc'); if (!c) return; const wpx = c.clientWidth || 340, hpx = Math.min(VP.h * .62, wpx * 1.25), dpr = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(wpx * dpr) || c.height !== Math.round(hpx * dpr)) { c.width = Math.round(wpx * dpr); c.height = Math.round(hpx * dpr); c.style.height = hpx + 'px'; }
  if (mapSeed !== W.seed) { mapSeed = W.seed; mapCache.clear(); } const x = c.getContext('2d'); x.fillStyle = '#1b241a'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = true; const sc = 2.2 * mapZ * dpr, mx = (mapO ? mapO[0] : S.x) / T, my = (mapO ? mapO[1] : S.y) / T, ox = c.width / 2 - mx * sc, oy = c.height / 2 - my * sc, cs = W.CW * sc; let made = 0, more = 0;
  for (let j = Math.floor(-oy / cs); j <= Math.floor((c.height - oy) / cs); j++) for (let i = Math.floor(-ox / cs); i <= Math.floor((c.width - ox) / cs); i++) { const k = i * 1000 + j; if (i < 0 || j < 0 || i >= W.WN || j >= W.WN || !S.ex.has(k)) continue; if (!mapCache.has(k)) { if (made > 60) { more = 1; continue; } made++; } x.drawImage(chunkImg(i, j), ox + i * cs, oy + j * cs, cs + .7, cs + .7); } if (more) setTimeout(() => pnK === 'map' && drawMap(), 30);
  // 아직 안 가 본 쪽은 안개처럼 부드럽게 사라짐
  for (let j = Math.floor(-oy / cs); j <= Math.floor((c.height - oy) / cs); j++) for (let i = Math.floor(-ox / cs); i <= Math.floor((c.width - ox) / cs); i++) { if (!S.ex.has(i * 1000 + j)) continue; const X = ox + i * cs, Y = oy + j * cs, f = cs * .62; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { if (S.ex.has((i + a) * 1000 + j + b)) continue; const gx = a > 0 ? X + cs : X, gy = b > 0 ? Y + cs : Y, g = x.createLinearGradient(gx, gy, gx - a * f, gy - b * f); g.addColorStop(0, 'rgba(27,36,26,1)'); g.addColorStop(.25, 'rgba(27,36,26,.82)'); g.addColorStop(1, 'rgba(27,36,26,0)'); x.fillStyle = g; x.fillRect(X - 2, Y - 2, cs + 4, cs + 4); } for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (S.ex.has((i + a) * 1000 + j + b)) continue; const gx = a > 0 ? X + cs : X, gy = b > 0 ? Y + cs : Y, g = x.createRadialGradient(gx, gy, 0, gx, gy, f); g.addColorStop(0, 'rgba(27,36,26,1)'); g.addColorStop(.25, 'rgba(27,36,26,.82)'); g.addColorStop(1, 'rgba(27,36,26,0)'); x.fillStyle = g; x.fillRect(X - 2, Y - 2, cs + 4, cs + 4); } }
  const pt = (wx, wy) => [ox + wx / T * sc, oy + wy / T * sc], lab = (s, px, py, col, z) => { x.font = `800 ${(z || 11) * dpr}px "Pretendard Variable", Pretendard, sans-serif`; x.textAlign = px > c.width * .8 ? 'right' : px < c.width * .2 ? 'left' : 'center'; x.lineWidth = 3 * dpr; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); };
  const edge = (wx, wy, m) => { let [px, py] = pt(wx, wy); m *= dpr; const out = px < m || py < m || px > c.width - m || py > c.height - m; return [Math.max(m, Math.min(c.width - m, px)), Math.max(m, Math.min(c.height - m, py)), out]; }, dist = (wx, wy) => { const d = Math.hypot(wx - S.x, wy - S.y) / T; return d < 1000 ? Math.round(d) + 'm' : (d / 1000).toFixed(1) + 'km'; }, emo = (e, px, py, z) => { x.fillStyle = 'rgba(16,22,16,.72)'; x.beginPath(); x.arc(px, py, z * .72 * dpr, 0, 6.283); x.fill(); GLY.draw(x, GLY.P[e] ? e : GLY.of(e), px, py, z * dpr); };
  // 명소
  for (const k of S.lm) { if (k[0] !== 'L') continue; const L = W.lmById(k); if (!L) continue; const [px, py] = pt(L.x * T, L.y * T); if (px < -20 || py < -20 || px > c.width + 20 || py > c.height + 20) continue; emo(H.LMG[L.k], px, py, 16); if (mapZ > .8) lab(L.n, px, py + 18 * dpr, '#fff3c4', 9); }
  for (const L of W.landmarksNear(S.x, S.y, 11000)) if (!S.lm.has(L.id)) { const [px, py] = pt(L.x * T, L.y * T); if (px > 0 && py > 0 && px < c.width && py < c.height) emo('❔', px, py, 14); }
  // 시설 · 텐트 (우리 집과 작업대는 화면 밖이면 가장자리에)
  for (const tt of S.tents) { const tent = D.I[tt[2]].tent, home = tt[4] === S.home, far = Math.hypot(tt[0] - S.x, tt[1] - S.y); const [px, py, out] = edge(tt[0], tt[1], 14); if (out && !home && !(tt[2] === 'workbench' && far < 40000)) continue; const u = ficonURL(tent ? 'u_tent' : tt[2] === 'workbench' ? 'i_workbench' : tt[2]); const z = (tent ? 24 : tt[2] === 'workbench' ? 22 : 17) * dpr; if (u && u.complete) x.drawImage(u, px - z / 2, py - z / 2, z, z); if (home || tt[2] === 'workbench') lab((home ? '우리 집' : '작업대') + (out ? ' ' + dist(tt[0], tt[1]) : ''), px, py - z * .62, home ? '#fff3c4' : '#ffe9a8', 10); }
  { const k = [...Array(W.OCH).keys()].filter(k => !S.dep.has('O_' + k)); for (const i of k) { const [X, Y] = W.oldChest(i), [px, py] = pt(X * T, Y * T), u = ficonURL('i_case'), z = 19 * dpr; if (px > 0 && py > 0 && px < c.width && py < c.height && u && u.complete) x.drawImage(u, px - z / 2, py - z / 2, z, z); } }
  if (S.qst) { const [px, py, out] = edge(S.qst.x, S.qst.y, 14); emo('❌', px, py, 18); lab('보물' + (out ? ' ' + dist(S.qst.x, S.qst.y) : ''), px, py - 13 * dpr, '#ffb4a8', 10); }
  for (const e of S.EV || []) { const [px, py, out] = edge(e[2], e[3], 14); emo(e[1] === 'meteor' ? '⭐' : '🧳', px, py, 18); lab((e[1] === 'meteor' ? '별똥별' : '상인') + (out ? ' ' + dist(e[2], e[3]) : ''), px, py - 13 * dpr, e[1] === 'meteor' ? '#e6b8ff' : '#ffe08a', 10); }
  for (const e of S.SE || []) { if (e.i === 'qst' || (!e.q && !e.c)) continue; const [px, py, out] = edge(e.x, e.y, 14); if (out && !e.q) continue; emo(e.m === 'sup' ? 'box' : e.m === 'heli' ? 'heli' : e.q ? 'quest' : 'person', px, py, e.q ? 20 : 15); lab(e.n + (out ? ' ' + dist(e.x, e.y) : ''), px, py - 14 * dpr, e.q === 1 ? '#ffd86b' : '#f3e6c8', 11); }
  // 친구 위치 (멀리 있어도 모두)
  const ALL = new Map(); if (!S.inT) for (const q of S.P.values()) if (q.i !== S.id) ALL.set(q.i, [q.i, q.n, q.rx, q.ry, q.dead]); for (const e of (S.PL || [])) if (!ALL.has(e[0])) ALL.set(e[0], e); if (!ALL.size) lab('지금 접속한 다른 사람이 없어요', c.width / 2, 20 * dpr, '#cfe', 11);
  for (const [id, n, wx, wy, dead] of ALL.values()) { const [px, py, out] = edge(wx, wy, 14); x.fillStyle = dead ? '#999' : '#7ad0ff'; x.strokeStyle = '#000'; x.lineWidth = 2 * dpr; x.beginPath(); x.arc(px, py, 5.5 * dpr, 0, 6.283); x.fill(); x.stroke(); lab(`${n}${out ? ' ' + dist(wx, wy) : ''}`, px, py - 9 * dpr, '#d8f0ff', 11); }
  { const b = S.inT && S.tents.find(t => t[4] === S.inT), [px, py] = pt(b ? b[0] : S.x, b ? b[1] : S.y); x.save(); x.translate(px, py); x.rotate(-S.yaw); x.fillStyle = '#ffe04a'; x.strokeStyle = '#000'; x.lineWidth = 2 * dpr; x.beginPath(); x.moveTo(0, -10 * dpr); x.lineTo(7 * dpr, 8 * dpr); x.lineTo(0, 4 * dpr); x.lineTo(-7 * dpr, 8 * dpr); x.closePath(); x.fill(); x.stroke(); x.restore(); }
}
// ── 상단 지도: 늘 보임 · 내가 보는 쪽이 위 · 반투명 ──
tapB($('bView'), () => H.viewSet()); $('bView').innerHTML = GLY.svg('eye', '#f1ecdd', 22, 1.9);
let miT = 0; const MIR = 78; tapB($('mini'), () => { if (pnK === 'map') close(); else open('map'); });
function drawMini(t) { if (t - miT < 110) return; miT = t; const c = $('mini'), x = c.getContext('2d'), N = c.width, R = N / 2; if (mapSeed !== W.seed) { mapSeed = W.seed; mapCache.clear(); } const tb = S.inT && S.tents.find(q => q[4] === S.inT), X = tb ? tb[0] : S.x, Y = tb ? tb[1] : S.y, sc = R / MIR, mx = X / T, my = Y / T; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); x.save(); x.beginPath(); x.arc(R, R, R, 0, 6.2832); x.clip(); x.fillStyle = '#263022'; x.fillRect(0, 0, N, N); x.translate(R, R); x.rotate(S.yaw); const cs = W.CW * sc; let made = 0; const i0 = Math.floor(mx / W.CW), j0 = Math.floor(my / W.CH); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const I = i0 + i, J = j0 + j; if (I < 0 || J < 0 || I >= W.WN || J >= W.WN) continue; const k = I * 1000 + J; if (!mapCache.has(k)) { if (made > 2) continue; made++; } x.drawImage(chunkImg(I, J), (I * W.CW - mx) * sc, (J * W.CH - my) * sc, cs + .6, cs + .6); } x.restore();
  { const g = x.createRadialGradient(R, R, R * .5, R, R, R); g.addColorStop(0, 'rgba(10,16,10,0)'); g.addColorStop(1, 'rgba(10,16,10,.42)'); x.fillStyle = g; x.beginPath(); x.arc(R, R, R, 0, 6.2832); x.fill(); }
  const ca = Math.cos(S.yaw), sa = Math.sin(S.yaw), at = (wx, wy, m) => { const dx = (wx - X) / T * sc, dy = (wy - Y) / T * sc; let px = dx * ca - dy * sa, py = dx * sa + dy * ca; const l = Math.hypot(px, py), lim = R - (m || 20), out = l > lim; if (out) { px *= lim / l; py *= lim / l; } return [R + px, R + py, out, Math.hypot(wx - X, wy - Y) / T]; }, lab = (s, px, py, col, z) => { x.font = `800 ${z || 20}px "Pretendard Variable", Pretendard, sans-serif`; x.textAlign = 'center'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(10,14,10,.85)'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); }, dm = d => d < 1000 ? Math.round(d) + 'm' : (d / 1000).toFixed(1) + 'km', gl = (n, px, py, z, col) => { x.fillStyle = 'rgba(16,22,16,.74)'; x.beginPath(); x.arc(px, py, z * .7, 0, 6.2832); x.fill(); GLY.draw(x, n, px, py, z, col); }, im = (k, px, py, z) => { const u = ficonURL(k); if (u && u.complete) x.drawImage(u, px - z / 2, py - z / 2, z, z); }, TX = [];
  let LMn = null; for (const L of W.landmarksNear(X, Y, 9000)) { const kn = S.lm.has(L.id), [px, py, o, d] = at(L.x * T, L.y * T, 18); if (o && (kn || d > 190)) continue; if (kn) gl(H.LMG[L.k], px, py, 23); else { x.globalAlpha = .7; gl('q', px, py, 17); x.globalAlpha = 1; } if (!kn && o && (!LMn || d < LMn[1])) LMn = [[dm(d), px, py, '#e9deb4', 17], d]; } if (LMn) TX.push(LMn[0]);
  for (const q of S.tents) { const tn = D.I[q[2]].tent, home = q[4] === S.home, [px, py, o, d] = at(q[0], q[1], 22); if (o && !home) continue; im(tn ? 'u_tent' : 'i_' + q[2], px, py, home ? 36 : 28); if (home && o) TX.push(['집 ' + dm(d), px, py, '#f6ecc8', 18]); }
  if (!S.inT) { let near = null; for (let k = 0; k < W.OCH; k++) { if (S.dep.has('O_' + k)) continue; const [cx, cy] = W.oldChest(k), p = at(cx * T, cy * T, 20); if (p[3] > 260) continue; if (!p[2]) im('i_case', p[0], p[1], 19); if (!near || p[3] < near[3]) near = p; } if (near) { im('i_case', near[0], near[1], 27); if (near[3] > 22) TX.push([dm(near[3]), near[0], near[1], '#f0d9a4', 17]); }
    for (const e of S.A.values()) if (e.ag) { const [px, py, o] = at(e.rx, e.ry); if (o) continue; x.fillStyle = '#e8654a'; x.strokeStyle = '#1a0d08'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 6.5, 0, 6.2832); x.fill(); x.stroke(); } for (const e of S.Z.values()) { const [px, py, o] = at(e.rx, e.ry); if (o) continue; x.fillStyle = '#b184dd'; x.strokeStyle = '#120b18'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, e.z === 'zk' ? 10 : 6.5, 0, 6.2832); x.fill(); x.stroke(); } }
  if (S.qst) { const [px, py, o, d] = at(S.qst.x, S.qst.y, 22); gl('cross', px, py, 26); TX.push(['보물 ' + dm(d), px, py, '#f2b3a2', 18]); } for (const e of S.EV || []) { const [px, py, o, d] = at(e[2], e[3], 22); gl(e[1] === 'meteor' ? 'star' : 'trader', px, py, 26); if (o) TX.push([dm(d), px, py, '#ecdcae', 17]); }
  for (const e of S.SE || []) { if (!e.q) { if (e.c) { const [px, py, o] = at(e.x, e.y, 22); if (!o) gl('person', px, py, 22, '#cfe8c0'); } continue; } const [px, py, o, d] = at(e.x, e.y, 22); gl(e.m === 'sup' ? 'box' : e.m === 'heli' ? 'heli' : 'quest', px, py, 30); if (d > 22) TX.push([dm(d), px, py, e.q === 1 ? '#ffd86b' : '#f0b09a', 19]); }
  for (const e of S.PL || []) { const q = [...S.P.values()].find(v => v.i === e[0]), [px, py, o, d] = at(q && !S.inT ? q.rx : e[2], q && !S.inT ? q.ry : e[3], 22); x.fillStyle = e[4] ? '#999' : '#84c8ec'; x.strokeStyle = '#0c1a22'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 9, 0, 6.2832); x.fill(); x.stroke(); TX.push([e[1] + (o ? ' ' + dm(d) : ''), px, py, '#d6ecf8', 18]); }
  for (const [s, px, py, col, z] of TX) lab(s, Math.max(40, Math.min(N - 40, px)), py > R ? py - 19 : py + 32, col, z);
  { const [px, py] = [R + Math.sin(S.yaw) * (R - 15), R - Math.cos(S.yaw) * (R - 15)]; lab('북', px, py + 7, '#f0a28d', 20); }
  x.save(); x.translate(R, R); x.fillStyle = '#fbf6e4'; x.strokeStyle = 'rgba(10,14,10,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.stroke(); x.fill(); x.restore(); }
H.kit = { safeRender, $, ic, esc, tapB, body, nm, render: () => render(), get pn() { return pnK; } };
const FIU = {}; const ficonURL = k => { if (FIU[k]) return FIU[k]; const m = /src="([^"]+)"/.exec(ficon(k, 24)); if (!m) return null; const i = new Image(); i.src = m[1]; return FIU[k] = i; };
let findT = null; H.onFind = m => { const el = $('find'); el.innerHTML = m.k === 'hide' ? `<small>은신처가 좋아졌어요!</small><b>${esc(m.n)}</b>` : m.k === 'bio' ? `<small>새로운 숲</small><b>${esc(m.n)}</b>` : `<small>${'✨'} 새로운 곳 발견! (${m.c}번째)</small><b>${esc(m.n)}</b>`; el.className = 'on'; clearTimeout(findT); findT = setTimeout(() => { el.className = ''; }, 3600); H.snd && H.snd('find'); };
function rMenu() {
  const near = [...S.P.values()].filter(p => p.i !== S.id);
  body('☰ 메뉴', `<button class="btn pri" data-open="who" style="width:100%;margin-bottom:8px">친구와 물건 거래${near.length ? ` (근처 ${near.length}명)` : ''}</button><div class="kv"><span>버전</span><b style="font-size:11px">폰 ${window.FV || '-'} · 서버 ${S.srvV || '예전'}${window.FV && S.srvV && S.srvV >= window.FV ? ' ✔' : NET.mode === 'client' ? ' ⚠' : ''}</b></div><div class="kv"><span>방식</span><b>${NET.mode === 'solo' ? '혼자 하기' : NET.mode === 'host' ? '방장 · 코드 ' + S.code : '참가 · 코드 ' + S.code}</b></div>
    <div class="row" style="margin:6px 0"><button class="btn" data-open="jour" style="flex:1">탐험 일지 · 도감 · 세트</button><button class="btn" data-open="help" style="flex:1">도움말</button></div>
    <div class="row"><input id="chat" placeholder="채팅 (근처 사람에게 보여요)" maxlength="60" style="flex:1"><button class="btn pri" id="chatb">보내기</button></div>
    <div style="margin:12px 0 4px;font-weight:800">근처 사람</div>${near.map(p => `<div class="kv"><span>${esc(p.n)}</span><button class="btn sm" data-tr="${p.i}">물건 거래</button></div>`).join('') || '<div style="color:var(--tx2);font-size:12px">근처에 아무도 없어요</div>'}
    <div style="margin:12px 0 4px;font-weight:800">소리</div><div class="tabs">${[['2', '🔊 전체'], ['1', '🔉 효과음만'], ['0', '🔇 끄기']].map(([v, l]) => `<div class="tab ${String(FSND.mode()) === v ? 'on' : ''}" data-snd="${v}">${l}</div>`).join('')}</div>
    <div style="margin:12px 0 4px;font-weight:800">그래픽 <small style="color:var(--tx2)">(느리면 낮게 · 자동은 기기에 맞춰요)</small></div><div class="tabs">${[['auto', '자동'], ['0', '낮음'], ['1', '보통'], ['2', '높음'], ['3', '최고']].map(([v, l]) => `<div class="tab ${H.quality() === v ? 'on' : ''}" data-gq="${v}">${l}</div>`).join('')}</div>
    <div style="margin:12px 0 4px;font-weight:800">발열 줄이기 <small style="color:var(--tx2)">(켜면 폰이 덜 뜨겁고 배터리가 오래가요)</small></div><div class="tabs">${[[1, '켜기'], [0, '끄기 (더 부드럽게)']].map(([v, l]) => `<div class="tab ${H.cool() === v ? 'on' : ''}" data-cl="${v}">${l}</div>`).join('')}</div>
    <div style="margin:8px 0 4px;font-weight:800">시점</div><div class="tabs">${[[0, '눈으로 보기 (1인칭)'], [1, '뒤에서 넓게 보기']].map(([v, l]) => `<div class="tab ${S.view === v ? 'on' : ''}" data-vw="${v}">${l}</div>`).join('')}</div>
    <div style="margin:8px 0 4px;font-weight:800">둘러보기 빠르기</div><div class="tabs">${[['0.6', '느리게'], ['1', '보통'], ['1.5', '빠르게'], ['2.1', '아주 빠르게']].map(([v, l]) => `<div class="tab ${H.sens() === +v ? 'on' : ''}" data-se="${v}">${l}</div>`).join('')}</div>
    <div style="font-size:11px;color:var(--tx2)">배경음악과 숲·동물·공포 소리는 모두 직접 만든 소리 · 나머지 효과음은 CC0(퍼블릭 도메인) Kenney, Beatscribe</div>
    <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn" id="help">도움말</button><button class="btn" id="tobaram">게임 선택 (바람의 대륙)</button><button class="btn red" id="out">처음 화면</button></div>`);
  const sendChat = () => { const v = $('chat').value.trim(); if (v) NET.send({ t: 'chat', m: v }); $('chat').value = ''; };
  $('chatb').onclick = sendChat; $('chat').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
  $('pnb').querySelectorAll('[data-tr]').forEach(e => e.onclick = () => { NET.send({ t: 'treq', to: +e.dataset.tr }); close(); });
  $('pnb').querySelectorAll('[data-snd]').forEach(e => e.onclick = () => { FSND.setMode(+e.dataset.snd); render(); });
  $('pnb').querySelectorAll('[data-vw]').forEach(e => e.onclick = () => { H.viewSet(+e.dataset.vw); render(); }); $('pnb').querySelectorAll('[data-cl]').forEach(e => e.onclick = () => { H.cool(+e.dataset.cl); render(); }); $('pnb').querySelectorAll('[data-gq]').forEach(e => e.onclick = () => { H.quality(e.dataset.gq); render(); }); $('pnb').querySelectorAll('[data-se]').forEach(e => e.onclick = () => { H.sens(+e.dataset.se); render(); });
  $('help').onclick = () => open('help');
  $('tobaram').onclick = () => { try { FENG.saveAll && FENG.G && FENG.saveAll(); } catch (e) { } location.href = '../index.html#pick'; };
  $('out').onclick = () => { try { FENG.G && FENG.saveAll(); } catch (e) { } location.reload(); };
}
function rHelp() {
  body('도움말', `<div class="ds" style="line-height:1.7;font-size:13px">
  <b>움직이기</b> 왼쪽 아래 동그라미 — 위로 끝까지 밀면 <b>달리기</b> (숨 막대가 줄어요)<br>
  <b>둘러보기</b> 화면 아무 데나 끌기 · 동물·친구·텐트는 <b>톡 누르기</b><br>
  <b>이야기</b> 촬영을 왔다가 버스 사고로 숲에 갇힌 유튜버예요. 왼쪽 위 칸이 지금 할 일이에요. 누르면 이야기 전체가 보이고, 노란 마름모가 갈 곳이에요. 스태프를 찾고 무전기와 봉화로 구조를 부르세요<br>
  <b>초록 버튼</b> 가까이 있는 것에 맞춰 바뀌어요 — 나무하기 · 돌 줍기 · 짐 더미 뒤지기 · 낚시 · 제작<br>
  <b>재료 구하기</b> 나무에서 나뭇조각, 바위에서 돌·부싯돌, 버려진 짐 더미에서 천·밧줄·못, 물가 갈대에서 목화솜·진흙. 제작 창이나 가방에서 재료를 누르면 <b>얻는 곳</b>이 나와요<br>
  <b>시청자 보급품</b> 영상을 올리면 하트에 따라 낙하산으로 보급품이 떨어져요<br>
  <b>PC</b> WASD 걷기 · Shift 달리기 · 마우스 둘러보기(누르면 고정) · 왼쪽 클릭 공격 · E 행동 · 스페이스 점프 · 1~4 음식 · I 가방 · C 제작 · M 지도<br>
  <b>지도</b> 오른쪽 위에 늘 보여요 (위쪽이 내가 보는 쪽). 누르면 크게 열려요. 우리 집·친구·보물·촬영 짐까지 거리가 나와요. 큰 지도에서 [집으로]·[친구에게] 갈 수 있어요<br>
  <b>처음엔</b> 버스 둘레에 흩어진 <b>촬영 짐 16개</b>를 찾으세요 — 무기·옷·음식·텐트가 들어 있어요 (사람마다 따로 받아요)<br>
  <b>탐험 일지</b> 왼쪽 위 칸을 누르면 열려요 (PC는 J). [목표] 탭의 목표를 이루면 물건과 코인을 받고, 만난 동물·물고기·명소가 도감에 적혀요. 모자·상의·하의를 짝맞춰 입으면 세트 효과!<br>
<b>유튜버</b> 위쪽 [핸드폰]을 누르면 카메라가 켜져요. 빨간 단추로 최대 5분 녹화 → 내 채널에서 업로드 → 하트만큼 코인이 정산돼요. 희귀한 것·무서운 것·아름다운 것을 가까이서 찍어 보세요<br>
  <b>상인</b> 코인으로 물건을 팔아요. 내 채널의 [상인 부르기]로 부를 수도 있어요<br>
  <b>은신처</b> 제작 › 은신처의 '오두막 꾸러미'로 한 번에 짓고, 벽·울타리·횃불·가시 덫·자동 석궁대로 넓히세요. 지붕 밑은 따뜻하고 배도 덜 고파요<br>
  <b>도끼·곡괭이</b> 가방에만 있어도 저절로 꺼내 써요. 나무·돌·광석을 훨씬 많이 얻어요<br>
  <b>위험</b> 늑대·곰·독사는 가까이 가면 덤벼요(불을 무서워해요). 눈 고원·비·헤엄은 추워요 — 따뜻한 옷, 모닥불, 온천으로 녹이세요. 높은 곳에서 떨어지면 다치고, 폭풍 때는 번개를 피하세요<br>
  <b>숲의 명소</b> 수정 동굴 · 천년 거목 · 추락한 비행기 · 온천 · 무너진 탑 · 묘지 · 늑대 굴·곰 굴… 처음 찾으면 강화석을 받아요<br>
  <b>제작</b> 나뭇조각 6개로 작업대를 놓고, 그 곁에서 모든 것을 만들어요. 돌도끼·모닥불·움막·횃불·붕대는 맨손으로도, 요리는 모닥불 곁에서도 돼요 (${D.R.length}가지).<br>
  <b>기력</b> 시간이 지나면 줄어요. 음식을 먹어 채우세요. 벌집을 털면 벌에 쏘일 수 있어요.<br>
  <b>낚시</b> 낚싯대를 장착하고 지렁이(통나무·그루터기에서 나와요)를 들고 물가에서. 찌가 쑥 들어가면 [당겨!] 또는 화면 아무 데나 누르기. 놓치면 지렁이는 돌려받아요. <b style="color:#7ff0e0">용왕의 보물 7종(초희귀 장비)</b>은 낚시로만 얻고, 좋은 낚싯대일수록 잘 나와요<br>• <b>장비 조합</b>: 가방에서 장비를 누르고 [이 장비로 조합하기]. 가진 장비에 재료나 다른 장비를 더하면 불·독·서리·번개 같은 힘이 있는 새 장비가 돼요. 강화 단계는 그대로 이어져요<br>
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
  body(`${ic('i_' + f[0], 26)} ${esc(d.n)}`, `<div class="ds" style="color:var(--tx2);margin-bottom:8px">${descOf(f[0])} · 아늑함 +${U.cz || 1}</div><div class="row" style="flex-wrap:wrap">${U.use ? `<button class="btn pri" id="fuse">${U.use}</button>` : ''}<button class="btn" id="fmv">옮기기</button><button class="btn" id="fflip">⟳ 돌리기</button><button class="btn red" id="unf">거두기 (가방으로)</button></div>`);
  if ($('fuse')) $('fuse').onclick = () => { close(); H.action && (S.target = { k: 'furn', i: furnSel, f }) && H.action(); };
  $('fmv').onclick = () => H.startPlace(f[0], furnSel);
  $('fflip').onclick = () => NET.send({ t: 'tact', i: furnSel, flip: 1 });
  $('unf').onclick = () => { NET.send({ t: 'unfurn', i: furnSel }); close(); };
}
function rBuild() {
  const b = bSel; if (!b) return close(); const d = D.I[b.t], mine = b.own === S.n;
  body(`${ic('i_' + b.t, 26)} ${esc(d.n)}`, `<div class="ds" style="color:var(--tx2)">${esc(b.own)}님이 지었어요 · ${descOf(b.t)}${b.h != null ? ` · 튼튼함 ${Math.round(b.hp * 5)}%` : ''}${b.t === 'workbench' || b.t === 'campfire' || b.t === 'garden' ? ' · 누구나 같이 쓸 수 있어요' : ''}</div><div class="row" style="flex-wrap:wrap">${d.tent ? `<button class="btn pri" id="benter">🏕 들어가기</button>` : ''}${b.t === 'workbench' ? `<button class="btn pri" id="bcraft">🔨 제작하기</button>` : ''}${d.tent ? `<button class="btn pri" id="bhome">${S.home === b.i ? '✔ 우리 집' : '우리 집으로 정하기'}</button>` : ''}${W.BUILD[b.t].gap ? `<button class="btn pri" id="bdoor">${b.op ? '문 닫기' : '문 열기'}</button>` : ''}${(b.h != null && b.hp < 20) || (b.t === 'spikes' && b.hp) ? `<button class="btn" id="bfix">고치기 (${b.t === 'hstone' ? '벽돌' : '나뭇조각'} 1개)</button>` : ''}${b.t === 'sbag' ? `<button class="btn pri" id="bhome">${S.home === b.i ? '✔ 우리 집' : '우리 집으로 정하기'}</button>` : ''}${mine ? `<button class="btn red" id="bun">거두기</button>` : ''}</div>`);
  if ($('bhome')) $('bhome').onclick = () => NET.send({ t: 'home', sid: b.i });
  if ($('benter')) $('benter').onclick = () => { if (Math.hypot(b.x - S.x, b.y - S.y) > W.BUILD[b.t].r + 130) return H.toast('텐트 앞으로 조금 더 가까이 가세요', '#ffb4b4'); close(); NET.send({ t: 'enter', sid: b.i }); };
  if ($('bcraft')) $('bcraft').onclick = () => { if (Math.hypot(b.x - S.x, b.y - S.y) > 230) return H.toast('작업대 가까이 가세요', '#ffb4b4'); open('craft'); };
  if ($('bdoor')) $('bdoor').onclick = () => { NET.send({ t: 'door', sid: b.i }); close(); }; if ($('bfix')) $('bfix').onclick = () => { NET.send({ t: 'fix', sid: b.i }); close(); };
  if ($('bun')) $('bun').onclick = () => { NET.send({ t: 'unbuild', sid: b.i }); close(); };
}
// 가까이 있는 사람 (거래 단추)
const nearP = () => [...S.P.values()].filter(p => p.i !== S.id && (S.inT || Math.hypot(p.rx - S.x, p.ry - S.y) < 400));
H.nearP = nearP; const askTrade = p => { NET.send({ t: 'treq', to: p.i }); close(); };
function rWho() { const L = nearP(); body('누구와 거래할까요?', L.map(p => `<div class="kv"><span>${esc(p.n)}</span><button class="btn pri" data-wh="${p.i}">거래 신청</button></div>`).join('') || '<div style="padding:12px;color:var(--tx2)">가까이에 아무도 없어요</div>'); $('pnb').querySelectorAll('[data-wh]').forEach(e => e.onclick = () => askTrade({ i: +e.dataset.wh })); }
function rPlayer() { const p = tradeTo; if (!p) return close(); body(esc(p.n), `<div class="row"><button class="btn pri" id="trq">물건 거래 신청</button></div>`); $('trq').onclick = () => { NET.send({ t: 'treq', to: p.i }); close(); }; }
// 거래
H.onTreq = m => { if (S.cam && H.camOff) H.camOff(); H.unlock && H.unlock(); closePop(); H.snd && H.snd('spark'); document.body.classList.add('pn'); tradeFrom = m; pnK = 'treq'; $('pn').classList.remove('hidden'); body('거래 신청', `<div style="font-size:15px;margin-bottom:10px"><b>${esc(m.n)}</b>님이 물건 거래를 신청했어요.</div><div class="row"><button class="btn pri" id="tyes">수락</button><button class="btn red" id="tno">거절</button></div>`); $('tyes').onclick = () => NET.send({ t: 'tacc', from: m.from }); $('tno').onclick = () => { NET.send({ t: 'tno', from: m.from }); close(); }; };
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
GLY.watch(); // 글자 속 그림문자를 모두 선 아이콘으로
if (window.FV) setInterval(() => { fetch('index.html?ts=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => { const m = t.match(/window\.FV="(\d+)"/); if (!m || m[1] === window.FV) return; if (NET.serverOnly) { try { const on = Object.values(FENG.G.on); if (!on.length) { FENG.saveAll(); setTimeout(() => location.reload(), 800); } else if (!H._upd) { H._upd = 1; on.forEach(p => p.c.send({ t: 'msg', m: '🔧 1분 뒤 서버가 새 버전으로 바뀌어요. 잠깐 끊겼다가 자동으로 다시 들어가요 (저장됨)', c: '#ffd166' })); setTimeout(() => { FENG.saveAll(); setTimeout(() => location.reload(), 800); }, 60000); } } catch (e) { } return; } if (!S.ready) return location.reload(); if (!document.getElementById('newver')) { const d = document.createElement('div'); d.id = 'newver'; d.className = 'tm'; d.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:80;background:#3d7a1e;cursor:pointer;animation:none;pointer-events:auto'; d.textContent = '새 버전이 있어요 — 눌러서 적용'; d.onclick = () => { try { FENG.G && FENG.saveAll(); } catch (e) { } location.reload(); }; document.body.appendChild(d); } }).catch(() => { }); }, 60000);
})();
