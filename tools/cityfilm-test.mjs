// The films that are shot in the city are real films: every scenery is built, every scene moves, and the player's own takes are in them.
// node tools/cityfilm-test.mjs [picture-prefix] [film ids, or "hall:<id>" = watch it in the cinema to the end of the first scenes]
import { writeFileSync } from 'node:fs'; import { boot } from './_boot.mjs';
const arg = process.argv[3] || 'agent,ducks,summer', hall = arg.startsWith('hall:') && arg.slice(5), out = process.argv[2]; const { p, ev, until, ok, shot, done } = await boot({ out, size: hall ? [1100, 700] : [1000, 400] });
for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
// the takes of both shooting days, as the set saves them, with one mistake
await ev(async (hall) => { const l = window.__lumora, s = l.st(), d = await import('/src/game/citydays.js'); s.tutorialDone = true; s.time.minutes = 11 * 1440 + 20 * 60; d.movies(1); const K = { agent: ['spy', 'shock', 'crouch', 'point', 'think', 'point', 'hug', 'dance'], ducks: ['shock', 'think', 'wave', 'sad', 'crouch', 'point', 'cheer', 'dance'], summer: ['crouch', 'shock', 'sad', 'think', 'wave', 'hug', 'point', 'cheer'] };
  for (const id in K) s.movies.roles[id] = { day: 2, takes: 1, clips: [{ part: 0, k: 'sad', ok: false, en: 'Cut!', he: 'קאט! קצת אחרת…' }, ...K[id].map((k, i) => ({ part: i > 3 ? 1 : 0, k, ok: true, en: 'Wonderful!', he: 'נפלא! ממשיכים!' }))] }; if (hall) { s.movies.out = [hall]; s.cinema = { ticket: { film: hall, seat: 14, gala: true }, seen: {}, snacks: {} }; } }, hall);
if (!hall) for (const id of arg.split(',')) {
  const r = await ev(async (id) => {
    const F = await import('/src/film/films.js'), S = await import('/src/film/stage.js'), T = await import('/src/film/takes.js'), l = window.__lumora, f = F.filmById(id), A = S.createFilm(f, { quality: 'medium' }), lines = []; while (!A.build()); const def = T.withTakes(f), c = document.createElement('canvas'); c.width = 500; c.height = 200; const x = c.getContext('2d', { willReadFrequently: true });
    const grab = (t) => { A.seek(t); l.renderer.setRenderTarget(null); l.renderer.render(A.scene, A.cam); x.drawImage(l.renderer.domElement, 0, 0, 500, 200); return x.getImageData(0, 0, 500, 200).data; }, still = [], dark = [], pics = [];
    def.shots.forEach((s, i) => { const t = A.starts[i], a = grab(t + s.d * 0.35), b = grab(t + s.d * 0.62); let d = 0, sum = 0; for (let k = 0; k < a.length; k += 4) { if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) > 24) d++; sum += b[k] + b[k + 1] + b[k + 2]; } if (d < 300) still.push([i, d]); if (sum / 100000 < 25) dark.push(i); pics.push(c.toDataURL('image/jpeg', 0.85)); });
    const res = { sets: Object.keys(f.sets).filter((k) => !A.sets[k]), still, dark, shots: def.shots.length, own: f.shots.length, dur: A.dur, len: F.filmLength(f), pics, lines }; A.dispose(); return res;
  }, id);
  ok(!r.sets.length, `${id}: every scenery is built ${r.sets}`); ok(!r.still.length, `${id}: all ${r.shots} scenes move ${JSON.stringify(r.still)}`); ok(!r.dark.length, `${id}: a picture in every scene ${r.dark}`); ok(r.shots === r.own + 9, `${id}: my own takes are in it (${r.shots - r.own})`); ok(Math.abs(r.dur - r.len) < 0.1 && r.dur > 85, `${id}: ${Math.round(r.dur)} seconds`);
  if (out) r.pics.forEach((q, i) => writeFileSync(`${out}-${id}-${String(i).padStart(2, '0')}.jpg`, Buffer.from(q.split(',')[1], 'base64')));
} else {
  await ev(async () => { const l = window.__lumora, W = await import('/src/world/data.js'), q = W.doorOf(W.placeById.cinema); l.player.teleport(q.x + Math.sin(q.rot) * 4, q.z + Math.cos(q.rot) * 4, q.rot + Math.PI); l.cam.yaw = q.rot; });
  await p.keyboard.down('KeyW'); ok(await until(() => !!window.__lumora.interior()?.cinema, 0, 15000), 'inside the cinema'); await p.keyboard.up('KeyW'); await p.waitForTimeout(1200); await ev(() => { const l = window.__lumora, z = l.interior().zones.find((q) => q.cine); l.player.teleport(z.x, z.z, Math.PI); }); await p.waitForTimeout(700); await p.keyboard.press('KeyE');
  ok(await until(() => !!window.__lumora.cinema.show?.on, 0, 15000), 'the film begins'); const seen = new Set(); for (const t of [3, 10, 17, 24]) { await until((t) => (window.__lumora.cinema.show?.film.t || 0) >= t, t, 12000); seen.add(await ev(() => window.__lumora.cinema.show.film.i)); await shot('t' + t); } ok(seen.size >= 4, `the picture goes from scene to scene (${[...seen]})`);
  await ev(() => { const f = window.__lumora.cinema.show.film; f.seek(f.dur - 2); }); ok(await until(() => !window.__lumora.cinema.show && !!document.querySelector('.cine-rate'), 0, 12000), 'it plays to the end'); await shot('end');
}
await done();
