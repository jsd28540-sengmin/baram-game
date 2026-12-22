// 예정의 숲 3D: 땅 모양 계산을 따로 도는 일꾼(화면이 끊기지 않게) — fworld.js 와 같은 규칙
if (typeof window === 'undefined') self.window = self;
if (typeof importScripts === 'function' && !self.FW) { const q = (self.location.search || ''); importScripts('fworld.js' + q); }
(function () {
const W = self.FW, ss = W.ss, n2 = W.n2;
// 바닥 재질 8겹: 0풀 1낙엽 2흙 3바위 4모래자갈 5이끼 6눈 7진흙
const BASE = [[.62, .3, 0, 0, 0, .08, 0, 0], [.08, .5, 0, 0, 0, .42, 0, 0], [.96, 0, .04, 0, 0, 0, 0, 0], [.72, .24, 0, 0, 0, .04, 0, 0], [.2, .74, 0, 0, 0, .06, 0, 0], [.2, .06, 0, 0, 0, .34, 0, .4], [0, 0, 0, .05, 0, 0, .95, 0], [.36, .06, .16, .32, .04, .06, 0, 0], [.05, .28, .07, 0, 0, .06, 0, .54], [.34, .6, 0, 0, 0, .06, 0, 0]];
const TINT = [[1, 1, 1], [.86, .93, .84], [1.08, 1.06, .86], [1.05, 1.08, .92], [1.16, .95, .72], [.84, .88, .72], [1, 1, 1], [.98, .96, .9], [.82, .78, .78], [1.02, 1.06, .84]];
const w = new Float32Array(8);
function mat(x, y, h, sl) { const b = W.biomeI(x, y, h), B = BASE[b], v = n2(x / 5.5, y / 5.5, 70) * .9 + n2(x / 17, y / 17, 71) * .7; for (let i = 0; i < 8; i++) w[i] = B[i]; const g = w[0], l = w[1], m = w[5]; w[0] = Math.max(0, g * (1 + v * 1.3)); w[1] = Math.max(0, l * (1 - v * 1.3)); w[5] = Math.max(0, m * (1 + n2(x / 8, y / 8, 72) * 2)); if (b === 6) { const k = ss(.45, .9, sl + n2(x / 6, y / 6, 73) * .3); w[6] *= 1 - k; w[3] += k; }
  const cv = W.cover(x, y, b); if (cv > .3 && b !== 6) { const k = (cv - .3) * .8; w[1] += w[0] * k; w[0] *= 1 - k; }
  const tr = W.trail(x, y); if (tr > 0) { const k = tr * (b === 6 ? .45 : .92); for (let i = 0; i < 8; i++) w[i] *= 1 - k; w[2] += k; }
  const rk = ss(.72, 1.15, sl + n2(x / 4, y / 4, 74) * .22); if (rk > 0) { for (let i = 0; i < 8; i++) w[i] *= 1 - rk; w[3] += rk; }
  const sh = 1 - ss(.25, 1.1 + n2(x / 9, y / 9, 75) * .5, h); if (sh > 0) { for (let i = 0; i < 8; i++) w[i] *= 1 - sh; if (b === 5) w[7] += sh; else w[4] += sh; }
  if (h < -.9) { const k = ss(.9, 2.2, -h) * .7; for (let i = 0; i < 8; i++) w[i] *= 1 - k; w[7] += k; } mat.b = b; mat.cv = cv; mat.tr = tr; return w; }
const N = 32;
function node(x0, y0, size) {
  const st = size / N, G = N + 3, H = new Float32Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = W.height(x0 + (i - 1) * st, y0 + (j - 1) * st);
  const nv = (N + 1) * (N + 1) + 4 * (N + 1), p = new Float32Array(nv * 3), nr = new Int8Array(nv * 4), a = new Uint8Array(nv * 4), b = new Uint8Array(nv * 4), c = new Uint8Array(nv * 4); let lo = 1e9, hi = -1e9;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, q = (j + 1) * G + i + 1, h = H[q], dx = (H[q + 1] - H[q - 1]) / (2 * st), dy = (H[q + G] - H[q - G]) / (2 * st), l = 1 / Math.sqrt(dx * dx + dy * dy + 1), x = x0 + i * st, y = y0 + j * st; p[k * 3] = i * st; p[k * 3 + 1] = h; p[k * 3 + 2] = j * st; nr[k * 4] = -dx * l * 127; nr[k * 4 + 1] = l * 127; nr[k * 4 + 2] = -dy * l * 127; lo = Math.min(lo, h); hi = Math.max(hi, h); const m = mat(x, y, h, Math.sqrt(dx * dx + dy * dy)); let s = 0; for (let e = 0; e < 8; e++) s += m[e]; s = 255 / (s || 1); for (let e = 0; e < 4; e++) { a[k * 4 + e] = m[e] * s; b[k * 4 + e] = m[e + 4] * s; } const t = TINT[mat.b], v = .5 * (1 + n2(x / 31, y / 31, 76) * .32 + n2(x / 97, y / 97, 77) * .25); c[k * 4] = Math.min(255, t[0] * v * 255); c[k * 4 + 1] = Math.min(255, t[1] * v * 255); c[k * 4 + 2] = Math.min(255, t[2] * v * 255); c[k * 4 + 3] = Math.max(0, Math.min(1, mat.cv)) * 255; }
  let k = (N + 1) * (N + 1); const dn = Math.max(.4, size * .05); for (let s = 0; s < 4; s++) for (let i = 0; i <= N; i++) { const q = s === 0 ? i : s === 1 ? N * (N + 1) + i : s === 2 ? i * (N + 1) : i * (N + 1) + N; p[k * 3] = p[q * 3]; p[k * 3 + 1] = p[q * 3 + 1] - dn; p[k * 3 + 2] = p[q * 3 + 2]; for (let e = 0; e < 4; e++) { nr[k * 4 + e] = nr[q * 4 + e]; a[k * 4 + e] = a[q * 4 + e]; b[k * 4 + e] = b[q * 4 + e]; c[k * 4 + e] = c[q * 4 + e]; } k++; }
  return { p, nr, a, b, c, lo, hi };
}
// 둘레 높이표(빙 둘러 쓰는 256칸): r=높이 g=풀 b=숲종류 a=그늘
const M = {};
function hmap(id, cx, cy, st) { const S = 256; let m = M[id]; if (!m || m.seed !== W.seed) m = M[id] = { seed: W.seed, d: new Float32Array(S * S * 4), k: new Int32Array(S * S).fill(-1) }; const x0 = Math.floor(cx / st) - S / 2, y0 = Math.floor(cy / st) - S / 2; let n = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const X = x0 + i, Y = y0 + j, q = ((Y % S + S) % S) * S + (X % S + S) % S, key = (X & 65535) * 65536 + (Y & 65535) | 0; if (m.k[q] === key) continue; m.k[q] = key; n++; const x = X * st, y = Y * st, h = W.height(x, y); m.d[q * 4] = h; if (st > 2) continue; const sx = W.height(x + .5, y) - h, sy = W.height(x, y + .5) - h, sl = Math.sqrt(sx * sx + sy * sy) * 2, w2 = mat(x, y, h, sl); let s = 0; for (let e = 0; e < 8; e++) s += w2[e]; m.d[q * 4 + 1] = Math.min(1, ((w2[0] * 1.25 + w2[5] * .35 + w2[1] * .12) / s)) * (h > .35 ? 1 : 0) * (mat.tr > .3 ? .12 : 1); m.d[q * 4 + 2] = mat.b; m.d[q * 4 + 3] = mat.cv; } return n ? m.d.slice() : null; }
self.FWK = { node, hmap, N };
if (typeof importScripts === 'function') self.onmessage = e => { const m = e.data; if (m.k === 'seed') { W.setSeed(m.seed); for (const i in M) delete M[i]; } else if (m.k === 'node') { const r = node(m.x, m.y, m.s); r.id = m.id; r.k = 'node'; self.postMessage(r, [r.p.buffer, r.nr.buffer, r.a.buffer, r.b.buffer, r.c.buffer]); } else if (m.k === 'hm') { const d = hmap(m.id, m.x, m.y, m.st); self.postMessage({ k: 'hm', id: m.id, d }, d ? [d.buffer] : []); } };
})();
