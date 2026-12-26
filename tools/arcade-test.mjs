// The arcade machines: node tools/arcade-test.mjs [race|space|hoops|claw|menu] [out] [phone]
import { boot } from './_boot.mjs';
const part = process.argv[2] || 'race', out = process.argv[3] || '', phone = process.argv[4] === 'phone';
const { p, ev, ok, until, shot, done } = await boot({ out, size: phone ? [390, 844] : [1280, 800], touch: phone });
if (part === 'menu') {
  const cab = await ev(async () => { const M = await import('/src/ui/minigames.js'), P = await import('/src/ui/dom.js'); const d = document.createElement('div'); d.id = 'cards'; d.style.cssText = 'position:fixed;inset:40px;z-index:99999;background:#fff;padding:20px;overflow:auto'; d.append(M.arcadeCards(2, (id) => { window.__pick = id; })); document.body.append(d); await new Promise((r) => setTimeout(r, 2500)); void P; return document.querySelectorAll('#cards .ar-card img').length; });
  ok(cab === 4, `four machines to choose from (${cab})`); await shot('menu'); await p.click('#cards .ar-card >> nth=2'); ok((await ev(() => window.__pick)) === 'hoops', 'a card starts its game'); await done();
}
await ev(async (id) => { const M = await import('/src/ui/arcadeplay.js'); window.__res = null; window.__arc = M.openArcade(id, (n) => { window.__res = [n]; return id === 'claw' ? 0 : n; }); }, part);
await p.waitForTimeout(500); await shot('cabinet'); ok(await until(() => window.__arc?.game.phase === 'play', null, 20000), 'the game starts'); const G = (f, a) => ev(f, a); await p.waitForTimeout(400); await shot('start');
if (part === 'claw') {
  const caught = []; for (let i = 0; i < 3; i++) {
    ok(await until(() => window.__arc.claw.phase === 'move', null, 15000), `try ${i + 1}`); const off = i === 1 ? 0.15 : 0.02;
    await G((off) => { const c = window.__arc.claw, q = c.toys.filter((e) => e.on).sort((a, b) => b.z - a.z)[2]; c.set(q.x + off, q.z); }, off); await p.waitForTimeout(500); if (i < 2) await shot('aim' + i); await G(() => window.__arc.claw.drop()); await until(() => window.__arc.claw.phase === 'up', null, 9000); await p.waitForTimeout(500); await shot('up' + i); await until(() => ['carry', 'back'].includes(window.__arc.claw.phase), null, 9000); await until(() => ['show', 'move', 'over'].includes(window.__arc.claw.phase), null, 9000); await p.waitForTimeout(900); if (i === 0) await shot('prize'); caught.push(await G(() => window.__arc.claw.won.length));
    if (phone) break; }
  if (!phone) { ok(caught.join() === '1,1,2', `well placed catches, badly placed slips (${caught})`); ok(await until(() => window.__res, null, 15000), 'the game ends'); const bag = await G(() => Object.entries(window.__lumora.st().inventory || {}).filter(([k]) => k.startsWith('prize_'))); console.log(JSON.stringify(bag)); ok(bag.length > 0, 'the toys are in the bag'); }
} else {
  // a simple player: keys for steering, the green zone for the basketball
  const t0 = Date.now(); let i = 0, s0 = 0;
  while (!(await G(() => window.__res)) && Date.now() - t0 < 150000) {
    if (part === 'hoops') { await until(() => { const m = document.querySelector('.ar-pw-m'); return !m || Math.abs(parseFloat(m.style.bottom) - 50) < 4 || !!window.__res; }, null, 3000); await p.keyboard.press('Space'); await p.waitForTimeout(500); }
    else { const k = ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft'][i % 4]; if (phone) { await p.touchscreen.tap(60 + (i % 4) * 90, 600); await p.waitForTimeout(400); } else { await p.keyboard.down(k); if (part === 'space') await p.keyboard.down(i % 3 ? 'ArrowUp' : 'ArrowDown'); await p.waitForTimeout(520); await p.keyboard.up(k); await p.keyboard.up('ArrowUp'); await p.keyboard.up('ArrowDown'); await p.waitForTimeout(250); } }
    if ([3, 9, 18, 30, 48].includes(i)) await shot('play' + i); if (i === 9) s0 = await G(() => window.__arc.game.score); i++; if (phone && i > 20) break;
  }
  if (!phone) { const r = await G(() => [window.__res, window.__arc.game.score]); console.log(JSON.stringify(r)); ok(r[0] && r[0][0] >= 0 && r[0][0] <= 30, 'the game ends with a result'); ok(r[1] > s0 && r[1] > 0, `points were counted (${r[1]})`); }
}
if (!phone) { await p.waitForTimeout(2200); await shot('end'); await p.click('.bw-end .btn'); ok(await until(() => !document.querySelector('.st3')), 'back in the city'); } else { await p.keyboard.press('Escape'); ok(await until(() => window.__res && window.__res[0] === null), 'leaving in the middle'); }
await done();
