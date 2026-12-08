// 예정의 숲: 접속 (혼자 하기 · 방 만들기 · 참가하기 · 아이패드 서버) — 바람의 대륙과 같은 방식, 주제 이름만 다름
(function () {
const BROKERS = window.TEST_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const TP = 'baramforest/v1/';
const NET = window.FNET = { mode: null, code: null, remotes: new Map(), send: () => { } };
function mqConnect(will) {
  return new Promise((res, rej) => {
    let i = 0;
    const next = () => {
      if (i >= BROKERS.length) return rej('fail');
      const url = BROKERS[i++]; let done = false;
      const c = mqtt.connect(url, { clientId: 'bf' + Math.random().toString(36).slice(2, 12), clean: true, connectTimeout: 6000, reconnectPeriod: 2000, keepalive: 20, will });
      const to = setTimeout(() => { if (!done) { done = true; c.end(true); next(); } }, 7000);
      c.once('connect', () => { if (done) return; done = true; clearTimeout(to); res(c); });
      c.once('error', () => { if (done) return; done = true; clearTimeout(to); c.end(true); next(); });
    };
    next();
  });
}
// 방장 쪽: 손님마다 보낼 것 모아서 보냄 (화면 정보는 최신 것 하나만)
function makeRemote(emit) {
  const r = { out: [], snap: null, me: null, seen: Date.now(), emit };
  r.conn = { send(o) { const m = JSON.parse(JSON.stringify(o)); if (m.t === 's') { if (r.snap && r.snap.fx) m.fx = r.snap.fx.concat(m.fx || []).slice(-30); if (r.snap && r.snap.TT && !m.TT) m.TT = r.snap.TT; r.snap = m; return; } if (m.t === 'me') { r.me = m; return; } r.out.push(m); } };
  return r;
}
function flush() {
  for (const r of NET.remotes.values()) {
    const z = r.out.splice(0); if (r.me) { z.push(r.me); r.me = null; } if (r.snap) { z.push(r.snap); r.snap = null; }
    if (z.length) r.emit(z);
  }
}
const saveKey = code => code ? 'forest_save_' + code : 'forest_solo';
function makeSaver(code) {
  let last = '', bkT = 0;
  return { save(S) {
    const j = JSON.stringify(S); if (j === last) return; last = j;
    const pack = JSON.stringify({ t: Date.now(), s: S, srv: NET.serverOnly ? 1 : 0 });
    try { localStorage.setItem(saveKey(code), pack); } catch (e) { }
    if (NET.mq && code && Date.now() - bkT > 20000) { bkT = Date.now(); try { NET.mq.publish(TP + code + '/save', pack, { retain: true, qos: 1 }); } catch (e) { } }
  } };
}
function loadLocal(code) { try { const o = JSON.parse(localStorage.getItem(saveKey(code)) || 'null'); return o; } catch (e) { return null; } }
function localConn(onMsg) {
  const local = { send(o) { const m = JSON.parse(JSON.stringify(o)); queueMicrotask(() => onMsg(m)); } };
  FENG.connect(local);
  NET.send = o => { if (local.onmsg) local.onmsg(JSON.stringify(o)); };
}
function startSolo(onMsg) {
  NET.mode = 'solo'; const sv = loadLocal(null);
  FENG.start(sv && sv.s, makeSaver(null)); localConn(onMsg);
  addEventListener('visibilitychange', () => { if (document.hidden) FENG.saveAll(); }); addEventListener('pagehide', () => FENG.saveAll());
}
async function host(code, onMsg, status) {
  status('중계 서버에 연결하는 중...');
  code = code || (() => { try { const m = JSON.parse(localStorage.getItem('forest_last') || '{}'); if (m.role !== 'guest' && m.code) return m.code; } catch (e) { } return String(1000 + Math.floor(Math.random() * 9000)); })();
  const c = await mqConnect({ topic: TP + code + '/host', payload: '', retain: true, qos: 0 });
  status('방 정보를 확인하는 중...');
  let other = null, backup = null; const sid = Math.random().toString(36).slice(2, 9);
  const pre = (topic, buf) => { const s = buf.toString(); if (topic.endsWith('/host') && s) { try { const d = JSON.parse(s); if (Date.now() - d.t < 30000) other = d; } catch (e) { } } else if (topic.endsWith('/save') && s) { try { backup = JSON.parse(s); } catch (e) { } } };
  c.on('message', pre); c.subscribe([TP + code + '/host', TP + code + '/save']);
  await new Promise(r => setTimeout(r, 2000));
  c.removeListener('message', pre); c.unsubscribe([TP + code + '/host', TP + code + '/save']);
  if (other && other.sid !== sid) { c.end(true); throw { busy: other, code }; }
  // 아이패드 서버 방 코드로 혼자 방을 열면 서버 저장과 섞이므로 막음 (서버·혼자 저장 분리)
  if (!NET.serverOnly && backup && backup.srv) { c.end(true); throw { srvroom: 1, code }; }
  const local = loadLocal(code);
  const pickB = backup && backup.s && (!local || (backup.t || 0) > (local.t || 0));
  NET.mq = c; NET.code = code; NET.mode = 'host';
  if (NET.serverOnly) try { localStorage.setItem('forest_srv', code); } catch (e) { }
  FENG.start(pickB ? backup.s : local && local.s, makeSaver(code));
  const pub = () => c.publish(TP + code + '/host', JSON.stringify({ n: NET.hostName || '서버', t: Date.now(), sid, srv: NET.serverOnly ? 1 : 0 }), { retain: true });
  c.subscribe(TP + code + '/h'); pub(); setInterval(pub, 5000);
  c.on('connect', () => { c.subscribe(TP + code + '/h'); pub(); });
  c.on('message', (topic, buf) => {
    if (!topic.endsWith('/h')) return; let d; try { d = JSON.parse(buf.toString()); } catch (e) { return; } if (!d || typeof d.cid !== 'string') return;
    let r = NET.remotes.get(d.cid);
    if (d.bye) { if (r) { NET.remotes.delete(d.cid); r.conn.onclose && r.conn.onclose(); } return; }
    if (!r) { r = makeRemote(z => c.publish(TP + code + '/c/' + d.cid, JSON.stringify(z))); NET.remotes.set(d.cid, r); FENG.connect(r.conn); }
    r.seen = Date.now(); if (Array.isArray(d.m)) d.m.forEach(m => r.conn.onmsg && r.conn.onmsg(JSON.stringify(m)));
  });
  setInterval(flush, 100);
  setInterval(() => { const t = Date.now(); for (const [k, r] of NET.remotes) if (t - r.seen > 25000) { NET.remotes.delete(k); r.conn.onclose && r.conn.onclose(); } }, 5000);
  const bye = () => FENG.saveAll(); addEventListener('pagehide', () => { bye(); try { c.publish(TP + code + '/host', '', { retain: true }); } catch (e) { } }); addEventListener('visibilitychange', () => { if (document.hidden) bye(); });
  if (!NET.serverOnly) localConn(onMsg);
  if (pickB) status('인터넷 백업에서 저장을 불러왔어요');
  return code;
}
async function join(code, onMsg, status, onHost) {
  status('방을 찾는 중...');
  const c = await mqConnect(); NET.mq = c; NET.mode = 'client'; NET.code = code;
  let cid; try { cid = sessionStorage.getItem('forest_cid'); } catch (e) { } if (!cid) { cid = 'c' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('forest_cid', cid); } catch (e) { } }
  let q = [], found = false, hostSid = null;
  NET.send = o => { q.push(o); };
  setInterval(() => { if (q.length && found) { const m = q.splice(0); c.publish(TP + code + '/h', JSON.stringify({ cid, m })); } }, 70);
  setInterval(() => { if (found) c.publish(TP + code + '/h', JSON.stringify({ cid, m: [] })); }, 8000);
  const subs = [TP + code + '/host', TP + code + '/c/' + cid];
  c.subscribe(subs); c.on('connect', () => c.subscribe(subs));
  addEventListener('pagehide', () => { try { c.publish(TP + code + '/h', JSON.stringify({ cid, bye: 1 })); } catch (e) { } });
  return new Promise((res, rej) => {
    const to = setTimeout(() => { if (!found) rej('nohost'); }, 9000);
    c.on('message', (topic, buf) => {
      if (topic.endsWith('/host')) {
        const s = buf.toString(); if (!s) { onHost && onHost(null); return; }
        let d; try { d = JSON.parse(s); } catch (e) { return; } if (d.t && Date.now() - d.t > 60000) return;
        if (!found || (hostSid && d.sid !== hostSid)) { const re = found; found = true; hostSid = d.sid; clearTimeout(to); onHost && onHost(d, re); if (!re) res(d); }
        return;
      }
      let z; try { z = JSON.parse(buf.toString()); } catch (e) { return; } if (Array.isArray(z)) z.forEach(onMsg);
    });
  });
}
NET.startSolo = startSolo; NET.host = host; NET.join = join; NET.TP = TP;
})();
