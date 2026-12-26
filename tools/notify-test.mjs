// The new-message banner. node tools/notify-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] }), T = () => ev(() => document.querySelector('.ntf')?.innerText || '');
await ev(async () => { const l = window.__lumora, s = l.st(), { bus } = await import('/src/core/events.js'), { placeById } = await import('/src/world/data.js'); s.inbox = s.inbox || []; s.inbox.unshift({ id: 'tst1', day: 1, time: 9, read: false, from: placeById.community.name, place: 'community', kind: 'class', title: { en: 'You are registered!', he: 'נרשמת לחוג!' }, text: { en: 'See you', he: 'נתראה' } }); bus.emit('inbox'); });
ok(await until(() => !!document.querySelector('.ntf'), 0, 3000), 'a letter shows a banner'); await p.waitForTimeout(600); await shot('letter'); ok(/מאת|from/.test(await T()), 'it says who it is from: ' + (await T()).replace(/\n/g, ' / '));
await p.click('.ntf'); ok(await until(() => !!document.querySelector('.ml-letter'), 0, 3000), 'a tap opens the letter'); await p.waitForTimeout(500); await shot('open'); await p.keyboard.press('Escape');
await ev(async () => { const l = window.__lumora, { bus } = await import('/src/core/events.js'), b = l.residents.list[0]; bus.emit('inviteSent', { bot: b.id }); });
ok(await until(() => !!document.querySelector('.ntf img'), 0, 5000), 'a friend answers with a picture'); await p.waitForTimeout(500); await shot('friend'); console.log((await T()).replace(/\n/g, ' / ')); ok(await until(() => !document.querySelector('.ntf'), 0, 12000), 'it leaves by itself');
await done();
