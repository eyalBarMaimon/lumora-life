// Keeps the picture sharp and the movement smooth. The picture starts with full sharpness and keeps it when there is room (finer than the screen itself on ordinary monitors,
// so that edges and small letters are clean). When the game is slow it first saves work that nobody sees (shadows are redrawn every second or
// third frame, far characters are left out a little earlier). Only if the graphics card itself is the problem is the resolution lowered, never
// below the real pixels of the screen on a normal device, and it always comes back when there is room again.
import { Q } from '../world/mats.js';
// how many pictures a second this screen can show at all (some screens and remote desktops show only 30): measured before the city is loaded
export const screen = { hz: 60 };
if (typeof requestAnimationFrame === 'function') { const a = []; let l = 0; const f = (n) => { if (l && n - l < 200) a.push(n - l); l = n; if (a.length < 40) return requestAnimationFrame(f); a.sort((x, y) => x - y); screen.hz = Math.max(24, Math.min(60, 1000 / a[10])); }; requestAnimationFrame(f); }
export const AREA = 9.4e6;   // the most pixels ever drawn
export function sharpest(level, dpr, w, h) { const want = level === 'low' ? Math.min(dpr, 1) : level === 'medium' ? Math.min(dpr, 1.5) : dpr < 1.4 ? Math.max(1, dpr) * 1.5 : Math.min(dpr, 2); return Math.min(want, Math.max(1, Math.sqrt(AREA / Math.max(1, w * h)))); }
export function createQuality(renderer, level) {
  // when the memory of the graphics card is full (other programs use it as well) every picture takes a second: then much smaller pictures free a lot of it at once
  let cap = 9, capT = 0, slow = [];
  const top = () => Math.min(cap, sharpest(level, devicePixelRatio, innerWidth, innerHeight)), floor = () => (level === 'low' ? 0.85 : Math.min(top(), Math.max(0.9, devicePixelRatio * 0.62)));
  let cur = top(), save = 1, n = 0, t0 = performance.now(), lastT = t0, trial = null, stuck = 0, calm = 0, good = 0, frame = 0; renderer.setPixelRatio(cur); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const set = (v) => { cur = Math.min(top(), Math.max(floor(), v)); if (Math.abs(renderer.getPixelRatio() - cur) > 0.005) renderer.setPixelRatio(cur); }, setSave = (v) => { save = Math.max(0, Math.min(3, v)); Q.far = [1, 0.88, 0.75, 0.6][save]; };
  const self = {
    get state() { return { ratio: cur, top: top(), floor: floor(), save }; },
    resize() { set(cur); },
    // before every picture
    before() { frame++; renderer.shadowMap.needsUpdate = frame % [1, 2, 3, 5][save] === 0; },
    // after every picture; judge(fps) is separate so that it can be tested
    after() { const now = performance.now(); if (now - lastT > 400) { if (!document.hidden && now - lastT < 6000) self.choke(now); if (now - lastT > 700) { n = 0; t0 = now; } } lastT = now; n++; const time = (now - t0) / 1000; if (time < 3) return; const fps = n / time; n = 0; t0 = now; if (!document.hidden) self.judge(fps); },
    choke(now) { slow = slow.filter((t) => now - t < 15000); slow.push(now); if (slow.length < 5) return; slow = []; trial = null; const low = level === 'low' ? 0.6 : 0.8; if (cap > low) cap = Math.max(low, Math.min(cap, cur) * 0.7); capT = now + 240000; setSave(Math.max(2, save)); cur = Math.min(cur, cap); renderer.setPixelRatio(cur); },
    judge(real) {
      if (cap < 9 && performance.now() > capT && real > screen.hz * 0.9) cap = 9;
      const fps = Math.min(60, real * 60 / screen.hz);   // 60 = as smooth as this screen can be
      stuck = Math.max(0, stuck - 1); calm = Math.max(0, calm - 1);
      if (trial) { const t = trial; trial = null; if (fps < t.fps * 1.12) { set(t.from); stuck = 40; return; } }   // fewer pixels did not help: give the sharpness back
      if (fps < 34) { good = 0; if (save < 2) return setSave(save + 1); if (!stuck && cur > floor() + 0.01) { trial = { fps, from: cur }; calm = 30; set(Math.min(cur - 0.1, cur * Math.max(0.6, Math.sqrt(fps / 48)))); } else if (fps < 26) setSave(3); }
      else if (fps > 54) { if (++good < 3) return; good = 0; if (save > 1) setSave(save - 1); else if (cur < top() - 0.01 && !calm) set(cur + 0.25); else if (fps > 57 && save && !calm) setSave(save - 1); } else good = 0;   // a new size of picture is a small hitch, so it goes up slowly and rests after it had to go down
    },
  };
  return self;
}
