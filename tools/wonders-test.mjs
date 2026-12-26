// The played scenes: corners, sky telescope, garden and mayor's places. node tools/wonders-test.mjs [picture-prefix] [corners|moments|garden]
import { boot } from './_boot.mjs'; const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] }), part = process.argv[3] || 'corners';
await ev(() => { const s = window.__lumora.st(); s.tutorialDone = true; s.quests.tutorialPaused = true; }); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
const free = () => ev(() => !document.body.classList.contains('st3-on') && !document.body.classList.contains('mo-on') && !window.__lumora.player.seat);
if (part === 'corners') {
  const C = await ev(async () => { const d = await import('/src/game/citydays.js'), l = window.__lumora, c = l.st().city; c.corners = {}; for (const q of d.CORNERS) c.corners[q.id] = 1; l.ceremony.sync(); return d.CORNERS.map((q) => ({ id: q.id, x: q.x, z: q.z })); });
  for (const c of C) {
    if (process.argv[4] && !process.argv[4].split(',').includes(c.id)) continue;
    await ev((c) => { const l = window.__lumora, z = l.city.zones.find((q) => q.id === 'corner_' + c.id); l.player.teleport(z.x, z.z, Math.atan2(c.x - z.x, c.z - z.z)); }, c); await p.waitForTimeout(600); await p.keyboard.press('KeyE');
    const open = await until(async () => !!(await import('/src/ui/wonders.js')).wonderOpen()?.wonder || !!document.querySelector('.sky'), 0, 6000); ok(open, c.id + ': the scene opens'); if (!open) continue; await p.waitForTimeout(1800); await shot(c.id);
    ok(!(await ev((id) => window.__lumora.st().city.used?.[id], c.id)), c.id + ': no reward before it is played');
    if (c.id === 'telescope') { // find one constellation: move to it and join its stars
      const id = await ev(async () => { const m = await import('/src/ui/telescope.js'), l = m.openTelescope(), c = m.CONSTELLATIONS[0]; l.look(c.x, c.y); return c.id; }); await p.waitForTimeout(400);
      for (let i = 0; i < 14 && !(await p.$('.sky-card:not(.off)')); i++) { if (i === 3) await shot('telescope-lines'); await p.keyboard.press('Space'); await p.waitForTimeout(150); }
      ok(await ev((id) => !!window.__lumora.st().sky.found[id], id), 'telescope: joining the stars finds ' + id); ok(!/null|undefined/.test(await p.locator('.sky-card').innerText()), 'telescope: clean text');
      ok(await ev(() => Object.keys(window.__lumora.st().sky?.found || {}).length > 0), 'telescope: a constellation is found'); await p.waitForTimeout(900); await shot('telescope-found');
    } else if (c.id === 'well') { await ev(async () => { const w = (await import('/src/ui/wonders.js')).wonderOpen(); w.test.pick(0); }); await p.waitForTimeout(900); await ev(async () => { (await import('/src/ui/wonders.js')).wonderOpen().test.toss(); }); ok(await until(() => document.querySelector('.wo-card'), 0, 14000), 'well: the wish is made'); await shot('well-wish'); }
    else if (c.id === 'butterfly') { await ev(async () => { (await import('/src/ui/wonders.js')).wonderOpen().test.call(0); }); ok(await until(async () => (await import('/src/ui/wonders.js')).wonderOpen()?.test.guest === 'rest', 0, 9000), 'butterfly: it lands on the hand'); await p.waitForTimeout(700); await shot('butterfly-hand'); }
    await p.keyboard.press('Escape'); if (!(await until(() => !document.body.classList.contains('st3-on'), 0, 2500))) await ev(() => document.querySelector('.st3-x')?.click()); ok(await until(() => !document.body.classList.contains('st3-on'), 0, 3000), c.id + ': closes'); await p.waitForTimeout(250);
    if (c.id === 'well' || c.id === 'telescope') ok(!!(await ev((id) => window.__lumora.st().city.used?.[id], c.id)), c.id + ': the reward comes at the end');
  }
}
if (part === 'moments') {   // [4] = which half: 0 or 1
  const kinds = await ev(async () => { const l = window.__lumora, s = l.st(), D = await import('/src/game/mayordata.js'); s.time.minutes = 11 * 60; s.city.ideas = D.IDEAS.map((w, i) => ({ id: 'x' + i, kind: w.id, spot: 'park', x: -1000 - i * 20, z: 0, ry: 0, at: 0, open: 0, by: 'דנה' })); return D.IDEAS.map((w) => w.id); });
  const at = await ev(() => window.__lumora.mayor.findPlace('beach')), half = process.argv[4]; ok(kinds.every((k) => k), kinds.length + ' places');
  for (let i = 0; i < kinds.length; i++) {
    const k = kinds[i]; if (half !== undefined && i % 2 !== +half) continue;
    await ev(([i, at]) => { const l = window.__lumora, s = l.st(); s.time.minutes = Math.floor(s.time.minutes / 1440) * 1440 + (s.city.ideas[i].kind === 'lamps' ? 21 : 11) * 60; document.querySelector('.ntf-box')?.classList.add('hidden'); s.city.ideas.forEach((q, n) => { q.x = n === i ? at.x : -1000 - n * 20; q.z = at.z; q.ry = at.ry; q.fresh = false; delete q.used; }); for (const q of s.city.ideas) { const b = l.mayor.built.get(q.id); if (b) b.mode = '-'; } l.mayor.sync(); const z = l.mayor.built.get('x' + i).zone; l.player.teleport(z.x, z.z, at.ry + Math.PI); }, [i, at]);
    await p.waitForTimeout(500); await p.keyboard.press('KeyE'); ok(await until((k) => window.__lumora.mayor.moments.now?.kind === k, k, 2500), k + ': plays'); await p.waitForTimeout(3000); await shot(k);
    ok(!(await ev((i) => window.__lumora.st().city.ideas[i].used, i)), k + ': no reward yet'); ok(await until((i) => !window.__lumora.mayor.moments.now && window.__lumora.st().city.ideas[i].used, i, 7000) && await free(), k + ': ends, reward, and you are free');
  }
}
if (part === 'garden') {
  await ev(() => window.__lumora.player.teleport(246, 60, 1.57)); ok(await until(() => window.__lumora.ctx.embeds.get('hoods').K, null, 25000), 'the neighborhoods are built');
  for (const [label, kind] of [['Water the flowers', 'water'], ['Pick', 'pick']]) {
    const z = await ev((label) => { const l = window.__lumora, K = l.ctx.embeds.get('hoods').K, all = [...l.city.zones, ...(K.out?.zones || []), ...(K.zones || [])], q = all.find((z) => (z.label?.en || z.label) === label); if (q) l.player.teleport(q.x + (q.x < -1000 ? 1600 + 474 : 0), q.z, Math.PI, 99); return q ? [q.x, q.z] : 0; }, label); console.log(JSON.stringify(z)); ok(z, kind + ': the place is there'); if (!z) continue; await p.waitForTimeout(1500); await p.keyboard.press('KeyE');
    ok(await until((k) => window.__lumora.mayor.moments.now?.kind === k, kind, 3000), kind + ': plays'); await p.waitForTimeout(kind === 'water' ? 1700 : 1000); await shot(kind); if (kind === 'pick') { await p.waitForTimeout(700); await shot('pick2'); } ok(await until(() => !window.__lumora.mayor.moments.now, 0, 6000) && await free(), kind + ': ends and you are free');
  }
}
await done();
