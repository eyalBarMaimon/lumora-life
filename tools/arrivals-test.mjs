// The arrivals hall: closed gates, a stamp in the passport, your own suitcase on the carousel, customs and the way out,
// abroad and at home; and a reload in the hall keeps you abroad. node tools/arrivals-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] });
const id = () => ev(() => window.__lumora.regions.id || 'city');
const act = (re) => ev((re) => { const l = window.__lumora, z = l.regions.current.out.zones.find((q) => q.active !== false && new RegExp(re).test(q.label?.en || '')); if (!z) return false; l.player.teleport(z.x, z.z, l.player.rot); z.act(); return true; }, re);
const stand = (x, z, yaw) => ev(([x, z, yaw]) => { const l = window.__lumora; l.player.teleport(l.regions.current.root.position.x + x, z, yaw + Math.PI); l.cam.yaw = yaw; l.cam.pitch = 0.32; l.cam.snap(l.player.pos); }, [x, z, yaw]);
const step = () => ev(() => window.__lumora.regions.current.arrivals.step);
const travel = (at, from) => ev(([at, from]) => { const l = window.__lumora; l.st().abroad = at === 'airport' ? null : at; return l.regions.travel('arrivals', { params: { at, from, bag: 0x3a86ff } }); }, [at, from]);
async function hall(at, from, name, pics) {
  ok(await travel(at, from), name + ': in the arrivals hall'); await p.waitForTimeout(900); if (pics) await shot('plane');
  // the gate is closed before the stamp
  await stand(-9, -14.4, Math.PI); await p.keyboard.down('KeyW'); await p.waitForTimeout(1300); await p.keyboard.up('KeyW'); ok(await ev(() => window.__lumora.player.pos.z < -11.5), name + ': the passport gate is closed');
  ok(await act('Show your passport'), name + ': the officer asks for the passport'); await p.waitForSelector('[data-stamp]'); await p.waitForTimeout(400); ok(await ev(() => { const i = document.querySelector('.pp-pic img'); return !!i?.src && i.naturalWidth > 60; }), name + ': a real photo in the passport');
  const n = await ev(() => (window.__lumora.st().stamps || []).length); await p.click('[data-stamp]'); await p.waitForTimeout(700); if (pics) await shot('passport'); ok(await until(() => window.__lumora.regions.current.arrivals.step === 1), name + ': stamped'); ok(await ev((n) => window.__lumora.st().stamps.length === n + 1, n), name + ': the stamp stays in the passport');
  if (pics) { await stand(0, -8.6, Math.PI); await p.waitForTimeout(900); await shot('carousel'); }
  // customs sends you back for the suitcase, then the suitcase passes by
  await act('Go through customs'); await p.waitForTimeout(300); ok((await step()) === 1, name + ': no customs without the suitcase'); await p.keyboard.press('Escape');
  await stand(0, 5.4, 0); ok(await until(() => window.__lumora.regions.current.out.zones.some((z) => z.active && /Take your suitcase/.test(z.label?.en || '')), null, 25000), name + ': the suitcase comes by'); if (pics) await shot('mine'); ok(await act('Take your suitcase'), name + ': took it'); ok((await step()) === 2, name + ': on to customs');
  await stand(0, 9.5, Math.PI); await p.waitForTimeout(700); if (pics) await shot('customs'); await act('Go through customs'); ok(await until(() => window.__lumora.regions.current.arrivals.step === 3, null, 9000), name + ': the dog says all fine');
  await stand(0, 11.4, Math.PI); await p.waitForTimeout(500); await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); ok(await ev(() => window.__lumora.player.pos.z > 13.6), name + ': walked out to the people who wait'); if (pics) { await stand(0, 15.4, Math.PI); await p.waitForTimeout(800); await shot('welcome'); }
  ok(await act('^Out to'), name + ': the way out');
}
await hall('sakura', 'airport', 'abroad', true); ok(await until(() => window.__lumora.regions.id === 'sakura' && !window.__lumora.regions.busy, null, 20000), 'out in Sakura'); ok(await until(() => !!document.querySelector('.rge-list, .rge-card, [class*=rge]'), null, 6000), 'the events of the place are shown at once'); await shot('events'); await p.keyboard.press('Escape');
// closing the game in the hall abroad must not send you home
await travel('sakura', 'airport'); await p.waitForTimeout(600); await ev(() => { window.__old = 1; window.dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(500); await p.reload(); await p.waitForFunction(() => !window.__old && !!window.__lumora?.st && !!document.querySelector('.hud'), null, { timeout: 60000 }); ok(await until(() => window.__lumora.regions.id === 'sakura' && !window.__lumora.regions.busy, null, 20000), 'after a reload still abroad: ' + (await id()));
await hall('airport', 'sakura', 'home', false); ok(await until(() => !window.__lumora.regions.current && !window.__lumora.regions.busy, null, 20000), 'home again'); ok(await ev(() => !window.__lumora.st().abroad), 'no longer abroad');
done();
