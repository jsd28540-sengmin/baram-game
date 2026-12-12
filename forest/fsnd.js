// 예정의 숲 사운드 — 배경음악·효과음은 모두 CC0(퍼블릭 도메인) 음원(../sfx/CREDITS.txt),
// 땅파기·물소리·찌 입질·벌 소리는 코드로 직접 만든 소리 (저작권 없음)
(function () {
const S = window.FS;
let ctx = null, master, sfxG, bgmG; const buf = {}, pend = {}, last = {};
let mode = 2; try { const v = localStorage.getItem('forest_snd'); if (v !== null) mode = +v; } catch (e) { } // 2 전체, 1 효과음만, 0 끔
let cur = null, curName = null, want = 'bgm_title';
const SFX = ['swing', 'hit', 'crit', 'hurt', 'die', 'pickup', 'click', 'open', 'close', 'door', 'anvil', 'error', 'levelup', 'rare', 'bossin', 'dead', 'potion', 'buff', 'heal', 'coin'];
const VOL = { swing: .45, hit: .45, crit: .6, hurt: .6, die: .5, pickup: .5, click: .3, open: .5, close: .45, door: .55, anvil: .55, error: .4, levelup: .65, rare: .7, bossin: .8, dead: .7, potion: .55, buff: .5, heal: .5, coin: .5 };
const load = n => { if (buf[n] || pend[n] || !ctx) return pend[n]; pend[n] = fetch('../sfx/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { buf[n] = b; return b; }).catch(() => { delete pend[n]; }); return pend[n]; };
const unlock = () => {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); sfxG = ctx.createGain(); sfxG.connect(master); bgmG = ctx.createGain(); bgmG.gain.value = .3; bgmG.connect(master); SFX.forEach(load); setBgm(want, true); }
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
const SYN = {
  dig() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.3); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 300; const g = ctx.createGain(); env(g, t, 0.01, 0.55, 0.22); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); },
  splash() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.6); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.5); const g = ctx.createGain(); env(g, t, 0.01, 0.5, 0.5); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); SYN.plop(0.05); },
  plop(dl) { const t = ctx.currentTime + (dl || 0), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.12); const g = ctx.createGain(); env(g, t, 0.005, 0.35, 0.14); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 0.2); },
  bite() { SYN.plop(0); SYN.plop(0.13); },
  bees() { const t = ctx.currentTime, o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 210; lfo.frequency.value = 23; lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; const g = ctx.createGain(); env(g, t, 0.08, 0.12, 0.9); o.connect(f); f.connect(g); g.connect(sfxG); o.start(t); lfo.start(t); o.stop(t + 1.1); lfo.stop(t + 1.1); },
  rustle() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.35); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = ctx.createGain(); env(g, t, 0.03, 0.25, 0.28); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); },
  cast() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise(0.3); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.25); const g = ctx.createGain(); env(g, t, 0.02, 0.2, 0.25); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); }
};
function syn(n) { if (!mode || !ctx) return; const t = performance.now(); if (t - (last['~' + n] || 0) < 60) return; last['~' + n] = t; try { SYN[n](); } catch (e) { } }
function setBgm(n, force) {
  want = n; if (!ctx) return; if (n === curName && !force) return;
  const old = cur; curName = n; cur = null;
  if (old) { try { old.g.gain.setTargetAtTime(0, ctx.currentTime, .6); old.s.stop(ctx.currentTime + 3); } catch (e) { } }
  if (!n || mode < 2) return;
  load(n).then(b => { if (!b || curName !== n || cur) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, .9); s.connect(g); g.connect(bgmG); s.start(0); cur = { s, g }; });
}
function setMode(m) { mode = m; try { localStorage.setItem('forest_snd', m); } catch (e) { } const w = want; curName = null; setBgm(mode === 2 ? w : null, true); want = w; }
window.FSND = { play, syn, bgm: setBgm, mode: () => mode, setMode };
// ── 받은 정보에 소리 붙이기 ──
const near = (x, y) => Math.abs(x - S.x) < 520 && Math.abs(y - S.y) < 700;
const orig = window.FONMSG;
let kingSeen = false;
window.FONMSG = m => {
  orig(m);
  try {
    switch (m.t) {
      case 's': for (const f of m.fx || []) { if (!near(f.x, f.y)) continue;
        if (f.k === 'swing') play('swing', Math.hypot(f.x - S.x, f.y - S.y + 30) < 70 ? 1 : .5);
        else if (f.k === 'dmg') play(f.me ? 'hurt' : (f.v >= 20 ? 'crit' : 'hit'), f.me ? .9 : .8);
        else if (f.k === 'poof') play('die', .6);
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
      case 'got': if (m.src === 'rare' || m.src === 'chest' || m.src === 'wchest' || m.src === 'meteor') play('rare'); else if (m.src === 'dis') play('anvil', .8); else if (m.src === 'craft') play('anvil', .7); else if (m.src === 'fish') play('coin', .6); else if (m.src !== 'dig' && m.src !== 'gather') play('pickup', .7); break;
      case 'act': if (m.k === 'dig') { syn('dig'); setTimeout(() => S.act && S.act.k === 'dig' && syn('dig'), Math.min(900, (m.dur || 1000) / 2)); } else if (m.k === 'gather') syn('rustle'); else if (m.k === 'fish') syn('cast'); break;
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
  if (!S.ready) return setBgm('bgm_title');
  if (S.inT) return setBgm('bgm_town');
  if ([...S.Z.values()].some(z => z.z === 'zk') || ([...S.A.values()].some(a => a.sp === 'awolf') )) return setBgm('bgm_boss');
  setBgm(S.tm >= (S.NIGHT0 || 0.7) - 0.02 ? 'bgm_night' : 'bgm_field');
}, 1000);
// 버튼 누르는 소리
addEventListener('click', e => { if (e.target.closest && e.target.closest('.btn,.mb,.tab,.sl,.eqs,.gopt')) play('click'); }, true);
})();
