// The whole flight in pictures: take-off, clouds, landing. node tools/flight-test.mjs [picture-prefix] [from] [to] [hour]
import { boot } from './_boot.mjs';
const [, , pics, from = 'airport', to = 'sakura', hour = '17'] = process.argv;
const { p, ev, until, ok, shot, done } = await boot({ out: pics && pics !== '-' ? pics : '' });
await ev(([from, to, hour]) => { const l = window.__lumora, s = l.st(); s.time.minutes = hour * 60; s.money = 9000; return l.regions.travel('flight', { quiet: true, params: { from, to, seat: '3A' } }); }, [from, to, +hour]);
ok(await until(() => window.__lumora.regions.id === 'flight' && !window.__lumora.regions.busy, null, 30000), 'on the plane'); await p.waitForTimeout(1500); await shot('cabin');
const bar = () => ev(() => document.querySelector('.fb-top')?.textContent || ''); await ev(() => [...document.querySelectorAll('.flightbar button, .fly-bar button, button')].find((b) => /לשבת|Sit down/.test(b.textContent))?.click());
ok(await until(() => !!window.__lumora.cam.override, null, 90000), 'take-off: ' + (await bar()));
let last = 0; for (let i = 0; i < 7; i++) { await shot('up' + i); await p.waitForTimeout(1300); last = await ev(() => window.__lumora.renderer.info.render.triangles); } console.log('     triangles', last);
ok(await until(() => [...document.querySelectorAll('button')].some((b) => /לנחות עכשיו|Land now/.test(b.textContent)), null, 40000), 'in the clouds'); await p.waitForTimeout(1500); await shot('clouds');
await ev(() => [...document.querySelectorAll('button')].find((b) => /לנחות עכשיו|Land now/.test(b.textContent)).click()); await p.waitForTimeout(700);
for (let i = 0; i < 8; i++) { await shot('down' + i); await p.waitForTimeout(1300); }
ok(await until(() => window.__lumora.regions.id !== 'flight' && !window.__lumora.regions.busy, null, 30000), 'arrived at ' + (await ev(() => window.__lumora.regions.id))); await p.waitForTimeout(1500); await shot('arrived');
await done();
