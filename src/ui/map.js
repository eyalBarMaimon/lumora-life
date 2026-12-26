// Illustrated city map: neighborhoods, buildings, parks, water, roads with crosswalks, bus lines with live buses,
// place pins with vector icons, home, player, events, friends. Pan / pinch / wheel zoom, filters, place cards,
// navigation (walk / bus / vehicle) and taxi fast travel.
import { EAST_BLOCKS } from '../world/terrain.js';
import { h, openPanel, closePanel, toast, icon } from './dom.js';
import { t, L } from '../core/i18n.js';
import { PLACES, BUS_STOPS, BUS_LINES, DISTRICTS, DISTRICT_GRID, BLOCKS, BLOCK_HALF, ROAD_LINES, WORLD, CATEGORY_NAMES, doorOf, VEHICLES, placeById, homeSpot } from '../world/data.js';
import { st } from '../core/state.js';
import { SHOWS } from '../game/festdata.js';
import { festWeek } from './festplay.js';
import { clock, isOpen, seasonText } from '../core/time.js';
import { bus } from '../core/events.js';
import { drawIcon, iconFor, ICONS } from './icons.js';
import { LAKE, POOLS, FOUNTAIN, PIER } from '../world/terrain.js';

export const TAXI_FARE = 12;
const CAT_COLOR = { food: '#ff8a3d', shop: '#ff4d8d', public: '#2b7fff', services: '#0ea5a4', fun: '#a855f7', landmark: '#21b573', nature: '#3d9970', home: '#7c5cff', transit: '#2b7fff' };
const pinIcon = (p) => { const n = iconFor(p.icon, false); return n && ICONS[n] ? n : 'pin'; };

export function openMap(ctx, focusPlace = null) {
  if (ctx.regions?.current) { bus.emit('mapOpened'); return ctx.regions.openMap(); }
  bus.emit('mapOpened'); setTimeout(() => ctx.embeds?.all(), 450);   // the map shows every area, also those nobody has been to yet
  const s = st();
  const canvas = h('canvas', { class: 'map-canvas' });
  const card = h('div', { class: 'map-card hidden' });
  let filter = 'all', showLines = true;
  const chips = h('div', { class: 'map-chips' });
  const renderChips = () => {
    chips.innerHTML = '';
    for (const c of ['all', 'food', 'shop', 'public', 'services', 'fun', 'landmark', 'nature', 'home', 'transit'])
      chips.append(h('button', { class: `chip ${filter === c ? 'on' : ''}`, onclick: () => { filter = c; renderChips(); draw(); } }, h('i', { class: 'dot', style: { background: CAT_COLOR[c] || '#2b2350' } }), L(CATEGORY_NAMES[c])));
    chips.append(h('button', { class: `chip ${showLines ? 'on' : ''}`, onclick: () => { showLines = !showLines; renderChips(); draw(); } }, icon('route'), t('bus_lines')));
  };
  renderChips();
  const zoomBtns = h('div', { class: 'map-zoom' },
    h('button', { onclick: () => zoomBy(1.3), 'aria-label': '+' }, icon('plus')),
    h('button', { onclick: () => zoomBy(1 / 1.3), 'aria-label': '-' }, icon('minus')),
    h('button', { onclick: () => { center(ctx.player()); draw(); }, 'aria-label': t('my_location') }, icon('navArrow')),
    h('button', { onclick: () => { const hm = homeSpot(s.profile.home); center({ x: hm.pos[0], z: hm.pos[1] }); draw(); }, 'aria-label': t('home') }, icon('home')),
    h('button', { onclick: () => { view.cx = 0; view.cz = -15; view.scale = fitScale(); draw(); }, 'aria-label': t('whole_city') }, icon('expand')));
  const legend = h('div', { class: 'map-legend' }, BUS_LINES.map((l) => h('span', {}, h('b', { style: { background: l.color } }, l.id), L(l.dest))));
  const wrap = h('div', { class: 'map-wrap' }, canvas, zoomBtns, legend, card);
  openPanel({ title: t('map'), icon: 'map', wide: true, cls: 'map-panel', body: h('div', { class: 'map-body' }, chips, wrap), onClose: () => { alive = false; } });

  const view = { cx: 0, cz: 0, scale: 1 };
  const center = (p) => { view.cx = p.x; view.cz = p.z; };
  center(ctx.player());
  let W = 0, H = 0, alive = true;
  const fitScale = () => Math.min(W / 540, H / 640);
  const resize = () => {
    W = wrap.clientWidth; H = wrap.clientHeight;   // not the drawn size: the panel is still growing when it opens
    canvas.width = W * devicePixelRatio; canvas.height = H * devicePixelRatio;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    if (!view.init) { view.scale = fitScale() * 2.2; view.init = true; }
    draw();
  };
  const zoomBy = (f, sx = W / 2, sy = H / 2) => { const [wx, wz] = toWorld(sx, sy); view.scale = Math.max(0.5, Math.min(10, view.scale * f)); const [nx, nz] = toWorld(sx, sy); view.cx += wx - nx; view.cz += wz - nz; draw(); };
  const toScreen = (x, z) => [W / 2 + (x - view.cx) * view.scale, H / 2 + (z - view.cz) * view.scale];
  const toWorld = (sx, sy) => [view.cx + (sx - W / 2) / view.scale, view.cz + (sy - H / 2) / view.scale];

  const visiblePlaces = () => PLACES.filter((p) => {
    if (p.secret && !s.discovered[p.id]) return false;
    if (p.season != null && p.season !== clock().season) return false;   // it is not there now
    if (p.home && p.id !== s.profile.home) return false;
    return filter === 'all' || filter === p.cat;
  });
  const markers = () => {
    const list = visiblePlaces().filter((p) => filter !== 'transit' || p.cat === 'transit').map((p) => { const d = p.size ? doorOf(p) : { x: p.pos[0], z: p.pos[1] }; return { kind: 'place', p, x: d.x, z: d.z, icon: pinIcon(p), color: p.home ? CAT_COLOR.home : CAT_COLOR[p.cat] || '#7c5cff' }; });
    if (ctx.embeds) for (const { p, s: q } of ctx.embeds.pins()) { if (p && (filter === 'all' || filter === { food: 'food', clothing: 'shop' }[p.type] || (filter === 'services' && p.type === 'resort'))) { const d = doorOf(p); list.push({ kind: 'mark', q: { name: p.name, desc: p.desc !== p.name ? p.desc : null }, x: d.x, z: d.z, icon: { food: 'coffee', clothing: 'hanger', resort: 'bed' }[p.type], color: '#7c5cff', small: true, exact: true }); } else if (q && (filter === 'all' || filter === 'fun') && view.scale > 1.6) list.push({ kind: 'mark', q, x: q.x, z: q.z, icon: q.icon, color: '#22a06b', small: true, exact: true }); }
    if (filter === 'all' || filter === 'transit') for (const b of BUS_STOPS) list.push({ kind: 'stop', p: b, x: b.pos[0], z: b.pos[1], icon: 'bus', color: '#2b7fff', small: true });
    const c = clock();
    const wk = c.weekday; if (filter === 'all' && ((wk === 6 && c.hour < 23) || (wk === 4 && c.hour < 23))) list.push({ kind: 'event', id: 'fair', x: 6, z: 6, icon: 'tent', color: '#ff4d6d' });
    if (filter === 'all' || filter === 'fun') for (const q of [...(ctx.ceremony?.marks() || []), ...(ctx.filmdays?.marks() || []), ...(ctx.mayor?.marks() || [])]) list.push({ kind: 'mark', q, x: q.x, z: q.z, icon: q.icon, color: q.color, small: !q.now });
    const sh = { 0: 'concert', 1: 'concert', 2: 'magic', 3: 'dance', 4: 'concert', 5: 'concert' }[wk]; if (filter === 'all' && sh && c.hour < 22) list.push({ kind: 'event', id: sh, x: 18, z: 16, icon: SHOWS[sh].icon, color: '#ff4d6d' });
    if (filter === 'all' && ctx.residents) for (const f of s.friends) { const b = f.bot && ctx.residents.byId[f.bot]; if (b && !b.hidden) list.push({ kind: 'friend', b, x: b.pos.x, z: b.pos.z, icon: 'user', color: '#ff9f1c', small: true }); }
    return list;
  };
  let selected = null;

  function draw() {
    if (!W) return;
    const g = canvas.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const sc = view.scale;
    // grass background with soft noise stripes
    g.fillStyle = '#a5dc8e'; g.fillRect(0, 0, W, H);
    const rect = (x1, z1, x2, z2, color, r = 0) => { const [a, b] = toScreen(x1, z1); const [c, d] = toScreen(x2, z2); g.fillStyle = color; if (r) { g.beginPath(); g.roundRect(a, b, c - a, d - b, r * sc); g.fill(); } else g.fillRect(a, b, c - a, d - b); };
    const circle = (x, z, r, color) => { const [a, b] = toScreen(x, z); g.fillStyle = color; g.beginPath(); g.arc(a, b, r * sc, 0, 7); g.fill(); };
    // forest in the north
    rect(-600, -600, 700, -206, '#7cc26d');
    for (let i = 0; i < 300; i++) { const x = -285 + ((i * 97) % 955), z = -448 + ((i * 53) % 238); if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 6) continue; circle(x, z, 4.5, '#4f9e52'); circle(x - 1.2, z - 1.2, 2.6, '#69b763'); }
    // beach + sea with wave lines
    rect(-600, WORLD.beachZ + 4, 280, 236, '#f7e2a6');
    rect(-600, 232, 1500, 900, '#5cc8ea'); rect(276, 200, 1500, 240, '#5cc8ea'); rect(681, -900, 1500, 240, '#5cc8ea');   // the sea goes round the neighborhoods
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, 1.2 * sc);
    for (let z = 240; z < 320; z += 12) { g.beginPath(); for (let x = -280; x <= 280; x += 8) { const [a, b] = toScreen(x, z + Math.sin(x * 0.2) * 1.2); x === -280 ? g.moveTo(a, b) : g.lineTo(a, b); } g.stroke(); }
    if (s.city.projects.pier === true) rect(PIER.minX, PIER.minZ, PIER.maxX, PIER.maxZ, '#b08358');
    // promenade
    rect(-260, WORLD.beachZ + 2, 260, WORLD.beachZ + 8, '#e9c98f');
    // lake
    circle(LAKE.x, LAKE.z, LAKE.r + 2, '#c8e9a5'); circle(LAKE.x, LAKE.z, LAKE.r, '#5bb6d8'); circle(LAKE.x - 6, LAKE.z - 6, LAKE.r * 0.4, 'rgba(255,255,255,.18)');
    // trails
    g.strokeStyle = '#d8b88a'; g.lineWidth = Math.max(1.5, 2.6 * sc); g.setLineDash([6, 4]); g.beginPath();
    for (const [x1, z1, x2, z2] of [[20, -200, 20, -240], [20, -240, -150, -290], [-150, -290, -205, -300], [20, -240, 160, -300]]) { const [a, b] = toScreen(x1, z1); const [c, d] = toScreen(x2, z2); g.moveTo(a, b); g.lineTo(c, d); }
    g.stroke(); g.setLineDash([]);
    if (ctx.embeds) { const [ox, oy] = toScreen(0, 0); g.save(); g.translate(ox, oy); g.scale(sc, sc); ctx.embeds.draw(g, ctx.regions.mapImage); g.restore(); }
    // roads (asphalt + sidewalks + dashes)
    for (const v of ROAD_LINES) { rect(v - 7.5, -207, v + 7.5, 207, '#d9d4cc'); rect(-207, v - 7.5, 207, v + 7.5, '#d9d4cc'); }
    for (const v of ROAD_LINES) { rect(v - 6, -206, v + 6, 206, '#5d6170'); rect(-206, v - 6, 206, v + 6, '#5d6170'); }
    for (const b of EAST_BLOCKS) { rect(b[0], b[2], b[1], b[3], '#d9d4cc'); for (const x of [b[0] + 6, b[0] + 34]) for (let z = b[2] + 7; z < b[3] - 14; z += 20) rect(x, z, x + 14, z + 14, '#c9b6e6', 2); } for (const z of [0, 60]) { rect(206, z - 9.8, 267, z + 9.8, '#d9d4cc'); rect(206, z - 6, 267, z + 6, '#5d6170'); } rect(256, 0, 268, 60, '#5d6170');
    if (sc > 1.6) {
      g.strokeStyle = '#ffd34e'; g.lineWidth = Math.max(1, 0.35 * sc); g.setLineDash([3 * sc, 3 * sc]); g.beginPath();
      for (const v of ROAD_LINES) { let [a, b] = toScreen(v, -200); let [c, d] = toScreen(v, 200); g.moveTo(a, b); g.lineTo(c, d); [a, b] = toScreen(-200, v); [c, d] = toScreen(200, v); g.moveTo(a, b); g.lineTo(c, d); }
      g.stroke(); g.setLineDash([]);
      // crosswalks
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (const x of ROAD_LINES) for (const z of ROAD_LINES) for (const [dx, dz, hz] of [[0, -9, 1], [0, 9, 1], [-9, 0, 0], [9, 0, 0]]) for (let k = -4; k <= 4; k += 2) { const [a, b] = toScreen(x + dx + (hz ? k : 0), z + dz + (hz ? 0 : k)); g.fillRect(a - (hz ? 0.5 : 1.2) * sc, b - (hz ? 1.2 : 0.5) * sc, (hz ? 1 : 2.4) * sc, (hz ? 2.4 : 1) * sc); }
    }
    // blocks by district + building footprints
    BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => {
      const d = DISTRICTS[DISTRICT_GRID[r][c]];
      rect(bx - BLOCK_HALF, bz - BLOCK_HALF, bx + BLOCK_HALF, bz + BLOCK_HALF, d.color, 3);
      if (sc > 1.1 && !(bx === 0 && bz === 0)) { // filler buildings along the edges
        g.fillStyle = 'rgba(70,55,120,.13)';
        for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { rect(bx - 30 + i * 15, bz + side * 26 - 4, bx - 30 + i * 15 + 11, bz + side * 26 + 4, 'rgba(70,55,120,.12)', 1); }
      }
    }));
    // park greens and plaza
    rect(-112, 48, -48, 112, '#8fd36a', 4);
    circle(0, 0, 30, '#f7e9c4'); circle(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.rim, '#e8dcc0'); circle(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, '#7fd8f2');
    for (const p of POOLS) { rect(p.x - p.w / 2 - 1.5, p.z - p.d / 2 - 1.5, p.x + p.w / 2 + 1.5, p.z + p.d / 2 + 1.5, '#ffffff', 1); rect(p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2, '#4fd0f5', 1); }
    // buildings of interactive places
    for (const p of PLACES) if (p.size && !(p.home && p.id !== s.profile.home)) {
      const [w, d] = p.size; rect(p.pos[0] - w / 2 + 0.8, p.pos[1] - d / 2 + 1.2, p.pos[0] + w / 2 + 0.8, p.pos[1] + d / 2 + 1.2, 'rgba(40,30,80,.18)', 2);
      rect(p.pos[0] - w / 2, p.pos[1] - d / 2, p.pos[0] + w / 2, p.pos[1] + d / 2, '#' + (p.color ?? 0xffffff).toString(16).padStart(6, '0'), 2);
    }
    // bus lines (offset per line) + live buses
    if (showLines && (filter === 'all' || filter === 'transit') && ctx.transit) {
      BUS_LINES.forEach((line, li) => {
        const r = ctx.transit.routes[line.id]; if (!r) return;
        g.strokeStyle = line.color; g.globalAlpha = 0.75; g.lineWidth = Math.max(2, 1.1 * sc); g.lineJoin = 'round'; g.beginPath();
        r.pts.forEach((pt, i) => { const [a, b] = toScreen(pt.x + (li - 1.5) * 0.6, pt.z + (li - 1.5) * 0.6); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.stroke(); g.globalAlpha = 1;
      });
      for (const v of ctx.transit.buses()) { const [a, b] = toScreen(v.pos.x, v.pos.z); const R = Math.max(7, 2.6 * sc); g.fillStyle = v.line.color; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.roundRect(a - R, b - R * 0.75, R * 2, R * 1.5, 4); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${R}px Rubik, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(v.line.id, a, b + 1); }
    }
    // district labels
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const labels = [['urban', -120, -170], ['luxury', 120, -175], ['downtown', 40, -100], ['family', -160, 120], ['fun', 160, 40], ['beach', 0, 218], ['nature', 0, -225]];
    for (const [d, x, z] of labels) {
      const [a, b] = toScreen(x, z); const nm = L(DISTRICTS[d].name); g.direction = /[\u0590-\u05FF]/.test(nm) ? 'rtl' : 'ltr';
      g.font = `800 ${Math.max(11, Math.min(22, 7 * sc))}px Rubik, Arial`; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(nm, a, b); g.fillStyle = 'rgba(43,35,80,.75)'; g.fillText(nm, a, b);
    }
    // nav route
    if (ctx.nav.active && ctx.nav.path.length) {
      g.strokeStyle = '#7c5cff'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([2, 9]); g.beginPath();
      const pp = ctx.player(); let [a, b] = toScreen(pp.x, pp.z); g.moveTo(a, b);
      for (const p of ctx.nav.path.slice(1)) { [a, b] = toScreen(p.x, p.z); g.lineTo(a, b); }
      g.stroke(); g.setLineDash([]);
    }
    // pins
    const ms = Math.max(13, Math.min(22, 5.5 * sc));
    const showLabels = sc > 2.4;
    const isNow = (m) => (m.kind === 'mark' && m.q.now) || m.kind === 'event', hot = (m) => (m.kind === 'mark' ? m.q.live : m.kind === 'event' && ctx.marks?.list.some((e) => e.id === (m.id === 'fair' ? 'fair' : 'show')));
    for (const m of markers().sort((a, b) => isNow(a) - isNow(b))) {
      const [a, b] = toScreen(m.x, m.z);
      if (a < -40 || b < -40 || a > W + 40 || b > H + 40) continue;
      const on = selected && selected.x === m.x && selected.z === m.z;
      const big = isNow(m), r = m.small ? ms * 0.72 : big ? Math.max(20, ms * 1.35) : ms;
      if (big) { // what is on today stands out: rings around the exact spot, and its name next to it
        const lv = hot(m); g.strokeStyle = m.color; for (const q of lv ? [1, 1.8, 2.6] : [1]) { g.globalAlpha = 0.85 / q; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 9 * q, 0, 7); g.stroke(); } g.globalAlpha = 1;
        const nm = `${L(m.kind === 'mark' ? m.q.name : m.id === 'fair' ? { en: t('fair_title'), he: t('fair_title') } : SHOWS[m.id].name)}${lv ? ` · ${L({ en: 'now', he: 'עכשיו' })}` : ''}`; g.font = '800 13px Rubik, Arial'; g.direction = /[\u0590-\u05FF]/.test(nm) ? 'rtl' : 'ltr'; g.textAlign = 'center'; const w = g.measureText(nm).width + 18, up = m.kind === 'event' && m.id !== 'fair' ? b + 14 : b - r * 2.45 - 22; g.fillStyle = m.color; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.roundRect(a - w / 2, up, w, 22, 11); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(nm, a, up + 12);
      }
      if (!m.small) { // teardrop pin
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(a, b + 2, r * 0.5, r * 0.18, 0, 0, 7); g.fill();
        g.fillStyle = on ? '#2b2350' : m.color; g.beginPath(); g.arc(a, b - r * 1.25, r, Math.PI * 0.82, Math.PI * 0.18, false); g.lineTo(a, b); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b - r * 1.25, r * 0.78, 0, 7); g.fill();
        drawIcon(g, m.icon, a, b - r * 1.25, r * 1.15, m.color, 2.2);
      } else {
        g.fillStyle = on ? '#2b2350' : m.color; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.stroke();
        drawIcon(g, m.icon, a, b, r * 1.2, '#fff', 2.4);
      }
      if (showLabels && m.kind === 'place') { const nm = L(m.p.name); g.direction = /[\u0590-\u05FF]/.test(nm) ? 'rtl' : 'ltr'; g.font = '700 11px Rubik, Arial'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(nm, a, b + 10); g.fillStyle = '#2b2350'; g.fillText(nm, a, b + 10); }
    }
    // home badge
    const hm = homeSpot(s.profile.home); if (hm) { const [a, b] = toScreen(hm.pos[0], hm.pos[1]); g.fillStyle = '#7c5cff'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 12, 0, 7); g.fill(); g.stroke(); drawIcon(g, 'home', a, b, 15, '#fff', 2.4); }
    // player
    const pp = ctx.player(); const [ax, az] = toScreen(pp.x, pp.z);
    g.fillStyle = 'rgba(255,77,109,.18)'; g.beginPath(); g.arc(ax, az, 22, 0, 7); g.fill();
    g.save(); g.translate(ax, az); g.rotate(Math.PI - ctx.playerRot());
    g.fillStyle = '#ff4d6d'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(10, 10); g.lineTo(0, 5); g.lineTo(-10, 10); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  function showCard(m) {
    selected = m; draw();
    card.classList.remove('hidden');
    card.innerHTML = '';
    const pp = ctx.player();
    const dist = Math.round(Math.hypot(m.x - pp.x, m.z - pp.z));
    const close = h('button', { class: 'card-x', onclick: () => { selected = null; card.classList.add('hidden'); draw(); } }, icon('close'));
    const preview = (ic, c1, c2) => h('div', { class: 'card-preview', style: { background: `linear-gradient(135deg, ${c1}, ${c2})` } }, icon(ic));
    if (m.kind === 'event') {
      const fair = m.id === 'fair';
      card.append(close, preview(m.icon, '#ff9ec7', '#ffd166'),
        h('h3', {}, fair ? t('fair_title') : L(SHOWS[m.id].name)), h('p', {}, fair ? t('fair_desc') : festWeek().find((e) => e.name === L(SHOWS[m.id].name)).body),
        h('div', { class: 'card-meta' }, icon('pin', 'ic-s'), ` ${L(DISTRICTS.plaza.name)} · ${dist} ${t('meters')}`),
        navButtons({ x: m.x, z: m.z + 10, name: fair ? t('fair_title') : L(SHOWS[m.id].name), placeId: 'plaza' }));
      return;
    }
    if (m.kind === 'mark') {
      card.append(close, preview(m.icon, m.color, '#ffd166'), h('h3', {}, L(m.q.name)), m.q.desc ? h('p', {}, L(m.q.desc)) : null, h('div', { class: 'card-meta' }, icon('pin', 'ic-s'), ` ${dist} ${t('meters')}`), navButtons({ x: m.q.to?.[0] ?? m.x + (m.exact ? 0 : 5), z: m.q.to?.[1] ?? m.z + (m.exact ? 0 : 5), name: L(m.q.name) }));
      return;
    }
    if (m.kind === 'friend') {
      card.append(close, h('div', { class: 'card-preview' }, h('img', { src: ctx.residents.portraitOf(m.b), alt: '' })), h('h3', {}, m.b.username), h('p', {}, L(ctx.residents.locationOf(m.b))),
        h('div', { class: 'card-meta' }, icon('pin', 'ic-s'), ` ${dist} ${t('meters')}`), navButtons({ x: m.x, z: m.z, name: m.b.username }));
      return;
    }
    if (m.kind === 'stop') {
      const arr = ctx.transit ? ctx.transit.arrivals(m.p.id) : [];
      card.append(close, preview('bus', '#7cc4ff', '#2b7fff'),
        h('h3', {}, L(m.p.name)), h('div', { class: 'arr-mini' }, arr.map((a) => h('span', {}, h('b', { style: { background: a.line.color } }, a.line.id), a.min <= 0 ? t('bus_here') : `${a.min} ${t('min')}`))),
        h('div', { class: 'card-meta' }, icon('pin', 'ic-s'), ` ${dist} ${t('meters')}`),
        navButtons({ x: m.x, z: m.z, name: L(m.p.name), stopId: m.p.id }));
      return;
    }
    const p = m.p;
    const open = isOpen(p);
    const hours = p.hours ? (p.hours[0] === 0 && p.hours[1] === 24 ? t('open_247') : `${String(p.hours[0]).padStart(2, '0')}:00–${String(p.hours[1] % 24).padStart(2, '0')}:00`) : '';
    card.append(close,
      preview(m.icon, DISTRICTS[p.district].color, '#ffffff'),
      h('h3', {}, L(p.name)),
      h('p', {}, L(p.desc)),
      h('div', { class: 'card-meta' }, icon('pin', 'ic-s'), ` ${L(DISTRICTS[p.district].name)} · ${dist} ${t('meters')}`),
      hours ? h('div', { class: `card-meta ${open ? 'open' : 'closed'}` }, icon('clock', 'ic-s'), ` ${p.season != null ? seasonText(p) : hours} · ${open ? t('open_now') : t('closed_now')}`) : null,
      navButtons({ x: m.x, z: m.z, name: L(p.name), placeId: p.id }, p),
    );
  }
  function navButtons(target, place) {
    const s2 = st();
    const modes = [['walk', 'walk', t('mode_walk')], ['bus', 'bus', t('mode_bus')]];
    if (s2.vehicles.length) modes.push(['car', 'bike', t('mode_vehicle')]);
    let mode = 'walk';
    const modeRow = h('div', { class: 'mode-row' });
    const renderModes = () => { modeRow.innerHTML = ''; modes.forEach(([id, ic, lab]) => modeRow.append(h('button', { class: `pill ${mode === id ? 'on' : ''}`, onclick: () => { mode = id; renderModes(); } }, icon(ic), lab))); };
    renderModes();
    const known = !place || s2.discovered[place.id] || place.home;
    return h('div', { class: 'card-actions' }, modeRow,
      h('button', { class: 'btn primary', onclick: () => { closePanel(); ctx.navigate(target, mode); } }, icon('compass'), t('navigate_me')),
      place ? h('button', { class: 'btn', disabled: !known, title: known ? '' : t('taxi_unknown'), onclick: () => { closePanel(); ctx.fastTravel(target, place); } }, icon('taxi'), `${t('fast_travel')} (${TAXI_FARE})`) : null,
      place && !known ? h('small', { class: 'hint' }, t('taxi_unknown')) : null);
  }

  // interaction: drag to pan, pinch / wheel to zoom, tap a pin
  const ptrs = new Map(); let moved = false, pinch = 0, start = null;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); start = { x: e.clientX, y: e.clientY }; moved = false; canvas.setPointerCapture(e.pointerId); pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size >= 2) {
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = canvas.getBoundingClientRect();
      if (pinch) zoomBy(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      pinch = d; moved = true; return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) > 6) moved = true;
    view.cx -= dx / view.scale; view.cz -= dy / view.scale; draw();
  });
  const up = (e) => {
    ptrs.delete(e.pointerId); pinch = 0;
    if (moved || ptrs.size) return;
    const r = canvas.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
    let best = null, bd = 26;
    for (const m of markers()) { const [a, b] = toScreen(m.x, m.z); const d = Math.hypot(a - sx, (m.small ? b : b - 14) - sy); if (d < bd) { bd = d; best = m; } }
    if (best) showCard(best); else { selected = null; card.classList.add('hidden'); draw(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect(); zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const ro = new ResizeObserver(() => resize()); ro.observe(wrap);
  // live refresh (buses, player) while open
  const tick = setInterval(() => { if (!alive || !document.body.contains(canvas)) { clearInterval(tick); ro.disconnect(); return; } draw(); }, 500);
  requestAnimationFrame(resize);
  if (focusPlace) { const m = markers().find((m) => m.p?.id === focusPlace); if (m) requestAnimationFrame(() => { center(m); showCard(m); }); }
  void toast;
}
