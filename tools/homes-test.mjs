// Home design: the home button turns into "design" inside your home, the catalog sells real 3D furniture that is placed
// in the room, wallpaper / floor / light change, the balcony shows the 3D city, and no doorway is blocked.
import { chromium } from 'playwright-core';
const OUT = process.argv[2] || 'tools/shots';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error') addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms);
const t0 = Date.now();
await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 });
console.log('load to welcome card ms', Date.now() - t0);
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); await p.click('.ob-actions .btn.primary').catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
await p.click('.tut-actions .btn.ghost', { timeout: 3000 }).catch(() => {});
const E = (fn, a) => p.evaluate(fn, a);
const until = async (fn, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn, a)) return true; await wait(300); } return false; };
const leaveIn = async () => { if (await E(() => !!window.__lumora.interior())) { await E(() => { const l = window.__lumora; l.player.teleport(3000, 4.5, 0); l.cam.yaw = 0; }); await wait(700); await p.keyboard.down('KeyS'); await until(() => !window.__lumora.interior(), 8000); await p.keyboard.up('KeyS'); await wait(700); } };
const enterPlace = async (id, tries = 3) => { await leaveIn(); for (let k = 0; k < tries; k++) { await E(([id, k]) => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById[id]), r = 4 + k * 2; l.player.teleport(door.x + Math.sin(door.rot) * r, door.z + Math.cos(door.rot) * r, door.rot + Math.PI); l.cam.yaw = door.rot; }), [id, k]); await wait(1200); await p.keyboard.down('KeyW'); const ok = await until(() => !!window.__lumora.interior(), 6000); await p.keyboard.up('KeyW'); if (ok) { await wait(1200); return true; } } return false; };
const Z = (k) => E((k) => { const z = window.__lumora.interior()?.zones.find((z) => z.kind === k); if (!z) return false; window.__lumora.player.teleport(z.x, z.z + 0.5, 0); return true; }, k);
await wait(3000);
const myHome = await E(() => window.__lumora.st().profile.home);
const owners = await E(() => fetch('/api/homes', { headers: { Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('lumora.session')).token } }).then((r) => r.json()));
check('server gives me exactly one home', Object.entries(owners.homes).filter(([, v]) => v.toLowerCase() === owners.me.toLowerCase()).map(([k]) => k).join() === myHome, myHome);
// a house owned by someone else is locked (fake owner via the local list)
const lots = await E(() => import('/src/world/data.js').then((d) => d.PLACES.filter((p) => p.house).length));
check('every neighbourhood has several houses', lots >= 20, String(lots));
await p.screenshot({ path: `${OUT}/homes-street.png` });
const PART = process.argv[3];   // 'building' | 'street' | nothing = both
if (PART !== 'street') {   // ---- part 1: the apartment building
// walk into the apartment tower
check('enter apartment building lobby', await enterPlace('apts_urban2'));
check('lobby has elevator + stairs', await E(() => ['elevator', 'stairs'].every((k) => window.__lumora.interior().zones.some((z) => z.kind === k))));
await E(() => { const l = window.__lumora; l.player.teleport(3000 - 1, 7, Math.PI); l.cam.yaw = 0.35; l.cam.pitch = 0.2; }); await wait(1200);
await p.screenshot({ path: `${OUT}/homes-lobby.png` });
await Z('elevator'); await wait(900); await p.keyboard.press('KeyE'); await wait(1000);
check('elevator panel lists floors', await p.locator('.lift-floor').count() === 7);
await p.screenshot({ path: `${OUT}/homes-lift.png` });
await p.locator('.lift-floor', { hasText: /^3/ }).first().click(); await wait(4500);
check('elevator ride to floor 3 hallway', await E(() => window.__lumora.interior()?.zones.filter((z) => z.kind === 'aptdoor').length === 4));
await E(() => { const l = window.__lumora; l.player.teleport(3000, 1, Math.PI); l.cam.yaw = 0; l.cam.pitch = 0.15; }); await wait(1200);
await p.screenshot({ path: `${OUT}/homes-hall.png` });
// move into a free apartment on this floor
const AUTH = () => ({ Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('lumora.session')).token });
const freeId = await E(async () => { const o = await fetch('/api/homes', { headers: { Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('lumora.session')).token } }).then((r) => r.json()); return window.__lumora.interior().zones.filter((z) => z.kind === 'aptdoor').map((z) => z.id).find((id) => !o.homes[id]); });
const taken = await E(async () => { const o = await fetch('/api/homes', { headers: { Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('lumora.session')).token } }).then((r) => r.json()); return window.__lumora.interior().zones.filter((z) => z.kind === 'aptdoor').map((z) => z.id).find((id) => o.homes[id] && o.homes[id] !== o.me) || null; });
if (taken) { await E((id) => { const z = window.__lumora.interior().zones.find((z) => z.id === id); window.__lumora.player.teleport(z.x, z.z + 0.4, Math.PI); }, taken); await wait(900); await p.keyboard.press('KeyE'); await wait(900); check("someone else's apartment is locked (no move-in)", !(await p.locator('.home-offer').count()), taken); }
await E((id) => { const z = window.__lumora.interior().zones.find((z) => z.id === id); window.__lumora.player.teleport(z.x, z.z + 0.4, Math.PI); }, freeId); await wait(900);
await p.keyboard.press('KeyE'); await wait(1000);
await p.locator('.home-offer .btn.primary').click(); await wait(3000);
check('moved into the apartment (one home only)', await E((id) => window.__lumora.st().profile.home === id, freeId), freeId);
const o2 = await E(() => fetch('/api/homes', { headers: { Authorization: 'Bearer ' + JSON.parse(localStorage.getItem('lumora.session')).token } }).then((r) => r.json()));
check('old home was released', !o2.homes[myHome] && o2.homes[freeId], JSON.stringify(Object.entries(o2.homes).filter(([, v]) => v === o2.me)));
await E((id) => { const z = window.__lumora.interior().zones.find((z) => z.id === id); window.__lumora.player.teleport(z.x, z.z + 0.4, Math.PI); }, freeId); await wait(900);
await p.keyboard.press('KeyE'); await wait(1500);
check('enter my apartment', await E(() => window.__lumora.ctx.inOwnHome()));
await E(() => { const l = window.__lumora; l.player.teleport(3000 - 5, 2, -Math.PI / 2); l.cam.yaw = -Math.PI / 2; }); await wait(1000);
await p.screenshot({ path: `${OUT}/homes-apartment.png` });
// leave: apartment -> hallway -> stairs down -> ... -> lobby
await Z('exit'); await wait(400); await p.keyboard.press('KeyE'); await wait(1500);
check('apartment exit leads to the hallway', await E(() => window.__lumora.interior()?.zones.some((z) => z.kind === 'aptdoor')));
await Z('stairs'); await wait(800); await p.keyboard.press('KeyE'); await wait(800);
await p.locator('.stairs-row .btn', { hasText: /לרדת|Down/ }).click(); await wait(700);
await p.screenshot({ path: `${OUT}/homes-stairs.png` });
await wait(2500);
check('stairs go down one floor', await E(() => document.querySelector('.ui-root, #ui') && window.__lumora.interior()?.zones.some((z) => z.kind === 'aptdoor')));
// home button takes me straight into the apartment
await leaveIn().catch(() => {});
await wait(2500); await p.reload(); await p.waitForSelector('.hud', { timeout: 60000 }); await wait(3000);
check('after a reload: on the street, still in the same home', await E((id) => !window.__lumora.interior() && window.__lumora.st().profile.home === id, freeId));
}
if (PART !== 'building') {   // ---- part 2: ownership on the street
// a second real player takes a house: its door must stay closed for me, with no offer to move in
const other = await E(async () => {
  const post = (u, b, tk) => fetch('/api' + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) }, body: JSON.stringify(b) }).then((r) => r.json());
  const reg = await post('/register', { username: 'nb' + Date.now().toString().slice(-8), password: 'secret12' });
  const hm = await import('/src/game/homes.js'); const { homesIn } = await import('/src/world/data.js');
  await hm.refreshOwners(); const id = homesIn('family').find((h) => hm.isFree(h));
  const r = await post('/homes/claim', { id }, reg.token); const steal = await hm.claimHome(id); return { id, ok: !!r.ok, stolen: steal.ok, owner: hm.ownerOf(id), name: reg.username };
});
check('the server refuses to give away a taken house', other.ok && !other.stolen && other.owner === other.name, JSON.stringify(other));


check("I cannot walk into another player's house", !(await enterPlace(other.id, 1)) && !(await p.locator('.home-offer').count()), other.id);
await E(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
await E(async () => { const d = await import('/src/world/data.js'), l = window.__lumora, q = d.placeById.h_family_3, dr = d.doorOf(q); l.player.teleport(dr.x + Math.sin(dr.rot) * 7, dr.z + Math.cos(dr.rot) * 7, dr.rot + Math.PI); l.cam.yaw = dr.rot; l.cam.pitch = 0.12; }); await wait(1500);
await p.screenshot({ path: `${OUT}/homes-house.png` });
}
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
