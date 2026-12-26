// Hotels abroad work like the hotel in the city, and from abroad there is no jump home: only to the room in the hotel.
// node tools/inns-test.mjs [picture-prefix] [worlds, comma separated]
import { boot } from './_boot.mjs';
const pics = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : '', { p, ev, until, ok, shot, done } = await boot({ out: pics });
const only = (process.argv[3] || 'sakura,metropolis,orienta,volcania,paradise').split(',');
await ev(() => { const s = window.__lumora.st(); s.money = 9000; s.bank.vip = false; });
const free = () => until(() => !window.__lumora.regions.busy, null, 20000);
const place = () => ev(() => { const q = window.__lumora.interiorPlace(); return q ? { id: q.id, view: q.view || q.type } : null; });
const zone = (kind, id) => ev(([k, id]) => { const l = window.__lumora, z = l.interior().zones.find((q) => q.kind === k && (!id || q.id === id)); if (!z) return false; l.player.teleport(z.x, z.z, 0); return true; }, [kind, id]);
const near = (k, id) => until(([k, id]) => { const z = window.__lumora.zone(); return z?.kind === k && (!id || z.id === id); }, [k, id], 4000);
const use = async (k, id) => { const a = await zone(k, id), b = a && (await near(k, id)); if (b) { await p.keyboard.press('KeyE'); await p.waitForTimeout(500); } return b; };
for (const w of only) {
  await ev((w) => { window.__lumora.st().time.minutes = Math.floor(window.__lumora.st().time.minutes / 1440) * 1440 + 1440 + 720; return window.__lumora.regions.travel(w, { quiet: true }); }, w); await free(); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const inns = await ev(() => window.__lumora.regions.current.places.filter((q) => q.inn).map((q) => q.id)); ok(inns.length, `${w}: hotels ${inns}`);
  ok(await until(() => !!document.querySelector('.home-design') === false && /My room|החדר שלי/.test([...document.querySelectorAll('.bl')].map((q) => q.textContent).join()), null, 4000), w + ': the home button is now "my room"');
  await ev(() => window.__lumora.ctx.goHome()); await p.waitForTimeout(500); ok(await ev((w) => window.__lumora.regions.id === w && !!document.querySelector('[data-noroom]'), w), w + ': no jump home, a list of hotels'); if (w === only[0]) await shot('where');
  for (const id of inns) {
    await ev(() => window.__lumora.ctx.goHome()); await p.waitForTimeout(400); if (!(await p.$(`[data-inn="${id}"]`))) { ok(false, id + ' is not in the list'); continue; }
    await p.click(`[data-inn="${id}"]`); await p.waitForTimeout(1300); ok(await until((id) => window.__lumora.zone()?.place?.id === id || window.__lumora.zone()?.kind === 'door', id, 3000), id + ': brought to its door ' + JSON.stringify(await ev(() => window.__lumora.zone()?.kind)));
    await ev((id) => { const l = window.__lumora; l.enter?.(l.regions.current.places.find((q) => q.id === id)); }, id); if (!(await until(() => !!window.__lumora.interior(), null, 1500))) { await p.keyboard.press('KeyE'); await until(() => !!window.__lumora.interior(), null, 4000); }
    ok((await place())?.view === 'hotel', id + ': the lobby ' + JSON.stringify(await place())); await p.waitForTimeout(1000); await shot(id + '-lobby');
    ok(await use('panel'), '  the reception'); const m = await ev(() => window.__lumora.st().money); await p.click('[data-tier="sea"]', { timeout: 5000 }).catch(() => ok(false, '  no rooms at the desk')); await p.waitForTimeout(500); const paid = m - (await ev(() => window.__lumora.st().money)); ok(paid >= 170 && paid <= 180, `  a room costs ${paid}, more than in the city`);
    ok(await ev((id) => window.__lumora.st().inns[id].room >= 501, id), '  the key is in the book of this hotel'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    ok(await use('elevator'), '  the elevator'); await p.click('[data-floor="1"]', { timeout: 4000 }).catch(() => ok(false, '  no floors')); ok(await until(() => window.__lumora.interiorPlace()?.view === 'dining', null, 9000), '  the restaurant floor'); await p.waitForTimeout(700); await shot(id + '-dining');
    await ev(() => window.__lumora.ctx.goHome()); ok(await until((id) => window.__lumora.interiorPlace()?.id?.startsWith(id + '#'), id, 6000), '  the button brings you to your room ' + JSON.stringify(await place())); await p.waitForTimeout(1200); await shot(id + '-room');
    // out of the room, the corridor, the lobby and the street of the same land
    for (let i = 0; i < 4 && (await ev(() => !!window.__lumora.interior())); i++) { const v = (await place())?.view; if (v === 'room') { await use('exit'); await p.waitForTimeout(900); continue; } if (v !== 'hotel') { await use('elevator'); await p.click('[data-floor="0"]', { timeout: 3000 }).catch(() => {}); await until(() => window.__lumora.interiorPlace()?.type === 'hotel', null, 9000); await p.waitForTimeout(700); continue; } await use('exit'); await p.waitForTimeout(1200); }
    ok(await ev((w) => !window.__lumora.interior() && window.__lumora.regions.id === w, w), '  out to the street of ' + w);
    if (id !== inns[inns.length - 1]) await ev((id) => { window.__lumora.st().inns[id].until = 0; }, id);
  }
}
// leaving the game abroad: the next morning begins in the room of the hotel
const last = only[only.length - 1], inn = await ev(() => { const l = window.__lumora, i = l.regions.current.places.find((q) => q.inn && (l.st().inns[q.id]?.until || 0) > l.st().time.minutes); if (i) l.st().inns[i.id].until += 3 * 1440; return i?.id; });
await ev(() => { const s = window.__lumora.st(); s.time.minutes = Math.floor(s.time.minutes / 1440) * 1440 + 1200; window.__old = 1; window.dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(600); await p.reload(); await p.waitForFunction(() => !window.__old && !!window.__lumora?.st && !!document.querySelector('.hud'), null, { timeout: 60000 });
ok(await until((w) => window.__lumora.regions.id === w, last, 25000), 'after a break still in ' + last);
console.log('     ' + JSON.stringify([inn, await place(), await ev(() => window.__lumora.st().time.minutes % 1440)]));
await ev(() => { window.__lumora.ctx.goHome(); }); ok(await until((id) => window.__lumora.interiorPlace()?.id?.startsWith(id + '#'), inn, 9000), 'the room still waits');
await done();
