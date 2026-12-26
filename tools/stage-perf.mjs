// How smooth the big 3D games are: node tools/stage-perf.mjs. Bowls six balls and measures every picture.
import { boot } from './_boot.mjs'; const { ev, ok, until, done } = await boot({ size: [1920, 1080] });
await ev(async () => { const M = await import('/src/ui/bowlplay.js'); window.__f = []; let l = performance.now(); const f = (n) => { window.__f.push([n - l, window.__bowl?.game?.state]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__bowl = M.openBowling(() => {}); });
ok(await until(() => window.__bowl.game.state === 'aim', null, 20000), 'ready'); await ev(() => { window.__f.length = 0; });
for (let i = 0; i < 6; i++) { await ev((v) => window.__bowl.game.force(v), [0, 0.4, 0, -0.6, 0.02, 0.3][i]); await until(() => window.__bowl.game.state !== 'aim'); await until(() => window.__bowl.game.state === 'aim' || window.__bowl.game.ended, null, 16000); }
const r = await ev(() => { const m = {}; for (const [d, s] of window.__f) (m[s] ||= []).push(d); return Object.entries(m).map(([s, a]) => { a.sort((x, y) => x - y); return `${s}: ${a.length} pictures, middle ${a[a.length >> 1].toFixed(0)} ms, slowest ${a.at(-1).toFixed(0)} ms, over 80 ms: ${a.filter((x) => x > 80).length}`; }).join('\n'); });
console.log(r, '\n', await ev(() => [window.__lumora.renderer.domElement.width, document.querySelector('.st3 canvas').width].join())); await done();
