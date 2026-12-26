// inviting friends: node tools/hangout-test.mjs [folder for pictures]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const pic = process.argv[2];
const errs = []; const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', (e) => (/WebSocket/.test(e.message) || errs.push(e.message))); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) console.log('ERR', m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {});
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x !== undefined && !c ? ' ' + JSON.stringify(x) : '')); if (!c) bad++; };
const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms); let shotN = 0; const shot = async (n) => { if (pic) await p.screenshot({ path: `${pic}/hang-${++shotN}-${n}.png` }); };
const until = async (f, ms = 12000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const G = () => ev(() => window.__lumora.hangout.guests.map((g) => ({ id: g.b.id, state: g.state, vis: g.b.c.root.visible, d: Math.hypot(g.b.pos.x - window.__lumora.player.pos.x, g.b.pos.z - window.__lumora.player.pos.z), sit: !!g.seat })));
const send = async (who, spot, pack) => { await ev(() => window.__lumora.ctx.openPhone('contacts')); await wait(400); await p.click('.wide-invite'); await wait(300); if (await p.$('.inv-p.more')) await p.click('.inv-p.more'); for (const id of who) await p.click(`.inv-p[data-id="${id}"]`); await p.click(`.inv-s[data-spot="${spot}"]`); if (pack !== undefined) await p.click(`.inv-k[data-pack="${pack}"]`); await wait(200); await shot('panel-' + spot); await p.click('.inv-send .btn'); };
await ev(() => { const s = window.__lumora.st(); s.money = 5000; s.friends.push({ username: 'noa.sunny', bot: 'noa.sunny', level: 8 }, { username: 'itai_k', bot: 'itai_k', level: 6 }); });

// 1. come to me
await ev(() => window.__lumora.player.teleport(14, 22, 0)); await wait(400); const t0 = Date.now(); await send(['noa.sunny', 'itai_k'], 'here'); const t1 = Date.now(); await wait(1200); await shot('coming');
ok((await G()).every((g) => g.state === 'coming' && !g.vis), 'on the way'); ok(await until(() => window.__lumora.hangout.guests[0].state === 'with', 9000), 'arrives'); const took = (Date.now() - t1) / 1000; ok(took > 4 && took < 7.2, `takes five seconds (${took.toFixed(1)})`); await wait(2600); await shot('here');
{ const g = await G(); ok(g.length === 2 && g.every((q) => q.vis && q.d < 6), 'they came up to you', g); }
await ev(() => { window.__lumora.cam.yaw = 0; }); await p.keyboard.down('KeyS'); await wait(2500); await p.keyboard.up('KeyS'); await wait(1300); { const g = await G(); ok(g.every((q) => q.vis && q.d < 7), 'they walk with you', g); } await shot('follow');
// sit together
await ev(() => { const l = window.__lumora, q = l.city.seats[0]; l.player.teleport(q.x + Math.sin(q.rot), q.z + Math.cos(q.rot), 0); }); await wait(2500); await p.keyboard.press('KeyE'); await wait(4500); { const g = await G(); ok(g.some((q) => q.sit), 'a friend sits next to you', g); } await shot('sit');
await p.keyboard.down('KeyS'); await wait(500); await p.keyboard.up('KeyS'); await wait(900); ok((await G()).every((q) => !q.sit), 'they stand up with you');
await p.click('.hang-btn.dance'); await wait(4000); await shot('dance'); ok(await ev(() => window.__lumora.player.dancing), 'dance together');
// into a cafe and out
const door = (id) => ev((id) => import('/src/world/data.js').then((d) => { const l = window.__lumora, q = d.doorOf(d.placeById[id]); l.st().time.minutes = 11 * 60; l.player.teleport(q.x + Math.sin(q.rot) * 4.5, q.z + Math.cos(q.rot) * 4.5, q.rot + Math.PI); l.cam.yaw = q.rot; }), id);
const goIn = async (id) => { for (let k = 0; k < 4 && !(await ev(() => !!window.__lumora.interior())); k++) { await door(id); await wait(600); await p.keyboard.down('KeyW'); await until(() => !!window.__lumora.interior(), 2500); await p.keyboard.up('KeyW'); } await wait(700); };
const goOut = async () => { for (let k = 0; k < 5 && (await ev(() => !!window.__lumora.interior())); k++) { await ev(() => { const l = window.__lumora, z = l.interior().zones.find((q) => q.kind === 'exit'); l.player.teleport(z.x, z.z, 0, 0); }); await wait(500); await p.keyboard.press('KeyE'); await wait(1300); } };
await goIn('cafe'); await wait(2600); { const g = await G(); ok(g.every((q) => q.vis && q.d < 9), 'they come into the cafe', g); } await shot('cafe');
await goOut(); await wait(2600); { const g = await G(); ok(g.every((q) => q.vis && q.d < 9), 'and out again', g); }
// another region
await ev(() => window.__lumora.regions.travel('crystal', { params: {} })); await wait(3500); { const g = await G(); ok(g.every((q) => q.vis && q.d < 9), 'they travel with you', g); } await shot('region'); await ev(() => window.__lumora.regions.travel('city')).catch(() => {}); await wait(2500); if (await ev(() => !!window.__lumora.regions.current)) await ev(() => window.__lumora.regions.leave?.()); await wait(1500);
await p.click('.hang-btn.end'); await wait(500); ok(!(await ev(() => window.__lumora.hangout.active)) && (await ev(() => window.__lumora.residents.list.every((b) => !b.guest))), 'goodbye');

// 2. the sea: the friend waits there, and swims with you
await ev(() => window.__lumora.player.teleport(14, 22, 0)); await wait(400); await send(['noa.sunny'], 'beach'); ok(await until(() => window.__lumora.hangout.guests[0].state === 'wait', 9000), 'waits at the sea');
await ev(() => { const l = window.__lumora, a = l.hangout.spot.at; l.player.teleport(a.x + 12, a.z, -1.57); }); await wait(1200); await shot('beach'); await ev(() => { const l = window.__lumora, a = l.hangout.spot.at; l.player.teleport(a.x + 3, a.z, -1.57); }); ok(await until(() => window.__lumora.hangout.guests[0].state === 'with', 3000), 'joins you at the sea');
await ev(() => { const l = window.__lumora; l.player.teleport(-40, 252, 0); l.cam.yaw = Math.PI; }); await wait(4500); ok(await ev(() => window.__lumora.hangout.guests[0].b.mode === 'swim'), 'swims with you'); await shot('swim');

// 3. a party at home
await ev(() => window.__lumora.player.teleport(14, 22, 0)); await p.click('.hang-btn.end'); await wait(600); const m0 = await ev(() => window.__lumora.st().money);
await send(['noa.sunny', 'itai_k', 'shir_on', 'ella.moon', 'ben_z', 'dana_pop'], 'home', 2); await wait(300); ok(await ev((m) => window.__lumora.st().money === m - 90, m0), 'the party is paid'); ok(await until(() => window.__lumora.hangout.guests.every((g) => g.state === 'wait'), 11000), 'they wait at home');
await p.click('.hang-btn.go'); ok(await until(() => !!window.__lumora.interior(), 16000), 'taken home'); ok(await until(() => !!window.__lumora.hangout.party, 9000), 'the party is set up'); await wait(9000); await shot('party'); await ev(() => { const l = window.__lumora, P = l.hangout.party; l.player.teleport(P.x, P.z + 0.6, 0, 0); l.cam.yaw = 0.5; l.cam.pitch = 0.42; }); await wait(1500); await shot('party2');
{ const g = await G(); ok(g.length === 6 && g.every((q) => q.vis && q.d < 16), 'everybody is at the party', g); } ok(await ev(() => { const l = window.__lumora, b = l.interior().bounds; return l.hangout.guests.every((g) => g.b.pos.x > b.minX && g.b.pos.x < b.maxX && g.b.pos.z > b.minZ && g.b.pos.z < b.maxZ); }), 'nobody left the walls');
await p.click('.hang-btn.cake'); await wait(900); await shot('candles'); await p.click('.hang-btn.cake'); await wait(400); ok(await ev(() => window.__lumora.hangout.party.cut), 'the cake is shared'); await p.click('.hang-btn.dance'); await wait(3500); await shot('party-dance');
await p.click('.hang-btn.photo'); await wait(4200); await shot('photo'); ok(await ev(() => document.body.classList.contains('camv-on')), 'the camera opens'); await p.keyboard.press('Escape'); await wait(600); ok(await ev(() => window.__lumora.st().hang.parties === 1), 'gifts and parties are saved');
const col = await ev(() => window.__lumora.hangout.party.own.length); await p.click('.hang-btn.end'); await wait(700); await shot('end'); ok(await ev(() => !window.__lumora.hangout.party), 'the party is packed away'); ok(col > 3, 'the party had furniture'); await p.keyboard.press('Escape'); await wait(300);
// 4. a party at the sea
await goOut(); await wait(800); await send(['noa.sunny', 'shir_on', 'omer_bb'], 'beach', 1); await ev(() => { const l = window.__lumora, a = l.hangout.spot.at; l.player.teleport(a.x + 3, a.z, 0); }); ok(await until(() => !!window.__lumora.hangout.party, 25000), 'a party at the sea'); await wait(5000); await ev(() => { const l = window.__lumora, P = l.hangout.party; l.player.teleport(P.x, P.z + P.R + 1, Math.PI); l.cam.yaw = 0; l.cam.pitch = 0.3; }); await wait(1500); await shot('beach-party'); await p.click('.hang-btn.end');
console.log(errs.length ? 'PAGE ERRORS ' + errs.slice(0, 5).join(' | ') : 'no page errors'); if (errs.length) bad++;
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); await browser.close(); process.exit(bad ? 1 : 0);
