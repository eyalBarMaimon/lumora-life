// Floating place badges: a coloured icon disc over a purple name plate, hovering above every place, so the
// city reads at a glance. The icon says what the place is for: a shopping cart where there is a catalogue to buy
// from, a gamepad for games, a question mark where there are messages / tasks, and so on.
import * as THREE from 'three';
import { drawIcon } from '../ui/icons.js';
import { L } from '../core/i18n.js';

// category -> [icon, disc colour]
export function badgeKind(p) {
  if (p.badge) return p.badge;
  if (p.catalog || p.type === 'grocery' || p.type === 'pets' || p.type === 'clothing') return ['cart', '#ff4fa3'];
  if (p.type === 'food') return ['food', '#ff8a2b'];
  if (p.type === 'bowling') return ['gamepad', '#3f7bff'];
  if (p.type === 'cinema') return ['film', '#ff3d6e'];
  if (p.type === 'cityhall') return ['help', '#ffb020'];
  if (p.type === 'library' || p.type === 'school') return ['book', '#18b5a8'];
  if (p.type === 'community') return ['palette', '#ff5c8a'];
  if (p.type === 'hospital') return ['plus', '#ff4d4d'];
  if (p.type === 'bank') return ['coin', '#f2a900'];
  if (p.type === 'dealer') return ['car', '#3fb6ff'];
  if (p.type === 'hotel') return ['bed', '#a35cff'];
  if (p.type === 'home') return ['home', '#ff6fb1'];
  if (p.id === 'pool' || p.id === 'beach') return ['swim', '#22a8ff'];
  if (p.id === 'park') return ['leaf', '#2fbf5b'];
  if (p.id === 'lake') return ['wave', '#22a8ff'];
  return ['star', '#ffb020'];
}

const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function badgeTexture(text, ic, color) {
  const W = 512, H = 400;
  const [c, g] = cnv(W, H);
  g.font = 'bold 66px Rubik, Arial';
  const tw = Math.min(g.measureText(text).width, W - 90);
  const bw = tw + 80, bx = (W - bw) / 2, by = 196, bh = 118;
  // plate shadow, plate, white rim
  g.fillStyle = 'rgba(40,10,90,.35)'; g.beginPath(); g.roundRect(bx + 4, by + 10, bw, bh, 34); g.fill();
  const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#8b5cf6'); gr.addColorStop(1, '#5b21b6');
  g.fillStyle = gr; g.beginPath(); g.roundRect(bx, by, bw, bh, 34); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.roundRect(bx + 4.5, by + 4.5, bw - 9, bh - 9, 30); g.stroke();
  // little pointer under the plate
  g.fillStyle = '#5b21b6'; g.beginPath(); g.moveTo(W / 2 - 22, by + bh - 4); g.lineTo(W / 2 + 22, by + bh - 4); g.lineTo(W / 2, by + bh + 36); g.closePath(); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(W / 2 - 22, by + bh + 1); g.lineTo(W / 2, by + bh + 34); g.lineTo(W / 2 + 22, by + bh + 1); g.stroke();
  // name
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.direction = /[\u0590-\u05FF]/.test(text) ? 'rtl' : 'ltr';
  g.shadowColor = 'rgba(30,0,70,.45)'; g.shadowOffsetY = 4;
  g.fillText(text, W / 2, by + bh / 2 + 4, W - 90);
  g.shadowColor = 'transparent';
  // icon disc on top
  const cx = W / 2, cy = 104, r = 86;
  g.fillStyle = 'rgba(40,10,90,.3)'; g.beginPath(); g.arc(cx + 3, cy + 8, r, 0, 7); g.fill();
  const dg = g.createRadialGradient(cx - 26, cy - 30, 10, cx, cy, r);
  dg.addColorStop(0, shadeHex(color, 1.35)); dg.addColorStop(1, color);
  g.fillStyle = dg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 11; g.beginPath(); g.arc(cx, cy, r - 5, 0, 7); g.stroke();
  // glossy highlight
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(cx - 18, cy - 40, 46, 20, -0.4, 0, 7); g.fill();
  drawIcon(g, ic, cx, cy + 2, 104, '#ffffff', 2.6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function shadeHex(hex, f) { const c = new THREE.Color(hex); c.r = Math.min(1, c.r * f); c.g = Math.min(1, c.g * f); c.b = Math.min(1, c.b * f); return '#' + c.getHexString(); }

// a round icon marker (no name), e.g. the "?" over characters and boards that have a message for you
export function iconMarker(ic = 'help', color = '#ffb020', size = 0.9) {
  const [c, g] = cnv(256, 256);
  g.fillStyle = 'rgba(40,10,90,.3)'; g.beginPath(); g.arc(131, 136, 108, 0, 7); g.fill();
  const dg = g.createRadialGradient(100, 96, 10, 128, 128, 112); dg.addColorStop(0, shadeHex(color, 1.35)); dg.addColorStop(1, color);
  g.fillStyle = dg; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 101, 0, 7); g.stroke();
  drawIcon(g, ic, 128, 130, 140, '#ffffff', 2.8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5;
  return s;
}

// one badge per place; items: [{ place, x, z, y }]
export function createBadges(scene, items) {
  const root = new THREE.Group(); root.name = 'badges'; scene.add(root);
  const list = items.map((it, i) => {
    const [ic, color] = badgeKind(it.place);
    const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false });
    const s = new THREE.Sprite(mat);
    s.center.set(0.5, 0); s.renderOrder = 5;
    const sc = it.scale || 11;
    s.scale.set(sc, sc * 400 / 512, 1);
    s.position.set(it.x, it.y, it.z);
    root.add(s);
    return { ...it, s, ic, color, ph: i * 1.7, base: it.y };
  });
  function refresh() {
    for (const b of list) { b.s.material.map?.dispose(); b.s.material.map = badgeTexture(L(b.place.name), b.ic, b.color); b.s.material.needsUpdate = true; }
  }
  function update(t, cam) {
    for (const b of list) {
      const d = Math.hypot(cam.x - b.x, cam.z - b.z);
      b.s.visible = d < 260 && d > 4 && !b.off;
      if (!b.s.visible) continue;
      b.s.position.y = b.base + Math.sin(t * 1.6 + b.ph) * 0.35;
      // grow a little with distance so far badges stay readable, shrink when close so they do not crowd the view
      const k = THREE.MathUtils.clamp(d / 60, 0.55, 1.5), sc = (b.scale || 11) * k;
      b.s.scale.set(sc, sc * 400 / 512, 1);
      b.s.material.opacity = THREE.MathUtils.clamp((d - 4) / 8, 0, 1);
    }
  }
  refresh();
  return { root, list, refresh, update, setSeason: (n) => { for (const b of list) b.off = b.place.season != null && b.place.season !== n; }, setVisible: (v) => (root.visible = v) };
}
