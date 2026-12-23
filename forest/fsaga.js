// 예정의 숲: 이야기 화면 — 장 소개 · 대화 · 할 일 달성 · 구조 엔딩
(function () {
const S = FS, H = FH, K = H.kit, $ = K.$, esc = K.esc, ST = FSTORY, NET = FNET;
const el = (id, cls) => { const d = document.createElement('div'); d.id = id; d.className = cls || ''; document.body.appendChild(d); return d; };
// ── 대화·혼잣말: 화면 아래 자막. 누르면 다음, 가만히 둬도 넘어감 (게임은 멈추지 않음) ──
const box = el('talk'), Q = []; let cur = null, tm = 0;
const next = () => { clearTimeout(tm); if (cur && ++cur.i < cur.L.length) return draw(); cur = Q.shift() || null; if (!cur) { box.className = ''; document.body.classList.remove('talk'); return; } cur.i = 0; draw(); };
function draw() { const c = ST.CREW[cur.w], who = c ? `${c.n} <small>${c.job}</small>` : cur.w ? esc(cur.w) : ''; box.innerHTML = `${who ? `<b>${who}</b>` : ''}<p class="${who ? '' : 'na'}">${esc(cur.L[cur.i])}</p><i>${cur.i + 1 < cur.L.length || Q.length ? '다음 ▸' : '닫기'}</i>`; box.className = 'on'; document.body.classList.add('talk'); H.snd && H.snd('page'); tm = setTimeout(next, 3000 + cur.L[cur.i].length * 75); }
const say = (w, L) => { L = (L || []).filter(Boolean); if (!L.length) return; Q.push({ w, L, i: 0 }); if (!cur) next(); };
box.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (performance.now() - (box._t || 0) < 260) return; box._t = performance.now(); next(); });
H.onTalk = m => say(m.w, m.L); H.say = say;
// ── 장 소개 ──
const card = el('chap'); let cT = 0;
H.onCh = m => { const c = ST.CH[m.c]; if (!c) return; card.innerHTML = `<small>${m.s > 1 ? `시즌 ${m.s} · ` : ''}${m.c + 1}장</small><b>${esc(c.n)}</b><span>${esc(c.sub)}</span>`; card.className = 'on'; H.snd && H.snd('chap'); clearTimeout(cT); cT = setTimeout(() => { card.className = ''; say('', c.L); }, m.c === 0 ? 3400 : 3000); };
const name = id => { for (const c of ST.CH) for (const q of c.S) if (q[0] === id) return q; return null; };
H.onStp = m => { const q = name(m.id); if (!q) return; const f = $('find'); f.innerHTML = `<small>해냈다!</small><b>${esc(q[1])}</b>`; f.className = 'on'; clearTimeout(H._fT); H._fT = setTimeout(() => { f.className = ''; }, 3000); H.snd && H.snd('find'); const g = $('goalc'); if (g) { g.classList.add('ok'); setTimeout(() => g.classList.remove('ok'), 2200); } };
// ── 엔딩 ──
const end = el('ending');
H.onEnd = m => { H.close && H.close(); Q.length = 0; clearTimeout(tm); cur = null; box.className = ''; document.body.classList.remove('talk'); H.snd && H.snd('chap'); const L = ['헬기 아래로 숲이 멀어진다.', '세 줄기 연기도, 모닥불도, 우리가 살았던 움막도.', '카메라는 끝까지 돌고 있었다.'];
  end.className = 'on'; end.innerHTML = `<div class="el"></div>`; const E = end.firstChild; L.forEach((t, i) => setTimeout(() => { E.innerHTML = `<p>${t}</p>`; }, 1400 + i * 3200));
  setTimeout(() => { E.innerHTML = `<small>${m.s > 1 ? `시즌 ${m.s} ` : ''}구조 완료</small><b>예정의 숲에서 살아 돌아오다</b><div class="es"><div><i>${m.day}일</i>버틴 날</div><div><i>${m.k}</i>물리친 좀비</div><div><i>${m.crew}명</i>구한 스태프</div><div><i>${m.sub.toLocaleString()}</i>구독자</div></div><p style="font-size:14px">${esc(m.who.join(', '))}</p><div class="er"><button class="btn" id="eStay">숲에 남아 자유롭게 지내기</button><button class="btn pri" id="eNew">시즌 ${m.s + 1} 도전 (더 어려워요)</button></div><small class="et">자유롭게 지내다가 나중에 [일지 → 이야기]에서 다음 시즌을 시작할 수도 있어요</small>`;
    $('eStay').onclick = () => { end.className = ''; H.toast('숲에 남았어요. 원하는 만큼 탐험하고 짓고 찍어 보세요', '#ffe08a'); }; $('eNew').onclick = () => { end.className = ''; NET.send({ t: 'season' }); }; }, 1400 + L.length * 3200); };
})();
