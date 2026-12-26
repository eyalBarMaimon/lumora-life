// Coral Bay Resort: floors, room types and opening times.
const tx = (en, he) => ({ en, he });
export const TIERS = {
  classic: { floor: 4, rooms: [401, 402, 403, 404], price: 60, color: 0xf3d9c0, bed: 0xff9f7a, icon: 'bed', name: tx('Classic room', 'חדר קלאסי'), text: tx('A cosy bed, bathroom and room service.', 'מיטה נעימה, חדר רחצה ושירות חדרים.') },
  sea: { floor: 5, rooms: [501, 502, 503, 504], price: 110, color: 0xc4e6f5, bed: 0x3fa9f5, icon: 'wave', name: tx('Sea-view room', 'חדר עם נוף לים'), text: tx('Bigger, with wide sea windows and a dining corner.', 'גדול יותר, עם חלונות רחבים לים ופינת אוכל.') },
  royal: { floor: 6, rooms: [601, 602, 603, 604], price: 220, color: 0xe6cdf5, bed: 0xb35fd6, icon: 'crown', name: tx('Royal suite', 'סוויטה מלכותית'), text: tx('Canopy bed, private jacuzzi and a grand piano.', 'מיטת אפיריון, ג׳קוזי פרטי ופסנתר כנף.') },
};
export const HFLOORS = [
  { f: 0, view: 'lobby', name: tx('Lobby', 'לובי'), sub: tx('Reception and exit to the street', 'קבלה ויציאה לרחוב') },
  { f: 1, view: 'dining', name: tx('Restaurant and show', 'מסעדה ומופע'), sub: tx('Breakfast 07:00–11:00 · show 20:00–22:00', 'ארוחת בוקר 07:00–11:00 · מופע 20:00–22:00') },
  { f: 2, view: 'gym', name: tx('Gym and spa', 'חדר כושר וספא'), sub: tx('Machines, yoga, massage and sauna', 'מכשירים, יוגה, עיסוי וסאונה') },
  { f: 3, view: 'pool', name: tx('Pools', 'בריכות'), sub: tx('Swimming pool, jacuzzi and pool bar', 'בריכת שחייה, ג׳קוזי ובר') },
  { f: 4, view: 'rooms', tier: 'classic', name: tx('Rooms 401–404', 'חדרים 401–404'), sub: TIERS.classic.name },
  { f: 5, view: 'rooms', tier: 'sea', name: tx('Rooms 501–504', 'חדרים 501–504'), sub: TIERS.sea.name },
  { f: 6, view: 'rooms', tier: 'royal', name: tx('Suites 601–604', 'סוויטות 601–604'), sub: TIERS.royal.name },
];
export const DAY_PASS = 25, BREAKFAST = 18;
export const breakfastOpen = (c) => c.hour >= 7 && c.hour < 11;
export const showOn = (c) => c.hour >= 20 && c.hour < 22;
export const showTonight = (c) => ['concert', 'magic', 'dance', 'circus', 'magic', 'concert', 'dance'][c.weekday];
