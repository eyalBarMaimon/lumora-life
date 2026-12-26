// stills of a film: node tools/film-shots.mjs <film> <out prefix> t1 t2 …   (or "all": the middle of every shot)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [id, out, ...ts] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 400 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409|404/.test(m.text())) console.log('ERR', m.text()); });
await p.goto((process.env.LUMORA_URL || 'http://localhost:5199')); await p.waitForTimeout(800);
const n = await p.evaluate(async (id) => {
  const THREE = await import('/node_modules/three/build/three.module.js').catch(() => null) || (await import('/src/world/kit.js')).THREE; const S = await import('/src/film/stage.js'), Fl = await import('/src/film/films.js'), R = THREE?.WebGLRenderer ? THREE : window.__THREE;
  document.body.innerHTML = ''; const r = new R.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1000, 400); r.toneMapping = R.NeutralToneMapping; r.toneMappingExposure = 1.18; r.shadowMap.enabled = true; r.domElement.style.cssText = 'position:fixed;inset:0;z-index:99999'; document.body.append(r.domElement); let line = null; const t0 = performance.now(), f = S.createFilm(Fl.filmById(id), { onSay: (l) => { line = l; } }); while (!f.build()); const built = performance.now() - t0;
  const sc = new R.Scene(), cam = new R.OrthographicCamera(-1, 1, 1, -1, 0, 1); sc.add(new R.Mesh(new R.PlaneGeometry(2, 2), new R.MeshBasicMaterial({ map: f.texture })));
  window.shot = (t) => { f.seek(t); f.render(r); r.render(sc, cam); return [f.i, line?.txt || '', r.info.render.triangles]; }; return { mids: f.starts.map((s, i) => s + Fl.filmById(id).shots[i].d * 0.62), dur: f.dur, built: Math.round(built) };
}, id).catch((e) => { console.log('FAIL', e.message); return null; });
if (n) { console.log('length', n.dur.toFixed(1), 's, built in', n.built, 'ms'); const list = ts[0] === 'all' ? n.mids : ts.map(Number); let i = 0; for (const t of list) { const r = await p.evaluate((t) => window.shot(t), t); await p.screenshot({ path: `${out}-${i++}.png` }); if (ts[0] !== 'all') console.log(t, r.join(' | ')); } }
await b.close();
