// 화면 크기·가로모드: 게임이 시작되면 자동으로 가로. 폰이 세로로 잠겨 있으면 화면 전체를 돌려서 보여 줌 (아이폰 포함)
(function () {
const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const VP = window.VP = { w: innerWidth, h: innerHeight, rot: 0, want: 0, touch,
  pt: (x, y) => VP.rot ? [y, innerWidth - x] : [x, y],
  rect: el => { const r = el.getBoundingClientRect(); if (!VP.rot) return r; const l = r.top, t = innerWidth - r.right; return { left: l, top: t, width: r.height, height: r.width, right: l + r.height, bottom: t + r.width }; },
  upd() { const b = document.body, W = innerWidth, H = innerHeight, rot = VP.want && touch && W < H && !(document.activeElement && document.activeElement.id === 'nm') ? 1 : 0; VP.rot = rot; VP.w = rot ? H : W; VP.h = rot ? W : H; if (!b) return; b.classList.toggle('rot', !!rot); b.classList.toggle('land', VP.w > VP.h); if (rot) { b.style.cssText = `position:fixed;left:0;top:0;width:${H}px;height:${W}px;transform-origin:0 0;transform:translateX(${W}px) rotate(90deg)`; } else b.style.cssText = ''; },
  // 버튼을 누른 순간에 불러야 함: 안드로이드는 전체 화면 + 가로 고정, 안 되는 기기(아이폰)는 화면을 돌려서 보여 줌
  land() { VP.want = 1; if (touch) try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen, lock = () => { try { const o = screen.orientation; o && o.lock && o.lock('landscape').catch(() => { }); } catch (e) { } }; if (f && !document.fullscreenElement) { const p = f.call(d, { navigationUI: 'hide' }); p && p.then ? p.then(lock, () => { }) : lock(); } else lock(); } catch (e) { } VP.upd(); dispatchEvent(new Event('resize')); } };
addEventListener('resize', VP.upd, true); addEventListener('orientationchange', () => { setTimeout(() => dispatchEvent(new Event('resize')), 200); });
document.addEventListener('DOMContentLoaded', VP.upd);
// 돌린 화면에서는 창 안 끌어 내리기를 직접 처리 (브라우저가 방향을 헷갈리는 것 방지)
let sc = null; addEventListener('touchstart', e => { sc = null; if (!VP.rot) return; const p = e.target.closest && e.target.closest('.pb'); if (p) sc = { p, y: VP.pt(e.touches[0].clientX, e.touches[0].clientY)[1], v: 0, t: performance.now() }; }, { passive: true });
addEventListener('touchmove', e => { if (!sc) return; if (e.target.closest('canvas,input')) return; const y = VP.pt(e.touches[0].clientX, e.touches[0].clientY)[1], d = sc.y - y, t = performance.now(); sc.p.scrollTop += d; sc.v = d / Math.max(1, t - sc.t); sc.y = y; sc.t = t; if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('touchend', () => { if (!sc) return; const s = sc; sc = null; let v = s.v * 16; const go = () => { if (Math.abs(v) < .4 || sc) return; s.p.scrollTop += v; v *= .94; requestAnimationFrame(go); }; go(); }, { passive: true });
})();
