// Film music and sound, played live: every mood has its own tempo, chords and melody; the actors "talk" in little cartoon voices.
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MOODS = {
  calm: { bpm: 66, ch: [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]], lead: [76, -1, 79, -1, 74, -1, 72, -1, 72, -1, 76, 74, 71, -1, -1, -1], pad: 0.05, vol: 0.09 },
  hope: { bpm: 84, ch: [[41, 57, 60, 65], [43, 59, 62, 67], [48, 60, 64, 67], [45, 57, 60, 64]], lead: [72, 77, 76, 72, 74, 79, 77, 74, 76, 79, 84, 79, 76, 72, 74, 76], pad: 0.05, vol: 0.09, bass: 1 },
  sad: { bpm: 56, ch: [[45, 57, 60, 64], [41, 53, 57, 60], [38, 57, 62, 65], [40, 56, 59, 64]], lead: [76, -1, -1, 72, 77, -1, 76, -1, 74, -1, -1, 69, 71, -1, -1, -1], pad: 0.055, vol: 0.08 },
  dark: { bpm: 60, ch: [[33, 45, 52, 57], [33, 45, 51, 57], [32, 44, 52, 56], [33, 45, 48, 52]], lead: [69, -1, -1, -1, 68, -1, -1, -1, 64, -1, -1, -1, 63, -1, -1, -1], pad: 0.06, vol: 0.05 },
  run: { bpm: 132, ch: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67], [43, 55, 59, 62]], lead: [81, 79, 76, 79, 77, 76, 72, 76, 79, 76, 72, 67, 71, 74, 79, 83], pad: 0.03, vol: 0.07, bass: 2, drum: 1 },
  joy: { bpm: 116, ch: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 57, 60, 64], [41, 57, 60, 65]], lead: [84, 79, 76, 79, 83, 79, 74, 79, 81, 76, 72, 76, 77, 81, 84, 86], pad: 0.04, vol: 0.1, bass: 2, drum: 1 },
};
export function createScore(vol = 0.6) {
  let ctx = null, out = null, echo = null, mood = null, next = 0, step = 0, dead = false, noise = null;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = vol; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); echo = ctx.createDelay(1); echo.delayTime.value = 0.28; const fb = ctx.createGain(); fb.gain.value = 0.32; echo.connect(fb); fb.connect(echo); fb.connect(out); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { ctx = null; }
  const note = (f, t, dur, v, type = 'sine', wet = 0, f2 = 0, a = 0.012) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); if (wet) g.connect(echo); o.start(t); o.stop(t + dur + 0.05); };
  const hiss = (t, dur, v, f, f2 = f, type = 'bandpass') => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(q); q.connect(g); g.connect(out); s.start(t); s.stop(t + dur); };
  const run = () => {
    if (!mood) return; const M = MOODS[mood], S = 60 / M.bpm / 2; if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
    while (next < ctx.currentTime + 0.3) {
      const s8 = step % 8, ch = M.ch[Math.floor(step / 8) % 4], l = M.lead[(step % 32) >> 1];
      if (s8 === 0) ch.forEach((n, i) => { note(N(n), next, S * 8.6, M.pad * (i ? 0.7 : 1.1), 'triangle', 0, 0, S * 1.6); note(N(n) * 1.004, next, S * 8.6, M.pad * 0.4, 'sine', 0, 0, S * 2); });
      if (step % 2 === 0 && l > 0) { note(N(l), next, S * 3, M.vol, 'sine', 1); note(N(l + 12), next, S * 1.4, M.vol * 0.28, 'sine', 1); } if (M.vol > 0.06 && s8 % 2) note(N(ch[1 + (step >> 1) % 3] + 12), next, S * 1.5, M.vol * 0.3, 'triangle', 1);
      if (M.bass && s8 % (M.bass === 2 ? 2 : 4) === 0) note(N(ch[0]), next, S * 1.7, 0.16, 'triangle'); if (M.drum) { if (s8 % 4 === 0) note(140, next, 0.16, 0.3, 'sine', 0, 45, 0.004); if (s8 % 4 === 2) hiss(next, 0.12, 0.1, 1900); hiss(next, 0.04, 0.035, 8000, 8000, 'highpass'); }
      next += S; step++;
    }
  };
  const SFX = {
    fall: (t) => { note(2400, t, 1.7, 0.1, 'sine', 1, 300); hiss(t, 1.6, 0.05, 5000, 700); }, boom: (t) => { note(120, t, 0.5, 0.4, 'sine', 0, 32); hiss(t, 0.5, 0.2, 700, 120); }, shine: (t) => [84, 88, 91, 96, 100, 103].forEach((n, i) => note(N(n), t + i * 0.07, 0.8, 0.07, 'sine', 1)), pop: (t) => note(340, t, 0.12, 0.2, 'sine', 0, 900), bubble: (t) => { for (let i = 0; i < 5; i++) note(380 + i * 90, t + i * 0.09, 0.11, 0.09, 'sine', 0, 900 + i * 120); }, whoosh: (t) => hiss(t, 1.1, 0.16, 400, 2600), rocket: (t) => { hiss(t, 3.2, 0.24, 180, 900, 'lowpass'); note(60, t, 3, 0.16, 'sawtooth', 0, 110); }, whale: (t) => { note(180, t, 1.7, 0.2, 'sine', 1, 320, 0.3); note(320, t + 1.5, 1.9, 0.18, 'sine', 1, 150, 0.3); }, off: (t) => note(520, t, 1.4, 0.13, 'triangle', 1, 60), on: (t) => [60, 67, 72, 79, 84].forEach((n, i) => note(N(n), t + i * 0.1, 0.5, 0.1, 'triangle', 1)), step: (t) => note(170, t, 0.08, 0.12, 'sine', 0, 80), snip: (t) => { note(1600, t, 0.05, 0.12, 'square'); note(1200, t + 0.09, 0.05, 0.12, 'square'); }, wind: (t) => hiss(t, 3.5, 0.06, 500, 900), clap: (t) => { for (let i = 0; i < 90; i++) hiss(t + Math.random() * 3.6, 0.05, 0.03 + Math.random() * 0.06, 1000 + Math.random() * 1800); }, beat: (t) => { note(70, t, 0.18, 0.4, 'sine', 0, 45); note(62, t + 0.24, 0.2, 0.3, 'sine', 0, 40); },
  };
  return {
    mood(m) { if (m !== mood) { mood = m; step = 0; } }, sfx(k) { if (ctx && !dead && ctx.state === 'running') SFX[k]?.(ctx.currentTime + 0.01); },
    voice(p = 1) { if (!ctx || dead || ctx.state !== 'running') return; const t = ctx.currentTime + 0.01, f = 270 * p * (0.86 + Math.random() * 0.34); note(f, t, 0.1, 0.09, 'triangle', 0, f * (0.85 + Math.random() * 0.4)); note(f * 2, t, 0.07, 0.03, 'sine'); },
    tick() { if (!ctx || dead) return; if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); return; } run(); }, pause(on) { if (!ctx || dead) return; if (on) ctx.suspend(); else ctx.resume(); }, volume(v) { if (ctx && !dead) out.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.2); },
    stop() { if (!ctx || dead) return; dead = true; mood = null; try { out.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.5); } catch { /* closed */ } setTimeout(() => ctx.close().catch(() => {}), 700); },
  };
}
