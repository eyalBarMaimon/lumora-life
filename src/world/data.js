// Static world data: layout, districts, places, catalogs. All player-facing text is bilingual {en, he}.
export const ROAD_LINES = [-200, -120, -40, 40, 120, 200];
export const ROAD_W = 12;
export const BLOCKS = [-160, -80, 0, 80, 160];
export const BLOCK_HALF = 34;
export const WORLD = { minX: -260, maxX: 260, minZ: -330, maxZ: 300, beachZ: 200, seaZ: 236 };

export const DISTRICTS = {
  downtown: { name: { en: 'Downtown', he: 'מרכז העיר' }, color: '#c9d3e6', ground: 0xb9c2cf, style: 'downtown' },
  plaza: { name: { en: 'Central Plaza', he: 'הכיכר המרכזית' }, color: '#f2dfb5', ground: 0xe8d6ae, style: 'plaza' },
  urban: { name: { en: 'Urban Quarter', he: 'השכונה העירונית' }, color: '#e4b9a2', ground: 0xa9a29a, style: 'urban' },
  luxury: { name: { en: 'Golden Hills', he: 'שכונת היוקרה' }, color: '#e9d48a', ground: 0x8fd39a, style: 'luxury' },
  beach: { name: { en: 'Sunset Shore', he: 'שכונת החוף' }, color: '#ffe3a3', ground: 0xf2dda4, style: 'beach' },
  family: { name: { en: 'Maple Gardens', he: 'השכונה המשפחתית' }, color: '#b8e6a8', ground: 0x86cf78, style: 'family' },
  fun: { name: { en: 'Fun Park District', he: 'אזור הבילויים' }, color: '#e7b6ff', ground: 0x9fc9a0, style: 'fun' },
  nature: { name: { en: 'Whisper Woods', he: 'אזור הטבע' }, color: '#8fcf8a', ground: 0x5fae5a, style: 'nature' },
};

// rows = z (north -> south), cols = x (west -> east)
export const DISTRICT_GRID = [
  ['urban', 'urban', 'downtown', 'luxury', 'luxury'],
  ['urban', 'urban', 'downtown', 'downtown', 'luxury'],
  ['family', 'downtown', 'plaza', 'downtown', 'fun'],
  ['family', 'family', 'downtown', 'fun', 'fun'],
  ['beach', 'beach', 'beach', 'beach', 'beach'],
];
export function districtAt(x, z) {
  if (z < -200) return 'nature';
  if (z > 200) return 'beach';
  const c = Math.max(0, Math.min(4, Math.round((x + 160) / 80)));
  const r = Math.max(0, Math.min(4, Math.round((z + 160) / 80)));
  if (x < -200 || x > 200) return r >= 2 ? (x < 0 ? 'family' : 'fun') : (x < 0 ? 'urban' : 'luxury');
  return DISTRICT_GRID[r][c];
}

// Selectable starting neighborhoods -> starting home place id
export const NEIGHBORHOODS = [
  { id: 'luxury', home: 'home_villa', icon: '🏰', desc: { en: 'Villas, pools, luxury cars and boutiques.', he: 'וילות, בריכות, מכוניות יוקרה ובוטיקים.' } },
  { id: 'urban', home: 'home_apt', icon: '🏙️', desc: { en: 'Apartments, shops and busy streets.', he: 'בניינים, דירות, חנויות ורחובות עמוסים.' } },
  { id: 'beach', home: 'home_beach', icon: '🏖️', desc: { en: 'Houses by the sea, hotels, promenade and gelato.', he: 'בתים ליד הים, מלונות, טיילת וגלידריות.' } },
  { id: 'family', home: 'home_family', icon: '🏡', desc: { en: 'Houses, gardens, schools and parks.', he: 'בתים, גינות, בתי ספר ופארקים.' } },
];

// face = side of the building with the door (n/s/e/w). pos = building center [x,z], size = [w(x), d(z), h]
export const PLACES = [
  // ---- Downtown & plaza
  { id: 'plaza', type: 'landmark', cat: 'landmark', icon: '⛲', pos: [0, 0], district: 'plaza', hours: null,
    name: { en: 'Central Plaza', he: 'הכיכר המרכזית' }, desc: { en: 'The heart of Lumora: fountain, stage, cafés and the city board.', he: 'הלב של לומורה: מזרקה, במה, בתי קפה ולוח ההודעות העירוני.' } },
  { id: 'cityhall', type: 'cityhall', cat: 'public', icon: '🏛️', pos: [0, -62], size: [40, 24, 18], face: 's', color: 0xf3ead8, district: 'downtown', hours: [8, 18],
    name: { en: 'City Hall', he: 'בניין העירייה' }, desc: { en: "The Mayor's office, city tasks, city projects and the suggestion box.", he: 'משרד ראש העיר, משימות עירוניות, פרויקטים עירוניים ותיבת הצעות.' } },
  { id: 'library', type: 'library', cat: 'public', icon: '📚', pos: [-60, 0], size: [24, 30, 12], face: 'e', color: 0xd9a77a, district: 'downtown', hours: [8, 21],
    name: { en: 'City Library', he: 'הספרייה העירונית' }, desc: { en: 'Books, computers, reading corners and workshops.', he: 'ספרים, מחשבים, פינות קריאה וסדנאות.' } },
  { id: 'bank', type: 'bank', cat: 'services', icon: '🏦', pos: [60, -14], size: [20, 18, 14], face: 'w', color: 0xdfe6ee, district: 'downtown', hours: [8, 17],
    name: { en: 'Lumora Bank', he: 'בנק לומורה' }, desc: { en: 'Deposits, savings, transfers and transit-card top-ups.', he: 'הפקדות, חסכונות, העברות וטעינת כרטיס תחבורה.' } },
  { id: 'cafe', type: 'food', menu: 'cafe', job: 'barista', cat: 'food', icon: '☕', pos: [60, 16], size: [18, 16, 8], face: 'w', color: 0xf7c7a8, district: 'downtown', hours: [7, 22],
    name: { en: 'Bean There Café', he: 'קפה "בין דר"' }, desc: { en: 'Coffee, pastries and the best barista job in town.', he: 'קפה, מאפים ועבודת הבריסטה הכי טובה בעיר.' } },
  { id: 'hospital', type: 'hospital', job: 'nurse', cat: 'public', icon: '🏥', pos: [0, -142], size: [34, 24, 20], face: 's', color: 0xffffff, district: 'downtown', hours: [0, 24],
    name: { en: 'Lumora Hospital', he: 'בית החולים לומורה' }, desc: { en: 'Open 24/7. Feel better, or work as a care assistant.', he: 'פתוח 24/7. מקבלים טיפול או עובדים כעוזרי טיפול.' } },
  { id: 'market', type: 'grocery', job: 'cashier', cat: 'shop', icon: '🛒', pos: [62, -80], size: [20, 30, 9], face: 'w', color: 0xbfe3c0, district: 'downtown', hours: [7, 23],
    name: { en: 'FreshMart', he: 'פרשמרט' }, desc: { en: 'Cheap groceries, snacks and pet food.', he: 'מצרכים זולים, חטיפים ואוכל לחיות.' } },
  { id: 'mall', type: 'clothing', catalog: 'mall', cat: 'shop', icon: '🛍️', pos: [0, 64], size: [44, 24, 16], face: 'n', color: 0xe8e0ff, district: 'downtown', hours: [9, 22],
    name: { en: 'Lumora Mall', he: 'קניון לומורה' }, desc: { en: 'Fashion, shoes, bags and accessories under one roof.', he: 'אופנה, נעליים, תיקים ואביזרים תחת קורת גג אחת.' } },
  // ---- Urban
  { id: 'burger', type: 'food', menu: 'burger', job: 'cook', cat: 'food', icon: '🍔', pos: [-60, -90], size: [20, 16, 8], face: 'e', color: 0xff9f7a, district: 'urban', hours: [10, 24],
    name: { en: 'Stack Burger', he: 'סטאק בורגר' }, desc: { en: 'Juicy burgers and fries in the Urban Quarter.', he: 'המבורגרים עסיסיים וצ׳יפס בשכונה העירונית.' } },
  { id: 'street', type: 'clothing', catalog: 'street', cat: 'shop', icon: '🧢', pos: [-80, -138], size: [22, 18, 10], face: 's', color: 0x9ad0ff, district: 'urban', hours: [9, 21],
    name: { en: 'Street Style', he: 'סטריט סטייל' }, desc: { en: 'Hoodies, caps and sneakers.', he: 'קפוצ׳ונים, כובעים וסניקרס.' } },
  { id: 'home_apt', type: 'home', cat: 'home', icon: '🏢', pos: [-140, -160], size: [20, 20, 26], face: 'e', color: 0xe9a98f, district: 'urban', hours: null, home: true,
    name: { en: 'City Apartment', he: 'דירה עירונית' }, desc: { en: 'A cozy apartment above the busy streets.', he: 'דירה נעימה מעל הרחובות העמוסים.' } },
  // ---- Luxury
  { id: 'boutique', type: 'clothing', catalog: 'boutique', cat: 'shop', icon: '💎', pos: [80, -140], size: [20, 16, 10], face: 's', color: 0xfff1c9, district: 'luxury', hours: [10, 20],
    name: { en: 'Maison Lumi', he: 'מזון לומי' }, desc: { en: 'Luxury boutique: rare outfits and jewelry.', he: 'בוטיק יוקרה: בגדים נדירים ותכשיטים.' } },
  { id: 'home_villa', type: 'home', cat: 'home', icon: '🏰', pos: [160, -142], size: [22, 18, 9], face: 's', color: 0xfaf3e6, district: 'luxury', hours: null, home: true,
    name: { en: 'Hilltop Villa', he: 'וילה על הגבעה' }, desc: { en: 'A villa with a private pool.', he: 'וילה עם בריכה פרטית.' } },
  { id: 'dealer', type: 'dealer', cat: 'services', icon: '🚗', pos: [140, -80], size: [20, 26, 9], face: 'w', color: 0xd0d8e8, district: 'luxury', hours: [9, 20],
    name: { en: 'Velocity Motors', he: 'וולוסיטי מוטורס' }, desc: { en: 'Bikes, scooters and cars. Pick your color!', he: 'אופניים, קטנועים ומכוניות. בוחרים צבע!' } },
  // ---- Family
  { id: 'petshop', type: 'pets', cat: 'shop', icon: '🐾', pos: [-140, -16], size: [18, 14, 8], face: 'e', color: 0xffd29e, district: 'family', hours: [9, 20],
    name: { en: 'Paws & Whiskers', he: 'כפות ושפמים' }, desc: { en: 'Adopt a pet and buy food and toys.', he: 'מאמצים חיית מחמד וקונים אוכל וצעצועים.' } },
  { id: 'school', type: 'school', cat: 'public', icon: '🏫', pos: [-145, 17], size: [26, 22, 11], face: 'e', color: 0xffe08a, district: 'family', hours: [8, 16],
    name: { en: 'Maple School', he: 'בית ספר מייפל' }, desc: { en: 'Join a lesson, answer questions and earn study points.', he: 'משתתפים בשיעור, עונים על שאלות וצוברים נקודות לימוד.' } },
  { id: 'home_family', type: 'home', cat: 'home', icon: '🏡', pos: [-140, 80], size: [18, 16, 8], face: 'e', color: 0xfff0d6, district: 'family', hours: null, home: true,
    name: { en: 'Garden House', he: 'בית עם גינה' }, desc: { en: 'A warm family home with a garden.', he: 'בית משפחתי חמים עם גינה.' } },
  { id: 'park', type: 'landmark', cat: 'landmark', icon: '🌳', pos: [-80, 80], district: 'family', hours: null,
    name: { en: 'Sunny Park', he: 'פארק השמש' }, desc: { en: 'Playground, trees and benches.', he: 'גן משחקים, עצים וספסלים.' } },
  // ---- Fun
  { id: 'cinema', type: 'cinema', cat: 'fun', icon: '🎬', pos: [140, 0], size: [24, 26, 14], face: 'w', color: 0x8a5cf6, district: 'fun', hours: [12, 24],
    name: { en: 'Starlight Cinema', he: 'קולנוע סטארלייט' }, desc: { en: 'Watch original Lumora short films.', he: 'צופים בסרטים קצרים מקוריים של לומורה.' } },
  { id: 'bowling', type: 'bowling', cat: 'fun', icon: '🎳', pos: [80, 62], size: [30, 20, 10], face: 'n', color: 0x5ad1e6, district: 'fun', hours: [11, 24],
    name: { en: 'Strike Zone', he: 'סטרייק זון' }, desc: { en: 'Bowling lanes and arcade machines.', he: 'מסלולי באולינג ומכונות משחק.' } },
  { id: 'pizza', type: 'food', menu: 'pizza', job: 'pizzaiolo', cat: 'food', icon: '🍕', pos: [140, 80], size: [18, 16, 8], face: 'w', color: 0xffc36b, district: 'fun', hours: [11, 24],
    name: { en: 'Pizza Piazza', he: 'פיצה פיאצה' }, desc: { en: 'Stone-oven pizza next to the Ferris wheel.', he: 'פיצה מתנור אבן ליד הגלגל הענק.' } },
  // ---- Beach
  { id: 'home_beach', type: 'home', cat: 'home', icon: '🏖️', pos: [-160, 142], size: [18, 16, 8], face: 'n', color: 0xbfe9ff, district: 'beach', hours: null, home: true,
    name: { en: 'Beach House', he: 'בית חוף' }, desc: { en: 'Wake up to the sound of waves.', he: 'מתעוררים לקול הגלים.' } },
  { id: 'gelato', type: 'food', menu: 'gelato', job: 'scooper', cat: 'food', icon: '🍦', pos: [-80, 140], size: [14, 12, 7], face: 'n', color: 0xffb3d1, district: 'beach', hours: [10, 23],
    name: { en: 'Gelato Wave', he: 'ג׳לטו גל' }, desc: { en: 'Ice cream on the promenade.', he: 'גלידה על הטיילת.' } },
  { id: 'hotel', type: 'hotel', job: 'receptionist', cat: 'services', icon: '🏨', pos: [0, 145], size: [36, 20, 24], face: 'n', color: 0xfff7e0, district: 'beach', hours: [0, 24],
    name: { en: 'Seabreeze Hotel', he: 'מלון סיבריז' }, desc: { en: 'Seaside hotel. Rest in the lobby or work the front desk.', he: 'מלון על הים. נחים בלובי או עובדים בקבלה.' } },
  { id: 'surf', type: 'clothing', catalog: 'surf', cat: 'shop', icon: '🏄', pos: [80, 140], size: [16, 12, 7], face: 'n', color: 0x7fe0d0, district: 'beach', hours: [9, 20],
    name: { en: 'Surf Shack', he: 'סרף שאק' }, desc: { en: 'Beachwear, sunglasses and sun hats.', he: 'בגדי חוף, משקפי שמש וכובעי שמש.' } },
  // ---- Nature
  { id: 'lake', type: 'landmark', cat: 'nature', icon: '🦆', pos: [0, -272], district: 'nature', hours: null,
    name: { en: 'Mirror Lake', he: 'אגם המראה' }, desc: { en: 'A calm lake in Whisper Woods. Ducks live here.', he: 'אגם שקט ביער הלחישות. גרים כאן ברווזים.' } },
  { id: 'secret_fox', type: 'secret', cat: 'nature', icon: '🦊', pos: [-205, -300], district: 'nature', hours: null, secret: true,
    name: { en: 'Glowing Fox Den', he: 'מאורת השועל הזוהר' }, desc: { en: 'A hidden den deep in the woods. Something glows here at night...', he: 'מאורה נסתרת בעומק היער. משהו זוהר כאן בלילה...' } },
];
export const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export function doorOf(p) {
  if (!p.size) return { x: p.pos[0], z: p.pos[1] };
  const [x, z] = p.pos; const [w, d] = p.size;
  const o = 1.2;
  switch (p.face) {
    case 'n': return { x, z: z - d / 2 - o, rot: Math.PI };
    case 's': return { x, z: z + d / 2 + o, rot: 0 };
    case 'e': return { x: x + w / 2 + o, z, rot: Math.PI / 2 };
    default: return { x: x - w / 2 - o, z, rot: -Math.PI / 2 };
  }
}

export const CATEGORY_NAMES = {
  all: { en: 'All', he: 'הכול' }, food: { en: 'Food', he: 'אוכל' }, shop: { en: 'Shops', he: 'חנויות' }, public: { en: 'Public', he: 'ציבורי' },
  services: { en: 'Services', he: 'שירותים' }, fun: { en: 'Fun', he: 'בילוי' }, landmark: { en: 'Landmarks', he: 'אתרים' },
  nature: { en: 'Nature', he: 'טבע' }, home: { en: 'Home', he: 'בית' }, transit: { en: 'Bus stops', he: 'תחנות' },
};

// ---- Public transport
export const BUS_STOPS = [
  { id: 'st_plaza', pos: [20, 32], name: { en: 'Central Plaza', he: 'הכיכר המרכזית' } },
  { id: 'st_urban', pos: [-100, -112], name: { en: 'Urban Quarter', he: 'השכונה העירונית' } },
  { id: 'st_nature', pos: [20, -192], name: { en: 'Whisper Woods', he: 'יער הלחישות' } },
  { id: 'st_luxury', pos: [140, -112], name: { en: 'Golden Hills', he: 'שכונת היוקרה' } },
  { id: 'st_fun', pos: [112, 20], name: { en: 'Fun Park', he: 'פארק הבילויים' } },
  { id: 'st_family', pos: [-112, 60], name: { en: 'Maple Gardens', he: 'השכונה המשפחתית' } },
  { id: 'st_beach', pos: [-30, 128], name: { en: 'Sunset Shore', he: 'שכונת החוף' } },
];
export const BUS_LINES = [
  { id: '1', color: '#ff5c8a', stops: ['st_plaza', 'st_urban', 'st_nature', 'st_luxury', 'st_fun'], every: 12, offset: 0 },
  { id: '2', color: '#3fb6ff', stops: ['st_plaza', 'st_family', 'st_beach', 'st_fun'], every: 10, offset: 4 },
];
export const BUS_FARE = 2;

// ---- Catalogs
export const FOOD_MENUS = {
  cafe: [
    { id: 'espresso', icon: '☕', price: 3, hunger: 5, energy: 20, name: { en: 'Espresso', he: 'אספרסו' } },
    { id: 'latte', icon: '🥛', price: 4, hunger: 8, energy: 15, name: { en: 'Latte', he: 'לאטה' } },
    { id: 'croissant', icon: '🥐', price: 3, hunger: 20, energy: 5, name: { en: 'Croissant', he: 'קרואסון' } },
    { id: 'muffin', icon: '🧁', price: 3, hunger: 18, fun: 5, name: { en: 'Muffin', he: 'מאפין' } },
    { id: 'tea', icon: '🍵', price: 2, hunger: 4, energy: 10, name: { en: 'Green tea', he: 'תה ירוק' } },
  ],
  burger: [
    { id: 'burger', icon: '🍔', price: 7, hunger: 45, name: { en: 'Classic burger', he: 'המבורגר קלאסי' } },
    { id: 'fries', icon: '🍟', price: 3, hunger: 20, fun: 3, name: { en: 'Fries', he: 'צ׳יפס' } },
    { id: 'soda', icon: '🥤', price: 2, hunger: 5, energy: 8, name: { en: 'Soda', he: 'משקה מוגז' } },
    { id: 'veggie', icon: '🥗', price: 6, hunger: 35, energy: 5, name: { en: 'Veggie bowl', he: 'קערת ירקות' } },
  ],
  pizza: [
    { id: 'margherita', icon: '🍕', price: 6, hunger: 40, name: { en: 'Margherita slice', he: 'משולש מרגריטה' } },
    { id: 'pepperoni', icon: '🍕', price: 7, hunger: 45, fun: 3, name: { en: 'Pepperoni slice', he: 'משולש פפרוני' } },
    { id: 'lemonade', icon: '🍋', price: 2, hunger: 5, energy: 8, name: { en: 'Lemonade', he: 'לימונדה' } },
  ],
  gelato: [
    { id: 'vanilla', icon: '🍦', price: 3, hunger: 12, fun: 10, name: { en: 'Vanilla cone', he: 'גביע וניל' } },
    { id: 'choco', icon: '🍨', price: 4, hunger: 15, fun: 12, name: { en: 'Chocolate cup', he: 'כוס שוקולד' } },
    { id: 'sorbet', icon: '🍧', price: 3, hunger: 10, fun: 10, energy: 5, name: { en: 'Mango sorbet', he: 'סורבה מנגו' } },
  ],
  fair: [
    { id: 'popcorn', icon: '🍿', price: 2, hunger: 12, fun: 8, name: { en: 'Popcorn', he: 'פופקורן' } },
    { id: 'cotton', icon: '🍭', price: 2, hunger: 8, fun: 12, name: { en: 'Cotton candy', he: 'צמר גפן מתוק' } },
    { id: 'waffle', icon: '🧇', price: 3, hunger: 20, fun: 8, name: { en: 'Waffle', he: 'וופל' } },
    { id: 'fairpizza', icon: '🍕', price: 4, hunger: 35, name: { en: 'Fair pizza', he: 'פיצה של היריד' } },
    { id: 'fairice', icon: '🍦', price: 2, hunger: 10, fun: 10, name: { en: 'Ice cream', he: 'גלידה' } },
  ],
};

export const GROCERIES = [
  { id: 'apple', icon: '🍎', price: 1, hunger: 10, name: { en: 'Apple', he: 'תפוח' } },
  { id: 'sandwich', icon: '🥪', price: 3, hunger: 30, name: { en: 'Sandwich', he: 'כריך' } },
  { id: 'water', icon: '💧', price: 1, energy: 5, hunger: 2, name: { en: 'Water', he: 'מים' } },
  { id: 'chips', icon: '🥔', price: 2, hunger: 12, fun: 4, name: { en: 'Chips', he: 'חטיף' } },
  { id: 'energybar', icon: '🍫', price: 2, hunger: 10, energy: 15, name: { en: 'Energy bar', he: 'חטיף אנרגיה' } },
  { id: 'petfood', icon: '🦴', price: 2, pet: true, name: { en: 'Pet food', he: 'אוכל לחיות' } },
];

// Clothing items. slot: top|bottom|shoes|hat|glasses|bag|necklace ; style decides the mesh.
export const CLOTHES = [
  // starter (free, owned by everyone)
  { id: 'top_tee_white', slot: 'top', style: 'tee', color: 0xffffff, price: 0, starter: true, name: { en: 'White tee', he: 'חולצה לבנה' } },
  { id: 'top_tee_coral', slot: 'top', style: 'tee', color: 0xff7f6e, price: 0, starter: true, name: { en: 'Coral tee', he: 'חולצת אלמוג' } },
  { id: 'top_tee_sky', slot: 'top', style: 'tee', color: 0x6ec6ff, price: 0, starter: true, name: { en: 'Sky tee', he: 'חולצת שמיים' } },
  { id: 'bot_jeans', slot: 'bottom', style: 'pants', color: 0x3b5b9a, price: 0, starter: true, name: { en: 'Jeans', he: 'ג׳ינס' } },
  { id: 'bot_shorts_khaki', slot: 'bottom', style: 'shorts', color: 0xc8b07a, price: 0, starter: true, name: { en: 'Khaki shorts', he: 'מכנסיים קצרים חאקי' } },
  { id: 'bot_skirt_pink', slot: 'bottom', style: 'skirt', color: 0xff9ec7, price: 0, starter: true, name: { en: 'Pink skirt', he: 'חצאית ורודה' } },
  { id: 'shoes_white', slot: 'shoes', style: 'sneaker', color: 0xf5f5f5, price: 0, starter: true, name: { en: 'White sneakers', he: 'סניקרס לבנות' } },
  { id: 'shoes_black', slot: 'shoes', style: 'sneaker', color: 0x2a2a2a, price: 0, starter: true, name: { en: 'Black sneakers', he: 'סניקרס שחורות' } },
  // mall
  { id: 'top_hoodie_lilac', slot: 'top', style: 'hoodie', color: 0xb69cff, price: 25, shop: 'mall', name: { en: 'Lilac hoodie', he: 'קפוצ׳ון לילך' } },
  { id: 'top_jacket_denim', slot: 'top', style: 'jacket', color: 0x5577aa, price: 35, shop: 'mall', name: { en: 'Denim jacket', he: 'ג׳קט ג׳ינס' } },
  { id: 'top_dress_sun', slot: 'top', style: 'dress', color: 0xffd34e, price: 30, shop: 'mall', name: { en: 'Sunflower dress', he: 'שמלת חמנייה' } },
  { id: 'bot_pants_black', slot: 'bottom', style: 'pants', color: 0x222222, price: 18, shop: 'mall', name: { en: 'Black pants', he: 'מכנסיים שחורים' } },
  { id: 'shoes_red', slot: 'shoes', style: 'sneaker', color: 0xe8384f, price: 20, shop: 'mall', name: { en: 'Red sneakers', he: 'סניקרס אדומות' } },
  { id: 'bag_backpack', slot: 'bag', style: 'backpack', color: 0xff8a3d, price: 22, shop: 'mall', name: { en: 'Orange backpack', he: 'תיק גב כתום' } },
  { id: 'glasses_round', slot: 'glasses', style: 'round', color: 0x333333, price: 12, shop: 'mall', name: { en: 'Round glasses', he: 'משקפיים עגולים' } },
  // street
  { id: 'top_hoodie_black', slot: 'top', style: 'hoodie', color: 0x2b2b33, price: 22, shop: 'street', name: { en: 'Black hoodie', he: 'קפוצ׳ון שחור' } },
  { id: 'top_tee_neon', slot: 'top', style: 'tee', color: 0x9dff3a, price: 10, shop: 'street', name: { en: 'Neon tee', he: 'חולצת ניאון' } },
  { id: 'hat_cap_red', slot: 'hat', style: 'cap', color: 0xe63946, price: 8, shop: 'street', name: { en: 'Red cap', he: 'כובע מצחייה אדום' } },
  { id: 'hat_beanie', slot: 'hat', style: 'beanie', color: 0x4c6ef5, price: 8, shop: 'street', name: { en: 'Blue beanie', he: 'כובע גרב כחול' } },
  { id: 'shoes_high', slot: 'shoes', style: 'sneaker', color: 0x7b2ff7, price: 28, shop: 'street', name: { en: 'Purple high-tops', he: 'סניקרס גבוהות סגולות' } },
  // boutique (luxury, rare)
  { id: 'top_dress_gold', slot: 'top', style: 'dress', color: 0xe6c35c, price: 180, shop: 'boutique', rare: true, name: { en: 'Golden gala dress', he: 'שמלת ערב זהובה' } },
  { id: 'top_jacket_white', slot: 'top', style: 'jacket', color: 0xf8f4ec, price: 140, shop: 'boutique', name: { en: 'Ivory blazer', he: 'בלייזר שמנת' } },
  { id: 'neck_pearl', slot: 'necklace', style: 'necklace', color: 0xfffaf0, price: 120, shop: 'boutique', name: { en: 'Pearl necklace', he: 'שרשרת פנינים' } },
  { id: 'neck_gold', slot: 'necklace', style: 'necklace', color: 0xffd700, price: 160, shop: 'boutique', rare: true, name: { en: 'Gold chain', he: 'שרשרת זהב' } },
  { id: 'glasses_sun_gold', slot: 'glasses', style: 'sun', color: 0xc9a227, price: 90, shop: 'boutique', name: { en: 'Gold sunglasses', he: 'משקפי שמש זהב' } },
  { id: 'bag_lux', slot: 'bag', style: 'handbag', color: 0xf2e6d9, price: 150, shop: 'boutique', name: { en: 'Beige luxury bag', he: 'תיק יוקרה בז׳' } },
  // surf
  { id: 'top_tee_tropic', slot: 'top', style: 'tee', color: 0x2ec4b6, price: 12, shop: 'surf', name: { en: 'Tropic tee', he: 'חולצה טרופית' } },
  { id: 'bot_shorts_wave', slot: 'bottom', style: 'shorts', color: 0x1d7cf2, price: 10, shop: 'surf', name: { en: 'Wave shorts', he: 'מכנסי גלים' } },
  { id: 'hat_sun', slot: 'hat', style: 'sunhat', color: 0xf4e1a6, price: 14, shop: 'surf', name: { en: 'Straw sun hat', he: 'כובע קש' } },
  { id: 'glasses_sun', slot: 'glasses', style: 'sun', color: 0x111111, price: 10, shop: 'surf', name: { en: 'Sunglasses', he: 'משקפי שמש' } },
  { id: 'shoes_flip', slot: 'shoes', style: 'sneaker', color: 0xffc845, price: 6, shop: 'surf', name: { en: 'Yellow flip-flops', he: 'כפכפים צהובים' } },
  // reward-only
  { id: 'hat_crown', slot: 'hat', style: 'crown', color: 0xffd700, price: 0, reward: true, rare: true, name: { en: 'Fair crown', he: 'כתר היריד' } },
  { id: 'top_tee_city', slot: 'top', style: 'tee', color: 0x7c5cff, price: 0, reward: true, name: { en: 'Lumora tee', he: 'חולצת לומורה' } },
];
export const clothById = Object.fromEntries(CLOTHES.map((c) => [c.id, c]));
export const SLOTS = ['top', 'bottom', 'shoes', 'hat', 'glasses', 'bag', 'necklace'];

export const VEHICLES = [
  { id: 'bike', icon: '🚲', price: 250, speed: 1.7, kind: 'bike', name: { en: 'City bicycle', he: 'אופני עיר' } },
  { id: 'kick', icon: '🛴', price: 150, speed: 1.5, kind: 'kick', name: { en: 'Kick scooter', he: 'קורקינט' } },
  { id: 'scooter', icon: '🛵', price: 800, speed: 2.2, kind: 'moped', name: { en: 'Scooter', he: 'קטנוע' } },
  { id: 'mini', icon: '🚗', price: 3000, speed: 2.8, kind: 'car', name: { en: 'Mini car', he: 'מכונית קטנה' } },
  { id: 'sport', icon: '🏎️', price: 12000, speed: 3.6, kind: 'sport', name: { en: 'Sports car', he: 'מכונית ספורט' } },
];
export const VEHICLE_COLORS = [0xff4d6d, 0x3a86ff, 0xffbe0b, 0x2ec4b6, 0xffffff, 0x222222, 0x9b5de5];

export const PETS = [
  { id: 'dog', icon: '🐶', price: 120, name: { en: 'Puppy', he: 'גור כלבים' } },
  { id: 'cat', icon: '🐱', price: 100, name: { en: 'Kitten', he: 'חתלתול' } },
  { id: 'rabbit', icon: '🐰', price: 80, name: { en: 'Bunny', he: 'ארנבון' } },
  { id: 'fox', icon: '🦊', price: 0, secret: true, name: { en: 'Glowing fox', he: 'שועל זוהר' } },
];
export const PET_ITEMS = [
  { id: 'petfood', icon: '🦴', price: 2, name: { en: 'Pet food', he: 'אוכל לחיות' } },
  { id: 'pettoy', icon: '🎾', price: 6, name: { en: 'Squeaky ball', he: 'כדור מצפצף' } },
];
export const PET_TRICKS = [
  { id: 'sit', at: 20, name: { en: 'Sit', he: 'שב' } },
  { id: 'spin', at: 45, name: { en: 'Spin', he: 'סיבוב' } },
  { id: 'jump', at: 70, name: { en: 'Jump', he: 'קפיצה' } },
];

// Jobs: items are the orders a customer can ask for in the shift mini-game
export const JOBS = {
  barista: { place: 'cafe', pay: 18, hours: [7, 22], name: { en: 'Barista', he: 'בריסטה' }, items: ['☕', '🥛', '🍵', '🥐', '🧁', '🍪'] },
  cook: { place: 'burger', pay: 20, hours: [10, 24], name: { en: 'Line cook', he: 'טבח' }, items: ['🍔', '🍟', '🥤', '🥗', '🌭', '🧅'] },
  pizzaiolo: { place: 'pizza', pay: 20, hours: [11, 24], name: { en: 'Pizza chef', he: 'שף פיצה' }, items: ['🍕', '🧀', '🍅', '🫒', '🍄', '🍋'] },
  scooper: { place: 'gelato', pay: 16, hours: [10, 23], name: { en: 'Gelato scooper', he: 'מוכר גלידה' }, items: ['🍦', '🍨', '🍧', '🍓', '🍫', '🥭'] },
  cashier: { place: 'market', pay: 17, hours: [7, 23], name: { en: 'Cashier', he: 'קופאי' }, items: ['🍎', '🥖', '🥛', '🧃', '🧻', '🥚'] },
  nurse: { place: 'hospital', pay: 26, hours: [0, 24], name: { en: 'Care assistant', he: 'עוזר טיפול' }, items: ['🩹', '💊', '🌡️', '🧴', '🩺', '🥤'] },
  receptionist: { place: 'hotel', pay: 22, hours: [0, 24], name: { en: 'Receptionist', he: 'פקיד קבלה' }, items: ['🔑', '🧳', '🗺️', '☂️', '🛎️', '🧺'] },
};
export const JOB_RANKS = [
  { at: 0, mult: 1, name: { en: 'Trainee', he: 'מתלמד' } },
  { at: 3, mult: 1.3, name: { en: 'Team member', he: 'עובד צוות' } },
  { at: 8, mult: 1.7, name: { en: 'Senior', he: 'בכיר' } },
  { at: 15, mult: 2.3, name: { en: 'Shift manager', he: 'מנהל משמרת' } },
  { at: 25, mult: 3, name: { en: 'Store manager', he: 'מנהל סניף' } },
];

export const BOOKS = [
  { id: 'b1', icon: '📕', name: { en: 'History of Lumora', he: 'ההיסטוריה של לומורה' }, text: { en: 'Lumora was founded by sailors who followed a glowing fox through the woods to a calm lake. They built the first houses on the shore.', he: 'לומורה נוסדה על ידי ימאים שעקבו אחרי שועל זוהר דרך היער עד לאגם שקט. הם בנו את הבתים הראשונים על החוף.' } },
  { id: 'b2', icon: '📗', name: { en: 'Plants of Whisper Woods', he: 'צמחי יער הלחישות' }, text: { en: 'The woods north of the city hide rare plants. Old legends say a fox den lies in the far north-west corner, glowing after dark.', he: 'היער שמצפון לעיר מסתיר צמחים נדירים. אגדות ישנות מספרות על מאורת שועל בפינה הצפון-מערבית, שזוהרת אחרי החשכה.' }, hint: 'secret_fox' },
  { id: 'b3', icon: '📘', name: { en: 'Smart Money', he: 'כסף חכם' }, text: { en: 'Money in a savings account grows a little every day. Spend on what you need, save for what you dream of.', he: 'כסף בחיסכון גדל קצת בכל יום. מוציאים על מה שצריך, וחוסכים בשביל מה שחולמים עליו.' } },
  { id: 'b4', icon: '📙', name: { en: 'Pet Care 101', he: 'טיפול בחיות 101' }, text: { en: 'Feed your pet, play with it every day and it will learn new tricks as your friendship grows.', he: 'מאכילים, משחקים כל יום, והחיה לומדת טריקים חדשים ככל שהחברות גדלה.' } },
];

export const LESSONS = [
  { q: { en: 'How many minutes is one Lumora day?', he: 'כמה דקות אמיתיות נמשכת יממה בלומורה?' }, a: ['24', '60', '12'], ok: 0 },
  { q: { en: 'Which planet is closest to the Sun?', he: 'איזה כוכב לכת הכי קרוב לשמש?' }, a: [{ en: 'Mercury', he: 'כוכב חמה' }, { en: 'Mars', he: 'מאדים' }, { en: 'Venus', he: 'נוגה' }], ok: 0 },
  { q: { en: '7 × 8 = ?', he: '7 × 8 = ?' }, a: ['54', '56', '64'], ok: 1 },
  { q: { en: 'What do bees make?', he: 'מה דבורים מייצרות?' }, a: [{ en: 'Milk', he: 'חלב' }, { en: 'Honey', he: 'דבש' }, { en: 'Silk', he: 'משי' }], ok: 1 },
  { q: { en: 'Water freezes at…', he: 'מים קופאים ב…' }, a: ['0°C', '10°C', '100°C'], ok: 0 },
  { q: { en: 'How many continents are there?', he: 'כמה יבשות יש?' }, a: ['5', '7', '9'], ok: 1 },
  { q: { en: 'Which is a mammal?', he: 'מי מהם יונק?' }, a: [{ en: 'Dolphin', he: 'דולפין' }, { en: 'Shark', he: 'כריש' }, { en: 'Trout', he: 'פורל' }], ok: 0 },
  { q: { en: '15 + 27 = ?', he: '15 + 27 = ?' }, a: ['42', '32', '43'], ok: 0 },
  { q: { en: 'What gas do plants take in?', he: 'איזה גז צמחים קולטים?' }, a: [{ en: 'Oxygen', he: 'חמצן' }, { en: 'Carbon dioxide', he: 'פחמן דו-חמצני' }, { en: 'Helium', he: 'הליום' }], ok: 1 },
];

export const MOVIES = [
  { id: 'm1', icon: '🚀', name: { en: 'Star Hopper', he: 'קופץ הכוכבים' }, scenes: ['🚀', '🌙', '🪐', '👽', '🌟'] },
  { id: 'm2', icon: '🐙', name: { en: 'Deep Blue Friends', he: 'חברים במעמקים' }, scenes: ['🌊', '🐠', '🐙', '🐢', '🏝️'] },
  { id: 'm3', icon: '🦊', name: { en: 'The Glowing Fox', he: 'השועל הזוהר' }, scenes: ['🌲', '🦊', '✨', '🏞️', '🏡'] },
];

// City projects funded through City Hall. Once funded they appear in the world.
export const PROJECTS = [
  { id: 'ferris', goal: 600, icon: '🎡', name: { en: 'Ferris Wheel', he: 'גלגל ענק' }, desc: { en: 'A giant Ferris wheel in the Fun Park District.', he: 'גלגל ענק באזור הבילויים.' } },
  { id: 'pier', goal: 400, icon: '🌉', name: { en: 'Sunset Pier', he: 'מזח השקיעה' }, desc: { en: 'A wooden pier stretching into the sea.', he: 'מזח עץ שנמשך אל תוך הים.' } },
  { id: 'gardens', goal: 250, icon: '🌷', name: { en: 'Plaza Flower Gardens', he: 'גינות פרחים בכיכר' }, desc: { en: 'Colorful flower beds around the plaza.', he: 'ערוגות פרחים צבעוניות סביב הכיכר.' } },
];

export const FAIR_THEMES = [
  { en: 'Candy Carnival', he: 'קרנבל הממתקים' }, { en: 'Under the Sea', he: 'מתחת לים' },
  { en: 'Space Night', he: 'לילה בחלל' }, { en: 'Flower Festival', he: 'פסטיבל הפרחים' },
];
export const FAIR_PRIZES = [
  { icon: '🧸', name: { en: 'Teddy bear', he: 'דובי' } }, { icon: '🎈', name: { en: 'Balloon', he: 'בלון' } },
  { icon: '🪀', name: { en: 'Yo-yo', he: 'יו-יו' } }, { icon: '👑', name: { en: 'Fair crown', he: 'כתר היריד' }, cloth: 'hat_crown' },
];

export const NPC_NAMES = ['Noa', 'Liam', 'Maya', 'Omer', 'Tamar', 'Yuval', 'Lia', 'Ido', 'Shira', 'Ari', 'Dana', 'Eli', 'Mia', 'Ben', 'Roni', 'Gal'];
export const NPC_LINES = [
  { en: 'Have you seen the city board at the plaza? There is always news there!', he: 'ראית את לוח ההודעות בכיכר? תמיד יש שם חדשות!' },
  { en: 'Every Saturday there is a huge fair in the plaza. Don’t miss it!', he: 'בכל שבת יש יריד ענק בכיכר. אל תפספסו!' },
  { en: 'The café is hiring baristas. Easy money!', he: 'בית הקפה מחפש בריסטות. כסף קל!' },
  { en: 'They say something glows in the woods at night…', he: 'אומרים שמשהו זוהר ביער בלילה…' },
  { en: 'Take the bus! Open CityGo on your phone at any stop.', he: 'סעו באוטובוס! פותחים את CityGo בטלפון בכל תחנה.' },
  { en: 'The Mayor wants ideas for the city. Drop one in the box at City Hall.', he: 'ראש העיר מחפש רעיונות לעיר. אפשר להשאיר הצעה בתיבה בעירייה.' },
  { en: 'I adopted a puppy at Paws & Whiskers. Best day ever!', he: 'אימצתי גור בכפות ושפמים. היום הכי טוב!' },
  { en: 'The library has a book about the history of Lumora.', he: 'בספרייה יש ספר על ההיסטוריה של לומורה.' },
  { en: 'I’m saving for a sports car from Velocity Motors.', he: 'אני חוסך למכונית ספורט מוולוסיטי מוטורס.' },
  { en: 'Concert at the plaza every Friday evening!', he: 'הופעה בכיכר בכל יום שישי בערב!' },
];
