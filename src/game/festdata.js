// What happens in Star Plaza and when: the evening shows, the Thursday lantern market and the big Saturday festival.
import { st } from '../core/state.js';
const tx = (en, he) => ({ en, he });

export const SHOWS = {
  magic: { icon: 'wand', name: tx('Magic show', 'מופע קסמים'), act: tx('Play the cup trick with the magician', 'לשחק עם הקוסם במשחק הכוסות'), color: '#7c5cff' },
  dance: { icon: 'music', name: tx('Open-air dance party', 'מסיבת ריקודים בכיכר'), act: tx('Dance along with the group', 'לרקוד עם הלהקה'), color: '#ff5c8a' },
  concert: { icon: 'mic', name: tx('Big concert in the plaza', 'ההופעה הגדולה בכיכר'), act: tx('Keep the beat with the band', 'לתופף בקצב עם הלהקה'), color: '#ff4d6d' },
  circus: { icon: 'tent', name: tx('Festival circus', 'קרקס הפסטיבל'), act: tx('Juggle with the clown', 'ללהטט עם הליצן'), color: '#ff9f1c' },
};
export const THEMES = [
  { id: 'candy', name: tx('Candy Carnival', 'קרנבל הממתקים'), cols: [0xff5c9a, 0x7fe3d0, 0xffd34e, 0xc79bff] },
  { id: 'sea', name: tx('Under the Sea', 'מתחת לים'), cols: [0x2f9be0, 0x3fd0c0, 0xffb84d, 0x7f8cff] },
  { id: 'space', name: tx('Space Night', 'לילה בחלל'), cols: [0x6a48ea, 0xff7ad9, 0xffd34e, 0x4fc3ff] },
  { id: 'flower', name: tx('Flower Festival', 'פסטיבל הפרחים'), cols: [0xff7aa2, 0x6fc46a, 0xffd34e, 0xb98cff] },
];
export const LANTERN = { id: 'lantern', name: tx('Lantern Market', 'שוק הפנסים'), cols: [0xe5383b, 0xffb703, 0xff7b54, 0xffd97d] };
export const saturdayTheme = (day) => THEMES[Math.floor((day - 1) / 7) % THEMES.length];

export function festNow(c) {
  const w = c.weekday, h = c.hour, show = w === 2 && h >= 19 && h < 21 ? 'magic' : w === 3 && h >= 19 && h < 21 ? 'dance' : ((w === 5 && h >= 19 && h < 22) || ((w === 0 || w === 1) && h >= 19 && h < 21) || (w === 4 && h >= 20 && h < 23)) ? 'concert' : w === 6 && ((h >= 12 && h < 14) || (h >= 17 && h < 21)) ? 'circus' : null;
  const market = w === 6 && h >= 10 && h < 23 ? 'fair' : w === 4 && h >= 18 && h < 23 ? 'lantern' : null;
  return { market, show, theme: market === 'fair' ? saturdayTheme(c.day) : market === 'lantern' ? LANTERN : null, fireworks: w === 6 && h === 21 };
}
// where each stall stands (degrees around the fountain); the stage, the city board and the paths stay free
export const STALLS = [
  { id: 'sweets', kind: 'food', a: 104, icon: 'candy', name: tx('Sweets', 'ממתקים'), menu: ['cotton', 'candy_apple', 'churros'], act: tx('Buy sweets', 'לקנות ממתקים') },
  { id: 'darts', kind: 'game', a: 120, icon: 'balloon', name: tx('Balloon darts', 'חצים ובלונים'), price: 3, act: tx('Pop balloons (3 ₪)', 'לפוצץ בלונים (3 ₪)') },
  { id: 'popcorn', kind: 'food', a: 136, icon: 'popcorn', name: tx('Popcorn and pretzels', 'פופקורן ובייגלה'), menu: ['popcorn', 'pretzel', 'fairice'], act: tx('Buy snacks', 'לקנות נשנושים') },
  { id: 'ducks', kind: 'game', a: 152, icon: 'duck', name: tx('Lucky ducks', 'ברווזי המזל'), price: 3, act: tx('Fish for ducks (3 ₪)', 'לדוג ברווזים (3 ₪)') },
  { id: 'rings', kind: 'game', a: 196, icon: 'target', name: tx('Ring toss', 'זריקת טבעות'), price: 3, act: tx('Throw rings (3 ₪)', 'לזרוק טבעות (3 ₪)') },
  { id: 'gifts', kind: 'gifts', a: 212, icon: 'gift', name: tx('Gifts and prizes', 'מתנות ופרסים'), act: tx('Gifts and ticket prizes', 'מתנות ופרסים בכרטיסים') },
  { id: 'free', kind: 'free', a: 284, icon: 'heart', name: tx('A gift from the city', 'מתנה מהעירייה'), act: tx('Take your free gift', 'לקחת מתנה חינם') },
  { id: 'hammer', kind: 'game', a: 300, icon: 'bolt', name: tx('Strength hammer', 'פטיש הכוח'), price: 3, act: tx('Swing the hammer (3 ₪)', 'להכות בפטיש (3 ₪)') },
  { id: 'grill', kind: 'food', a: 316, icon: 'pizza', name: tx('Hot food', 'אוכל חם'), menu: ['fairpizza', 'waffle'], act: tx('Buy hot food', 'לקנות אוכל חם') },
  { id: 'wheel', kind: 'game', a: 332, icon: 'star', name: tx('Wheel of fortune', 'גלגל המזל'), price: 4, act: tx('Spin the wheel (4 ₪)', 'לסובב את הגלגל (4 ₪)') },
  { id: 'photo', kind: 'photo', a: 348, icon: 'camera', name: tx('Photo corner', 'פינת צילום'), act: tx('Take a festival selfie', 'לצלם סלפי בפסטיבל') },
];
export const tickets = () => { const f = st().fair; f.tickets = f.tickets || 0; return f.tickets; };
export const stallSpot = (s, r = 16.4) => { const a = (s.a * Math.PI) / 180; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; };
