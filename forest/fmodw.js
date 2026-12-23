// 예정의 숲: 모양 만드는 일꾼 (화면이 끊기지 않게 따로 돎) — fmodels.js 와 같은 모양
self.window = self; importScripts('fmodels.js' + (self.location.search || ''));
// 이어 붙인 바닥·껍질 그림을 여기서 풀어 줌
const tex = async (b, w, h, n) => { const im = await createImageBitmap(b), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }), d = new Uint8Array(w * h * n * 4); for (let i = 0; i < n; i++) { x.clearRect(0, 0, w, h); x.drawImage(im, 0, -i * h); d.set(x.getImageData(0, 0, w, h).data, i * w * h * 4); } im.close(); return d; };
self.onmessage = e => { const { id, n, tx } = e.data; if (tx) return void tex(...tx).then(d => self.postMessage({ id, d }, [d.buffer])).catch(x => self.postMessage({ id, e: String(x) })); try { const d = FMD.build(n); self.postMessage({ id, d }, [d.p.buffer, d.n.buffer, d.u.buffer, d.c.buffer, d.k.buffer, d.i.buffer]); } catch (x) { self.postMessage({ id, e: String(x) }); } };
