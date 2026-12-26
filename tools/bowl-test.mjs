// Bowling: node tools/bowl-test.mjs [play|phone] [out]
import { boot } from './_boot.mjs';
const part = process.argv[2] || 'play', out = process.argv[3] || '', phone = part === 'phone';
const { p, ev, ok, until, shot, done } = await boot({ out, size: phone ? [390, 844] : [1280, 800], touch: phone });
const S = () => window.__bowl.game;
await ev(async () => { const M = await import('/src/ui/bowlplay.js'); window.__res = null; window.__bowl = M.openBowling((s, z) => { window.__res = [s, z]; }); }); ok(await until(() => window.__bowl?.game.state === 'aim'), 'the lane is ready'); await p.waitForTimeout(1200); await shot('aim');
const plan = phone ? [0, 0.5, 0.02] : [0.02, 0.45, 0.0, -0.7, 0.3, 0.98, 0.01, 0.05, 0.0, 0.02]; let n = 0;
for (const v of plan) {
  if (await ev(() => window.__bowl.game.ended)) break; const f0 = await ev(() => { const g = window.__bowl.game; return [g.frame, g.rolls[g.frame].length, g.rolls.flat().length, g.pins.pins.filter((q) => q.on).length]; }); await ev((v) => window.__bowl.game.force(v), v);
  if (n < 6) { await until(() => window.__bowl.game.state === 'roll'); await p.waitForTimeout(phone ? 700 : 500); if (n < 1) await shot('roll'); await until(() => window.__bowl.game.pins.pins.some((q) => q.live) || window.__bowl.game.state === 'watch'); await p.waitForTimeout(350); await shot('hit' + n); await until(() => window.__bowl.game.state === 'watch', null, 9000); await p.waitForTimeout(250); await shot('fall' + n); }
  await until((c) => window.__bowl.game.rolls.flat().length > c, f0[2], 9000); const r = await ev(() => { const g = window.__bowl.game; return { last: g.rolls.flat().pop(), up: g.pins.pins.filter((q) => q.on && q.goes && !q.down).length, stay: g.pins.pins.filter((q) => q.on && !q.goes && q.live).length }; });
  ok(Math.abs(v) > 0.085 ? r.last < f0[3] || !r.last : r.last === f0[3], `at ${v} of ${f0[3]} pins ${r.last} fall`); ok(r.up === 0 && r.stay === 0, `what falls is really down (${r.up} still up, ${r.stay} others)`); n++;
  if (phone && n >= 3) break; await until(() => window.__bowl.game.state === 'aim' || window.__bowl.game.ended, null, 9000);
}
if (!phone) { for (let i = 0; i < 6 && !(await ev(() => window.__bowl.game.ended)); i++) { await ev(() => window.__bowl.game.force(0)); await until(() => window.__bowl.game.state === 'aim' || window.__bowl.game.ended, null, 14000); } ok(await until(() => window.__res), 'the game ends with a score'); await p.waitForTimeout(1800); await shot('end'); console.log(JSON.stringify(await ev(() => [window.__res, window.__bowl.game.rolls]))); await p.click('.bw-end .btn'); ok(await until(() => !document.querySelector('.st3') && !document.body.classList.contains('st3-on')), 'back in the city'); } else await p.keyboard.press('Escape');
await done();
