// 예정의 숲: 파일 불러오기 — 내용이 그대로인 파일은 휴대폰에 저장해 둔 것을 쓰고(새 버전이 나와도 다시 받지 않음), 바뀐 것만 새로 받음
(function () {
const H = window.FHASH || {}, NAME = 'forest-files', mem = {}; let box = null; const hasGz = typeof DecompressionStream === 'function';
const cache = () => box || (box = (window.caches && window.isSecureContext ? caches.open(NAME) : Promise.reject()).catch(() => null));
const url = p => p + '?h=' + (H[p] || window.FV || '0');
async function raw(p) { const u = url(p), c = await cache(); if (c && H[p]) { try { const r = await c.match(u); if (r) return r; } catch (e) { } } const r = await fetch(u); if (!r.ok) throw new Error(p + ' ' + r.status); if (c && H[p]) c.put(u, r.clone()).catch(() => { }); return r; }
const again = async (f, n) => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); } };
const FA = window.FA = { url,
  bin: p => again(async () => { if (hasGz && H[p + '.gz']) { try { const r = await raw(p + '.gz'), b = new Uint8Array(await r.arrayBuffer()); if (b[0] !== 31 || b[1] !== 139) return b.buffer; return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch (e) { if (!navigator.onLine) throw e; } } return (await raw(p)).arrayBuffer(); }, 3),
  // 그림: 미리 풀어 둔 뒤 넘겨서, 처음 쓰는 순간 화면이 멈추지 않게 함
  img: p => again(async () => { const b = await (await raw(p)).blob(), u = URL.createObjectURL(b), i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(p)); i.src = u; }); if (i.decode) await i.decode().catch(() => { }); } finally { setTimeout(() => URL.revokeObjectURL(u), 20000); } return i; }, 3),
  into: (im, p) => { raw(p).then(r => r.blob()).then(b => { im.src = URL.createObjectURL(b); }).catch(() => { im.src = url(p); }); },
  // 지난 버전 파일 치우기
  tidy: async () => { const c = await cache(); if (!c) return; const ok = new Set(Object.keys(H).map(p => new URL(url(p), location.href).href)); for (const k of await c.keys()) if (!ok.has(k.url)) c.delete(k); } };
// 모양 만드는 일꾼: 나무·바위·시설 모양을 화면과 따로 만들어 둠
let w = null, id = 0; const wait = new Map();
try { w = new Worker('fmodw.js' + (window.FV ? '?v=' + window.FV : '')); w.onmessage = e => { const m = e.data, q = wait.get(m.id); wait.delete(m.id); if (q) m.d ? q[0](m.d) : q[1](new Error(m.e)); }; w.onerror = () => { w = null; for (const q of wait.values()) q[1](new Error('worker')); wait.clear(); }; } catch (e) { w = null; }
FA.model = n => new Promise((ok, no) => { if (!w) return no(new Error('worker')); wait.set(++id, [ok, no]); w.postMessage({ id, n }); });
FA.hasW = () => !!w;
FA.tex = async (p, W, H2, n) => { if (!w || typeof OffscreenCanvas !== 'function') throw new Error('no'); const b = await again(async () => (await raw(p)).blob(), 3); return new Promise((ok, no) => { wait.set(++id, [ok, no]); w.postMessage({ id, tx: [b, W, H2, n] }); }); };
})();
