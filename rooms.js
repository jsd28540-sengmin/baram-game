// 아이패드 서버: 지난 방 목록 · 번호로 찾아 열기 (바람의 대륙과 예정의 숲이 같이 씀)
(function () {
  var G = { forest: { key: 'forest_save_', idx: 'forest_rooms', tp: 'baramforest/v1/', name: '예정의 숲' }, baram: { key: 'baram_saves_', idx: 'baram_rooms', tp: 'baramdaeryuk/v1/', name: '바람의 대륙' } };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var info = function (game, o) { // 저장 꾸러미 → 목록에 보일 내용
    if (game === 'forest') { var s = o && o.s; return s ? { t: o.t || 0, day: s.day || 1, p: Object.keys(s.players || {}) } : null; }
    var a = o && o.saves; return a ? { t: o.t || 0, p: Object.keys(a) } : null; };
  var isSrv = function (o) { return o && o.srv !== 0 && !o.solo; }; // 혼자 하기·폰이 연 방은 서버 방과 섞지 않음
  var R = window.ROOMS = {
    last: function (game) { if (game === 'forest') { try { return localStorage.getItem('forest_srv'); } catch (e) { return null; } } var m = get('baram_last'); return m && m.role === 'server' ? m.code : null; },
    // 저장할 때마다 작은 목록에도 적어 둠 (저장 공간이 모자라도 번호는 남게)
    note: function (game, code, day, names) { var g = G[game], L = get(g.idx) || {}; L[code] = { t: Date.now(), day: day, p: names.slice(0, 12) }; set(g.idx, JSON.stringify(L)); },
    list: function (game) { var g = G[game], M = {}, L = get(g.idx) || {}, last = R.last(game), i, k;
      for (k in L) if (/^\d{4}$/.test(k)) M[k] = { t: L[k].t || 0, day: L[k].day, p: L[k].p || [] };
      try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (!k || k.indexOf(g.key) !== 0) continue; var c = k.slice(g.key.length); if (!/^\d{4}$/.test(c)) continue; var o = get(k); if (!isSrv(o)) continue; var q = info(game, o); if (q && (!M[c] || q.t >= M[c].t)) M[c] = q; } } catch (e) { }
      if (last && !M[last]) M[last] = { t: 0, p: [] };
      return Object.keys(M).map(function (c) { return { code: c, t: M[c].t, day: M[c].day, p: M[c].p, last: c === last }; }).sort(function (a, b) { return (b.last - a.last) || ((b.p.length > 0) - (a.p.length > 0)) || b.t - a.t; }); },
    fresh: function (game) { var has = {}; R.list(game).forEach(function (r) { has[r.code] = 1; }); var c; do c = String(1000 + Math.floor(Math.random() * 9000)); while (has[c]); return c; },
    // 인터넷 백업에서 찾기: { save, live, fail }
    find: function (game, code) { var g = G[game], out = { save: null, live: false, fail: true }; return Promise.all((window.TEST_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt']).map(function (u) { return new Promise(function (ok) {
      var c, end = function () { try { c.end(true); } catch (e) { } ok(); }; try { c = mqtt.connect(u, { clientId: 'rf' + Math.random().toString(36).slice(2, 12), clean: true, connectTimeout: 6000, reconnectPeriod: 0 }); } catch (e) { return ok(); }
      var to = setTimeout(end, 7000); c.on('error', function () { clearTimeout(to); end(); }); c.on('connect', function () { out.fail = false; clearTimeout(to); c.subscribe([g.tp + code + '/save', g.tp + code + '/host']); setTimeout(end, 4000); });
      c.on('message', function (tp, buf, pk) { var s = buf.toString(); if (!s) return; try { var o = JSON.parse(s); if (/\/host$/.test(tp)) { if (!pk.retain) out.live = true; } else if (info(game, o) && (!out.save || (o.t || 0) > (out.save.t || 0))) out.save = o; } catch (e) { } }); }); })).then(function () { return out; }); },
    keep: function (game, code, o) { var k = G[game].key + code, a = get(k); if (!a || (a.t || 0) < (o.t || 0)) set(k, JSON.stringify(o)); },
    // 방 고르기 화면 (el 안에 그림). go(번호)로 서버를 엶
    panel: function (el, game, go, back) {
      var E = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      var when = function (t) { if (!t) return ''; var d = new Date(t), h = d.getHours(), same = new Date().toDateString() === d.toDateString(); return (same ? '오늘' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일') + ' ' + (h < 12 ? '오전' : '오후') + ' ' + (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); };
      var L = R.list(game), row = function (r) { var n = r.p.length; return '<button class="btn rmr' + (r.last ? ' pri' : '') + '" data-rm="' + r.code + '" style="display:flex;align-items:center;gap:12px;width:100%;height:auto;min-height:56px;padding:8px 12px;margin:0 0 6px;text-align:left"><b style="font-size:21px;letter-spacing:1px;flex:none">' + r.code + '</b><span style="flex:1;min-width:0;line-height:1.4"><span style="display:block;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (n ? E(r.p.slice(0, 4).join(', ')) + (n > 4 ? ' 외 ' + (n - 4) + '명' : '') : '아직 캐릭터 없음') + '</span><span style="display:block;font-size:11.5px;font-weight:500;opacity:.8">' + [r.last ? '마지막에 연 방' : '', r.day ? r.day + '일째' : '', when(r.t)].filter(Boolean).join(' · ') + '</span></span><span style="flex:none">▶</span></button>'; };
      el.innerHTML = '<div style="font-size:20px;font-weight:900;text-align:center">' + G[game].name + ' 서버</div>' + (L.length ? '<div style="font-size:13px;font-weight:800;margin:10px 0 6px">이어서 열 방을 고르세요 (' + L.length + '개)</div><div class="rml" style="max-height:min(42vh,340px);overflow-y:auto;-webkit-overflow-scrolling:touch">' + L.map(row).join('') + '</div>' : '') +
        '<div style="font-size:13px;font-weight:800;margin:10px 0 6px">목록에 없는 번호로 열기</div><div style="display:flex;gap:6px"><input class="rmc" inputmode="numeric" maxlength="4" placeholder="방 번호 4자리" style="flex:1;min-width:0;height:44px;font-size:17px;padding:0 12px;box-sizing:border-box"><button class="btn rmo" style="height:44px;min-width:84px;font-size:15px">열기</button></div><div class="rms" style="font-size:12.5px;line-height:1.5;min-height:19px;margin:6px 0;color:#ffe08a"></div>' +
        '<button class="btn rmn" style="width:100%;height:46px;font-size:15px">＋ 새 방 만들기</button><button class="btn rmb" style="width:100%;height:36px;margin-top:8px">취소</button>';
      var q = function (s) { return el.querySelector(s); }, st = q('.rms'), busy = 0;
      el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { if (!busy) go(b.dataset.rm); }; }); q('.rmn').onclick = function () { if (!busy) go(R.fresh(game)); }; q('.rmb').onclick = back;
      var openN = function () { if (busy) return; var c = q('.rmc').value.trim(); if (!/^\d{4}$/.test(c)) { st.textContent = '방 번호 4자리를 적어 주세요'; return; } if (L.some(function (r) { return r.code === c; })) return go(c);
        busy = 1; st.textContent = c + '번 방을 인터넷 백업에서 찾는 중… (5초쯤)';
        R.find(game, c).then(function (f) { busy = 0; if (!el.isConnected) return;
          if (f.live) { st.textContent = c + '번 방은 지금 다른 기기에서 켜져 있어요. 그 서버를 그대로 쓰면 돼요'; return; }
          if (f.save && !isSrv(f.save)) { st.textContent = c + '번은 휴대폰에서 연 방이라 서버로 열 수 없어요 (캐릭터가 섞이지 않게)'; return; }
          if (f.save) { R.keep(game, c, f.save); return go(c); }
          if (f.fail) { st.textContent = '인터넷에 연결하지 못했어요. 연결을 확인하고 다시 눌러 주세요'; return; }
          st.innerHTML = c + '번으로 저장된 방을 찾지 못했어요. 번호를 확인해 주세요.<br><button class="btn rmm" style="height:36px;margin-top:6px;padding:0 12px">' + c + '번으로 새 방 만들기</button>'; q('.rmm').onclick = function () { go(c); }; }); };
      q('.rmo').onclick = openN; q('.rmc').onkeydown = function (e) { if (e.key === 'Enter') openN(); };
    }
  };
})();
