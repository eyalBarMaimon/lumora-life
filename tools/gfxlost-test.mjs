// The graphics card is reset while playing: the game must save and come back on its own; the third time in a row it asks first. node tools/gfxlost-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done, errs } = await boot({ out: process.argv[2] });
const lose = () => ev(() => { window.__old = 1; const g = window.__lumora.renderer.getContext(); g.getExtension('WEBGL_lose_context').loseContext(); });
const back = () => p.waitForFunction(() => !window.__old && !!window.__lumora?.st && !!document.querySelector('.hud'), null, { timeout: 60000 }).then(() => true).catch(() => false);
await ev(() => { window.__lumora.st().money = 777; });
await lose(); ok(await back(), 'first reset: the game came back by itself'); ok(await ev(() => window.__lumora.st().money === 777), 'nothing was lost');
await lose(); ok(await back(), 'second reset: came back again');
await lose(); ok(await p.waitForSelector('#gfx-lost', { timeout: 6000 }).then(() => true).catch(() => false), 'third reset in a row: a card explains and waits'); await shot('card');
await p.click('#gfx-lost .btn'); ok(await back(), 'one tap and the game is back');
errs.splice(0, errs.length, ...errs.filter((e) => !/context lost|CONTEXT_LOST/i.test(e))); void until; done();
