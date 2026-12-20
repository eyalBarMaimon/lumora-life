// Interactive city map: pan / zoom, filters, place cards, navigate, fast travel (taxi).
import { h, openPanel, closePanel, toast } from './dom.js';
import { t, L } from '../core/i18n.js';
import { PLACES, BUS_STOPS, DISTRICTS, DISTRICT_GRID, BLOCKS, ROAD_LINES, WORLD, CATEGORY_NAMES, doorOf, VEHICLES } from '../world/data.js';
import { st } from '../core/state.js';
import { clock, isOpen } from '../core/time.js';
import { bus } from '../core/events.js';

export const TAXI_FARE = 12;

export function openMap(ctx, focusPlace = null) {
  bus.emit('mapOpened');
  const s = st();
  const canvas = h('canvas', { class: 'map-canvas' });
  const card = h('div', { class: 'map-card hidden' });
  let filter = 'all';
  const chips = h('div', { class: 'map-chips' });
  const renderChips = () => {
    chips.innerHTML = '';
    for (const c of ['all', 'food', 'shop', 'public', 'services', 'fun', 'landmark', 'nature', 'home', 'transit'])
      chips.append(h('button', { class: `chip ${filter === c ? 'on' : ''}`, onclick: () => { filter = c; renderChips(); draw(); } }, L(CATEGORY_NAMES[c])));
  };
  renderChips();
  const zoomBtns = h('div', { class: 'map-zoom' },
    h('button', { onclick: () => { view.scale *= 1.25; draw(); } }, '+'),
    h('button', { onclick: () => { view.scale /= 1.25; draw(); } }, '−'),
    h('button', { onclick: () => { center(ctx.player()); draw(); } }, '📍'));
  const wrap = h('div', { class: 'map-wrap' }, canvas, zoomBtns, card);
  openPanel({ title: t('map'), icon: '🗺️', wide: true, cls: 'map-panel', body: h('div', {}, chips, wrap) });

  const view = { cx: 0, cz: 0, scale: 1 };
  const center = (p) => { view.cx = p.x; view.cz = p.z; };
  center(ctx.player());
  let W = 0, H = 0;
  const resize = () => {
    const r = wrap.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * devicePixelRatio; canvas.height = H * devicePixelRatio;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    if (!view.init) { view.scale = Math.min(W / 560, H / 660) * 1.6; view.init = true; }
    draw();
  };
  const toScreen = (x, z) => [W / 2 + (x - view.cx) * view.scale, H / 2 + (z - view.cz) * view.scale];
  const toWorld = (sx, sy) => [view.cx + (sx - W / 2) / view.scale, view.cz + (sy - H / 2) / view.scale];

  const visiblePlaces = () => PLACES.filter((p) => {
    if (p.secret && !s.discovered[p.id]) return false;
    if (p.home && p.id !== s.profile.home) return false;
    return filter === 'all' || filter === p.cat;
  });
  const markers = () => {
    const list = filter === 'transit' ? [] : visiblePlaces().map((p) => ({ kind: 'place', p, x: doorOf(p).x, z: doorOf(p).z, icon: p.icon }));
    if (filter === 'all' || filter === 'transit') for (const b of BUS_STOPS) list.push({ kind: 'stop', p: b, x: b.pos[0], z: b.pos[1], icon: '🚌' });
    const c = clock();
    if (filter === 'all' && c.weekday === 6) list.push({ kind: 'event', id: 'fair', x: 6, z: 6, icon: '🎪' });
    if (filter === 'all' && c.weekday === 5) list.push({ kind: 'event', id: 'concert', x: 18, z: 16, icon: '🎤' });
    return list;
  };
  let selected = null;

  function draw() {
    const g = canvas.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.fillStyle = '#9ed98f'; g.fillRect(0, 0, W, H);
    const rect = (x1, z1, x2, z2, color) => { const [a, b] = toScreen(x1, z1); const [c, d] = toScreen(x2, z2); g.fillStyle = color; g.fillRect(a, b, c - a, d - b); };
    rect(-600, -600, 600, -200, '#6fb768');
    rect(-600, WORLD.beachZ, 600, WORLD.seaZ, '#f6e3a8');
    rect(-600, WORLD.seaZ, 600, 900, '#5cc8ea');
    if (s.city.projects.pier === true) rect(117, WORLD.seaZ, 123, WORLD.seaZ + 56, '#b08358');
    // lake
    let [lx, lz] = toScreen(0, -272); g.fillStyle = '#5bb6d8'; g.beginPath(); g.arc(lx, lz, 28 * view.scale, 0, Math.PI * 2); g.fill();
    // trails
    g.strokeStyle = '#c9a878'; g.lineWidth = Math.max(1.5, 3 * view.scale); g.beginPath();
    for (const [x1, z1, x2, z2] of [[20, -200, 20, -240], [20, -240, -150, -290], [-150, -290, -205, -300], [20, -240, 160, -300]]) { const [a, b] = toScreen(x1, z1); const [c, d] = toScreen(x2, z2); g.moveTo(a, b); g.lineTo(c, d); }
    g.stroke();
    // blocks
    BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => rect(bx - 34, bz - 34, bx + 34, bz + 34, DISTRICTS[DISTRICT_GRID[r][c]].color)));
    let [px, pz] = toScreen(0, 0); g.fillStyle = '#f7e9c4'; g.beginPath(); g.arc(px, pz, 30 * view.scale, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8fd6ef'; g.beginPath(); g.arc(px, pz, 6 * view.scale, 0, Math.PI * 2); g.fill();
    // buildings of interactive places
    for (const p of PLACES) if (p.size && !(p.home && p.id !== s.profile.home)) { rect(p.pos[0] - p.size[0] / 2, p.pos[1] - p.size[1] / 2, p.pos[0] + p.size[0] / 2, p.pos[1] + p.size[1] / 2, 'rgba(60,45,107,.25)'); }
    // roads
    g.fillStyle = '#5d6170';
    for (const v of ROAD_LINES) { rect(v - 6, -206, v + 6, 206, '#5d6170'); rect(-206, v - 6, 206, v + 6, '#5d6170'); }
    // district labels
    g.font = `700 ${Math.max(10, 11 * Math.min(1.6, view.scale))}px Rubik, Arial`; g.textAlign = 'center'; g.fillStyle = 'rgba(40,30,80,.55)';
    const labels = [['urban', -120, -170], ['luxury', 120, -175], ['downtown', 40, -100], ['family', -160, 120], ['fun', 160, 40], ['beach', 0, 218], ['nature', 0, -225]];
    for (const [d, x, z] of labels) { const [a, b] = toScreen(x, z); g.fillText(L(DISTRICTS[d].name), a, b); }
    // nav route
    if (ctx.nav.active && ctx.nav.path.length) {
      g.strokeStyle = '#7c5cff'; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath();
      const pp = ctx.player(); let [a, b] = toScreen(pp.x, pp.z); g.moveTo(a, b);
      for (const p of ctx.nav.path.slice(1)) { [a, b] = toScreen(p.x, p.z); g.lineTo(a, b); }
      g.stroke(); g.setLineDash([]);
    }
    // markers
    const ms = Math.max(16, Math.min(30, 13 * view.scale));
    g.textBaseline = 'middle';
    for (const m of markers()) {
      const [a, b] = toScreen(m.x, m.z);
      const on = selected && selected.x === m.x && selected.z === m.z;
      g.fillStyle = on ? '#7c5cff' : m.kind === 'stop' ? '#2b7fff' : m.kind === 'event' ? '#ff4d6d' : '#ffffff';
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
      g.beginPath(); g.arc(a, b, ms * 0.62, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = `${ms * 0.75}px serif`; g.fillText(m.icon, a, b + 1);
    }
    // player
    const pp = ctx.player(); const [ax, az] = toScreen(pp.x, pp.z);
    g.save(); g.translate(ax, az); g.rotate(-ctx.playerRot() + Math.PI);
    g.fillStyle = '#ff4d6d'; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  function showCard(m) {
    selected = m; draw();
    card.classList.remove('hidden');
    card.innerHTML = '';
    const pp = ctx.player();
    const dist = Math.round(Math.hypot(m.x - pp.x, m.z - pp.z));
    if (m.kind === 'event') {
      const fair = m.id === 'fair';
      card.append(h('div', { class: 'card-preview', style: { background: 'linear-gradient(135deg,#ff9ec7,#ffd166)' } }, m.icon),
        h('h3', {}, fair ? t('fair_title') : t('concert_title')), h('p', {}, fair ? t('fair_desc') : t('concert_desc')),
        h('div', { class: 'card-meta' }, `📍 ${L(DISTRICTS.plaza.name)} · ${dist} ${t('meters')}`),
        navButtons({ x: m.x, z: m.z + 10, name: fair ? t('fair_title') : t('concert_title'), placeId: 'plaza' }));
      return;
    }
    if (m.kind === 'stop') {
      card.append(h('div', { class: 'card-preview', style: { background: 'linear-gradient(135deg,#7cc4ff,#2b7fff)' } }, '🚌'),
        h('h3', {}, L(m.p.name)), h('p', {}, t('stop_desc')), h('div', { class: 'card-meta' }, `📍 ${dist} ${t('meters')}`),
        navButtons({ x: m.x, z: m.z, name: L(m.p.name), stopId: m.p.id }));
      return;
    }
    const p = m.p;
    const open = isOpen(p);
    const hours = p.hours ? (p.hours[0] === 0 && p.hours[1] === 24 ? t('open_247') : `${String(p.hours[0]).padStart(2, '0')}:00–${String(p.hours[1] % 24).padStart(2, '0')}:00`) : '';
    card.append(
      h('div', { class: 'card-preview', style: { background: `linear-gradient(135deg, ${DISTRICTS[p.district].color}, #ffffff)` } }, p.icon),
      h('h3', {}, L(p.name)),
      h('p', {}, L(p.desc)),
      h('div', { class: 'card-meta' }, `📍 ${L(DISTRICTS[p.district].name)} · ${dist} ${t('meters')}`),
      hours ? h('div', { class: `card-meta ${open ? 'open' : 'closed'}` }, `🕒 ${hours} · ${open ? t('open_now') : t('closed_now')}`) : null,
      navButtons({ x: m.x, z: m.z, name: L(p.name), placeId: p.id }, p),
    );
  }
  function navButtons(target, place) {
    const s2 = st();
    const veh = s2.activeVehicle && s2.vehicles.find((v) => v.id === s2.activeVehicle);
    const modes = [['walk', '🚶 ' + t('mode_walk')], ['bus', '🚌 ' + t('mode_bus')]];
    if (s2.vehicles.length) modes.push(['car', (VEHICLES.find((v) => v.id === (veh?.id || s2.vehicles[0].id))?.icon || '🚗') + ' ' + t('mode_vehicle')]);
    let mode = 'walk';
    const modeRow = h('div', { class: 'mode-row' });
    const renderModes = () => { modeRow.innerHTML = ''; modes.forEach(([id, lab]) => modeRow.append(h('button', { class: `pill ${mode === id ? 'on' : ''}`, onclick: () => { mode = id; renderModes(); } }, lab))); };
    renderModes();
    const known = !place || s2.discovered[place.id] || place.home;
    return h('div', { class: 'card-actions' }, modeRow,
      h('button', { class: 'btn primary', onclick: () => { closePanel(); ctx.navigate(target, mode); } }, '🧭 ' + t('navigate_me')),
      place ? h('button', { class: 'btn', disabled: !known, title: known ? '' : t('taxi_unknown'), onclick: () => { closePanel(); ctx.fastTravel(target, place); } }, `🚕 ${t('fast_travel')} (${TAXI_FARE})`) : null,
      place && !known ? h('small', { class: 'hint' }, t('taxi_unknown')) : null);
  }

  // interaction
  let drag = null, moved = false;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz }; moved = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
    view.cx = drag.cx - dx / view.scale; view.cz = drag.cz - dy / view.scale; draw();
  });
  canvas.addEventListener('pointerup', (e) => {
    const wasDrag = moved; drag = null;
    if (wasDrag) return;
    const r = canvas.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
    let best = null, bd = 22;
    for (const m of markers()) { const [a, b] = toScreen(m.x, m.z); const d = Math.hypot(a - sx, b - sy); if (d < bd) { bd = d; best = m; } }
    if (best) showCard(best); else { selected = null; card.classList.add('hidden'); draw(); }
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const f = e.deltaY < 0 ? 1.15 : 1 / 1.15; view.scale = Math.max(0.5, Math.min(8, view.scale * f)); draw(); }, { passive: false });

  requestAnimationFrame(resize);
  if (focusPlace) { const m = markers().find((m) => m.p?.id === focusPlace); if (m) requestAnimationFrame(() => showCard(m)); }
  void toWorld; void toast;
}
