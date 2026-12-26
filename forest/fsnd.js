// 예정의 숲 사운드 — 배경음악·효과음은 모두 CC0(퍼블릭 도메인) 음원(../sfx/CREDITS.txt),
// 땅파기·물소리·찌 입질·벌 소리는 코드로 직접 만든 소리 (저작권 없음)
(function () {
const S = window.FS;
let ctx = null, master, sfxG, bgmG; const buf = {}, pend = {}, last = {};
let mode = 2; try { const v = localStorage.getItem('forest_snd'); if (v !== null) mode = +v; } catch (e) { } // 2 전체, 1 효과음만, 0 끔
let cur = null, curName = null, want = 'f_title';
const BGM = { f_day: 121.9047619, f_title: 60.95238095, f_night: 106.66666667, f_tent: 75.78945578, f_danger: 53.33333333 }; // 직접 만든 배경음악 (.lock/make/music.py), 숫자 = 한 바퀴 길이(초)
const SFX = ['swing', 'hit', 'crit', 'hurt', 'die', 'pickup', 'click', 'open', 'close', 'door', 'anvil', 'error', 'levelup', 'rare', 'bossin', 'dead', 'potion', 'buff', 'heal', 'coin'];
const VOL = { swing: .45, hit: .45, crit: .6, hurt: .6, die: .5, pickup: .5, click: .3, open: .5, close: .45, door: .55, anvil: .55, error: .4, levelup: .65, rare: .7, bossin: .8, dead: .7, potion: .55, buff: .5, heal: .5, coin: .5 };
const load = n => { if (buf[n] || pend[n] || !ctx) return pend[n]; pend[n] = (BGM[n] ? FA.bin('bgm/' + n.slice(2) + '.mp3') : fetch('../sfx/' + n + '.mp3').then(r => r.arrayBuffer())).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { buf[n] = b; return b; }).catch(() => { delete pend[n]; }); return pend[n]; };
const unlock = () => {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); sfxG = ctx.createGain(); sfxG.connect(master); bgmG = ctx.createGain(); bgmG.gain.value = .42; bgmG.connect(master); SFX.forEach(load); setBgm(want, true); try { ambInit(); } catch (e) { } }
  if (ctx.state === 'suspended') ctx.resume();
  try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) { }
};
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, unlock, true));
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
function play(n, vol, rate) {
  if (!mode || !ctx) return; if (!buf[n]) { load(n); return; }
  const t = performance.now(); if (t - (last[n] || 0) < 50) return; last[n] = t;
  const s = ctx.createBufferSource(); s.buffer = buf[n]; s.playbackRate.value = rate || (0.94 + Math.random() * 0.12);
  const g = ctx.createGain(); g.gain.value = (VOL[n] || .5) * (vol == null ? 1 : vol); s.connect(g); g.connect(sfxG); s.start(0);
}
// ── 코드로 만드는 소리 ──
function noise(dur) { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = l * 3.5; } return b; }
function env(g, t0, a, peak, dec) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dec); }
const hit = (f0, f1, q, vol, d, ty) => { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(d + .1); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.value = f0; const g = ctx.createGain(); env(g, t, .003, vol, d); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); const o = ctx.createOscillator(), h = ctx.createGain(); o.type = ty; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f1 * .6, t + d); env(h, t, .002, vol * .5, d * .8); o.connect(h); h.connect(sfxG); o.start(t); o.stop(t + d + .1); };
const SYN = {
  chop() { hit(900 + Math.random() * 200, 170, 1.2, .8, .13, 'triangle'); }, clink() { hit(2600 + Math.random() * 500, 1250, 3, .45, .16, 'triangle'); }, page() { hit(3200, 420, .8, .1, .06, 'sine'); }, heli(v) { hit(130, 62, 1, .5 * (v || .5), .07, 'sine'); },
  chap() { const t = ctx.currentTime; [55, 82.4, 110.3].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .985, t + 3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3 / (i + 1), t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 3.4); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 3.6); }); },
  dig() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.3); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 300; const g = ctx.createGain(); env(g, t, 0.01, 0.55, 0.22); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); },
  splash() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.6); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.5); const g = ctx.createGain(); env(g, t, 0.01, 0.5, 0.5); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); SYN.plop(0.05); },
  plop(dl) { const t = ctx.currentTime + (dl || 0), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.12); const g = ctx.createGain(); env(g, t, 0.005, 0.35, 0.14); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 0.2); },
  bite() { SYN.plop(0); SYN.plop(0.13); },
  bees() { const t = ctx.currentTime, o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 210; lfo.frequency.value = 23; lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; const g = ctx.createGain(); env(g, t, 0.08, 0.12, 0.9); o.connect(f); f.connect(g); g.connect(sfxG); o.start(t); lfo.start(t); o.stop(t + 1.1); lfo.stop(t + 1.1); },
  rustle() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.35); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = ctx.createGain(); env(g, t, 0.03, 0.25, 0.28); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); },
  cast() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.3); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.25); const g = ctx.createGain(); env(g, t, 0.02, 0.2, 0.25); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); }
};
function syn(n, a, b) { if (!mode || !ctx) return; const t = performance.now(); if (t - (last['~' + n] || 0) < 60) return; last['~' + n] = t; try { SYN[n](a, b); } catch (e) { } }
// ── 숲 소리: 바람·비·물·새·풀벌레·천둥·발소리·짐승 소리 (모두 코드로 만든 소리) ──
let NB = null; const nb = () => NB || (NB = noise(2.5)); let WN2 = null; const wn = () => { if (WN2) return WN2; const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return WN2 = b; };
const burst = (buf2, type, f0, f1, dur, vol, q, pan) => { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf2; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); env(g, t, .008, vol, dur); s.connect(f); f.connect(g); out(g, pan); s.start(t, Math.random()); s.stop(t + dur + .1); };
const out = (g, pan) => { if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(sfxG); } else g.connect(sfxG); };
const tone = (type, f0, f1, dur, vol, pan, dl, at) => { const t = ctx.currentTime + (dl || 0), o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); env(g, t, at || .012, vol, dur); o.connect(g); out(g, pan); o.start(t); o.stop(t + dur + (at || .02) + .05); };
const growl = (f, dur, vol, pan, wob) => { const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .72, t + dur); o2.frequency.value = f * .503; l.frequency.value = wob || 26; lg.gain.value = f * .22; l.connect(lg); lg.connect(o.frequency); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 5, t); fl.frequency.linearRampToValueAtTime(f * 3, t + dur); env(g, t, .09, vol, dur); o.connect(fl); o2.connect(fl); fl.connect(g); out(g, pan); for (const q of [o, o2, l]) { q.start(t); q.stop(t + dur + .3); } };
Object.assign(SYN, {
  step(b) { const v = .16 + Math.random() * .05; if (b === 6) burst(wn(), 'bandpass', 2600, 1500, .13, v * .6, 1.2); else if (b === 7) burst(wn(), 'bandpass', 1500, 700, .06, v * .75, 1); else if (b === 5) burst(nb(), 'lowpass', 700, 240, .16, v * 2.3); else { burst(nb(), 'lowpass', 900, 260, .1, v * 1.7); burst(wn(), 'highpass', 3800, 5200, .09, v * .3); } },
  wade() { burst(wn(), 'bandpass', 900, 420, .26, .2, .9); }, swim() { burst(wn(), 'bandpass', 700, 300, .5, .16, .8); }, land() { burst(nb(), 'lowpass', 500, 120, .18, .9); burst(wn(), 'highpass', 3000, 4600, .1, .1); },
  growl(p, v) { growl(92, .85, .4 * v, p, 27); }, roar(p, v) { growl(66, 1.6, .62 * v, p, 19); burst(nb(), 'bandpass', 500, 240, 1.3, .6 * v, .8, p); }, hiss(p, v) { burst(wn(), 'highpass', 5200, 6400, .8, .22 * v, 1, p); }, moan(p, v) { growl(118 + Math.random() * 30, 1.3, .2 * v, p, 7); },
  howl(p, v) { tone('sine', 330, 620, .5, .001, p); const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o2.type = 'sine'; for (const [q, m] of [[o, 1], [o2, 2.01]]) { q.frequency.setValueAtTime(290 * m, t); q.frequency.exponentialRampToValueAtTime(590 * m, t + .7); q.frequency.setValueAtTime(590 * m, t + 1.5); q.frequency.exponentialRampToValueAtTime(360 * m, t + 2.7); } env(g, t, .5, .24 * v, 2.3); o.connect(g); o2.connect(g); out(g, p); o.start(t); o2.start(t); o.stop(t + 3); o2.stop(t + 3); },
  thunder(d) { const v = Math.max(.12, 1 - d / 170); setTimeout(() => { if (!ctx) return; if (d < 45) burst(wn(), 'highpass', 1800, 500, .22, .5 * v); burst(nb(), 'lowpass', 420, 60, 2.6, 2.4 * v); setTimeout(() => burst(nb(), 'lowpass', 200, 50, 2.2, 1.5 * v), 350); }, Math.min(2600, d * 9)); },
  bird(p, v) { const k = Math.floor(Math.random() * 5), f = 2300 + Math.random() * 1700; if (k === 0) for (let i = 0; i < 4; i++) tone('sine', f, f * 1.25, .07, .05 * v, p, i * .12); else if (k === 1) { tone('sine', f * 1.2, f * .85, .22, .05 * v, p); tone('sine', f * .95, f * 1.1, .2, .045 * v, p, .3); } else if (k === 2) for (let i = 0; i < 9; i++) tone('sine', f * (1 + (i % 2) * .12), f * 1.05, .035, .035 * v, p, i * .055); else if (k === 3) { tone('triangle', 620, 560, .22, .06 * v, p); tone('triangle', 500, 470, .34, .06 * v, p, .34); } else for (let i = 0; i < 3; i++) tone('sine', f * 1.3, f * .8, .1, .045 * v, p, i * .2); },
  owl(p, v) { tone('sine', 410, 380, .3, .075 * v, p, 0, .05); tone('sine', 400, 350, .62, .085 * v, p, .5, .06); }, cricket(p, v) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tone('sine', 4300, 4350, .022, .017 * v, p, i * .26 + j * .035); }, frog(p, v) { for (let i = 0; i < 2; i++) growl(160, .13, .07 * v, p, 60); },
  stab() { burst(nb(), 'lowpass', 1500, 240, .13, 1.5); burst(wn(), 'bandpass', 2600, 900, .1, .28, 1.2); tone('triangle', 190, 90, .08, .22); }, toss() { burst(wn(), 'bandpass', 1500, 520, .24, .2, .7); setTimeout(() => { burst(nb(), 'lowpass', 800, 200, .16, .9); for (let i = 0; i < 4; i++) setTimeout(() => burst(wn(), 'bandpass', 1800 + Math.random() * 900, 900, .04, .07, 2), 40 + i * 45 * Math.random() * 2); }, 260); },
  heart(v) { for (const [d, f, k] of [[0, 58, 1], [.24, 50, .75]]) tone('sine', f * 1.5, f, .16, .75 * v * k, 0, d); },
  breath(p, v) { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = wn(); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(980, t + .9); f.frequency.linearRampToValueAtTime(420, t + 2.3); const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.17 * v, t + .8); g.gain.linearRampToValueAtTime(.02 * v, t + 1.15); g.gain.linearRampToValueAtTime(.2 * v, t + 1.6); g.gain.linearRampToValueAtTime(.0001, t + 2.5); s.connect(f); f.connect(g); out(g, p); s.start(t); s.stop(t + 2.6); },
  whisper(p, v) { const t0 = ctx.currentTime; let d = 0; for (let i = 0; i < 9; i++) { const s = ctx.createBufferSource(); s.buffer = wn(); const f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(), L = .07 + Math.random() * .13; f.type = 'bandpass'; f.Q.value = 5; f.frequency.value = 900 + Math.random() * 1500; f2.type = 'highpass'; f2.frequency.value = 700; g.gain.setValueAtTime(.0001, t0 + d); g.gain.linearRampToValueAtTime(.4 * v, t0 + d + L * .4); g.gain.linearRampToValueAtTime(.0001, t0 + d + L); s.connect(f); f.connect(f2); f2.connect(g); out(g, p + (Math.random() - .5) * .3); s.start(t0 + d, Math.random()); s.stop(t0 + d + L + .02); d += L * (.8 + Math.random() * .8); } },
  creak(p, v) { const t = ctx.currentTime, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), D = 1.1 + Math.random() * 1.2, F = 70 + Math.random() * 50; o.type = 'sawtooth'; o.frequency.setValueAtTime(F, t); o.frequency.linearRampToValueAtTime(F * 1.9, t + D * .6); o.frequency.linearRampToValueAtTime(F * 1.2, t + D); l.type = 'square'; l.frequency.setValueAtTime(9, t); l.frequency.linearRampToValueAtTime(26, t + D); lg.gain.value = F * .5; l.connect(lg); lg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(620, t); f.frequency.linearRampToValueAtTime(1150, t + D); env(g, t, .15, .32 * v, D); o.connect(f); f.connect(g); out(g, p); o.start(t); l.start(t); o.stop(t + D + .4); l.stop(t + D + .4); },
  snap(p, v) { burst(wn(), 'bandpass', 2600, 700, .05, .7 * v, 1.6, p); setTimeout(() => ctx && burst(wn(), 'bandpass', 1700, 500, .07, .4 * v, 1.6, p), 70 + Math.random() * 90); }, steps(p, v) { for (let i = 0; i < 4; i++) setTimeout(() => { if (ctx) { burst(nb(), 'lowpass', 520, 180, .13, 1.1 * v * (1 - i * .12), .7, p + i * .1); burst(wn(), 'highpass', 3200, 4600, .08, .09 * v, .8, p); } }, i * (520 + Math.random() * 60)); },
  scream(p, v) { const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; for (const [q, m] of [[o, 1], [o2, 1.498]]) { q.frequency.setValueAtTime(420 * m, t); q.frequency.exponentialRampToValueAtTime(930 * m, t + .45); q.frequency.setValueAtTime(900 * m, t + .8); q.frequency.exponentialRampToValueAtTime(330 * m, t + 2.1); } f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.value = 1100; env(g, t, .3, .16 * v, 1.9); o.connect(f); o2.connect(f); f.connect(g); out(g, p); burst(wn(), 'bandpass', 1500, 700, 1.6, .05 * v, 1, p); o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + 2.5); },
  dread(p, v) { const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(160, t); f.frequency.linearRampToValueAtTime(420, t + 4); f.frequency.linearRampToValueAtTime(120, t + 8); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.3 * v, t + 3.6); g.gain.linearRampToValueAtTime(.0001, t + 8.5); for (const F of [55, 58.2, 82.6, 87.4]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(F, t); o.frequency.linearRampToValueAtTime(F * .94, t + 8); o.connect(f); o.start(t); o.stop(t + 8.6); } f.connect(g); out(g, p); }, crow(p, v) { for (let i = 0; i < 3; i++) setTimeout(() => ctx && growl(430, .2, .13 * v, p, 70), i * 330); },
  knock(p, v) { for (let i = 0; i < 7; i++) tone('triangle', 900, 500, .025, .09 * v, p, i * .06); }, find() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .5, .12, 0, i * .11)); }, crack() { burst(wn(), 'bandpass', 1900, 900, .05, .3, 2); }
});
let AMB = null; function ambInit() { const mk = (b, type, f, q) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .6; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(0, Math.random() * 2); return { fl, g }; }; AMB = { wind: mk(nb(), 'bandpass', 420, .5), leaf: mk(wn(), 'bandpass', 3100, .5), rain: mk(wn(), 'bandpass', 1900, .35), rain2: mk(nb(), 'lowpass', 900), water: mk(wn(), 'bandpass', 760, .7), fire: mk(nb(), 'bandpass', 900, .8) }; }
let ambT = 0, wat = 0; setInterval(() => { if (!AMB || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime, set = (k, v) => AMB[k].g.gain.setTargetAtTime(mode ? v : 0, t, .8), on = S.ready || window.FR && FR.ready, R = window.FR || {}, k = S.wx ? S.wx[0] : 'clear', inT = !!S.inT, mf = inT ? .35 : 1, wv = { clear: .16, cloud: .24, fog: .07, rain: .26, storm: .75, snow: .3 }[k] || .16, gust = .75 + Math.sin(performance.now() / 5200) * .25 + Math.sin(performance.now() / 2100) * .12, high = S.z > 28 ? .25 : 0;
  if (!on) return; AMB.wind.fl.frequency.setTargetAtTime(330 + 240 * gust + (k === 'storm' ? 200 : 0), t, 1); set('wind', (wv + high) * gust * .8 * mf); set('leaf', wv * gust * .055 * (S.cover > .3 ? 1 : .4) * mf); const rk = (k === 'rain' ? .35 + (S.wx[1] || 0) * .5 : k === 'storm' ? 1 : 0) * (S.indoor ? .4 : 1); set('rain', rk * .13 * mf); set('rain2', rk * .5 * (inT ? .8 : 1));
  if (++ambT % 3 === 0 && window.FW && S.ready && !inT) { wat = 0; for (let r = 2; r <= 26 && !wat; r += 4) for (let a = 0; a < 8; a++) if (FW.height(S.x / 40 + Math.cos(a * .785) * r, S.y / 40 + Math.sin(a * .785) * r) < -.3) { wat = 1 - r / 30; break; } } set('water', inT ? 0 : wat * .06); let fd = 1e9; for (const b of S.B || []) if (b.t === 'campfire') fd = Math.min(fd, Math.hypot(b.x - S.x, b.y - S.y)); set('fire', inT ? 0 : Math.max(0, 1 - fd / 420) * .3); if (fd < 400 && !inT && Math.random() < .4) syn('crack');
  if (inT || !mode) return; const night = R.night > .55, p = Math.random() * 1.8 - .9, v = .4 + Math.random() * .6, b = S.biome, wet = rk > .2; if (!night && !wet && b !== 8 && b !== 6 && Math.random() < (b === 7 ? .12 : .42)) syn(Math.random() < .07 ? 'knock' : 'bird', p, v); if (night && !wet && b !== 6 && Math.random() < .75) syn('cricket', p, v); if (night && Math.random() < .035) syn('owl', p, v); if (b === 5 && Math.random() < .3) syn('frog', p, v); if (b === 8 && Math.random() < .03) syn('moan', p, .3); if (night && Math.random() < .006) syn('howl', p, .2);
  // 밤 공포 분위기: 바람 속 속삭임·숨소리·나무 삐걱·뒤에서 나는 발소리·먼 비명·낮은 울림, 좀비가 가까우면 심장 소리
  const T = performance.now(), dk = night || b === 8, bm = S.bm ? 1.7 : 1, far = 1 - Math.min(1, fd / 900) * .0; if (dk && !inT) { let zd = 1e9, zp = 0; for (const z of S.Z.values()) { const d = Math.hypot(z.rx - S.x, z.ry - S.y); if (d < zd) { zd = d; zp = panOf(z.rx, z.ry); } } const near2 = Math.max(0, 1 - zd / 900); if (T > hbT && (near2 > .12 || S.hp < S.hpM * .3)) { hbT = T + 1150 - near2 * 560; syn('heart', .35 + near2 * .65); } if (near2 > .2 && Math.random() < .16) syn('breath', zp, .5 + near2 * .7);
    if (T > hrT) { const safe = fd < 420, L = safe ? [['creak', 3], ['snap', 2], ['owl', 3]] : [['whisper', 3], ['creak', 4], ['snap', 4], ['steps', 3], ['breath', 2.4], ['scream', S.day > 1 || S.bm ? 1.4 : .6], ['dread', 3], ['crow', 1.4], ['moan', 2.4], ['howl', 1.6]]; let r = Math.random() * L.reduce((x, y) => x + y[1], 0), n = 'creak'; for (const [k2, w] of L) { r -= w; if (r <= 0) { n = k2; break; } } const side = (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .5); syn(n, side, n === 'howl' ? .45 : n === 'moan' ? .5 : .55 + Math.random() * .45); hrT = T + (safe ? 14000 : 5200 + Math.random() * 8500) / bm; } } }, 500); let hrT = 0, hbT = 0;
window.FH && (FH.snd = (n, a) => { if (n === 'swing') play('swing', .8); else syn(n, a); });
function setBgm(n, force) {
  want = n; if (!ctx) return; if (n === curName && !force) return;
  const old = cur; curName = n; cur = null;
  if (old) { try { old.g.gain.setTargetAtTime(0, ctx.currentTime, .6); old.s.stop(ctx.currentTime + 3); } catch (e) { } }
  if (!n || mode < 2) return;
  load(n).then(b => { if (!b || curName !== n || cur) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; if (BGM[n]) { s.loopStart = .25; s.loopEnd = .25 + BGM[n]; } const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime({ f_night: .6, f_danger: .9 }[n] || 1, ctx.currentTime, 1.6); s.connect(g); g.connect(bgmG); s.start(0); cur = { s, g }; });
}
function setMode(m) { mode = m; try { localStorage.setItem('forest_snd', m); } catch (e) { } const w = want; curName = null; setBgm(mode === 2 ? w : null, true); want = w; }
// 통기타 줄 튕기는 소리: 직접 계산해서 만듦
const PK = {}; const pluck = (m, v) => { if (!mode || !ctx) return; let b = PK[m]; if (!b) { const sr = ctx.sampleRate, n = Math.floor(sr * 1.3), N = Math.round(sr / (440 * Math.pow(2, (m - 69) / 12))), r = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { l = l * .45 + (Math.random() * 2 - 1) * .55; r[i] = l; } b = PK[m] = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); for (let i = 0, k = 0; i < n; i++) { const j = (k + 1) % N; d[i] = r[k] * Math.min(1, (n - i) / 3000); r[k] = (r[k] + r[j]) * .4985; k = j; } } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = v * 1.1; s.connect(g); g.connect(sfxG); s.start(); };
window.FSND = { pluck, _s: SYN, play, syn, bgm: setBgm, mode: () => mode, setMode };
// ── 받은 정보에 소리 붙이기 ──
const near = (x, y) => Math.hypot(x - S.x, y - S.y) < 1500, vd = (x, y, r) => Math.max(0, 1 - Math.hypot(x - S.x, y - S.y) / (r || 1500)), panOf = (x, y) => { const a = Math.atan2(x - S.x, -(y - S.y)) + (S.yaw || 0); return Math.sin(a) * .8; };
const orig = window.FONMSG;
let kingSeen = false;
window.FONMSG = m => {
  orig(m);
  try {
    switch (m.t) {
      case 's': for (const f of m.fx || []) { if (S.inT) continue; if (f.k === 'bolt') { syn('thunder', Math.hypot(f.x - S.x, f.y - S.y) / 40); continue; } if (f.k === 'howl') { syn('howl', panOf(f.x, f.y), .5 + vd(f.x, f.y, 6000) * .6); continue; } if (!near(f.x, f.y)) continue; const q = vd(f.x, f.y);
        if (['growl', 'roar', 'hiss', 'moan'].includes(f.k)) { syn(f.k, panOf(f.x, f.y), .3 + q); continue; }
        if (f.k === 'swing') { if (f.by !== S.id) play('swing', .5 * q); }
        else if (f.k === 'dmg') play(f.me ? 'hurt' : (f.v >= 20 ? 'crit' : 'hit'), (f.me ? .9 : .8) * (.25 + q * .75));
        else if (f.k === 'poof' || f.k === 'dead') play('die', .6 * (.2 + q));
        else if (f.k === 'dirt') syn('dig');
        else if (f.k === 'splash') syn('splash');
        else if (f.k === 'bees') syn('bees');
        else if (f.k === 'eat') play('potion', .7);
        else if (f.k === 'heart') play('buff', .6);
        else if (f.k === 'leaf') syn('rustle');
        else if (f.k === 'spark') play('buff', .55);
        else if (f.k === 'meteor') play('bossin', .6); }
        { const k = m.Z && m.Z.some(z => z.z === 'zk'); if (k && !kingSeen) play('bossin'); kingSeen = !!k; }
        break;
      case 'got': if (m.src === 'dragon') { play('levelup'); play('rare'); } else if (m.src === 'rare' || m.src === 'chest' || m.src === 'wchest' || m.src === 'meteor') play('rare'); else if (m.src === 'dis') play('anvil', .8); else if (m.src === 'craft') play('anvil', .7); else if (m.src === 'fish') play('coin', .6); else if (m.src !== 'dig' && m.src !== 'gather') play('pickup', .7); break;
      case 'act': if (m.k === 'gather' || m.k === 'sr') syn('rustle'); else if (m.k === 'fish') syn('cast'); break;
      case 'bite': syn('bite'); break;
      case 'tent': if (!S._sndIn) play('door'); S._sndIn = 1; break;
      case 'me': if (!m.inT && S._sndIn) { play('door', .7); S._sndIn = 0; } if (S._hpPrev > 0 && m.hp <= 0) play('dead'); S._hpPrev = m.hp; break;
      case 'morning': play('levelup', .8); break;
      case 'tamed': play('levelup'); break;
      case 'msg': if (m.c === '#ffb4b4') play('error', .6); else if (/자랐어요/.test(m.m)) play('levelup', .8); break;
      case 'trade': if (m.done) play('coin'); break;
      case 'ench': setTimeout(() => play(m.ok ? 'levelup' : m.broke ? 'dead' : 'error', m.ok ? .9 : .7), 900); play('anvil', .8); break;
    }
  } catch (e) { }
};
// 배경음악: 첫 화면 → 낮 숲 → 밤 → 텐트 안 → 좀비 왕
setInterval(() => {
  if (!S.ready) return setBgm('f_title'); if (S.inT) return setBgm(FSND.duck ? null : 'f_tent');
  if ([...S.Z.values()].some(z => z.z === 'zk') || [...S.A.values()].some(a => a.sp === 'awolf' && a.ag)) return setBgm('f_danger');
  setBgm(S.tm >= (S.NIGHT0 || 0.64) - 0.015 && S.tm < .975 ? 'f_night' : 'f_day');
}, 1000);
// 버튼 누르는 소리
addEventListener('click', e => { if (e.target.closest && e.target.closest('.btn,.mb,.tab,.sl,.eqs,.gopt')) play('click'); }, true);
})();
