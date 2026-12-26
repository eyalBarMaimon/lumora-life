// Everything that is happening right now in the city (a film being shot, a premiere, a ceremony of the mayor, a show, a fair) gets one clear
// sign at its exact place: a tall beam of light with rings on the ground and a big floating badge, a tag on the screen with the distance and
// an arrow when it is out of sight, and a pulsing pin on both maps. Tapping the tag starts the navigation.
import * as THREE from 'three';
import { iconMarker } from '../world/badges.js';
import { groundAt } from '../world/terrain.js';
import { disposeTree } from '../world/mats.js';
import { h, icon, panelOpen } from '../ui/dom.js';
import { L } from '../core/i18n.js';
const PI = Math.PI, tx = (en, he) => ({ en, he });

// a soft vertical fade for the beam
let beamTex = null; function fade() { if (beamTex) return beamTex; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return (beamTex = new THREE.CanvasTexture(c)); }

export function createEventMarks({ scene, player, camera, sources, navigate, root }) {
  const live = new Map(), box = h('div', { class: 'evm-box' }), hidden = new Set(), v = new THREE.Vector3(); root.append(box); let t = 0, next = 0;
  function make(e) {
    const g = new THREE.Group(), col = new THREE.Color(e.color), y = groundAt(e.x, e.z); g.position.set(e.x, y, e.z); scene.add(g);
    const mat = (o, extra = {}) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide, ...extra });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 70, 24, 1, true).translate(0, 35, 0), mat(0.55, { map: fade() })), core = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 70, 14, 1, true).translate(0, 35, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, map: fade(), transparent: true, opacity: 0.7, depthWrite: false, fog: false, side: THREE.DoubleSide })); g.add(beam, core);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-PI / 2), mat(0.8)); m.position.y = 0.09; m.renderOrder = 4; g.add(m); return m; });
    const badge = iconMarker(e.icon, e.color, 5); badge.material.depthTest = false; badge.renderOrder = 6; core.material.depthTest = false; core.renderOrder = 5; badge.position.y = 11; g.add(badge);
    const dist = h('small', {}), arrow = h('i', { class: 'evm-arrow' }), el = h('div', { class: 'evm hidden', 'data-ev': e.id, style: { '--c': e.color } }, arrow, h('button', { class: 'evm-go', onclick: () => navigate({ x: e.to[0], z: e.to[1], name: L(e.name) }, 'walk') }, h('span', { class: 'evm-ic' }, icon(e.icon)), h('span', { class: 'evm-tx' }, h('b', {}, L(e.name)), dist)), h('button', { class: 'evm-x', 'aria-label': L(tx('Hide', 'להסתיר')), onclick: () => { hidden.add(e.id); el.classList.add('hidden'); } }, icon('close'))); box.append(el);
    return { e, g, beam, core, rings, badge, el, dist, arrow };
  }
  function drop(m) { scene.remove(m.g); m.badge.material.map?.dispose(); m.badge.material.dispose(); disposeTree(m.g); m.el.remove(); }
  function refresh() {
    const list = sources(), ids = new Set(list.map((e) => e.id)); for (const [id, m] of live) if (!ids.has(id)) { drop(m); live.delete(id); hidden.delete(id); }
    for (const e of list) { const m = live.get(e.id); if (m && (m.e.x !== e.x || m.e.z !== e.z)) { drop(m); live.delete(e.id); } if (!live.has(e.id)) live.set(e.id, make(e)); }
  }
  return {
    refresh, get list() { return [...live.values()].map((m) => m.e); }, shown: (id) => live.get(id),
    update(dt, off) {
      t += dt; if ((next -= dt) <= 0) { next = 0.5; refresh(); }
      const W = innerWidth, H = innerHeight, small = W < 700, left = 14, right = 14, y0 = small ? 150 : 130, y1 = H - (small ? 230 : 150), quiet = off || panelOpen() || !!player.pose; let n = 0;
      for (const m of live.values()) {
        const { e } = m, d = Math.hypot(player.pos.x - e.x, player.pos.z - e.z), near = Math.min(1, Math.max(0, (d - 9) / 14)); m.g.visible = !off; if (off) { m.el.classList.add('hidden'); continue; }
        // close to the place the beam and the badge step aside, the rings stay
        const wide = 1 + Math.min(2.2, d / 130); m.beam.material.opacity = (0.42 + Math.sin(t * 2.4) * 0.1) * near; m.core.material.opacity = 0.42 * near; m.beam.scale.set(wide, 1, wide); m.core.scale.set(wide, 1, wide); m.beam.visible = m.core.visible = near > 0.01;
        m.badge.visible = near > 0.01; m.badge.material.opacity = near; m.badge.position.y = 11 + Math.min(16, d / 14) + Math.sin(t * 2) * 0.5; m.badge.scale.setScalar(4.4 * (1 + d / 85));
        m.rings.forEach((r, i) => { const k = (t * 0.45 + i / 3) % 1, s = 1.2 + k * 4.6; r.scale.set(s, 1, s); r.material.opacity = (1 - k) * (0.35 + 0.55 * near); });
        const show = !quiet && d > 16 && !hidden.has(e.id); m.el.classList.toggle('hidden', !show); if (!show) { m.w = 0; continue; } if (m.wasOut !== m.el.classList.contains('out')) { m.wasOut = !m.wasOut; m.w = 0; }
        v.set(e.x, m.g.position.y + 6, e.z).project(camera); const back = v.z > 1; let sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H; if (back) { sx = W - sx; sy = H - sy; } let ang = Math.atan2(sy - H / 2, sx - W / 2);
        const hw = (m.w ||= m.el.offsetWidth || 0) / 2, x0 = left + hw + 18, x1 = W - right - hw - (small ? 76 : 92); const out = back || sx < x0 || sx > x1 || sy < y0 || sy > y1; if (back) sy = Math.max(sy, H * 0.55); sx = Math.max(x0, Math.min(x1, sx)); sy = Math.max(y0, Math.min(y1, sy)) - (out ? 0 : 4) + (out ? n * 58 : 0); sy = Math.min(y1, sy); if (out) n++;
        m.el.classList.toggle('out', out); m.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`; m.arrow.style.transform = out ? `rotate(${ang}rad) translateX(${hw + 4}px)` : ''; const txt = `${Math.round(d)} ${L(tx('m', 'מ׳'))} · ${L(tx('now', 'עכשיו'))}`; if (m.dist.textContent !== txt) m.dist.textContent = txt;
      }
    },
  };
}
// a pulsing pin for the small map: at its place, or on the rim in the right direction
export function miniPins(g, list, p, yaw, k, R, drawIcon) {
  const pu = (performance.now() / 900) % 1; for (const e of list) { const dx = (e.x - p.x) * k, dz = (e.z - p.z) * k, c = Math.cos(yaw), s = Math.sin(yaw); let x = dx * c - dz * s, y = dx * s + dz * c; const d = Math.hypot(x, y), m = R - 22; if (d > m) { x *= m / d; y *= m / d; } x += R; y += R;
    g.globalAlpha = 1 - pu; g.strokeStyle = e.color; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 16 + pu * 18, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = e.color; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.stroke(); drawIcon(g, e.icon, x, y, 21, '#fff', 2.6); }
}
