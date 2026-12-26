// 예정의 숲: 접속 (혼자 하기 · 방 만들기 · 참가하기 · 아이패드 서버) — 바람의 대륙과 같은 방식, 주제 이름만 다름
(function () {
const BROKERS = window.TEST_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const TP = 'baramforest/v1/';
const NET = window.FNET = { mode: null, code: null, remotes: new Map(), send: () => { } };
function mqOne(url, will) {
  return new Promise(res => {
    let done = false; const c = mqtt.connect(url, { clientId: 'bf' + Math.random().toString(36).slice(2, 12), clean: true, connectTimeout: 6000, reconnectPeriod: 2000, keepalive: 20, will });
    const to = setTimeout(() => { if (!done) { done = true; c.end(true); res(null); } }, 7000);
    c.once('connect', () => { if (done) return; done = true; clearTimeout(to); c.url = url; res(c); });
    c.once('error', () => { if (done) return; done = true; clearTimeout(to); c.end(true); res(null); });
  });
}
// 중계 서버 여러 곳에 동시에 연결 (아이패드·폰이 서로 다른 중계 서버에 붙어 못 만나는 일 방지)
async function mqAll(will) { const cs = (await Promise.all(BROKERS.map(u => mqOne(u, will)))).filter(Boolean); if (!cs.length) throw 'fail'; return cs; }
async function mqConnect(will) { const cs = await mqAll(will); cs.slice(1).forEach(c => c.end(true)); return cs[0]; }
// 방장 쪽: 손님마다 보낼 것 모아서 보냄 (화면 정보는 최신 것 하나만)
function makeRemote(emit) {
  const r = { out: [], snap: null, me: null, seen: Date.now(), emit };
  r.conn = { send(o) { const m = JSON.parse(JSON.stringify(o)); if (m.t === 's') { if (r.snap && r.snap.fx) m.fx = r.snap.fx.concat(m.fx || []).slice(-30); if (r.snap) for (const k in r.snap) if (!(k in m)) m[k] = r.snap[k]; r.snap = m; return; } if (m.t === 'me') { r.me = m; return; } r.out.push(m); } };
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
    try { localStorage.setItem(saveKey(code), pack); } catch (e) { } if (NET.serverOnly && code && window.ROOMS) ROOMS.note('forest', code, S.day, Object.keys(S.players || {}));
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
  code = code || String(1000 + Math.floor(Math.random() * 9000));
  const cs = await mqAll({ topic: TP + code + '/host', payload: '', retain: true, qos: 0 });
  status('방 정보를 확인하는 중...');
  let other = null, backup = null; const sid = Math.random().toString(36).slice(2, 9);
  const pre = (topic, buf, pk) => { const s = buf.toString(); if (topic.endsWith('/host') && s) { try { const d = JSON.parse(s); if (!pk.retain) other = d; } catch (e) { } } /* 실제로 살아있는 서버만 (남은 정보는 무시) */ else if (topic.endsWith('/save') && s) { try { const b = JSON.parse(s); if (!backup || (b.t || 0) > (backup.t || 0)) backup = b; } catch (e) { } } };
  cs.forEach(c => { c.on('message', pre); c.subscribe([TP + code + '/host', TP + code + '/save']); });
  await new Promise(r => setTimeout(r, 4000)); // 살아있는 서버 신호(3초마다)를 기다림
  cs.forEach(c => { c.removeListener('message', pre); c.unsubscribe(TP + code + '/host'); });
  if (other && other.sid !== sid) { cs.forEach(c => c.end(true)); throw { busy: other, code }; } // 같은 코드로 서버가 두 개 생기지 않게
  // 아이패드 서버 방 코드로 휴대폰이 방을 열면 서버 저장과 섞이므로 막음
  if (!NET.serverOnly && backup && backup.srv) { cs.forEach(c => c.end(true)); throw { srvroom: 1, code }; }
  const local = loadLocal(code);
  const pickB = backup && backup.s && (!local || (backup.t || 0) > (local.t || 0));
  NET.mqs = cs; NET.mq = cs[0]; NET.code = code; NET.mode = 'host';
  if (NET.serverOnly && window.top === window) /* 바람의 대륙 서버 안의 작은 창이면 '마지막 방'을 바꾸지 않음 */ try { localStorage.setItem('forest_srv', code); } catch (e) { }
  FENG.start(pickB ? backup.s : local && local.s, makeSaver(code));
  const st0 = Date.now();
  const pub = () => { if (NET.dup) return; cs.forEach(c => { try { c.publish(TP + code + '/host', JSON.stringify({ n: NET.hostName || '서버', t: Date.now(), st: st0, sid, srv: NET.serverOnly ? 1 : 0 }), { retain: true }); } catch (e) { } }); };
  NET.pub = pub;
  cs.forEach(c => {
    c.subscribe(TP + code + '/h'); c.on('connect', () => { c.subscribe(TP + code + '/h'); pub(); });
    c.subscribe(TP + code + '/host');
    c.on('message', (topic, buf, pk) => {
      if (topic.endsWith('/host')) { if (pk && pk.retain) return; let d; try { d = JSON.parse(buf.toString()); } catch (e) { return; } if (d && d.sid && d.sid !== sid && (d.st || 0) < st0 && !NET.dup) { NET.dup = d; FENG.saveAll(); for (const [k, r] of NET.remotes) { NET.remotes.delete(k); r.conn.onclose && r.conn.onclose(); } if (NET.onDup) NET.onDup(d); } return; } /* 같은 코드 서버가 먼저 켜져 있으면 이 서버는 멈춤 */
      if (NET.dup) return;
      if (!topic.endsWith('/h')) return; let d; try { d = JSON.parse(buf.toString()); } catch (e) { return; } if (!d || typeof d.cid !== 'string') return;
      let r = NET.remotes.get(d.cid);
      if (d.bye) { if (r) { NET.remotes.delete(d.cid); r.conn.onclose && r.conn.onclose(); } return; }
      if (!r) { r = makeRemote(z => { try { r.via.publish(TP + code + '/c/' + d.cid, JSON.stringify(z)); } catch (e) { } }); NET.remotes.set(d.cid, r); FENG.connect(r.conn); }
      r.via = c; r.seen = Date.now(); if (Array.isArray(d.m)) d.m.forEach(m => r.conn.onmsg && r.conn.onmsg(JSON.stringify(m)));
    });
  });
  pub(); setInterval(pub, 3000);
  setInterval(flush, 100);
  setInterval(() => { const t = Date.now(); for (const [k, r] of NET.remotes) if (t - r.seen > 25000) { NET.remotes.delete(k); r.conn.onclose && r.conn.onclose(); } }, 5000);
  const bye = () => FENG.saveAll(); addEventListener('pagehide', () => { bye(); pub0(); }); addEventListener('visibilitychange', () => { if (document.hidden) bye(); else pub(); });
  const pub0 = () => cs.forEach(c => { try { c.publish(TP + code + '/host', '', { retain: true }); } catch (e) { } });
  if (!NET.serverOnly) localConn(onMsg);
  if (pickB) status('인터넷 백업에서 저장을 불러왔어요');
  return code;
}
async function join(code, onMsg, status, onHost) {
  status('방을 찾는 중...');
  const cs = await mqAll(); NET.mode = 'client'; NET.code = code;
  let cid; try { cid = sessionStorage.getItem('forest_cid'); } catch (e) { } if (!cid) { cid = 'c' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('forest_cid', cid); } catch (e) { } }
  let q = [], found = false, hostSid = null, via = null, sawOld = false, lastHost = 0, baram = false;
  NET.send = o => { q.push(o); };
  setInterval(() => { if (q.length && via) { const m = q.splice(0); try { via.publish(TP + code + '/h', JSON.stringify({ cid, m })); } catch (e) { } } }, 70);
  setInterval(() => { if (via) try { via.publish(TP + code + '/h', JSON.stringify({ cid, m: [] })); } catch (e) { } }, 8000);
  const subs = [TP + code + '/host', TP + code + '/c/' + cid, 'baramdaeryuk/v1/' + code + '/host'];
  addEventListener('pagehide', () => { try { via && via.publish(TP + code + '/h', JSON.stringify({ cid, bye: 1 })); } catch (e) { } });
  return new Promise((res, rej) => {
    const to = setTimeout(() => { if (!found) { cs.forEach(c => c.end(true)); rej(sawOld ? 'asleep' : baram ? 'baram' : 'nohost'); } }, 12000);
    setTimeout(() => { if (!found) status(sawOld ? '서버 응답을 기다리는 중… (아이패드 화면이 켜져 있어야 해요)' : '방을 찾는 중… 조금만 기다려 주세요'); }, 4000);
    cs.forEach(c => {
      c.subscribe(subs); c.on('connect', () => c.subscribe(subs));
      c.on('message', (topic, buf, pk) => {
        if (topic.startsWith('baramdaeryuk/')) { if (buf.length) baram = true; return; }
        if (topic.endsWith('/host')) {
          const s = buf.toString(); if (!s) { c._hb = 0; return; } // 한 중계가 끊긴 것만으로 '닫힘' 처리하지 않음
          let d; try { d = JSON.parse(s); } catch (e) { return; }
          // 남아 있던 옛 정보(retained)는 '살아있음'으로 치지 않음 → 실제 신호(3초마다)가 와야 입장
          if (pk && pk.retain) { sawOld = true; return; } // 시계 차이와 상관없이: 남아 있던 정보는 무시하고 실제 신호만 봄
          lastHost = Date.now();
          c._hb = Date.now(); if (!via || Date.now() - (via._hb || 0) > 7000) { via = c; NET.mq = c; } // 지금 쓰는 중계가 조용하면 살아있는 중계로 갈아탐
          if (!found || (hostSid && d.sid !== hostSid)) { const re = found; found = true; hostSid = d.sid; via = c; NET.mq = c; clearTimeout(to); onHost && onHost(d, re); if (!re) res(d); }
          return;
        }
        let z; try { z = JSON.parse(buf.toString()); } catch (e) { return; } if (Array.isArray(z)) z.forEach(onMsg);
      });
    });
    setInterval(() => { if (found && Date.now() - lastHost > 25000 && !NET._lostT) { NET._lostT = 1; onHost && onHost(null); } else if (found && Date.now() - lastHost < 8000 && NET._lostT) { NET._lostT = 0; onHost && onHost('back'); } }, 2000); // 잠깐 늦는 건 알리지 않음
  });
}
NET.startSolo = startSolo; NET.host = host; NET.join = join; NET.TP = TP;
})();
