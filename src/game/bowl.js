// The rules of bowling, without a screen: what a press on the meter means, which pins fall, and the score of a short game (5 frames).
export const FRAMES = 5, GREEN = 0.085, GUTTER = 0.94;
export const PINS = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3]].map(([x, r]) => ({ x: x * 0.1525, z: -r * 0.264, r }));
// pos -1..1 on the meter (0 = the green line). how close: 1 on the line, 0 at the edge
export const closeness = (pos) => { const d = Math.abs(pos); return d <= GREEN ? 1 : Math.max(0, 1 - (d - GREEN) / (GUTTER - GREEN)); };
// how many of the pins that still stand will fall: all of them on the green line, otherwise fewer the further away
export function fallen(pos, standing) { const k = closeness(pos); if (k === 1) return standing; if (k <= 0) return 0; return Math.min(standing - 1, Math.round(standing * 0.97 * Math.pow(k, 0.8))); }
// rolls: [[10], [7, 3], [4, 5], ...]; the last frame has three balls after a strike or a spare. Returns the running total of each frame, null = still open
export function totals(rolls, n = FRAMES) {
  const flat = rolls.flat(); let i = 0, sum = 0; const out = [];
  for (let f = 0; f < n; f++) {
    const r = rolls[f]; if (!r?.length) { out.push(null); continue; } let s = null;
    if (f === n - 1) { if (full(r, true)) s = r.reduce((a, b) => a + b, 0); }
    else if (r[0] === 10) { if (flat.length > i + 2) s = 10 + flat[i + 1] + flat[i + 2]; }
    else if (r.length === 2) { if (r[0] + r[1] < 10) s = r[0] + r[1]; else if (flat.length > i + 2) s = 10 + flat[i + 2]; }
    i += r.length; if (s === null || (f && out[f - 1] === null)) out.push(null); else out.push(sum += s);
  }
  return out;
}
export const full = (r, last) => (last ? (r[0] === 10 || r[0] + r[1] === 10 ? r.length === 3 : r.length === 2) : r[0] === 10 || r.length === 2);
// what is written in the small boxes: X, /, - or a number
const second = (r, i, last) => (last ? (i === 1 ? r[0] !== 10 : i === 2 && r[0] === 10 && r[1] !== 10) : i === 1);
export const marks = (r, last) => r.map((v, i) => { const s = second(r, i, last); if (!s && v === 10) return 'X'; if (s && r[i - 1] + v === 10) return '/'; return v ? String(v) : '-'; });
export const pinsLeft = (r, last) => { if (!r.length) return 10; if (!last) return 10 - r[0]; if (r.length === 1) return r[0] === 10 ? 10 : 10 - r[0]; if (r[0] === 10) return r[1] === 10 ? 10 : 10 - r[1]; return 10; };
export const prizeOf = (score) => (score >= 110 ? 45 : score >= 80 ? 30 : score >= 50 ? 15 : 0);
