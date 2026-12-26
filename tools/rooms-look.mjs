// Pictures of the inside of public places: node tools/rooms-look.mjs <outDir> <id,id,...>
import { chromium } from 'playwright-core';
const [out, ids] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 960, height: 600 } }); let bad = 0; const no = (m) => { if (!/WebSocket|vite|409/.test(m)) { bad++; console.log('ERR', m.slice(0, 300)); } }; p.on('pageerror', (e) => no(e.message)); p.on('console', (m) => { if (m.type() === 'error') no(m.text()); });
await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 15000 });
for (const id of ids.split(',')) {
  const n = await p.evaluate(async (id) => {
    const THREE = await import(/from "(\/node_modules\/\.vite\/deps\/three\.js[^"]*)"/.exec(await (await fetch('/src/world/interior.js')).text())[1]), I = await import('/src/world/interior.js'), D = await import('/src/world/data.js');
    window.rl ||= (() => { const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(960, 600); r.toneMapping = THREE.ACESFilmicToneMapping; Object.assign(r.domElement.style, { position: 'fixed', inset: 0, zIndex: 99999 }); document.body.append(r.domElement); return r; })();
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0xbfe3ff); sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c8e8, 1.6)); const it = I.buildInterior(sc, D.placeById[id], {}); if (it.group && !it.group.parent) sc.add(it.group);
    const c = new THREE.PerspectiveCamera(72, 1.6, 0.1, 200); c.position.set(I.IX + 2.5, 3.0, 9.5); c.lookAt(I.IX - 1, 2.2, -4); window.rl.render(sc, c); return window.rl.info.render.calls;
  }, id).catch((e) => { no(e.message); return -1; });
  console.log(id, 'draw calls', n); await p.screenshot({ path: `${out}/b-${id}.png` });
}
await browser.close(); process.exit(bad ? 1 : 0);
