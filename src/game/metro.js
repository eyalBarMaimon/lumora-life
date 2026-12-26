// The Lumora metro: stations and the live line map. Riding is free. The tunnels and the trains are in world/regions/metro.js.
import { L } from '../core/i18n.js';
import { h, icon, openPanel } from '../ui/dom.js';
const tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he });

// z = where the station is along the tunnel; the last stretch runs under the sea
export const STATIONS = [
  { id: 'beach', name: tx('Sunset Beach', 'חוף השקיעה'), near: tx('Beach, sea, hotel', 'חוף, ים, מלון'), icon: 'island', color: '#ff9f45', c2: '#2fc4d8' },
  { id: 'plaza', name: tx('Central Square', 'הכיכר המרכזית'), near: tx('Square, city hall, mall', 'כיכר, עירייה, קניון'), icon: 'star', color: '#7c5cff', c2: '#ff8fd8' },
  { id: 'family', name: tx('Garden District', 'רובע הגנים'), near: tx('Park, playground, homes', 'פארק, מגרש משחקים, בתים'), icon: 'balloon', color: '#ff70a8', c2: '#ffd34e' },
  { id: 'urban', name: tx('Downtown', 'מרכז העיר'), near: tx('Restaurants, shops, offices', 'מסעדות, חנויות, משרדים'), icon: 'city', color: '#3a86ff', c2: '#8be0ff' },
  { id: 'nature', name: tx('Green Hills', 'הגבעות הירוקות'), near: tx('Lake, cable car, magic gates', 'אגם, רכבל, שערי הקסם'), icon: 'tree', color: '#22a06b', c2: '#c9f07a' },
  { id: 'luxury', name: tx('Diamond Hill', 'גבעת היהלום'), near: tx('Car dealer, villas', 'סוכנות רכב, וילות'), icon: 'gem', color: '#d99a1c', c2: '#fff0b8' },
  { id: 'fun', name: tx('Fun District', 'רובע הכיף'), near: tx('Cinema, festival, arcade', 'קולנוע, פסטיבל, ארקייד'), icon: 'ticket', color: '#e0459b', c2: '#ffd34e' },
  { id: 'air', name: tx('Airport', 'שדה התעופה'), near: tx('Flights to four worlds', 'טיסות לארבעה עולמות'), icon: 'plane', color: '#2b7fff', c2: '#dff0ff' },
  { id: 'metropolis', name: tx('Lumora Metropolis', 'מטרופולין לומורה'), near: tx('Skyscrapers, under the sea', 'גורדי שחקים, מתחת לים'), icon: 'sparkle', color: '#5b3df5', c2: '#ff4fd8' },
].map((s, i) => ({ ...s, i, z: i < 8 ? -400 + i * 90 : 400 }));
export const stationOf = (id) => STATIONS.find((s) => s.id === id) || STATIONS[1];

// the line with every train moving on it right now. live() -> [{z, dir}]
export function openLineMap(here, live) {
  const z0 = STATIONS[0].z, z1 = STATIONS.at(-1).z, pc = (z) => 4 + ((z - z0) / (z1 - z0)) * 92;
  const dots = live().map((t) => h('i', { class: `mt-train d${t.dir}` }, icon('train'))), line = h('div', { class: 'mt-line' }, h('u', {}), dots);
  for (const s of STATIONS) line.append(h('div', { class: `mt-stop ${s.id === here ? 'here' : ''}`, style: { top: pc(s.z) + '%', '--c': s.color } }, h('span', { class: 'mt-dot' }, icon(s.icon)), h('div', {}, h('b', {}, L(s.name)), h('small', {}, L(s.near))), s.id === here ? h('em', {}, T('You are here', 'אתם כאן')) : null));
  openPanel({ title: T('Metro line map', 'מפת קו הרכבת'), icon: 'train', cls: 'mt-panel', body: h('div', {}, h('p', { class: 'hint' }, T('The little trains show where every train is right now.', 'הרכבות הקטנות מראות איפה נמצאת כל רכבת ברגע זה.')), line) });
  const tick = () => { if (!line.isConnected) return; live().forEach((t, i) => { dots[i].style.top = pc(Math.max(z0, Math.min(z1, t.z))) + '%'; dots[i].className = `mt-train d${t.dir}`; }); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
