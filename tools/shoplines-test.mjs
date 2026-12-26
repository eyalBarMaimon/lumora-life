// No two shops sell the same thing: checks the list of every shop in the game, that every shop has one, and opens a few of them.
// node tools/shoplines-test.mjs [picture-prefix]
import fs from 'node:fs'; import path from 'node:path'; import { boot } from './_boot.mjs';
const { p, ev, ok, shot, done } = await boot({ out: process.argv[2] || 'tools/shots/line', size: [1366, 860] });
const root = fs.existsSync('_lumora_stage/src/world/storelines.js') && /_lumora_stage/.test(process.env.LUMORA_URL || '') ? '_lumora_stage/src' : 'src';
const r = await ev(async () => {
  const d = await import('/src/world/data.js'), s = await import('/src/world/storelines.js'), bad = [], seen = new Map(), look = new Map(), n = {};
  const add = (shop, it) => { const nm = it.name.he; if (seen.has(it.id)) bad.push(`${it.id} in ${seen.get(it.id)} and ${shop}`); seen.set(it.id, shop); if (look.has(nm) && look.get(nm) !== shop) bad.push(`name ${nm} in ${look.get(nm)} and ${shop}`); look.set(nm, shop); n[shop] = (n[shop] || 0) + 1; };
  for (const m of ['cafe', 'burger', 'pizza', 'gelato', 'fair']) d.FOOD_MENUS[m].forEach((i) => add('city ' + m, i)); d.GROCERIES.forEach((i) => add('market', i));
  for (const k in s.LINE_FOOD) s.LINE_FOOD[k].forEach((i) => add(k, i)); for (const k in s.LINE_GROCERY) s.LINE_GROCERY[k].forEach((i) => add(k, i)); for (const k in d.DUTY) d.DUTY[k].forEach((i) => add('duty ' + k, i));
  const style = new Map(); for (const c of d.CLOTHES) { if (!c.shop) continue; n[c.shop] = (n[c.shop] || 0) + 1; const k = `${c.style}|${c.color}|${c.pattern || ''}`; if (style.has(k) && style.get(k) !== c.shop) bad.push(`${k} in ${style.get(k)} and ${c.shop}`); style.set(k, c.shop); if (!d.clothById[c.id]) bad.push('lost ' + c.id); }
  const ids = d.CLOTHES.map((c) => c.id); if (new Set(ids).size !== ids.length) bad.push('clothes ids repeat');
  return { bad, n, clothes: d.CLOTHES.length, food: seen.size, noprice: d.CLOTHES.filter((c) => c.shop && !(c.price > 0)).length };
});
console.log(`     ${Object.keys(r.n).length} shops, ${r.clothes} clothes, ${r.food} dishes and goods`); ok(!r.bad.length, 'nothing is sold in two shops ' + r.bad.slice(0, 8).join(' ; ')); ok(!r.noprice, 'everything has a price');
const few = Object.entries(r.n).filter(([k, v]) => v < 7 && !k.startsWith('duty')); ok(!few.length, 'every shop has a full list ' + JSON.stringify(few));
// every shop written anywhere in the world has a list of its own
const files = []; const walk = (f) => fs.statSync(f).isDirectory() ? fs.readdirSync(f).forEach((q) => walk(path.join(f, q))) : files.push(f); walk(root + '/world');
const found = []; for (const f of files) { if (/data\.js|storelines|mall\.js/.test(f)) continue; const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/id: '(\w+)', type: '(clothing|food|grocery)'/g)) found.push({ id: m[1] }); for (const m of s.matchAll(/id: '(\w+)', type: '(resort)'/g)) found.push({ id: m[1] + '_buffet' }); for (const m of s.matchAll(/id: '(\w+)', type: '(gameclub)'/g)) found.push({ id: m[1] + '_bar' });
  for (const m of s.matchAll(/name: tx\('((?:[^'\\]|\\.)+)'[^{}]*place: \{ (?:menu|type)/g)) found.push({ name: m[1] }); for (const m of s.matchAll(/\['([^']+)', '[^']+', '[^']+', \{ (?:menu|type)/g)) found.push({ name: m[1] }); }
const none = await ev(async (found) => { const s = await import('/src/world/storelines.js'); return found.filter((q) => !s.lineKey({ id: q.id, name: { en: q.name } })).map((q) => q.id || q.name); }, found); ok(!none.length, `all ${found.length} shops have a list: ${none}`);
await ev(() => { window.__lumora.st().money = 9000; });
const photos = async () => { for (let i = 0; i < 80; i++) { if (!(await ev(() => [...document.querySelectorAll('.ph.loading')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 40 && r.bottom > 40; }).length))) return; await p.waitForTimeout(250); } };
for (const pl of [{ id: 'wood_wear', type: 'clothing', catalog: 'boutique' }, { id: 'snow_wear', type: 'clothing', catalog: 'street' }, { id: 'mall', line: 'mall_jewel', type: 'clothing', catalog: 'mall' }, { id: 'isl_gelato', type: 'food', menu: 'gelato' }, { id: 'ori_noodles', type: 'food', menu: 'orient' }, { id: 'x', type: 'food', menu: 'woods', name: { en: 'Volcano Cakes', he: 'עוגות הר געש' } }, { id: 'ori_market', type: 'grocery' }, { id: 'df_toys', type: 'duty', dept: 'toys', at: 'volcania' }]) {
  await ev((pl) => { const l = window.__lumora; pl.name ||= { en: pl.id, he: pl.id }; pl.icon = '🎁'; return import('/src/ui/places.js').then((m) => m.openPlacePanel(pl, 'main', l.ctx)); }, pl); await p.waitForTimeout(500); await photos(); ok((await p.locator('.pcard').count()) > 7, 'catalogue of ' + pl.id); ok(!(await p.locator('.ph.failed').count()), '  with photos'); await shot(pl.line || pl.id);
  if (pl.type !== 'duty') { await p.locator('.pcard').nth(3).click(); await p.waitForTimeout(500); const own = () => ev(() => { const s = window.__lumora.st(); return s.wardrobe.length + Object.values(s.inventory || {}).reduce((a, b) => a + (+b || 0), 0); }), m = await ev(() => window.__lumora.st().money), had = await own(); await p.click('.pdetail .btn.primary'); await p.waitForTimeout(500); ok((await own()) > had || (await ev(() => window.__lumora.st().money)) < m, '  something was bought'); } await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
await done();
