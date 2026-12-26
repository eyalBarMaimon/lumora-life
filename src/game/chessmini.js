// Small chess rules for the giant chess board: legal moves and mate (no castling, en passant or promotion choice; the puzzles need none).
// A board is an array of 64: '' or a letter, capitals are white. Square 0 is a8, 63 is h1.
export const fromFen = (f) => { const b = []; for (const c of f.split(' ')[0].replace(/\//g, '')) if (/\d/.test(c)) for (let i = 0; i < +c; i++) b.push(''); else b.push(c); return b; };
const white = (p) => p !== '' && p === p.toUpperCase(), on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]], JUMP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
export function raw(b, i, hits = false) {
  const p = b[i], w = white(p), x = i % 8, y = i >> 3, out = [], k = p.toLowerCase(), add = (a, c) => { if (!on(a, c)) return false; const q = b[c * 8 + a]; if (q && white(q) === w) return false; out.push(c * 8 + a); return !q; };
  if (k === 'p') { const d = w ? -1 : 1; if (!hits && on(x, y + d) && !b[(y + d) * 8 + x]) { out.push((y + d) * 8 + x); if (y === (w ? 6 : 1) && !b[(y + 2 * d) * 8 + x]) out.push((y + 2 * d) * 8 + x); } for (const s of [-1, 1]) if (on(x + s, y + d)) { const q = b[(y + d) * 8 + x + s]; if (hits || (q && white(q) !== w)) out.push((y + d) * 8 + x + s); } }
  else if (k === 'n') JUMP.forEach(([a, c]) => add(x + a, y + c)); else if (k === 'k') [...DIAG, ...LINE].forEach(([a, c]) => add(x + a, y + c));
  else for (const [a, c] of k === 'b' ? DIAG : k === 'r' ? LINE : [...DIAG, ...LINE]) for (let n = 1; add(x + a * n, y + c * n); n++);
  return out;
}
export const check = (b, w) => { const k = b.indexOf(w ? 'K' : 'k'); return b.some((p, i) => p && white(p) !== w && raw(b, i, true).includes(k)); };
export const play = (b, a, c) => { const q = b.slice(); q[c] = q[a]; q[a] = ''; return q; };
export const moves = (b, i) => (b[i] ? raw(b, i).filter((c) => !check(play(b, i, c), white(b[i]))) : []);
export const mated = (b, w) => check(b, w) && !b.some((p, i) => p && white(p) === w && moves(b, i).length);
export const mates = (b) => { const out = []; b.forEach((p, i) => { if (p && white(p)) for (const c of moves(b, i)) if (mated(play(b, i, c), false)) out.push([i, c]); }); return out; };
// white moves and wins at once
export const PUZZLES = ['6k1/5ppp/8/8/8/8/5PPP/4R1K1', 'r1bqkbnr/1ppp1ppp/p1n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR', '7k/R7/5N2/8/8/8/8/6K1', 'k7/8/1K6/8/8/8/8/7R', '6rk/6pp/8/4N3/8/8/8/6K1', '5rk1/5p1p/5BpQ/8/8/8/6PP/6K1', '3k4/R7/3K4/8/8/8/8/8', '7k/5K2/8/8/8/8/8/6Q1'];
