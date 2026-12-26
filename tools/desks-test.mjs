// The airport stations exactly as a player uses them: walk up, SEE the button, press it, and talk to the staff.
// node tools/desks-test.mjs [picture-prefix] [mouse|key] [airport|paradise]
import { boot } from './_boot.mjs';
const how = process.argv[3] || 'mouse', where = process.argv[4] || 'airport', PI = Math.PI;
const { ev, p, done, shot, ok, until } = await boot({ out: process.argv[2] });
await ev(() => { const s = window.__lumora.st(); s.money = 3000; s.tutorialDone = true; s.time.minutes = 1440 * 2 + 600; });
if (where === 'airport') await ev(() => window.__lumora.regions.travel('airport', { gate: 'city', params: {} }));
else { await ev((w) => window.__lumora.regions.travel(w, { gate: 'air', params: {} }), where); await p.waitForTimeout(800); await ev(() => { window.__lumora.regions.current.out.zones.find((q) => /Enter the airport terminal/.test(q.label?.en || '')).act(); }); await until(() => window.__lumora.regions.id === 'terminal' && !window.__lumora.regions.busy, null, 20000); }
const RX = await ev(() => window.__lumora.regions.current.root.position.x); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
// walk a distance in metres, or until something stands in the way (never by time: a busy computer is slower)
const pos = () => ev(() => { const q = window.__lumora.player.pos; return [q.x, q.z]; });
const walk = async (x, z, r, far) => { await ev(([x, z, r, RX]) => { const l = window.__lumora; l.player.teleport(RX + x, z, r); l.cam.yaw = r + Math.PI; l.cam.pitch = 0.28; l.cam.snap(l.player.pos); }, [x, z, r, RX]); await p.waitForTimeout(300); const a = await pos(); let was = a, still = 0; await p.keyboard.down('KeyW'); for (let i = 0; i < 120; i++) { await p.waitForTimeout(80); const q = await pos(); if (Math.hypot(q[0] - a[0], q[1] - a[1]) >= far) break; const m = Math.hypot(q[0] - was[0], q[1] - was[1]); still = m < 0.02 && i > 8 ? still + 1 : 0; was = q; if (still > 15) break; } await p.keyboard.up('KeyW'); await p.waitForTimeout(350); };
// is the button really on top at its own middle, not under another bar?
const seen = () => ev(() => { const b = document.querySelector('.interact:not(.hidden)'); if (!b) return null; const r = b.getBoundingClientRect(); const over = [...document.querySelectorAll('.ap-steps.on, .fly-bar, .taxi-bar')].some((o) => { const q = o.getBoundingClientRect(); return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }); return over ? 'COVERED' : b.textContent; });
const use = async () => { if (how === 'mouse') await p.locator('.interact').click({ timeout: 3000 }).catch(() => {}); else await p.keyboard.press('KeyE'); const t = Date.now(); if (!(await until(() => !!document.querySelector('.panel'), null, 5000))) console.log('      nothing opened:', await ev(() => JSON.stringify({ zone: window.__lumora.zone()?.label?.en, act: document.activeElement?.className, busy: window.__lumora.regions.busy, ui: [...document.querySelectorAll('.backdrop,.dialog,.lvl-up,[role=dialog]')].map((q) => q.className) }))); else if (Date.now() - t > 1200) console.log('      slow answer', Date.now() - t, 'ms'); await p.waitForTimeout(250); };
const panel = () => ev(() => document.querySelector('.panel')?.textContent || ''), close = async () => { for (let i = 0; i < 3 && (await p.$('.panel')); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); } };
const station = async (n, a, re) => { await walk(...a); const s = await seen(); ok(s && s !== 'COVERED', `${n}: the button is on the screen (${s})`); await use(); const t = await panel(); ok(re.test(t), `${n}: answers "${t.slice(0, 60)}"`); await shot(n); };
// without a ticket everybody explains what to do and offers to take you there
await station('passport-no-ticket', [-50.3, 22, PI, 9], /קודם צריך כרטיס/); await p.click('[data-bring="0"]', { timeout: 4000 }); await p.waitForTimeout(1300); ok((await ev((RX) => window.__lumora.player.pos.x - RX, RX)) > -25, 'taken to the ticket desks'); await close();
await station('gate-no-ticket', [-60, -12.6, PI, 9], /קודם צריך כרטיס/); await close();
await station('desk1', [-23.6, 29.4, PI / 2, 9], /לאן טסים/); await close();
await station('desk2', [-23.6, 34.7, PI / 2, 9], /לאן טסים/); await close();
await station('desk3', [-23.6, 38.6, PI / 2, 9], /לאן טסים/); await p.click('.fly-buy'); await p.waitForSelector('.bpass'); ok(/טיסה נעימה/.test(await panel()), 'the clerk hands over the ticket'); await close();
await station('security-no-passport', [-28, 8, PI / 2, 4], /חותמת/); await close();
await station('passport', [-50.3, 22, PI, 9], /לראות את הדרכון/); await p.click('[data-passport]'); await until(() => window.__lumora.st().flight.step === 1, null, 4000); await p.waitForTimeout(300); ok((await ev(() => window.__lumora.st().flight.step)) === 1, 'stamped'); await close();
// simply walking through the arch is the check
await walk(-25, 11.4, PI / 2, 6); ok(await until(() => window.__lumora.st().flight.step === 2 && !window.__lumora.regions.riding, null, 9000), 'walked through the arch: security done'); await p.waitForTimeout(400);
const g = await ev(() => window.__lumora.st().flight.gate), GX = [-60, -20, 20, 60];
await station('wrong-gate', [GX[g % 4], -12.6, PI, 9], /יוצאת משער/); await close();
await station('gate', [GX[g - 1], -12.6, PI, 9], /עולים למטוס/); await p.click('[data-board]', { timeout: 4000 }); ok(await until(() => !!window.__lumora.player.seat, null, 4000), 'in the queue');
ok(await until(() => window.__lumora.regions.id === 'flight' && !window.__lumora.regions.busy, null, 30000), 'on the plane'); await p.waitForTimeout(1200); await shot('plane');
await done();
