// Two tabs of the game in one browser: the new one plays, the old one saves and rests, and comes back. node tools/onetab-test.mjs [prefix]
import { boot } from './_boot.mjs'; import { ownTown } from './_town.mjs'; const { p, ok, done } = await boot({ size: [900, 600] });
const money = await p.evaluate(() => { const l = window.__lumora; l.st().money = 4321; return l.st().money; });
const q = await p.context().newPage(); await ownTown(q); await q.goto(p.url()); await p.waitForSelector('.one-tab', { timeout: 30000 }).catch(() => {});
ok(!!(await p.$('.one-tab')) && !(await p.$('canvas')), 'the old tab rests and draws nothing'); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '-rest.png' });
await q.waitForFunction(() => window.__lumora?.st, null, { timeout: 90000 }); ok(await q.evaluate(() => window.__lumora.st().money) === money, 'the new tab has everything that was just earned');
ok(!(await q.$('.one-tab')), 'the new tab plays'); await q.close(); await p.bringToFront();
await p.waitForFunction(() => window.__lumora?.st, null, { timeout: 60000 }).catch(() => {}); ok(await p.evaluate(() => !!window.__lumora && !document.querySelector('.one-tab')), 'when it closes, the first tab wakes up by itself');
await done();
