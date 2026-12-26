import { makeClothes, makeFood, makeDuty, lineKey, LINE_FOOD, LINE_GROCERY, LINE_DUTY } from './storelines.js';
import { bazaarGoods } from './bazaardata.js';
import { mixGoods } from './mixes.js';
// Static world data: layout, districts, places, catalogs. All player-facing text is bilingual {en, he}.
export const ROAD_LINES = [-200, -120, -40, 40, 120, 200];
export const ROAD_W = 12;
export const BLOCKS = [-160, -80, 0, 80, 160];
export const BLOCK_HALF = 34;
export const WORLD = { minX: -290, maxX: 668, minZ: -452, maxZ: 300, beachZ: 200, seaZ: 236 };

export const DISTRICTS = {
  downtown: { name: { en: 'Downtown', he: 'מרכז העיר' }, color: '#c9d3e6', ground: 0xdccbf0, style: 'downtown' },
  plaza: { name: { en: 'Star Plaza', he: 'כיכר הכוכב' }, color: '#f2dfb5', ground: 0xe8d6ae, style: 'plaza' },
  urban: { name: { en: 'Urban Quarter', he: 'השכונה העירונית' }, color: '#e4b9a2', ground: 0xeccadc, style: 'urban' },
  luxury: { name: { en: 'Golden Hills', he: 'שכונת היוקרה' }, color: '#e9d48a', ground: 0x7fdc7a, style: 'luxury' },
  beach: { name: { en: 'Sunset Shore', he: 'שכונת החוף' }, color: '#ffe3a3', ground: 0xf2dda4, style: 'beach' },
  family: { name: { en: 'Maple Gardens', he: 'השכונה המשפחתית' }, color: '#b8e6a8', ground: 0x7bd86a, style: 'family' },
  fun: { name: { en: 'Fun Park District', he: 'אזור הבילויים' }, color: '#e7b6ff', ground: 0x8ad97e, style: 'fun' },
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
  { id: 'plaza', type: 'landmark', cat: 'landmark', icon: '⛲', pos: [0, 0], entry: [0, 11], district: 'plaza', hours: null,
    name: { en: 'Star Plaza', he: 'כיכר הכוכב' }, desc: { en: 'The heart of Lumora: fountain, stage, cafés and the city board.', he: 'הלב של לומורה: מזרקה, במה, בתי קפה ולוח ההודעות העירוני.' } },
  { id: 'cityhall', type: 'cityhall', cat: 'public', icon: '🏛️', pos: [0, -62], size: [40, 24, 18], face: 's', color: 0xf3ead8, district: 'downtown', hours: [8, 22],
    name: { en: 'City Hall', he: 'עיריית לומורה' }, desc: { en: "The Mayor's office, city tasks, city projects and the suggestion box.", he: 'משרד ראש העיר, משימות עירוניות, פרויקטים עירוניים ותיבת הצעות.' } },
  { id: 'library', type: 'library', cat: 'public', icon: '📚', pos: [-60, 0], size: [24, 30, 12], face: 'e', color: 0xd9a77a, district: 'downtown', hours: [8, 22],
    name: { en: 'Story Nest Library', he: 'ספריית קן הסיפורים' }, desc: { en: 'Books, computers, reading corners and workshops.', he: 'ספרים, מחשבים, פינות קריאה וסדנאות.' } },
  { id: 'community', type: 'community', cat: 'public', icon: '🎨', pos: [-99, 0], size: [22, 30, 11], face: 'w', color: 0xffc9dd, district: 'downtown', hours: [8, 22],
    name: { en: 'Lumora Community Center', he: 'מתנ״ס לומורה' }, desc: { en: 'Classes with real instructors: dance, yoga, karate, painting, cooking and piano.', he: 'חוגים עם מדריכים אמיתיים: ריקוד, יוגה, קראטה, ציור, בישול ופסנתר.' } },
  { id: 'bank', type: 'bank', cat: 'services', icon: '🏦', pos: [60, -14], size: [20, 18, 14], face: 'w', color: 0xdfe6ee, district: 'downtown', hours: [8, 22],
    name: { en: 'Golden Coin Bank', he: 'בנק מטבע הזהב' }, desc: { en: 'Deposits, savings, transfers and transit-card top-ups.', he: 'הפקדות, חסכונות, העברות וטעינת כרטיס תחבורה.' } },
  { id: 'cafe', type: 'food', menu: 'cafe', job: 'barista', cat: 'food', icon: '☕', pos: [60, 16], size: [18, 16, 8], face: 'w', color: 0xf7c7a8, district: 'downtown', hours: [7, 22],
    name: { en: 'Cloud Nine Café', he: 'קפה "ענן תשע"' }, desc: { en: 'Coffee, pastries and the best barista job in town.', he: 'קפה, מאפים ועבודת הבריסטה הכי טובה בעיר.' } },
  { id: 'hospital', type: 'hospital', job: 'nurse', cat: 'public', icon: '🏥', pos: [0, -142], size: [34, 24, 20], face: 's', color: 0xffffff, district: 'downtown', hours: [0, 24],
    name: { en: 'Sunrise Hospital', he: 'בית החולים זריחה' }, desc: { en: 'Open 24/7. Feel better, or work as a care assistant.', he: 'פתוח 24/7. מקבלים טיפול או עובדים כעוזרי טיפול.' } },
  { id: 'market', type: 'grocery', job: 'cashier', cat: 'shop', icon: '🛒', pos: [62, -80], size: [20, 30, 9], face: 'w', color: 0xbfe3c0, district: 'downtown', hours: [8, 22],
    name: { en: 'Fresh Basket Market', he: 'סופר הסל הטרי' }, desc: { en: 'Cheap groceries, snacks and pet food.', he: 'מצרכים זולים, חטיפים ואוכל לחיות.' } },
  { id: 'mall', type: 'clothing', catalog: 'mall', cat: 'shop', icon: '🛍️', pos: [0, 64], size: [44, 24, 16], face: 'n', color: 0xe8e0ff, district: 'downtown', hours: [8, 22],
    name: { en: 'Lumora Mall', he: 'קניון לומורה' }, desc: { en: 'Fashion, shoes, bags and accessories under one roof.', he: 'אופנה, נעליים, תיקים ואביזרים תחת קורת גג אחת.' } },
  // ---- Urban
  { id: 'burger', type: 'food', menu: 'burger', job: 'cook', cat: 'food', icon: '🍔', pos: [-60, -90], size: [20, 16, 8], face: 'e', color: 0xff9f7a, district: 'urban', hours: [10, 24],
    name: { en: 'Big Bite Burger', he: 'ביג בייט בורגר' }, desc: { en: 'Juicy burgers and fries in the Urban Quarter.', he: 'המבורגרים עסיסיים וצ׳יפס בשכונה העירונית.' } },
  { id: 'street', type: 'clothing', catalog: 'street', cat: 'shop', icon: '🧢', pos: [-80, -138], size: [22, 18, 10], face: 's', color: 0x9ad0ff, district: 'urban', hours: [8, 22],
    name: { en: 'Urban Drip', he: 'אורבן דריפ' }, desc: { en: 'Hoodies, caps and sneakers.', he: 'קפוצ׳ונים, כובעים וסניקרס.' } },
  { id: 'home_apt', type: 'home', cat: 'home', icon: '🏢', pos: [-140, -160], size: [20, 20, 26], face: 'e', color: 0xe9a98f, district: 'urban', hours: null, home: true,
    name: { en: 'Sky Loft', he: 'לופט בשמיים' }, desc: { en: 'A cozy apartment above the busy streets.', he: 'דירה נעימה מעל הרחובות העמוסים.' } },
  // ---- Luxury
  { id: 'boutique', type: 'clothing', catalog: 'boutique', cat: 'shop', icon: '💎', pos: [80, -140], size: [20, 16, 10], face: 's', color: 0xfff1c9, district: 'luxury', hours: [8, 22],
    name: { en: 'Lumi Couture', he: 'לומי קוטור' }, desc: { en: 'Luxury boutique: rare outfits and jewelry.', he: 'בוטיק יוקרה: בגדים נדירים ותכשיטים.' } },
  { id: 'home_villa', type: 'home', cat: 'home', icon: '🏰', pos: [160, -142], size: [22, 18, 9], face: 's', color: 0xfaf3e6, district: 'luxury', hours: null, home: true,
    name: { en: 'Golden Hills Villa', he: 'וילת גבעות הזהב' }, desc: { en: 'A villa with a private pool.', he: 'וילה עם בריכה פרטית.' } },
  { id: 'dealer', type: 'dealer', cat: 'services', icon: '🚗', pos: [140, -80], size: [20, 26, 9], face: 'w', color: 0xd0d8e8, district: 'luxury', hours: [8, 22],
    name: { en: 'Turbo Motors', he: 'טורבו מוטורס' }, desc: { en: 'Bikes, scooters and cars. Pick your color!', he: 'אופניים, קטנועים ומכוניות. בוחרים צבע!' } },
  // ---- Family
  { id: 'petshop', type: 'pets', cat: 'shop', icon: '🐾', pos: [-140, -16], size: [18, 14, 8], face: 'e', color: 0xffd29e, district: 'family', hours: [8, 22],
    name: { en: 'Paw Palace', he: 'ארמון הכפות' }, desc: { en: 'Adopt a pet and buy food and toys.', he: 'מאמצים חיית מחמד וקונים אוכל וצעצועים.' } },
  { id: 'school', type: 'school', cat: 'public', icon: '🏫', pos: [-145, 17], size: [26, 22, 11], face: 'e', color: 0xffe08a, district: 'family', hours: [8, 16],
    name: { en: 'Bright Minds Academy', he: 'אקדמיית ניצוצות' }, desc: { en: 'Join a lesson, answer questions and earn study points.', he: 'משתתפים בשיעור, עונים על שאלות וצוברים נקודות לימוד.' } },
  { id: 'home_family', type: 'home', cat: 'home', icon: '🏡', pos: [-140, 80], size: [18, 16, 8], face: 'e', color: 0xfff0d6, district: 'family', hours: null, home: true,
    name: { en: 'Garden Cottage', he: 'קוטג׳ הגינה' }, desc: { en: 'A warm family home with a garden.', he: 'בית משפחתי חמים עם גינה.' } },
  { id: 'park', type: 'landmark', cat: 'landmark', icon: '🌳', pos: [-80, 80], district: 'family', hours: null,
    name: { en: 'Rainbow Park', he: 'פארק הקשת' }, desc: { en: 'Playground, trees and benches.', he: 'גן משחקים, עצים וספסלים.' } },
  // ---- Fun
  { id: 'cinema', type: 'cinema', cat: 'fun', icon: '🎬', pos: [140, 0], size: [24, 26, 14], face: 'w', color: 0x8a5cf6, district: 'fun', hours: [12, 24],
    name: { en: 'Galaxy Cinema', he: 'קולנוע גלקסי' }, desc: { en: 'Watch original Lumora short films.', he: 'צופים בסרטים קצרים מקוריים של לומורה.' } },
  { id: 'bowling', type: 'bowling', cat: 'fun', icon: '🎳', pos: [80, 62], size: [30, 20, 10], face: 'n', color: 0x5ad1e6, district: 'fun', hours: [11, 24],
    name: { en: 'Neon Strike', he: 'ניאון סטרייק' }, desc: { en: 'Bowling lanes and arcade machines.', he: 'מסלולי באולינג ומכונות משחק.' } },
  { id: 'pizza', type: 'food', menu: 'pizza', job: 'pizzaiolo', cat: 'food', icon: '🍕', pos: [140, 80], size: [18, 16, 8], face: 'w', color: 0xffc36b, district: 'fun', hours: [11, 24],
    name: { en: 'Pizza Piazza', he: 'פיצה פיאצה' }, desc: { en: 'Stone-oven pizza next to the Ferris wheel.', he: 'פיצה מתנור אבן ליד הגלגל הענק.' } },
  // ---- Beach
  { id: 'home_beach', type: 'home', cat: 'home', icon: '🏖️', pos: [-160, 142], size: [18, 16, 8], face: 'n', color: 0xbfe9ff, district: 'beach', hours: null, home: true,
    name: { en: 'Seashell House', he: 'בית הצדף' }, desc: { en: 'Wake up to the sound of waves.', he: 'מתעוררים לקול הגלים.' } },
  { id: 'gelato', type: 'food', menu: 'gelato', job: 'scooper', cat: 'food', icon: '🍦', pos: [-80, 140], size: [14, 12, 7], face: 'n', color: 0xffb3d1, district: 'beach', hours: [10, 23],
    name: { en: 'Sprinkle Gelato', he: 'גלידת ספרינקלס' }, desc: { en: 'Ice cream on the promenade.', he: 'גלידה על הטיילת.' } },
  { id: 'hotel', type: 'hotel', job: 'receptionist', cat: 'services', icon: '🏨', pos: [0, 145], size: [36, 20, 24], face: 'n', color: 0xfff7e0, district: 'beach', hours: [0, 24],
    name: { en: 'Coral Bay Resort', he: 'מלון מפרץ האלמוגים' }, desc: { en: 'Seaside hotel. Rest in the lobby or work the front desk.', he: 'מלון על הים. נחים בלובי או עובדים בקבלה.' } },
  { id: 'airport', type: 'airport', travel: 'airport', cat: 'transit', icon: '🛫', badge: ['plane', '#2b7fff'], pos: [234, 160], size: [18, 34, 13], face: 'w', color: 0xe6f1ff, district: 'beach', hours: [0, 24],
    name: { en: 'Lumora Airport', he: 'שדה התעופה לומורה' }, desc: { en: 'Fly to four other worlds: Garden Island, Lumora Metropolis, Volcania and Orienta.', he: 'טסים לארבעה עולמות: אי גן העדן, מטרופולין לומורה, וולקניה ואוריינטה.' } },
  { id: 'surf', type: 'clothing', catalog: 'surf', cat: 'shop', icon: '🏄', pos: [80, 140], size: [16, 12, 7], face: 'n', color: 0x7fe0d0, district: 'beach', hours: [8, 22],
    name: { en: 'Wave Riders', he: 'גולשי הגלים' }, desc: { en: 'Beachwear, sunglasses and sun hats.', he: 'בגדי חוף, משקפי שמש וכובעי שמש.' } },
  { id: 'pool', type: 'landmark', cat: 'fun', icon: '🏊', pos: [80, 99], entry: [80, 109], district: 'fun', hours: null,
    name: { en: 'Splash Lagoon', he: 'לגונת ספלאש' }, desc: { en: 'Public pool with a diving board, loungers and a shallow end.', he: 'בריכה ציבורית עם מקפצה, מיטות שיזוף וחלק רדוד.' } },
  { id: 'beach', type: 'landmark', cat: 'nature', icon: '🌊', pos: [-40, 226], entry: [-40, 216], district: 'beach', hours: null,
    name: { en: 'Sunset Beach', he: 'חוף השקיעה' }, desc: { en: 'Swim in the sea, dive, sunbathe on a towel or relax under an umbrella.', he: 'שוחים בים, צוללים, משתזפים על מגבת או נחים מתחת לשמשייה.' } },
  // ---- entrances to the special areas (see world/gates.js)
  { id: 'g_snow', type: 'gate', season: 3, gate: 'snow', travel: 'snow', cat: 'nature', icon: '🏔', badge: ['snow', '#3b9be0'], pos: [160, -302], entry: [160, -297.5], rot: 0, district: 'nature', hours: [0, 24],
    name: { en: 'Snow Mountain', he: 'הר השלג' }, desc: { en: 'Take the cable car up: skiing, sledding, ice skating, chalets and penguins.', he: 'עולים ברכבל: סקי, מזחלות, החלקה על הקרח, בקתות ופינגווינים.' } },
  { id: 'g_forest', type: 'landmark', area: 'forest', cat: 'nature', icon: '🌲', badge: ['wand', '#22a06b'], pos: [-85, -278], entry: [-85, -272], district: 'nature', hours: null,
    name: { en: 'Magic Forest', he: 'היער הקסום' }, desc: { en: 'Follow the trail into the forest: giant mushrooms, tree houses, unicorns and a potion cauldron.', he: 'הולכים בשביל לתוך היער: פטריות ענק, בתי עץ, חדי קרן וקדרת שיקויים.' } },
  { id: 'g_hidden', type: 'gate', gate: 'hidden', travel: 'hidden', cat: 'nature', icon: '💎', badge: ['gem', '#6d5bd0'], pos: [-232.2, -32], entry: [-228.6, -32], rot: 1.5708, district: 'nature', hours: [0, 24],
    name: { en: 'Hidden Cave', he: 'המערה הנסתרת' }, desc: { en: 'A secret behind the waterfall: an underground lake, a mine train and a portal.', he: 'סוד מאחורי המפל: אגם תת־קרקעי, רכבת מכרות ופורטל.' } },
  { id: 'g_skyisle', type: 'landmark', area: 'clouds', cat: 'nature', icon: '☁️', badge: ['balloon', '#e056b8'], pos: [90, -247], entry: [90, -243], district: 'nature', hours: null,
    name: { en: 'Cloud Climb', he: 'מסלול העננים' }, desc: { en: 'Jump from cloud to cloud, up and up, until you reach the gate of the Floating Island.', he: 'קופצים מענן לענן, גבוה ועוד יותר גבוה, עד השער של האי המרחף.' } },
  { id: 'g_desert', type: 'gate', season: 1, gate: 'desert', travel: 'desert', cat: 'nature', icon: '🌵', badge: ['sun', '#e08a1f'], pos: [-234, 74], entry: [-230.6, 74], rot: 1.5708, district: 'nature', hours: [0, 24],
    name: { en: 'Golden Desert', he: 'מדבר הזהב' }, desc: { en: 'Dunes to surf, an oasis, camel rides and a pyramid with a secret chamber.', he: 'דיונות לגלישה, נווה מדבר, רכיבה על גמלים ופירמידה עם חדר סודי.' } },
  { id: 'g_lights', type: 'landmark', area: 'lights', cat: 'landmark', icon: '💡', badge: ['bulb', '#7c3aed'], pos: [-247, -104], entry: [-213, -104], rot: 1.5708, district: 'nature', hours: null,
    name: { en: 'Square of Lights', he: 'כיכר האורות' }, desc: { en: 'A green park with benches all around a dancing fountain. In the evening everything in it lights up.', he: 'פארק ירוק עם ספסלים מסביב למזרקה רוקדת. בערב כל מה שבו נדלק וזוהר.' } },
  { id: 'g_hoods', type: 'landmark', area: 'hoods', cat: 'home', icon: '🏡', badge: ['home', '#ff6fb1'], pos: [474, 0], entry: [474, 26], rot: 0, district: 'family', hours: null,
    name: { en: 'Lumora Neighborhoods', he: 'שכונות לומורה' }, desc: { en: 'Seven neighborhoods with 42 homes you can move into: flowers, palms, sea, clouds, sunset, rainbow and a village.', he: 'שבע שכונות עם 42 בתים שאפשר לגור בהם: פרחים, דקלים, ים, עננים, שקיעה, קשת וכפר.' } },
  { id: 'g_port', type: 'gate', gate: 'port', port: true, cat: 'fun', icon: '🚢', badge: ['pier', '#7c5cff'], pos: [-150, 223], entry: [-150, 216.4], rot: 3.1416, district: 'nature', hours: [0, 24],
    name: { en: 'Cruise Harbour', he: 'נמל הקרוזים' }, desc: { en: 'Buy a cruise ticket, choose a cabin and sail on the Lumora Star.', he: 'קונים כרטיס לקרוז, בוחרים תא ומפליגים בלומורה סטאר.' } },
  // ---- metro stations (the tunnels are in world/regions/metro.js)
  { id: 'mt_beach', type: 'gate', gate: 'metro', metro: 'beach', cat: 'transit', icon: '🚇', badge: ['train', '#ff9f45'], pos: [-27, 136], entry: [-27, 140.3], rot: 0, district: 'beach', hours: [0, 24],
    name: { en: 'Metro: Sunset Beach', he: 'רכבת תחתית: חוף השקיעה' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_plaza', type: 'gate', gate: 'metro', metro: 'plaza', cat: 'transit', icon: '🚇', badge: ['train', '#7c5cff'], pos: [7, 27], entry: [7, 31.3], rot: 0, district: 'plaza', hours: [0, 24],
    name: { en: 'Metro: Central Square', he: 'רכבת תחתית: הכיכר המרכזית' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_family', type: 'gate', gate: 'metro', metro: 'family', cat: 'transit', icon: '🚇', badge: ['train', '#ff70a8'], pos: [-105, 60], entry: [-105, 64.3], rot: 0, district: 'family', hours: [0, 24],
    name: { en: 'Metro: Garden District', he: 'רכבת תחתית: רובע הגנים' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_urban', type: 'gate', gate: 'metro', metro: 'urban', cat: 'transit', icon: '🚇', badge: ['train', '#3a86ff'], pos: [-107, -107], entry: [-107, -102.7], rot: 0, district: 'urban', hours: [0, 24],
    name: { en: 'Metro: Downtown', he: 'רכבת תחתית: מרכז העיר' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_nature', type: 'gate', gate: 'metro', metro: 'nature', cat: 'transit', icon: '🚇', badge: ['train', '#22a06b'], pos: [1, -186], entry: [1, -181.7], rot: 0, district: 'nature', hours: [0, 24],
    name: { en: 'Metro: Green Hills', he: 'רכבת תחתית: הגבעות הירוקות' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_luxury', type: 'gate', gate: 'metro', metro: 'luxury', cat: 'transit', icon: '🚇', badge: ['train', '#d99a1c'], pos: [140, -104], entry: [140, -99.7], rot: 0, district: 'luxury', hours: [0, 24],
    name: { en: 'Metro: Diamond Hill', he: 'רכבת תחתית: גבעת היהלום' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_fun', type: 'gate', gate: 'metro', metro: 'fun', cat: 'transit', icon: '🚇', badge: ['train', '#e0459b'], pos: [107, 2], entry: [107, 6.3], rot: 0, district: 'fun', hours: [0, 24],
    name: { en: 'Metro: Fun District', he: 'רכבת תחתית: רובע הכיף' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  { id: 'mt_air', type: 'gate', gate: 'metro', metro: 'air', cat: 'transit', icon: '🚇', badge: ['train', '#2b7fff'], pos: [216, 165], entry: [216, 169.3], rot: 0, district: 'beach', hours: [0, 24],
    name: { en: 'Metro: Airport', he: 'רכבת תחתית: שדה התעופה' }, desc: { en: 'Go down to the metro and ride to nine stations, one of them under the sea.', he: 'יורדים לרכבת התחתית ונוסעים בין תשע תחנות, ואחת מהן מתחת לים.' } },
  // ---- the sky cable (game/skycable.js) and the car parks (game/parking.js)
  { id: 'cb_beach', type: 'gate', gate: 'cable', cable: 0, cat: 'transit', icon: '🚡', badge: ['cable', '#e0459b'], pos: [100, 216], entry: [100.7, 223.6], rot: 0.0895, district: 'beach', hours: [0, 24],
    name: { en: 'Sky Cable: Beach', he: 'רכבל לומורה: החוף' }, desc: { en: 'Fly in a cabin high above the whole city, all the way to the green hills.', he: 'טסים בקרון גבוה מעל כל העיר, עד הגבעות הירוקות.' } },
  { id: 'cb_hills', type: 'gate', gate: 'cable', cable: 1, cat: 'transit', icon: '🚡', badge: ['cable', '#22a06b'], pos: [60, -230], entry: [59.3, -237.6], rot: 3.2311, district: 'nature', hours: [0, 24],
    name: { en: 'Sky Cable: Green Hills', he: 'רכבל לומורה: הגבעות' }, desc: { en: 'Fly in a cabin high above the whole city, all the way to the beach.', he: 'טסים בקרון גבוה מעל כל העיר, עד החוף.' } },
  { id: 'pk_garage', type: 'gate', gate: 'parking', lot: true, wash: [-7, 20], cat: 'transit', icon: '🅿️', badge: ['parking', '#2b7fff'], pos: [62, 85], entry: [72.4, 85.6], rot: 0, district: 'fun', hours: [0, 24],
    name: { en: 'Lumora Garage', he: 'מוסך וחניון לומורה' }, desc: { en: 'Park, bring your vehicles here, or rent one for the day.', he: 'חונים, מביאים לכאן את הרכבים שלכם או שוכרים רכב ליום.' } },
  { id: 'pk_west', type: 'gate', gate: 'parking', lot: true, cat: 'transit', icon: '🅿️', badge: ['parking', '#2b7fff'], pos: [-61, -25], entry: [-50.6, -24.4], rot: 0, district: 'downtown', hours: [0, 24],
    name: { en: 'Library Car Park', he: 'חניון הספרייה' }, desc: { en: 'Park, bring your vehicles here, or rent one for the day.', he: 'חונים, מביאים לכאן את הרכבים שלכם או שוכרים רכב ליום.' } },
  { id: 'pk_east', type: 'gate', gate: 'parking', lot: true, cat: 'transit', icon: '🅿️', badge: ['parking', '#2b7fff'], pos: [150, -59], entry: [160.4, -58.4], rot: 0, district: 'luxury', hours: [0, 24],
    name: { en: 'Diamond Car Park', he: 'חניון היהלום' }, desc: { en: 'Park, bring your vehicles here, or rent one for the day.', he: 'חונים, מביאים לכאן את הרכבים שלכם או שוכרים רכב ליום.' } },
  { id: 'pk_beach', type: 'gate', gate: 'parking', lot: true, cat: 'transit', icon: '🅿️', badge: ['parking', '#2b7fff'], pos: [-110, 217], entry: [-99.6, 217.6], rot: 0, district: 'beach', hours: [0, 24],
    name: { en: 'Beach Car Park', he: 'חניון החוף' }, desc: { en: 'Park, bring your vehicles here, or rent one for the day.', he: 'חונים, מביאים לכאן את הרכבים שלכם או שוכרים רכב ליום.' } },
  // ---- Nature
  { id: 'lake', type: 'landmark', cat: 'nature', icon: '🦆', pos: [0, -272], entry: [4, -240], district: 'nature', hours: null,
    name: { en: 'Crystal Lake', he: 'אגם הקריסטל' }, desc: { en: 'A calm lake in Whisper Woods. Ducks live here.', he: 'אגם שקט ביער הלחישות. גרים כאן ברווזים.' } },
  { id: 'secret_fox', type: 'secret', cat: 'nature', icon: '🦊', pos: [-205, -300], district: 'nature', hours: null, secret: true,
    name: { en: 'Glowing Fox Den', he: 'מאורת השועל הזוהר' }, desc: { en: 'A hidden den deep in the woods. Something glows here at night...', he: 'מאורה נסתרת בעומק היער. משהו זוהר כאן בלילה...' } },
];
// ---------- homes: every house / apartment belongs to ONE player ----------
// Each neighbourhood has its own street of different houses; some neighbourhoods also have apartment
// buildings (lobby -> elevator / stairs -> floor hallway -> your apartment).
export const STREETS = {
  luxury: { en: 'Golden Ave', he: 'שדרות הזהב' },
  family: { en: 'Maple St', he: 'רחוב האדר' },
  beach: { en: 'Sunset Promenade', he: 'טיילת השקיעה' },
  urban: { en: 'Brick Lane', he: 'סמטת הלבנים' },
};
const HOUSE_LOTS = {
  luxury: [[65, -175], [95, -175], [145, -175], [175, -95], [175, -65]],
  family: [[-175, -15], [-175, 15], [-175, 65], [-175, 95]],
  beach: [[-175, 175], [-145, 175], [-95, 175], [-65, 175], [145, 175], [175, 175]],
  urban: [[-175, -175], [-175, -145], [-95, -175], [-65, -175]],
};
const HOUSE_SIZE = { luxury: [16, 13, 7], family: [12, 10, 6.5], beach: [12, 10, 6.5], urban: [10, 10, 11] };
const HOUSE_COLORS = {
  luxury: [0xffffff, 0xfaf0dc, 0xf3efe6, 0xe9f3ff, 0xfff4f8],
  family: [0xfff0d6, 0xdff3ff, 0xffe1e1, 0xe8ffd9, 0xfff5b8],
  beach: [0xbfe9ff, 0xffd6e8, 0xfff1b5, 0xc9ffe5, 0xe5d9ff, 0xffe0c2],
  urban: [0xff9fc0, 0xffc3a0, 0xe58fb5, 0xb9a6ff],
};
const HOUSE_ICON = { luxury: '🏰', family: '🏡', beach: '🏖️', urban: '🏘️' };
// the four original homes become house no. 1 of their street; the old loft tower becomes an apartment building
for (const [id, hood] of [['home_villa', 'luxury'], ['home_family', 'family'], ['home_beach', 'beach']]) {
  const p = PLACES.find((x) => x.id === id); p.house = true; p.hood = hood; p.num = 1; p.variant = 'orig';
}
for (const [hood, lots] of Object.entries(HOUSE_LOTS)) {
  lots.forEach(([x, z], i) => {
    const num = hood === 'urban' ? i + 1 : i + 2, [w, d, hh] = HOUSE_SIZE[hood];
    PLACES.push({ id: `h_${hood}_${num}`, type: 'home', cat: 'home', icon: HOUSE_ICON[hood], pos: [x, z], size: [w, d, hh], face: z - Math.round(z / 80) * 80 < 0 ? 'n' : 's',
      color: HOUSE_COLORS[hood][i % HOUSE_COLORS[hood].length], district: hood, hours: null, home: true, house: true, hood, num, variant: i % 4,
      name: { en: `${STREETS[hood].en} ${num}`, he: `${STREETS[hood].he} ${num}` }, desc: { en: 'A house of your own.', he: 'בית משלך.' } });
  });
}
// apartment buildings
const loft = PLACES.find((x) => x.id === 'home_apt');
Object.assign(loft, { type: 'apts', cat: 'home', home: false, apts: { floors: 5, units: 4 }, hood: 'urban', name: { en: 'Sky Loft Tower', he: 'מגדל הלופטים' }, desc: { en: 'Apartments with a lobby, elevator and city views.', he: 'בניין דירות עם לובי, מעלית ונוף לעיר.' } });
delete loft.home;
PLACES.push(
  { id: 'apts_urban2', type: 'apts', cat: 'home', icon: '🏢', pos: [-160, -80], size: [24, 24, 30], face: 'e', color: 0xb9a6ff, district: 'urban', hours: null, hood: 'urban', apts: { floors: 6, units: 4 },
    name: { en: 'Rainbow Residences', he: 'בית הקשת' }, desc: { en: 'A tall apartment building with a grand lobby.', he: 'בניין דירות גבוה עם לובי מפואר.' } },
  { id: 'apts_beach', type: 'apts', cat: 'home', icon: '🏢', pos: [160, 145], size: [26, 16, 20], face: 'n', color: 0xbfe9ff, district: 'beach', hours: null, hood: 'beach', apts: { floors: 4, units: 3 },
    name: { en: 'Seaview Apartments', he: 'דירות נוף הים' }, desc: { en: 'Apartments right by the sea.', he: 'דירות ממש מול הים.' } },
);
// home ids: a house is its place id; an apartment is "<building>#<floor>-<unit>"
export const isUnit = (id) => typeof id === 'string' && id.includes('#');
export function unitInfo(id) { const [b, r] = String(id).split('#'); const [f, u] = (r || '').split('-').map(Number); return { building: b, floor: f, unit: u }; }
export const unitLabel = (id) => { const { floor, unit } = unitInfo(id); return `${floor}${String.fromCharCode(64 + unit)}`; };
export function homesIn(hood) {
  const out = HOODS.some((h) => h.id === hood) ? Object.values(placeById).filter((p) => p.fixed && p.hood === hood).map((p) => p.id) : [];
  for (const p of PLACES) {
    if (p.house && p.hood === hood) out.push(p.id);
    if (p.apts && p.hood === hood) for (let f = 1; f <= p.apts.floors; f++) for (let u = 1; u <= p.apts.units; u++) out.push(`${p.id}#${f}-${u}`);
  }
  return out;
}
export const ALL_HOME_IDS = () => ['luxury', 'family', 'beach', 'urban', ...HOODS.map((h) => h.id)].flatMap(homesIn);
// ---------- the seven neighborhoods in the east of the city (world/areas/hoods.js) ----------
// c = centre of the street [x, z] from HOODS_AT; every street has six houses. lots = [offset along the street, side: -1 north / 1 south]
const SIX = [[-22, -1], [0, -1], [22, -1], [-22, 1], [0, 1], [22, 1]];
export const HOODS = [
  { id: 'gardens', c: [118, -110], icon: '🌸', ic: 'flower', color: '#ff7ab8', size: [12, 10, 6.6], colors: [0xffe3ef, 0xfff3c9, 0xe3f7dc, 0xe9e0ff, 0xffe8d6, 0xdff3ff], name: { en: 'Lumora Gardens', he: 'גני לומורה' }, desc: { en: 'The flower neighborhood', he: 'שכונת הפרחים' } },
  { id: 'eden', c: [0, -110], lots: [[-34, -1], [-12, -1], [12, -1], [34, -1], [-26, 1], [26, 1]], icon: '🌴', ic: 'palm', color: '#1fb980', size: [12, 10, 5.8], colors: [0xffe9c4, 0xffd9b8, 0xfff4dc, 0xd8f5e4, 0xffe1a8, 0xf7e0ff], name: { en: 'Garden of Eden', he: 'גן העדן' }, desc: { en: 'The palm neighborhood', he: 'שכונת הדקלים' } },
  { id: 'dreams', c: [95, 110], icon: '🏖️', ic: 'waveItem', color: '#1fa8e0', size: [12, 10, 6.4], colors: [0xffffff, 0xd9f2ff, 0xfff6da, 0xffe2e2, 0xdcfff4, 0xe6ecff], name: { en: 'Dreams Beach', he: 'חוף החלומות' }, desc: { en: 'The neighborhood by the sea', he: 'השכונה שעל הים' } },
  { id: 'clouds', c: [-122, -110], icon: '☁️', ic: 'cloud', color: '#7fa8ff', size: [11, 10, 6], colors: [0xffffff, 0xeaf4ff, 0xfff0fa, 0xf1ecff, 0xfffbe6, 0xe8fff8], name: { en: 'Cloud Hill', he: 'גבעת העננים' }, desc: { en: 'The neighborhood above the clouds', he: 'השכונה שמעל העננים' } },
  { id: 'sunset', c: [92, 0], icon: '🌇', ic: 'sun', color: '#ff7a45', size: [13, 10, 6.8], colors: [0xffc39a, 0xffb0a0, 0xffd98f, 0xffa9b8, 0xf9c0d8, 0xffcf9f], name: { en: 'Sunset Boulevard', he: 'שדרת השקיעה' }, desc: { en: 'The street where the sun sets', he: 'הרחוב שבו השמש שוקעת' } },
  { id: 'rainbow', c: [-92, 0], icon: '🌈', ic: 'star', color: '#a45bff', size: [10, 10, 9], colors: [0xff7a7a, 0xffb35c, 0xffe066, 0x86dd8a, 0x74c0ff, 0xb794ff], name: { en: 'Rainbow Alley', he: 'סמטת הקשתות' }, desc: { en: 'The rainbow street', he: 'רחוב הקשת' } },
  { id: 'village', c: [-95, 110], icon: '🏡', ic: 'home', color: '#c0763a', size: [9, 8, 4.7], colors: [0xfff3dc, 0xffe6cf, 0xf3f0df, 0xffeedd, 0xf6e7d6, 0xfff7e6], name: { en: 'Lumora Village', he: 'כפר לומורה' }, desc: { en: 'The neighborhood of little houses', he: 'שכונת הבתים הקטנים' } },
];
export const HOODS_AT = [474, 0];   // the middle of the neighborhoods on the city map: the eastern side of the city
// where a home is on the city map
export const homeSpot = (id) => homePlace(id);
export const placeById = Object.fromEntries(PLACES.map((p) => [p.id, p]));
for (const hd of HOODS) (hd.lots || SIX).forEach(([dx, side], i) => {
  const [w, d, hh] = hd.size, id = `h_${hd.id}_${i + 1}`;
  placeById[id] = { id, type: 'home', cat: 'home', icon: hd.icon, pos: [HOODS_AT[0] + hd.c[0] + dx, HOODS_AT[1] + hd.c[1] + side * (9 + d / 2)], size: [w, d, hh], face: side < 0 ? 's' : 'n', color: hd.colors[i], district: 'family', hours: null,
    home: true, house: true, fixed: true, area: 'hoods', hood: hd.id, num: i + 1, name: { en: `${hd.name.en} ${i + 1}`, he: `${hd.name.he} ${i + 1}` }, desc: hd.desc };
});
// the place you walk to for a home id (an apartment -> its building)
export const homePlace = (id) => placeById[isUnit(id) ? unitInfo(id).building : id] || null;
export function homeName(id) { if (!isUnit(id)) return placeById[id]?.name || { en: '', he: '' }; const b = placeById[unitInfo(id).building]; return { en: `${b.name.en}, apt ${unitLabel(id)}`, he: `${b.name.he}, דירה ${unitLabel(id)}` }; }

export function doorOf(p) {
  if (p.entry) return { x: p.entry[0], z: p.entry[1], rot: p.rot || 0 };
  if (!p.size) return { x: p.pos[0], z: p.pos[1], rot: 0 };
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
  { id: 'st_plaza', pos: [20, 32], name: { en: 'Star Plaza', he: 'כיכר הכוכב' } },
  { id: 'st_urban', pos: [-100, -112], name: { en: 'Urban Quarter', he: 'השכונה העירונית' } },
  { id: 'st_nature', pos: [20, -192], name: { en: 'Whisper Woods', he: 'יער הלחישות' } },
  { id: 'st_luxury', pos: [140, -112], name: { en: 'Golden Hills', he: 'שכונת היוקרה' } },
  { id: 'st_fun', pos: [112, 20], name: { en: 'Fun Park', he: 'פארק הבילויים' } },
  { id: 'st_family', pos: [-112, 60], name: { en: 'Maple Gardens', he: 'השכונה המשפחתית' } },
  { id: 'st_beach', pos: [-30, 128], name: { en: 'Sunset Shore', he: 'שכונת החוף' } },
  { id: 'st_mall', pos: [-28, 48], name: { en: 'Lumora Mall', he: 'קניון לומורה' } },
  { id: 'st_park', pos: [-62, 48], name: { en: 'Rainbow Park', he: 'פארק הקשת' } },
  { id: 'st_hoods', pos: [208, 76], name: { en: 'Lumora Homes', he: 'בתי לומורה' } },
  { id: 'st_pier', pos: [100, 128], name: { en: 'Beach East', he: 'החוף המזרחי' } },
];
// Real bus lines: buses drive these loops on the road network and stop at every stop.
export const BUS_LINES = [
  { id: '1', color: '#ff5c8a', stops: ['st_plaza', 'st_urban', 'st_nature', 'st_luxury', 'st_fun'], buses: 2,
    dest: { en: 'Woods & Hills', he: 'יער וגבעות' } },
  { id: '2', color: '#3fb6ff', stops: ['st_plaza', 'st_family', 'st_beach', 'st_pier', 'st_hoods', 'st_fun'], buses: 2,
    dest: { en: 'Beach Loop', he: 'סיבוב החוף' } },
  { id: '3', color: '#21b573', stops: ['st_mall', 'st_park', 'st_family', 'st_urban', 'st_plaza'], buses: 2,
    dest: { en: 'Mall – Parks', he: 'קניון – פארקים' } },
  { id: '4', color: '#ff9f1c', stops: ['st_beach', 'st_mall', 'st_plaza', 'st_fun', 'st_hoods', 'st_pier'], buses: 2,
    dest: { en: 'Shore Express', he: 'אקספרס החוף' } },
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
    { id: 'cookie', icon: '🍪', price: 2, hunger: 10, fun: 6, name: { en: 'Choc-chip cookie', he: 'עוגיית שוקולד צ׳יפס' } },
    { id: 'cocoa', icon: '🍫', price: 4, hunger: 10, fun: 10, name: { en: 'Hot chocolate', he: 'שוקו חם' } },
    { id: 'sandwich_cafe', icon: '🥪', price: 6, hunger: 35, name: { en: 'Café sandwich', he: 'כריך בית קפה' } },
    { id: 'cheesecake', icon: '🍰', price: 5, hunger: 22, fun: 8, name: { en: 'Strawberry cheesecake', he: 'עוגת גבינה ותותים' } },
    { id: 'bagel', icon: '🥯', price: 4, hunger: 25, name: { en: 'Cream cheese bagel', he: 'בייגל שמנת' } },
    { id: 'pancakes', icon: '🥞', price: 6, hunger: 32, fun: 5, name: { en: 'Pancake stack', he: 'ערימת פנקייקים' } },
    { id: 'bubbletea', icon: '🧋', price: 5, hunger: 8, energy: 10, fun: 8, name: { en: 'Bubble tea', he: 'באבל טי' } },
    { id: 'donut', icon: '🍩', price: 3, hunger: 15, fun: 8, name: { en: 'Pink sprinkle donut', he: 'דונאט ורוד עם סוכריות' } },
  ],
  burger: [
    { id: 'burger', icon: '🍔', price: 7, hunger: 45, name: { en: 'Classic burger', he: 'המבורגר קלאסי' } },
    { id: 'fries', icon: '🍟', price: 3, hunger: 20, fun: 3, name: { en: 'Fries', he: 'צ׳יפס' } },
    { id: 'soda', icon: '🥤', price: 2, hunger: 5, energy: 8, name: { en: 'Soda', he: 'משקה מוגז' } },
    { id: 'veggie', icon: '🥗', price: 6, hunger: 35, energy: 5, name: { en: 'Veggie bowl', he: 'קערת ירקות' } },
    { id: 'cheeseburger', icon: '🧀', price: 8, hunger: 50, fun: 3, name: { en: 'Double cheeseburger', he: 'צ׳יזבורגר כפול' } },
    { id: 'hotdog', icon: '🌭', price: 5, hunger: 30, name: { en: 'Hot dog', he: 'נקניקייה' } },
    { id: 'onionrings', icon: '🧅', price: 3, hunger: 18, fun: 3, name: { en: 'Onion rings', he: 'טבעות בצל' } },
    { id: 'nuggets', icon: '🍗', price: 5, hunger: 30, fun: 2, name: { en: 'Chicken nuggets', he: 'נאגטס עוף' } },
    { id: 'chicken_burger', icon: '🍔', price: 8, hunger: 48, name: { en: 'Crispy chicken burger', he: 'בורגר עוף פריך' } },
    { id: 'taco', icon: '🌮', price: 5, hunger: 30, fun: 3, name: { en: 'Crunchy taco', he: 'טאקו פריך' } },
    { id: 'burger_shake', icon: '🥤', price: 4, hunger: 12, fun: 8, name: { en: 'Vanilla shake', he: 'שייק וניל' } },
  ],
  pizza: [
    { id: 'margherita', icon: '🍕', price: 6, hunger: 40, name: { en: 'Margherita slice', he: 'משולש מרגריטה' } },
    { id: 'pepperoni', icon: '🍕', price: 7, hunger: 45, fun: 3, name: { en: 'Pepperoni slice', he: 'משולש פפרוני' } },
    { id: 'lemonade', icon: '🍋', price: 2, hunger: 5, energy: 8, name: { en: 'Lemonade', he: 'לימונדה' } },
    { id: 'mushroom_pizza', icon: '🍄', price: 7, hunger: 42, name: { en: 'Mushroom slice', he: 'משולש פטריות' } },
    { id: 'olive_pizza', icon: '🫒', price: 7, hunger: 42, name: { en: 'Olive slice', he: 'משולש זיתים' } },
    { id: 'tomato_pasta', icon: '🍅', price: 8, hunger: 50, name: { en: 'Tomato pasta', he: 'פסטה עגבניות' } },
    { id: 'garlic_bread', icon: '🥖', price: 4, hunger: 20, name: { en: 'Garlic bread', he: 'לחם שום' } },
    { id: 'bbq_pizza', icon: '🍕', price: 8, hunger: 46, fun: 3, name: { en: 'BBQ chicken slice', he: 'משולש עוף ברביקיו' } },
    { id: 'tiramisu', icon: '🍰', price: 5, hunger: 15, fun: 10, name: { en: 'Tiramisu', he: 'טירמיסו' } },
    { id: 'mac_cheese', icon: '🧀', price: 7, hunger: 45, name: { en: 'Mac & cheese', he: 'מקרוני וגבינה' } },
  ],
  gelato: [
    { id: 'vanilla', icon: '🍦', price: 3, hunger: 12, fun: 10, name: { en: 'Vanilla cone', he: 'גביע וניל' } },
    { id: 'choco', icon: '🍨', price: 4, hunger: 15, fun: 12, name: { en: 'Chocolate cup', he: 'כוס שוקולד' } },
    { id: 'sorbet', icon: '🍧', price: 3, hunger: 10, fun: 10, energy: 5, name: { en: 'Mango sorbet', he: 'סורבה מנגו' } },
    { id: 'strawberry_cone', icon: '🍓', price: 3, hunger: 12, fun: 11, name: { en: 'Strawberry cone', he: 'גביע תות' } },
    { id: 'sundae', icon: '🍨', price: 6, hunger: 20, fun: 18, name: { en: 'Rainbow sundae', he: 'סנדיי קשת' } },
    { id: 'shake', icon: '🥤', price: 4, hunger: 14, fun: 10, energy: 4, name: { en: 'Milkshake', he: 'מילקשייק' } },
    { id: 'popsicle', icon: '🍡', price: 2, hunger: 8, fun: 9, name: { en: 'Rainbow popsicle', he: 'ארטיק קשת' } },
    { id: 'triple_cone', icon: '🍦', price: 6, hunger: 22, fun: 16, name: { en: 'Triple scoop cone', he: 'גביע שלושה כדורים' } },
    { id: 'banana_split', icon: '🍌', price: 7, hunger: 25, fun: 18, name: { en: 'Banana split', he: 'בננה ספליט' } },
  ],
  fair: [
    { id: 'popcorn', icon: '🍿', price: 2, hunger: 12, fun: 8, name: { en: 'Popcorn', he: 'פופקורן' } },
    { id: 'cotton', icon: '🍭', price: 2, hunger: 8, fun: 12, name: { en: 'Cotton candy', he: 'צמר גפן מתוק' } },
    { id: 'waffle', icon: '🧇', price: 3, hunger: 20, fun: 8, name: { en: 'Waffle', he: 'וופל' } },
    { id: 'fairpizza', icon: '🍕', price: 4, hunger: 35, name: { en: 'Fair pizza', he: 'פיצה של היריד' } },
    { id: 'fairice', icon: '🍦', price: 2, hunger: 10, fun: 10, name: { en: 'Ice cream', he: 'גלידה' } },
    { id: 'pretzel', icon: '🥨', price: 3, hunger: 22, name: { en: 'Giant pretzel', he: 'בייגלה ענק' } },
    { id: 'candy_apple', icon: '🍎', price: 3, hunger: 10, fun: 12, name: { en: 'Candy apple', he: 'תפוח סוכר' } },
    { id: 'churros', icon: '🥖', price: 4, hunger: 18, fun: 10, name: { en: 'Churros', he: 'צ׳ורוס' } },
  ],
};

// menus of the places outside the city: local dishes plus favourites from the city menus
{
  const D = (id, price, hunger, fun, en, he, energy = 0) => ({ id, icon: '🍽', price, hunger, fun, energy, name: { en, he } });
  const from = (...ids) => ids.map((q) => { for (const k of ['cafe', 'burger', 'pizza', 'gelato', 'fair']) { const f = FOOD_MENUS[k].find((x) => x.id === q); if (f) return f; } return null; }).filter(Boolean);
  Object.assign(FOOD_MENUS, {
    island: [D('coconut_shake', 6, 14, 14, 'Coconut shake', 'שייק קוקוס', 8), D('fruit_bowl', 7, 30, 8, 'Tropical fruit bowl', 'קערת פירות טרופיים', 8), D('fish_taco', 8, 38, 8, 'Beach taco', 'טאקו חוף'), D('sun_pizza', 9, 42, 8, 'Sunny pizza', 'פיצה שמש'), D('island_pop', 3, 8, 12, 'Island popsicle', 'ארטיק האי'), ...from('sorbet', 'banana_split', 'lemonade', 'strawberry_cone')],
    metro: [D('neon_boba', 6, 10, 14, 'Neon bubble tea', 'באבל טי ניאון', 10), D('metro_dog', 7, 34, 6, 'Metro hot dog', 'נקניקיית מטרו'), D('sky_waffle', 7, 26, 14, 'Skyline waffle', 'וופל קו הרקיע'), ...from('burger', 'fries', 'pepperoni', 'latte', 'donut', 'cheesecake', 'soda')],
    volcano: [D('lava_burger', 9, 50, 8, 'Lava burger', 'המבורגר לבה'), D('magma_pizza', 9, 46, 8, 'Magma pizza', 'פיצה מאגמה'), D('ember_wings', 7, 32, 8, 'Ember bites', 'נגיסי גחלים'), D('volcano_cake', 6, 20, 16, 'Volcano cake', 'עוגת הר געש'), D('fire_tea', 4, 6, 6, 'Cinnamon fire tea', 'תה אש וקינמון', 14), ...from('sorbet', 'popsicle', 'soda', 'churros')],
    orient: [D('palace_noodles', 10, 50, 8, 'Palace noodles', 'אטריות הארמון'), D('silk_dumplings', 8, 36, 8, 'Silk dumplings', 'כיסוני משי'), D('jasmine_tea', 4, 5, 8, 'Jasmine tea', 'תה יסמין', 14), D('rose_cake', 6, 22, 14, 'Rose cake', 'עוגת ורדים'), D('honey_cookies', 4, 14, 10, 'Honey cookies', 'עוגיות דבש'), ...from('tea', 'pretzel', 'candy_apple', 'sorbet')],
    sakura: [D('taro_ramen', 13, 52, 10, 'Big ramen bowl', 'קערת ראמן ענקית'), D('tamago_sushi', 11, 34, 10, 'Sushi set', 'מגש סושי'), D('onigiri', 6, 26, 7, 'Rice triangle', 'אוניגירי: משולש אורז'), D('takoyaki', 8, 30, 9, 'Octopus balls', 'טאקויאקי: כדורי תמנון'), D('sakura_mochi', 6, 16, 14, 'Sakura mochi', 'מוצ׳י פריחת הדובדבן'), D('matcha_latte', 6, 8, 9, 'Matcha latte', 'לאטה מאצ׳ה', 16), ...from('tea', 'sorbet', 'popsicle', 'soda')],
    air: [D('plane_meal', 6, 40, 4, 'Hot flight meal', 'ארוחת טיסה חמה'), ...from('espresso', 'latte', 'croissant', 'bagel', 'sandwich_cafe', 'muffin', 'cookie', 'soda', 'lemonade')],
    ship: [D('captain_pasta', 9, 50, 8, 'Captain’s pasta', 'הפסטה של הקפטן'), D('sea_burger', 9, 48, 8, 'Ocean burger', 'המבורגר אוקיינוס'), ...from('margherita', 'pancakes', 'fries', 'veggie', 'cheesecake', 'lemonade', 'sundae')],
    snow: [D('snow_cocoa', 5, 14, 14, 'Marshmallow cocoa', 'שוקו עם מרשמלו', 12), ...from('waffle', 'churros', 'tomato_pasta', 'garlic_bread', 'mushroom_pizza', 'tea', 'pancakes')],
    woods: [D('forest_tea', 4, 6, 8, 'Forest berry tea', 'תה פירות יער', 12), D('berry_pancakes', 7, 34, 10, 'Berry pancakes', 'פנקייק פירות יער'), ...from('cookie', 'muffin', 'mushroom_pizza', 'candy_apple', 'cocoa')],
  });
}

makeFood(FOOD_MENUS); for (const k in LINE_FOOD) FOOD_MENUS['line:' + k] = LINE_FOOD[k]; for (const k in LINE_GROCERY) FOOD_MENUS['line:' + k] = LINE_GROCERY[k];
// what a place sells: its own list, or the menu of the city restaurants
export const menuOf = (place, menu) => LINE_FOOD[lineKey(place)] || FOOD_MENUS[menu || place?.menu];
export const groceriesOf = (place) => LINE_GROCERY[lineKey(place)] || GROCERIES;
export const clothesOf = (place) => { const k = lineKey(place), own = k ? CLOTHES.filter((c) => c.shop === k) : []; return own.length ? own : CLOTHES.filter((c) => c.shop === place.catalog && (!place.slots || place.slots.includes(c.slot))); };

// Duty free goods at the airports. use = what you do with it from the bag
export const DUTY = {
  beauty: [
    { id: 'df_perfume_rose', icon: '🌷', price: 24, fun: 14, use: 'smell', name: { en: 'Rose perfume', he: 'בושם ורדים' } },
    { id: 'df_perfume_sea', icon: '🌊', price: 26, fun: 15, use: 'smell', name: { en: 'Ocean perfume', he: 'בושם אוקיינוס' } },
    { id: 'df_perfume_star', icon: '⭐', price: 38, fun: 22, use: 'smell', name: { en: 'Starlight perfume', he: 'בושם אור כוכבים' } },
    { id: 'df_cream', icon: '🧴', price: 14, fun: 8, energy: 4, use: 'smell', name: { en: 'Vanilla hand cream', he: 'קרם ידיים וניל' } },
    { id: 'df_lip', icon: '🎀', price: 9, fun: 7, use: 'smell', name: { en: 'Strawberry lip balm', he: 'שפתון לחות תות' } },
    { id: 'df_glitter', icon: '✨', price: 12, fun: 11, use: 'smell', name: { en: 'Glitter spray', he: 'ספריי נצנצים' } },
  ],
  sweets: [
    { id: 'df_choco_bar', icon: '🍫', price: 6, hunger: 14, fun: 8, name: { en: 'Giant chocolate bar', he: 'טבלת שוקולד ענקית' } },
    { id: 'df_pralines', icon: '🎁', price: 16, hunger: 16, fun: 16, name: { en: 'Box of pralines', he: 'בונבוניירה' } },
    { id: 'df_lollipop', icon: '🍭', price: 4, hunger: 5, fun: 9, name: { en: 'Rainbow lollipop', he: 'סוכרייה על מקל' } },
    { id: 'df_cookies', icon: '🍪', price: 8, hunger: 18, fun: 8, name: { en: 'Tin of butter cookies', he: 'קופסת עוגיות חמאה' } },
    { id: 'df_donuts', icon: '🍩', price: 9, hunger: 20, fun: 10, name: { en: 'Travel donuts', he: 'דונאטס לדרך' } },
    { id: 'df_cupcakes', icon: '🧁', price: 9, hunger: 18, fun: 11, name: { en: 'Airplane cupcakes', he: 'קאפקייקס מטוסים' } },
    { id: 'df_popcorn', icon: '🍿', price: 5, hunger: 12, fun: 8, name: { en: 'Caramel popcorn', he: 'פופקורן קרמל' } },
  ],
  toys: [
    { id: 'df_teddy', icon: '🧸', price: 22, fun: 20, use: 'play', name: { en: 'Pilot teddy', he: 'דובי טייס' } },
    { id: 'df_plane', icon: '✈', price: 15, fun: 14, use: 'play', name: { en: 'Toy plane', he: 'מטוס צעצוע' } },
    { id: 'df_dino', icon: '🦕', price: 17, fun: 15, use: 'play', name: { en: 'Plush dinosaur', he: 'דינוזאור רך' } },
    { id: 'df_rocket', icon: '🚀', price: 19, fun: 16, use: 'play', name: { en: 'Rocket kit', he: 'ערכת טיל' } },
    { id: 'df_yoyo', icon: '🪀', price: 7, fun: 9, use: 'play', name: { en: 'Glow yo-yo', he: 'יו־יו זוהר' } },
    { id: 'df_ball', icon: '🎾', price: 6, fun: 8, use: 'play', name: { en: 'Bouncy ball', he: 'כדור קופץ' } },
    { id: 'df_paint', icon: '🎨', price: 12, fun: 13, use: 'play', name: { en: 'Travel paint set', he: 'ערכת צבעים לדרך' } },
  ],
  gifts: [
    { id: 'df_globe', icon: '🌐', price: 28, fun: 14, use: 'play', name: { en: 'Glowing globe', he: 'גלובוס זוהר' } },
    { id: 'df_postcards', icon: '🖼', price: 5, fun: 6, use: 'play', name: { en: 'Postcards', he: 'גלויות' } },
    { id: 'df_shell', icon: '🐚', price: 11, fun: 10, use: 'play', name: { en: 'Singing shell', he: 'צדף מנגן' } },
    { id: 'df_crown', icon: '👑', price: 20, fun: 14, use: 'play', name: { en: 'Golden keepsake crown', he: 'כתר מזכרת מוזהב' } },
    { id: 'df_bracelet', icon: '📿', price: 10, fun: 9, use: 'play', name: { en: 'Travel bracelet', he: 'צמיד מטיילים' } },
    { id: 'df_book', icon: '📕', price: 13, fun: 12, use: 'play', name: { en: 'Book for the flight', he: 'ספר לטיסה' } },
  ],
  tech: [
    { id: 'df_camera', icon: '📷', price: 48, fun: 24, use: 'play', name: { en: 'Instant camera', he: 'מצלמה מיידית' } },
    { id: 'df_console', icon: '🎮', price: 60, fun: 30, use: 'play', name: { en: 'Pocket game console', he: 'קונסולת כיס' } },
    { id: 'df_lamp', icon: '💡', price: 18, fun: 10, use: 'play', name: { en: 'Moon night light', he: 'מנורת לילה ירח' } },
    { id: 'df_watch', icon: '⏱', price: 34, fun: 14, use: 'play', name: { en: 'Travel watch', he: 'שעון טיולים' } },
    { id: 'df_alien', icon: '👽', price: 26, fun: 18, use: 'play', name: { en: 'Dancing robot alien', he: 'רובוט חייזר רוקד' } },
  ],
};
export const GROCERIES = [
  { id: 'apple', icon: '🍎', price: 1, hunger: 10, name: { en: 'Apple', he: 'תפוח' } },
  { id: 'sandwich', icon: '🥪', price: 3, hunger: 30, name: { en: 'Sandwich', he: 'כריך' } },
  { id: 'water', icon: '💧', price: 1, energy: 5, hunger: 2, name: { en: 'Water', he: 'מים' } },
  { id: 'chips', icon: '🥔', price: 2, hunger: 12, fun: 4, name: { en: 'Chips', he: 'חטיף' } },
  { id: 'energybar', icon: '🍫', price: 2, hunger: 10, energy: 15, name: { en: 'Energy bar', he: 'חטיף אנרגיה' } },
  { id: 'banana_bread', icon: '🥖', price: 3, hunger: 25, name: { en: 'Fresh baguette', he: 'באגט טרי' } },
  { id: 'juice', icon: '🧃', price: 2, hunger: 5, energy: 10, name: { en: 'Orange juice', he: 'מיץ תפוזים' } },
  { id: 'milk', icon: '🥛', price: 2, hunger: 8, energy: 5, name: { en: 'Milk', he: 'חלב' } },
  { id: 'cheese', icon: '🧀', price: 3, hunger: 18, name: { en: 'Cheese', he: 'גבינה' } },
  { id: 'strawberry', icon: '🍓', price: 2, hunger: 8, fun: 4, name: { en: 'Strawberries', he: 'תותים' } },
  { id: 'mango', icon: '🥭', price: 2, hunger: 10, fun: 3, name: { en: 'Mango', he: 'מנגו' } },
  { id: 'cookies', icon: '🍪', price: 2, hunger: 10, fun: 6, name: { en: 'Cookies', he: 'עוגיות' } },
  { id: 'tomato', icon: '🍅', price: 1, hunger: 6, name: { en: 'Tomatoes', he: 'עגבניות' } },
  { id: 'bread', icon: '🍞', price: 2, hunger: 22, name: { en: 'Sliced bread', he: 'לחם פרוס' } },
  { id: 'eggs', icon: '🥚', price: 3, hunger: 25, name: { en: 'Eggs (6)', he: 'ביצים (6)' } },
  { id: 'carrot', icon: '🥕', price: 1, hunger: 6, energy: 3, name: { en: 'Carrots', he: 'גזרים' } },
  { id: 'watermelon', icon: '🍉', price: 3, hunger: 14, fun: 6, name: { en: 'Watermelon', he: 'אבטיח' } },
  { id: 'cereal', icon: '🥣', price: 3, hunger: 24, energy: 6, name: { en: 'Breakfast cereal', he: 'דגני בוקר' } },
  { id: 'avocado', icon: '🥑', price: 2, hunger: 14, name: { en: 'Avocado', he: 'אבוקדו' } },
  { id: 'grapes', icon: '🍇', price: 2, hunger: 9, fun: 4, name: { en: 'Grapes', he: 'ענבים' } },
  { id: 'banana', icon: '🍌', price: 1, hunger: 12, energy: 4, name: { en: 'Bananas', he: 'בננות' } },
  { id: 'orange', icon: '🍊', price: 1, hunger: 8, energy: 4, name: { en: 'Oranges', he: 'תפוזים' } },
  { id: 'donut_box', icon: '🍩', price: 4, hunger: 18, fun: 10, name: { en: 'Donut box', he: 'קופסת דונאטס' } },
  { id: 'petfood', icon: '🦴', price: 2, pet: true, name: { en: 'Pet food', he: 'אוכל לחיות' } },
];

// Clothing items. slot decides where it is worn; style decides the 3D model; pattern is a fabric texture.
// Items marked starter are free for everyone (character creator); the others are sold in shops or won.
const cl = (id, slot, style, color, price, extra, en, he, more = {}) => ({ id, slot, style, color, price, ...extra, ...more, name: { en, he } });
const S0 = { starter: true };
export const CLOTHES = [
  // ---- starter tops
  cl('top_tee_white', 'top', 'tee', 0xffffff, 0, S0, 'White tee', 'חולצה לבנה'),
  cl('top_tee_coral', 'top', 'tee', 0xff7f6e, 0, S0, 'Coral tee', 'חולצת אלמוג'),
  cl('top_tee_sky', 'top', 'tee', 0x6ec6ff, 0, S0, 'Sky tee', 'חולצת שמיים'),
  cl('top_tee_stripe', 'top', 'tee', 0x2b3a67, 0, { ...S0, pattern: 'stripes' }, 'Sailor stripe tee', 'חולצת פסים ימית'),
  cl('top_tank_mint', 'top', 'tank', 0x8fe3c4, 0, S0, 'Mint tank top', 'גופייה מנטה'),
  cl('top_tank_black', 'top', 'tank', 0x26262e, 0, S0, 'Black tank top', 'גופייה שחורה'),
  cl('top_long_lav', 'top', 'longsleeve', 0xc3b1ff, 0, S0, 'Lavender long sleeve', 'חולצה ארוכה לבנדר'),
  cl('top_shirt_plaid', 'top', 'shirt', 0xd9473b, 0, { ...S0, pattern: 'plaid' }, 'Plaid shirt', 'חולצה משובצת'),
  cl('top_shirt_white', 'top', 'shirt', 0xf7f7fb, 0, S0, 'White button shirt', 'חולצה מכופתרת לבנה'),
  cl('top_hoodie_grey', 'top', 'hoodie', 0x9aa0ad, 0, S0, 'Grey hoodie', 'קפוצ׳ון אפור'),
  cl('top_sweater_cream', 'top', 'sweater', 0xf3e6cf, 0, { ...S0, pattern: 'knit' }, 'Cream knit sweater', 'סוודר סרוג שמנת'),
  cl('top_crop_pink', 'top', 'crop', 0xff9ec7, 0, S0, 'Pink crop top', 'חולצת בטן ורודה'),
  cl('top_blouse_flower', 'top', 'blouse', 0xfff4f8, 0, { ...S0, pattern: 'floral' }, 'Flower blouse', 'חולצה פרחונית'),
  cl('top_dress_blue', 'top', 'dress', 0x6aa8ff, 0, S0, 'Blue sundress', 'שמלת קיץ כחולה'),
  cl('top_dress_dots', 'top', 'dress', 0xe8384f, 0, { ...S0, pattern: 'dots' }, 'Polka dot dress', 'שמלת נקודות'),
  cl('top_mini_black', 'top', 'minidress', 0x26262e, 0, S0, 'Little black dress', 'שמלה שחורה קטנה'),
  // ---- starter bottoms
  cl('bot_jeans', 'bottom', 'pants', 0x3b5b9a, 0, { ...S0, pattern: 'denim' }, 'Jeans', 'ג׳ינס'),
  cl('bot_jeans_light', 'bottom', 'pants', 0x8fb3e0, 0, { ...S0, pattern: 'denim' }, 'Light jeans', 'ג׳ינס בהיר'),
  cl('bot_chinos', 'bottom', 'pants', 0xc8b07a, 0, S0, 'Beige chinos', 'מכנסי צ׳ינו בז׳'),
  cl('bot_shorts_khaki', 'bottom', 'shorts', 0xc8b07a, 0, S0, 'Khaki shorts', 'מכנסיים קצרים חאקי'),
  cl('bot_shorts_denim', 'bottom', 'shorts', 0x5b7fc0, 0, { ...S0, pattern: 'denim' }, 'Denim shorts', 'שורטס ג׳ינס'),
  cl('bot_skirt_pink', 'bottom', 'skirt', 0xff9ec7, 0, S0, 'Pink skirt', 'חצאית ורודה'),
  cl('bot_skirt_pleat', 'bottom', 'pleated', 0x2b3a67, 0, { ...S0, pattern: 'plaid' }, 'Pleated plaid skirt', 'חצאית קפלים משובצת'),
  cl('bot_skirt_long', 'bottom', 'longskirt', 0xf2d16b, 0, S0, 'Long flowy skirt', 'חצאית ארוכה ומתנפנפת'),
  cl('bot_leggings', 'bottom', 'leggings', 0x26262e, 0, S0, 'Black leggings', 'טייץ שחור'),
  cl('bot_joggers', 'bottom', 'joggers', 0x7b8494, 0, S0, 'Grey joggers', 'מכנסי טרנינג אפורים'),
  // ---- starter coats
  cl('coat_denim', 'coat', 'jacket', 0x5577aa, 0, { ...S0, pattern: 'denim' }, 'Denim jacket', 'ג׳קט ג׳ינס'),
  cl('coat_cardigan', 'coat', 'cardigan', 0xf2a7c3, 0, { ...S0, pattern: 'knit' }, 'Pink cardigan', 'קרדיגן ורוד'),
  cl('coat_puffer', 'coat', 'puffer', 0xffb347, 0, S0, 'Orange puffer', 'מעיל פוך כתום'),
  // ---- starter shoes
  cl('shoes_white', 'shoes', 'sneaker', 0xf5f5f5, 0, S0, 'White sneakers', 'סניקרס לבנות'),
  cl('shoes_black', 'shoes', 'sneaker', 0x2a2a2a, 0, S0, 'Black sneakers', 'סניקרס שחורות'),
  cl('shoes_boots_brown', 'shoes', 'boot', 0x7a4a2b, 0, S0, 'Brown boots', 'מגפיים חומים'),
  cl('shoes_sandals', 'shoes', 'sandal', 0xc98a5a, 0, S0, 'Sandals', 'סנדלים'),
  cl('shoes_flats_red', 'shoes', 'loafer', 0xd9473b, 0, S0, 'Red flats', 'נעלי בובה אדומות'),
  // ---- starter accessories
  cl('hat_cap_blue', 'hat', 'cap', 0x3a6ff7, 0, S0, 'Blue cap', 'כובע מצחייה כחול'),
  cl('hat_beret', 'hat', 'beret', 0xd9473b, 0, S0, 'Red beret', 'כומתה אדומה'),
  cl('hat_headband', 'hat', 'headband', 0xff8fb4, 0, S0, 'Pink headband', 'קשת ורודה'),
  cl('hat_bow', 'hat', 'bow', 0xffffff, 0, S0, 'White hair bow', 'פפיון לשיער'),
  cl('glasses_square', 'glasses', 'square', 0x2b2350, 0, S0, 'Square glasses', 'משקפיים מרובעים'),
  cl('bag_tote', 'bag', 'tote', 0xf3e6cf, 0, S0, 'Canvas tote', 'תיק בד'),
  cl('neck_pendant', 'necklace', 'pendant', 0xd9d9e3, 0, S0, 'Silver pendant', 'תליון כסף'),
  cl('ear_studs', 'earrings', 'studs', 0xffffff, 0, S0, 'Pearl studs', 'עגילי פנינה'),
  cl('acc_watch', 'acc', 'watch', 0x2b2350, 0, S0, 'Smart watch', 'שעון חכם'),
  cl('acc_scarf_red', 'acc', 'scarf', 0xd9473b, 0, { ...S0, pattern: 'knit' }, 'Red scarf', 'צעיף אדום'),
  // ---- starter: new looks
  cl('top_polo_mint', 'top', 'polo', 0x8fe3c4, 0, S0, 'Mint polo', 'חולצת פולו מנטה'),
  cl('top_turtle_black', 'top', 'turtleneck', 0x2b2b33, 0, S0, 'Black turtleneck', 'גולף שחור'),
  cl('top_off_white', 'top', 'offshoulder', 0xfff4f8, 0, S0, 'Off-shoulder top', 'חולצת כתפיים חשופות'),
  cl('top_sailor_white', 'top', 'sailor', 0xffffff, 0, S0, 'Sailor top', 'חולצת מלחים'),
  cl('top_raglan_blue', 'top', 'raglan', 0xf7f7fb, 0, S0, 'Baseball tee', 'חולצת בייסבול'),
  cl('top_vest_green', 'top', 'sweatervest', 0x4f8f6a, 0, { ...S0, pattern: 'knit' }, 'Sweater vest', 'אפודת סריג'),
  cl('top_pinafore_red', 'top', 'pinafore', 0xc8505a, 0, S0, 'Pinafore dress', 'שמלת סרפן'),
  cl('top_maxi_lilac', 'top', 'maxi', 0xb69cff, 0, S0, 'Lilac maxi dress', 'שמלת מקסי לילך'),
  cl('bot_wide_cream', 'bottom', 'wide', 0xf0e6d2, 0, S0, 'Cream wide pants', 'מכנסיים רחבים שמנת'),
  cl('bot_flare_denim', 'bottom', 'flare', 0x4a6db0, 0, { ...S0, pattern: 'denim' }, 'Flared jeans', 'ג׳ינס מתרחב'),
  cl('bot_overalls', 'bottom', 'overalls', 0x4f76bd, 0, { ...S0, pattern: 'denim' }, 'Denim overalls', 'סרבל ג׳ינס'),
  cl('bot_tutu_pink', 'bottom', 'tutu', 0xffa9cf, 0, S0, 'Pink tutu', 'חצאית טוטו ורודה'),
  cl('coat_varsity', 'coat', 'varsity', 0x2f4a9c, 0, S0, 'Varsity jacket', 'ג׳קט קולג׳'),
  cl('coat_puffvest', 'coat', 'puffvest', 0x2ec4b6, 0, S0, 'Puffer vest', 'וסט פוך'),
  cl('coat_cape', 'coat', 'cape', 0x7c5cff, 0, S0, 'Hero cape', 'גלימת גיבורים'),
  cl('shoes_platform', 'shoes', 'platform', 0xffc2dc, 0, S0, 'Pink platforms', 'נעלי פלטפורמה ורודות'),
  cl('shoes_mary', 'shoes', 'maryjane', 0x26262e, 0, S0, 'Mary Janes', 'נעלי מרי ג׳יין'),
  cl('shoes_ballet', 'shoes', 'ballet', 0xffb7d0, 0, S0, 'Ballet shoes', 'נעלי בלט'),
  cl('shoes_bunny', 'shoes', 'slipper', 0xf7f2ff, 0, S0, 'Bunny slippers', 'נעלי בית ארנב'),
  cl('hat_catears', 'hat', 'catears', 0x3a3450, 0, S0, 'Cat ears', 'אוזני חתול'),
  cl('hat_flowers', 'hat', 'flowercrown', 0xff8fb4, 0, S0, 'Flower crown', 'זר פרחים לראש'),
  cl('hat_clips', 'hat', 'clips', 0xffd34e, 0, S0, 'Hair clips', 'סיכות לשיער'),
  cl('hat_headphones', 'hat', 'headphones', 0xff5c8a, 0, S0, 'Headphones', 'אוזניות'),
  cl('glasses_star', 'glasses', 'star', 0xffb52e, 0, S0, 'Star glasses', 'משקפי כוכבים'),
  cl('glasses_round_black', 'glasses', 'round', 0x26262e, 0, S0, 'Round glasses', 'משקפיים עגולים שחורים'),
  cl('bag_fanny', 'bag', 'fannypack', 0xff7f6e, 0, S0, 'Belt bag', 'פאוץ׳'),
  cl('bag_wings', 'bag', 'wings', 0x9fd8ff, 0, S0, 'Fairy wings', 'כנפי פיה'),
  cl('neck_beads', 'necklace', 'beads', 0xff6f91, 0, S0, 'Colourful beads', 'שרשרת חרוזים'),
  cl('neck_choker', 'necklace', 'choker', 0x26262e, 0, S0, 'Heart choker', 'צ׳וקר לב'),
  cl('ear_stars', 'earrings', 'starear', 0xffd34e, 0, S0, 'Star earrings', 'עגילי כוכבים'),
  cl('acc_tie_navy', 'acc', 'tie', 0x2b3a67, 0, { ...S0, pattern: 'stripes' }, 'Striped tie', 'עניבת פסים'),
  cl('acc_lei', 'acc', 'lei', 0xff7eb6, 0, S0, 'Flower garland', 'שרשרת פרחים'),
  // socks and hands
  cl('sock_ankle_white', 'socks', 'ankle', 0xffffff, 0, S0, 'White ankle socks', 'גרביים קצרים לבנים'),
  cl('sock_crew_white', 'socks', 'crew', 0xfafafa, 0, S0, 'Sporty socks', 'גרביים ספורטיביים'),
  cl('sock_knee_navy', 'socks', 'knee', 0x2b3a67, 0, S0, 'Navy knee socks', 'גרבי ברך כחולים'),
  cl('sock_thigh_stripe', 'socks', 'thigh', 0xff7eb6, 0, { ...S0, pattern: 'stripes' }, 'Striped long socks', 'גרביונים ארוכים מפוספסים'),
  cl('sock_tights_black', 'socks', 'tights', 0x2b2733, 0, S0, 'Black tights', 'טייטס שחור'),
  cl('sock_warm_grey', 'socks', 'legwarmer', 0xc9c3d6, 0, { ...S0, pattern: 'knit' }, 'Leg warmers', 'מחממי רגליים'),
  cl('hand_beads', 'hands', 'beads', 0x4aa8ff, 0, S0, 'Bead bracelets', 'צמידי חרוזים'),
  cl('hand_gloves_red', 'hands', 'gloves', 0xd9473b, 0, S0, 'Red gloves', 'כפפות אדומות'),
  cl('hand_sweat', 'hands', 'sweatband', 0xffffff, 0, S0, 'Sweatbands', 'מגיני זיעה'),
  // ---- Lumora Mall
  cl('top_hoodie_lilac', 'top', 'hoodie', 0xb69cff, 25, { shop: 'mall' }, 'Lilac hoodie', 'קפוצ׳ון לילך'),
  cl('top_jacket_denim', 'top', 'jacket', 0x5577aa, 35, { shop: 'mall', pattern: 'denim' }, 'Denim jacket top', 'חולצת ג׳ינס'),
  cl('top_dress_sun', 'top', 'dress', 0xffd34e, 30, { shop: 'mall' }, 'Sunflower dress', 'שמלת חמנייה'),
  cl('top_sweater_stripe', 'top', 'sweater', 0x3fb6ff, 28, { shop: 'mall', pattern: 'stripes' }, 'Striped sweater', 'סוודר פסים'),
  cl('bot_pants_black', 'bottom', 'pants', 0x222222, 18, { shop: 'mall' }, 'Black pants', 'מכנסיים שחורים'),
  cl('bot_mini_denim', 'bottom', 'mini', 0x5b7fc0, 16, { shop: 'mall', pattern: 'denim' }, 'Denim mini skirt', 'חצאית מיני ג׳ינס'),
  cl('coat_trench', 'coat', 'trench', 0xc8a77a, 60, { shop: 'mall' }, 'Trench coat', 'מעיל טרנץ׳'),
  cl('shoes_red', 'shoes', 'sneaker', 0xe8384f, 20, { shop: 'mall' }, 'Red sneakers', 'סניקרס אדומות'),
  cl('shoes_heels', 'shoes', 'heels', 0x26262e, 32, { shop: 'mall' }, 'Black heels', 'נעלי עקב שחורות'),
  cl('bag_backpack', 'bag', 'backpack', 0xff8a3d, 22, { shop: 'mall' }, 'Orange backpack', 'תיק גב כתום'),
  cl('bag_cross', 'bag', 'crossbody', 0x7c5cff, 24, { shop: 'mall' }, 'Purple crossbody', 'תיק צד סגול'),
  cl('glasses_round', 'glasses', 'round', 0x333333, 12, { shop: 'mall' }, 'Round glasses', 'משקפיים עגולים'),
  cl('glasses_cat', 'glasses', 'cateye', 0xff5c8a, 15, { shop: 'mall' }, 'Cat-eye glasses', 'משקפי חתול'),
  cl('ear_hoops', 'earrings', 'hoops', 0xffd34e, 18, { shop: 'mall' }, 'Gold hoops', 'עגילי חישוק זהב'),
  // ---- Urban Drip
  cl('top_hoodie_black', 'top', 'hoodie', 0x2b2b33, 22, { shop: 'street' }, 'Black hoodie', 'קפוצ׳ון שחור'),
  cl('top_tee_neon', 'top', 'tee', 0x9dff3a, 10, { shop: 'street' }, 'Neon tee', 'חולצת ניאון'),
  cl('top_tee_camo', 'top', 'tee', 0x6b7d4a, 14, { shop: 'street', pattern: 'camo' }, 'Camo tee', 'חולצת הסוואה'),
  cl('bot_cargo', 'bottom', 'cargo', 0x6b7d4a, 20, { shop: 'street' }, 'Cargo pants', 'מכנסי דגמ״ח'),
  cl('coat_leather', 'coat', 'leather', 0x2b2b33, 70, { shop: 'street' }, 'Leather jacket', 'מעיל עור'),
  cl('hat_cap_red', 'hat', 'cap', 0xe63946, 8, { shop: 'street' }, 'Red cap', 'כובע מצחייה אדום'),
  cl('hat_beanie', 'hat', 'beanie', 0x4c6ef5, 8, { shop: 'street' }, 'Blue beanie', 'כובע גרב כחול'),
  cl('hat_bucket', 'hat', 'bucket', 0xf2d16b, 10, { shop: 'street' }, 'Yellow bucket hat', 'כובע טמבל צהוב'),
  cl('shoes_high', 'shoes', 'hightop', 0x7b2ff7, 28, { shop: 'street' }, 'Purple high-tops', 'סניקרס גבוהות סגולות'),
  cl('acc_bowtie', 'acc', 'bowtie', 0xe8384f, 9, { shop: 'street', pattern: 'dots' }, 'Dotted bow tie', 'עניבת פרפר מנוקדת'),
  // ---- Lumi Couture (luxury)
  cl('top_dress_gold', 'top', 'gown', 0xe6c35c, 180, { shop: 'boutique', rare: true, pattern: 'sequin' }, 'Golden gala gown', 'שמלת ערב זהובה'),
  cl('top_gown_rose', 'top', 'gown', 0xff8fb4, 160, { shop: 'boutique', rare: true }, 'Rose ball gown', 'שמלת נשף ורודה'),
  cl('top_jacket_white', 'coat', 'blazer', 0xf8f4ec, 140, { shop: 'boutique' }, 'Ivory blazer', 'בלייזר שמנת'),
  // evening clothes for premieres
  cl('coat_tux_black', 'coat', 'blazer', 0x17171d, 150, { shop: 'boutique', rare: true }, 'Black dinner jacket', 'ז׳קט ערב שחור', { tag: 'new' }),
  cl('coat_tux_gold', 'coat', 'blazer', 0xd9a92f, 190, { shop: 'boutique', rare: true, pattern: 'sequin' }, 'Golden dinner jacket', 'ז׳קט ערב זהוב', { tag: 'new' }),
  cl('top_gown_black', 'top', 'gown', 0x1a1a22, 185, { shop: 'boutique', rare: true, pattern: 'sequin' }, 'Black star gown', 'שמלת ערב שחורה נוצצת', { tag: 'new' }),
  cl('top_gown_white', 'top', 'gown', 0xf6f7ff, 180, { shop: 'boutique', rare: true }, 'White silk gown', 'שמלת משי לבנה', { tag: 'new' }),
  cl('acc_bow_black', 'acc', 'bowtie', 0x17171d, 30, { shop: 'boutique' }, 'Black bow tie', 'עניבת פרפר שחורה', { tag: 'new' }),
  cl('acc_bow_gold', 'acc', 'bowtie', 0xd9a92f, 35, { shop: 'boutique' }, 'Golden bow tie', 'עניבת פרפר זהובה', { tag: 'new' }),
  cl('coat_blazer_navy', 'coat', 'blazer', 0x2b3a67, 120, { shop: 'boutique' }, 'Navy blazer', 'בלייזר כחול כהה'),
  cl('neck_pearl', 'necklace', 'necklace', 0xfffaf0, 120, { shop: 'boutique' }, 'Pearl necklace', 'שרשרת פנינים'),
  cl('neck_gold', 'necklace', 'necklace', 0xffd700, 160, { shop: 'boutique', rare: true }, 'Gold chain', 'שרשרת זהב'),
  cl('ear_drops', 'earrings', 'drops', 0x9be7ff, 110, { shop: 'boutique', rare: true }, 'Crystal drops', 'עגילי קריסטל'),
  cl('glasses_sun_gold', 'glasses', 'sun', 0xc9a227, 90, { shop: 'boutique' }, 'Gold sunglasses', 'משקפי שמש זהב'),
  cl('bag_lux', 'bag', 'handbag', 0xf2e6d9, 150, { shop: 'boutique' }, 'Beige luxury bag', 'תיק יוקרה בז׳'),
  cl('shoes_heels_gold', 'shoes', 'heels', 0xe6c35c, 130, { shop: 'boutique' }, 'Golden heels', 'עקבים זהובים'),
  // ---- Wave Riders
  cl('top_tee_tropic', 'top', 'tee', 0x2ec4b6, 12, { shop: 'surf', pattern: 'floral' }, 'Tropic tee', 'חולצה טרופית'),
  cl('bot_shorts_wave', 'bottom', 'shorts', 0x1d7cf2, 10, { shop: 'surf' }, 'Wave shorts', 'מכנסי גלים'),
  cl('hat_sun', 'hat', 'sunhat', 0xf4e1a6, 14, { shop: 'surf' }, 'Straw sun hat', 'כובע קש'),
  cl('glasses_sun', 'glasses', 'sun', 0x111111, 10, { shop: 'surf' }, 'Sunglasses', 'משקפי שמש'),
  cl('glasses_heart', 'glasses', 'heart', 0xff5c8a, 12, { shop: 'surf' }, 'Heart sunglasses', 'משקפי לבבות'),
  cl('shoes_flip', 'shoes', 'flip', 0xffc845, 6, { shop: 'surf' }, 'Yellow flip-flops', 'כפכפים צהובים'),
  // ---- Lumora Mall: new season
  cl('top_tee_lemon', 'top', 'tee', 0xffe066, 9, { shop: 'mall' }, 'Lemon tee', 'חולצת לימון'),
  cl('top_blouse_sky', 'top', 'blouse', 0xbfe3ff, 22, { shop: 'mall', pattern: 'floral' }, 'Sky flower blouse', 'חולצה פרחונית תכלת'),
  cl('top_crop_mint', 'top', 'crop', 0x8fe3c4, 14, { shop: 'mall' }, 'Mint crop top', 'חולצת בטן מנטה'),
  cl('top_long_stripe', 'top', 'longsleeve', 0xff5c8a, 18, { shop: 'mall', pattern: 'stripes' }, 'Striped long sleeve', 'חולצה ארוכה מפוספסת'),
  cl('top_dress_lav', 'top', 'dress', 0xc3b1ff, 34, { shop: 'mall', pattern: 'dots' }, 'Lavender dot dress', 'שמלת נקודות לבנדר', { tag: 'new' }),
  cl('top_mini_red', 'top', 'minidress', 0xe63946, 36, { shop: 'mall' }, 'Red party dress', 'שמלת מסיבה אדומה'),
  cl('top_sweater_pink', 'top', 'sweater', 0xffb3d1, 26, { shop: 'mall', pattern: 'knit' }, 'Cotton candy sweater', 'סוודר צמר גפן'),
  cl('bot_skirt_lilac', 'bottom', 'pleated', 0xb69cff, 18, { shop: 'mall' }, 'Lilac pleated skirt', 'חצאית קפלים לילך'),
  cl('bot_long_floral', 'bottom', 'longskirt', 0xfff4f8, 24, { shop: 'mall', pattern: 'floral' }, 'Floral maxi skirt', 'חצאית מקסי פרחונית'),
  cl('bot_jeans_white', 'bottom', 'pants', 0xf4f4f8, 22, { shop: 'mall' }, 'White jeans', 'ג׳ינס לבן'),
  cl('coat_cardigan_mint', 'coat', 'cardigan', 0x9ae6b4, 32, { shop: 'mall', pattern: 'knit' }, 'Mint cardigan', 'קרדיגן מנטה'),
  cl('coat_puffer_lilac', 'coat', 'puffer', 0xc3b1ff, 55, { shop: 'mall' }, 'Lilac puffer', 'מעיל פוך לילך'),
  cl('shoes_boots_white', 'shoes', 'boot', 0xf4f4f8, 38, { shop: 'mall' }, 'White boots', 'מגפיים לבנים'),
  cl('shoes_loafer_black', 'shoes', 'loafer', 0x26262e, 24, { shop: 'mall' }, 'Black loafers', 'מוקסינים שחורים'),
  cl('hat_beret_pink', 'hat', 'beret', 0xff9ec7, 12, { shop: 'mall' }, 'Pink beret', 'כומתה ורודה'),
  cl('bag_tote_stripe', 'bag', 'tote', 0x3fb6ff, 16, { shop: 'mall', pattern: 'stripes' }, 'Striped tote', 'תיק בד מפוספס'),
  cl('neck_pendant_gold', 'necklace', 'pendant', 0xffd34e, 20, { shop: 'mall' }, 'Gold heart pendant', 'תליון לב זהב'),
  cl('acc_watch_rose', 'acc', 'watch', 0xff9ec7, 26, { shop: 'mall' }, 'Rose watch', 'שעון ורוד'),
  // ---- Urban Drip: new drop
  cl('top_hoodie_neon', 'top', 'hoodie', 0x9dff3a, 26, { shop: 'street' }, 'Neon hoodie', 'קפוצ׳ון ניאון', { tag: 'new' }),
  cl('top_hoodie_camo', 'top', 'hoodie', 0x6b7d4a, 28, { shop: 'street', pattern: 'camo' }, 'Camo hoodie', 'קפוצ׳ון הסוואה'),
  cl('top_tank_red', 'top', 'tank', 0xe63946, 9, { shop: 'street' }, 'Red tank', 'גופייה אדומה'),
  cl('top_shirt_check', 'top', 'shirt', 0x26262e, 20, { shop: 'street', pattern: 'plaid' }, 'Check flannel', 'פלנל משובץ'),
  cl('bot_cargo_black', 'bottom', 'cargo', 0x2b2b33, 22, { shop: 'street' }, 'Black cargos', 'דגמ״ח שחור'),
  cl('bot_joggers_navy', 'bottom', 'joggers', 0x1d3557, 16, { shop: 'street' }, 'Navy joggers', 'טרנינג כחול'),
  cl('bot_shorts_camo', 'bottom', 'shorts', 0x6b7d4a, 14, { shop: 'street', pattern: 'camo' }, 'Camo shorts', 'מכנסיים קצרים הסוואה'),
  cl('coat_denim_black', 'coat', 'jacket', 0x2b2b33, 45, { shop: 'street', pattern: 'denim' }, 'Black denim jacket', 'ג׳קט ג׳ינס שחור'),
  cl('shoes_high_red', 'shoes', 'hightop', 0xe63946, 30, { shop: 'street' }, 'Red high-tops', 'סניקרס גבוהות אדומות'),
  cl('shoes_high_white', 'shoes', 'hightop', 0xf4f4f8, 30, { shop: 'street' }, 'White high-tops', 'סניקרס גבוהות לבנות'),
  cl('hat_beanie_pink', 'hat', 'beanie', 0xff7eb6, 8, { shop: 'street' }, 'Pink beanie', 'כובע גרב ורוד'),
  cl('hat_cap_black', 'hat', 'cap', 0x26262e, 9, { shop: 'street' }, 'Black cap', 'כובע מצחייה שחור'),
  cl('bag_back_black', 'bag', 'backpack', 0x2b2b33, 20, { shop: 'street' }, 'Black backpack', 'תיק גב שחור'),
  cl('glasses_sun_neon', 'glasses', 'sun', 0x9dff3a, 14, { shop: 'street' }, 'Neon shades', 'משקפי ניאון'),
  // ---- Lumi Couture: haute couture
  cl('top_gown_night', 'top', 'gown', 0x1d3557, 190, { shop: 'boutique', rare: true, pattern: 'sequin' }, 'Midnight sequin gown', 'שמלת פאייטים לילית', { tag: 'new' }),
  cl('top_gown_emerald', 'top', 'gown', 0x2a9d8f, 170, { shop: 'boutique', rare: true }, 'Emerald gown', 'שמלת אמרלד'),
  cl('top_mini_silver', 'top', 'minidress', 0xd9d9e3, 120, { shop: 'boutique', pattern: 'sequin' }, 'Silver cocktail dress', 'שמלת קוקטייל כסופה'),
  cl('top_blouse_silk', 'top', 'blouse', 0xfff1e0, 90, { shop: 'boutique' }, 'Silk blouse', 'חולצת משי'),
  cl('coat_trench_black', 'coat', 'trench', 0x26262e, 160, { shop: 'boutique' }, 'Black trench', 'טרנץ׳ שחור'),
  cl('coat_blazer_rose', 'coat', 'blazer', 0xffb3c7, 130, { shop: 'boutique' }, 'Rose blazer', 'בלייזר ורוד'),
  cl('shoes_heels_red', 'shoes', 'heels', 0xc1121f, 110, { shop: 'boutique' }, 'Red soles heels', 'עקבים אדומים'),
  cl('shoes_heels_silver', 'shoes', 'heels', 0xd9d9e3, 120, { shop: 'boutique', rare: true }, 'Crystal heels', 'עקבי קריסטל'),
  cl('bag_lux_black', 'bag', 'handbag', 0x26262e, 170, { shop: 'boutique', rare: true }, 'Black quilted bag', 'תיק מרופד שחור'),
  cl('bag_lux_pink', 'bag', 'handbag', 0xffb3c7, 150, { shop: 'boutique' }, 'Blush handbag', 'תיק יד ורוד'),
  cl('ear_drops_ruby', 'earrings', 'drops', 0xe63946, 130, { shop: 'boutique', rare: true }, 'Ruby drops', 'עגילי רובי'),
  cl('ear_hoops_silver', 'earrings', 'hoops', 0xd9d9e3, 90, { shop: 'boutique' }, 'Silver hoops', 'עגילי חישוק כסף'),
  cl('neck_emerald', 'necklace', 'necklace', 0x2a9d8f, 180, { shop: 'boutique', rare: true }, 'Emerald necklace', 'שרשרת אמרלד'),
  cl('glasses_cat_gold', 'glasses', 'cateye', 0xd4af37, 95, { shop: 'boutique' }, 'Gold cat-eye', 'משקפי חתול זהב'),
  cl('acc_watch_gold', 'acc', 'watch', 0xd4af37, 140, { shop: 'boutique' }, 'Gold watch', 'שעון זהב'),
  // ---- Wave Riders: summer drop
  cl('top_tank_wave', 'top', 'tank', 0x3fb6ff, 9, { shop: 'surf', pattern: 'stripes' }, 'Wave tank', 'גופיית גלים'),
  cl('top_crop_coral', 'top', 'crop', 0xff7f6e, 10, { shop: 'surf' }, 'Coral crop', 'חולצת בטן אלמוג'),
  cl('top_dress_tropic', 'top', 'dress', 0x2ec4b6, 22, { shop: 'surf', pattern: 'floral' }, 'Tropical sundress', 'שמלה טרופית', { tag: 'new' }),
  cl('top_shirt_hawaii', 'top', 'shirt', 0xff8a3d, 16, { shop: 'surf', pattern: 'floral' }, 'Hawaiian shirt', 'חולצת הוואי'),
  cl('bot_shorts_pink', 'bottom', 'shorts', 0xff9ec7, 10, { shop: 'surf' }, 'Pink board shorts', 'מכנסי גלישה ורודים'),
  cl('bot_skirt_sun', 'bottom', 'skirt', 0xffd34e, 12, { shop: 'surf' }, 'Sunny skirt', 'חצאית שמש'),
  cl('hat_sun_pink', 'hat', 'sunhat', 0xffc2d6, 16, { shop: 'surf' }, 'Pink sun hat', 'כובע שמש ורוד'),
  cl('hat_bucket_wave', 'hat', 'bucket', 0x3fb6ff, 11, { shop: 'surf', pattern: 'stripes' }, 'Wave bucket hat', 'כובע טמבל גלים'),
  cl('glasses_round_sun', 'glasses', 'round', 0xff8a3d, 12, { shop: 'surf' }, 'Round sunnies', 'משקפי שמש עגולים'),
  cl('shoes_flip_pink', 'shoes', 'flip', 0xff7eb6, 6, { shop: 'surf' }, 'Pink flip-flops', 'כפכפים ורודים'),
  cl('shoes_sandal_white', 'shoes', 'sandal', 0xf4f4f8, 12, { shop: 'surf' }, 'White sandals', 'סנדלים לבנים'),
  cl('bag_tote_beach', 'bag', 'tote', 0xffe066, 12, { shop: 'surf', pattern: 'stripes' }, 'Beach tote', 'תיק חוף'),
  cl('neck_shell', 'necklace', 'pendant', 0xffe3c9, 9, { shop: 'surf' }, 'Shell pendant', 'תליון צדף'),
  // ---- new styles in the shops
  cl('top_polo_navy', 'top', 'polo', 0x1d3557, 18, { shop: 'mall' }, 'Navy polo', 'חולצת פולו כחולה', { tag: 'new' }),
  cl('top_turtle_red', 'top', 'turtleneck', 0xc1323b, 24, { shop: 'mall' }, 'Red turtleneck', 'גולף אדום'),
  cl('top_sailor_blue', 'top', 'sailor', 0x9fd0ff, 26, { shop: 'mall' }, 'Sky sailor top', 'חולצת מלחים תכלת'),
  cl('top_vest_check', 'top', 'sweatervest', 0xe0a24a, 28, { shop: 'mall', pattern: 'plaid' }, 'Checked sweater vest', 'אפודה משובצת', { tag: 'new' }),
  cl('top_pinafore_denim', 'top', 'pinafore', 0x5b7fc0, 38, { shop: 'mall', pattern: 'denim' }, 'Denim pinafore', 'סרפן ג׳ינס'),
  cl('bot_wide_navy', 'bottom', 'wide', 0x33415f, 26, { shop: 'mall' }, 'Navy wide pants', 'מכנסיים רחבים כחולים'),
  cl('bot_tiered', 'bottom', 'tiered', 0xffc6a8, 28, { shop: 'mall' }, 'Tiered skirt', 'חצאית קומות', { tag: 'new' }),
  cl('bot_overalls_pink', 'bottom', 'overalls', 0xffa3c4, 36, { shop: 'mall' }, 'Pink overalls', 'סרבל ורוד'),
  cl('coat_parka', 'coat', 'parka', 0x7a8a5a, 72, { shop: 'mall' }, 'Fur hood parka', 'פארקה עם פרווה', { tag: 'new' }),
  cl('shoes_mary_red', 'shoes', 'maryjane', 0xc1323b, 26, { shop: 'mall' }, 'Red Mary Janes', 'נעלי מרי ג׳יין אדומות'),
  cl('shoes_bunny_pink', 'shoes', 'slipper', 0xffb3cf, 14, { shop: 'mall' }, 'Pink bunny slippers', 'נעלי ארנב ורודות'),
  cl('hat_bunny', 'hat', 'bunnyears', 0xffffff, 14, { shop: 'mall' }, 'Bunny ears', 'אוזני ארנב'),
  cl('hat_catears_pink', 'hat', 'catears', 0xff9ec7, 13, { shop: 'mall' }, 'Pink cat ears', 'אוזני חתול ורודות'),
  cl('bag_bear', 'bag', 'bearpack', 0xb07a4a, 34, { shop: 'mall' }, 'Teddy backpack', 'תיק גב דובי', { tag: 'new' }),
  cl('bag_heart', 'bag', 'heartbag', 0xff5c8a, 26, { shop: 'mall' }, 'Heart bag', 'תיק לב'),
  cl('ear_hearts', 'earrings', 'heartear', 0xff5c8a, 14, { shop: 'mall' }, 'Heart earrings', 'עגילי לבבות'),
  cl('neck_star', 'necklace', 'pendant', 0xffd34e, 22, { shop: 'mall' }, 'Star pendant', 'תליון כוכב'),
  cl('sock_knee_white', 'socks', 'knee', 0xf7f7fb, 7, { shop: 'mall' }, 'White knee socks', 'גרבי ברך לבנים'),
  cl('sock_tights_rose', 'socks', 'tights', 0xe59ab5, 11, { shop: 'mall' }, 'Rose tights', 'טייטס ורוד'),
  cl('sock_warm_pink', 'socks', 'legwarmer', 0xff9ec7, 12, { shop: 'mall', pattern: 'knit' }, 'Pink leg warmers', 'מחממי רגליים ורודים'),
  cl('hand_gloves_mall', 'hands', 'gloves', 0xc3b1ff, 12, { shop: 'mall' }, 'Lilac gloves', 'כפפות לילך'),
  cl('acc_kerchief', 'acc', 'neckerchief', 0xe8384f, 10, { shop: 'mall', pattern: 'dots' }, 'Dotted neckerchief', 'מטפחת צוואר מנוקדת'),
  cl('top_jersey_red', 'top', 'jersey', 0xd8343f, 24, { shop: 'street' }, 'Team jersey', 'חולצת קבוצה', { tag: 'new' }),
  cl('top_jersey_black', 'top', 'jersey', 0x26262e, 24, { shop: 'street' }, 'Black jersey', 'חולצת קבוצה שחורה'),
  cl('top_raglan_red', 'top', 'raglan', 0xf4e3b0, 16, { shop: 'street' }, 'Retro baseball tee', 'חולצת בייסבול רטרו'),
  cl('bot_wide_cargo', 'bottom', 'wide', 0x6b7d4a, 28, { shop: 'street' }, 'Baggy olive pants', 'מכנסי באגי זית'),
  cl('coat_varsity_red', 'coat', 'varsity', 0xb92f3c, 58, { shop: 'street' }, 'Red varsity jacket', 'ג׳קט קולג׳ אדום', { tag: 'new' }),
  cl('coat_puffvest_black', 'coat', 'puffvest', 0x2b2b33, 44, { shop: 'street' }, 'Black puffer vest', 'וסט פוך שחור'),
  cl('shoes_platform_black', 'shoes', 'platform', 0x2b2b33, 34, { shop: 'street' }, 'Black platforms', 'פלטפורמות שחורות'),
  cl('hat_bandana', 'hat', 'bandana', 0xd8343f, 9, { shop: 'street', pattern: 'dots' }, 'Red bandana', 'בנדנה אדומה'),
  cl('hat_headphones_neon', 'hat', 'headphones', 0x9dff3a, 26, { shop: 'street' }, 'Neon headphones', 'אוזניות ניאון'),
  cl('bag_fanny_black', 'bag', 'fannypack', 0x2b2b33, 16, { shop: 'street' }, 'Black belt bag', 'פאוץ׳ שחור'),
  cl('sock_crew_black', 'socks', 'crew', 0x2b2b33, 6, { shop: 'street' }, 'Black crew socks', 'גרביים שחורים'),
  cl('hand_sweat_red', 'hands', 'sweatband', 0xe63946, 6, { shop: 'street' }, 'Red sweatbands', 'מגיני זיעה אדומים'),
  cl('top_maxi_rose', 'top', 'maxi', 0xe88aa5, 140, { shop: 'boutique' }, 'Rose maxi dress', 'שמלת מקסי ורודה', { tag: 'new' }),
  cl('top_tutudress', 'top', 'tutudress', 0xd9b8ff, 150, { shop: 'boutique', rare: true }, 'Ballerina dress', 'שמלת בלרינה', { tag: 'new' }),
  cl('top_off_silk', 'top', 'offshoulder', 0xc1121f, 85, { shop: 'boutique' }, 'Silk off-shoulder top', 'חולצת כתפיים ממשי'),
  cl('coat_cape_velvet', 'coat', 'cape', 0x8a1f3d, 150, { shop: 'boutique', rare: true }, 'Velvet cape', 'גלימת קטיפה'),
  cl('shoes_tallboot', 'shoes', 'tallboot', 0x2b2229, 125, { shop: 'boutique' }, 'Tall leather boots', 'מגפי עור גבוהים', { tag: 'new' }),
  cl('hat_tiara', 'hat', 'tiara', 0xe9e4f5, 160, { shop: 'boutique', rare: true }, 'Crystal tiara', 'נזר קריסטל', { tag: 'new' }),
  cl('glasses_aviator', 'glasses', 'aviator', 0xd4af37, 85, { shop: 'boutique' }, 'Gold aviators', 'משקפי טייסים זהב'),
  cl('hand_bangles', 'hands', 'bangles', 0xffd34e, 80, { shop: 'boutique' }, 'Gold bangles', 'צמידי זהב'),
  cl('hand_gloves_silk', 'hands', 'gloves', 0xf7f2ff, 70, { shop: 'boutique' }, 'Silk gloves', 'כפפות משי'),
  cl('acc_tie_silk', 'acc', 'tie', 0x8a1f3d, 60, { shop: 'boutique' }, 'Silk tie', 'עניבת משי'),
  cl('hat_cowboy', 'hat', 'cowboy', 0xb07a4a, 18, { shop: 'surf' }, 'Cowboy hat', 'כובע בוקרים', { tag: 'new' }),
  cl('hat_flowers_sea', 'hat', 'flowercrown', 0x4aa8ff, 13, { shop: 'surf' }, 'Sea flower crown', 'זר פרחי ים'),
  cl('acc_lei_blue', 'acc', 'lei', 0x4aa8ff, 9, { shop: 'surf' }, 'Blue garland', 'שרשרת פרחים כחולה'),
  cl('hand_beads_sea', 'hands', 'beads', 0x2ec4b6, 6, { shop: 'surf' }, 'Sea bead bracelets', 'צמידי חרוזי ים'),
  // ---- rewards
  cl('hat_crown', 'hat', 'crown', 0xffd700, 0, { reward: true, rare: true }, 'Fair crown', 'כתר היריד'),
  cl('hat_party', 'hat', 'party', 0xff5c9a, 0, { reward: true }, 'Party hat', 'כובע מסיבה'),
  cl('hat_top', 'hat', 'tophat', 0x26262e, 0, { reward: true, rare: true }, 'Magician’s top hat', 'צילינדר של קוסם'),
  cl('top_tee_city', 'top', 'tee', 0x7c5cff, 0, { reward: true }, 'Lumora tee', 'חולצת לומורה'),
];
// ---- colourways: every shop item also comes in several colours / prints, so each store has a full rack
const STYLE_NAME = {
  polo: ['Polo', 'חולצת פולו'], turtleneck: ['Turtleneck', 'גולף'], offshoulder: ['Off-shoulder top', 'חולצת כתפיים'], sailor: ['Sailor top', 'חולצת מלחים'], raglan: ['Baseball tee', 'חולצת בייסבול'], sweatervest: ['Sweater vest', 'אפודת סריג'], jersey: ['Jersey', 'חולצת קבוצה'], pinafore: ['Pinafore', 'סרפן'], maxi: ['Maxi dress', 'שמלת מקסי'], tutudress: ['Ballerina dress', 'שמלת בלרינה'],
  wide: ['Wide pants', 'מכנסיים רחבים'], flare: ['Flared pants', 'מכנסיים מתרחבים'], overalls: ['Overalls', 'סרבל'], tutu: ['Tutu', 'חצאית טוטו'], tiered: ['Tiered skirt', 'חצאית קומות'],
  varsity: ['Varsity jacket', 'ג׳קט קולג׳'], puffvest: ['Puffer vest', 'וסט פוך'], cape: ['Cape', 'גלימה'], parka: ['Parka', 'פארקה'],
  platform: ['Platforms', 'נעלי פלטפורמה'], maryjane: ['Mary Janes', 'נעלי מרי ג׳יין'], ballet: ['Ballet shoes', 'נעלי בלט'], slipper: ['Bunny slippers', 'נעלי ארנב'], tallboot: ['Tall boots', 'מגפיים גבוהים'],
  catears: ['Cat ears', 'אוזני חתול'], bunnyears: ['Bunny ears', 'אוזני ארנב'], flowercrown: ['Flower crown', 'זר פרחים'], tiara: ['Tiara', 'נזר'], headphones: ['Headphones', 'אוזניות'], clips: ['Hair clips', 'סיכות לשיער'], cowboy: ['Cowboy hat', 'כובע בוקרים'], bandana: ['Bandana', 'בנדנה'],
  aviator: ['Aviators', 'משקפי טייסים'], star: ['Star glasses', 'משקפי כוכבים'], fannypack: ['Belt bag', 'פאוץ׳'], wings: ['Wings', 'כנפיים'], heartbag: ['Heart bag', 'תיק לב'], bearpack: ['Teddy backpack', 'תיק גב דובי'],
  starear: ['Star earrings', 'עגילי כוכבים'], heartear: ['Heart earrings', 'עגילי לבבות'], beads: ['Beads', 'חרוזים'], choker: ['Choker', 'צ׳וקר'], tie: ['Tie', 'עניבה'], lei: ['Flower garland', 'שרשרת פרחים'], neckerchief: ['Neckerchief', 'מטפחת צוואר'],
  ankle: ['Ankle socks', 'גרביים קצרים'], crew: ['Crew socks', 'גרביים'], knee: ['Knee socks', 'גרבי ברך'], thigh: ['Long socks', 'גרביונים ארוכים'], tights: ['Tights', 'טייטס'], legwarmer: ['Leg warmers', 'מחממי רגליים'],
  gloves: ['Gloves', 'כפפות'], bangles: ['Bangles', 'צמידים'], sweatband: ['Sweatbands', 'מגיני זיעה'],
  tee: ['Tee', 'חולצת טי'], tank: ['Tank top', 'גופייה'], longsleeve: ['Long sleeve', 'חולצה ארוכה'], shirt: ['Shirt', 'חולצה מכופתרת'], hoodie: ['Hoodie', 'קפוצ׳ון'],
  sweater: ['Sweater', 'סוודר'], crop: ['Crop top', 'חולצת בטן'], blouse: ['Blouse', 'חולצה מחויטת'], dress: ['Dress', 'שמלה'], minidress: ['Mini dress', 'שמלת מיני'], gown: ['Gown', 'שמלת ערב'],
  jacket: ['Jacket', 'ג׳קט'], pants: ['Pants', 'מכנסיים'], shorts: ['Shorts', 'מכנסיים קצרים'], skirt: ['Skirt', 'חצאית'], pleated: ['Pleated skirt', 'חצאית קפלים'],
  longskirt: ['Maxi skirt', 'חצאית מקסי'], leggings: ['Leggings', 'טייץ'], joggers: ['Joggers', 'מכנסי ריצה'], mini: ['Mini skirt', 'חצאית מיני'], cargo: ['Cargo pants', 'מכנסי דגמ״ח'],
  cardigan: ['Cardigan', 'קרדיגן'], puffer: ['Puffer', 'מעיל פוך'], trench: ['Trench coat', 'מעיל טרנץ׳'], leather: ['Leather jacket', 'מעיל עור'], blazer: ['Blazer', 'בלייזר'],
  sneaker: ['Sneakers', 'סניקרס'], boot: ['Boots', 'מגפיים'], sandal: ['Sandals', 'סנדלים'], loafer: ['Loafers', 'מוקסינים'], heels: ['Heels', 'נעלי עקב'], hightop: ['High-tops', 'סניקרס גבוהות'], flip: ['Flip-flops', 'כפכפים'],
  cap: ['Cap', 'כובע מצחייה'], beret: ['Beret', 'ברט'], headband: ['Headband', 'קשת'], bow: ['Hair bow', 'פפיון לשיער'], beanie: ['Beanie', 'כובע גרב'], bucket: ['Bucket hat', 'כובע טמבל'], sunhat: ['Sun hat', 'כובע שמש'],
  square: ['Square glasses', 'משקפיים מרובעים'], round: ['Round glasses', 'משקפיים עגולים'], cateye: ['Cat-eye glasses', 'משקפי חתול'], sun: ['Sunglasses', 'משקפי שמש'], heart: ['Heart glasses', 'משקפי לב'],
  tote: ['Tote bag', 'תיק בד'], backpack: ['Backpack', 'תיק גב'], crossbody: ['Crossbody bag', 'תיק צד'], handbag: ['Handbag', 'תיק יד'],
  pendant: ['Pendant', 'תליון'], necklace: ['Necklace', 'שרשרת'], studs: ['Stud earrings', 'עגילים צמודים'], hoops: ['Hoop earrings', 'עגילי חישוק'], drops: ['Drop earrings', 'עגילים נופלים'],
  watch: ['Watch', 'שעון'], scarf: ['Scarf', 'צעיף'], bowtie: ['Bow tie', 'עניבת פרפר'],
};
const SHADES = [[0xff5c8a, 'Pink', 'ורוד'], [0x7c5cff, 'Purple', 'סגול'], [0x3a86ff, 'Blue', 'כחול'], [0x2ec4b6, 'Teal', 'טורקיז'], [0x8fe3c4, 'Mint', 'מנטה'],
  [0xffd34e, 'Sunshine', 'צהוב'], [0xff8a3d, 'Tangerine', 'כתום'], [0xe63946, 'Cherry', 'דובדבן'], [0x26262e, 'Black', 'שחור'], [0xf4f4f8, 'White', 'לבן'], [0xc8a77a, 'Camel', 'קאמל'],
  [0x6b8f71, 'Olive', 'זית'], [0xc3b1ff, 'Lilac', 'לילך'], [0x9c6644, 'Cocoa', 'קקאו'], [0x1d3557, 'Navy', 'נייבי'], [0xffb3c7, 'Blush', 'ורוד עדין'], [0x9dff3a, 'Lime', 'ליים'], [0x8ecae6, 'Sky', 'תכלת']];
const METAL_SHADES = [[0xffd34e, 'Gold', 'זהב'], [0xd9d9e3, 'Silver', 'כסף'], [0xe8a598, 'Rose gold', 'זהב ורוד'], [0x2a9d8f, 'Emerald', 'אמרלד'], [0x3a86ff, 'Sapphire', 'ספיר'], [0xe63946, 'Ruby', 'רובי'], [0xc3b1ff, 'Amethyst', 'אמטיסט']];
const PRINTS = { top: [['stripes', 'Striped', 'פסים'], ['floral', 'Floral', 'פרחוני'], ['dots', 'Polka dot', 'נקודות'], ['plaid', 'Plaid', 'משבצות'], ['camo', 'Camo', 'הסוואה'], ['knit', 'Knit', 'סריג']],
  bottom: [['plaid', 'Plaid', 'משבצות'], ['camo', 'Camo', 'הסוואה'], ['denim', 'Denim', 'ג׳ינס'], ['stripes', 'Striped', 'פסים']], coat: [['plaid', 'Plaid', 'משבצות'], ['knit', 'Knit', 'סריג']],
  bag: [['stripes', 'Striped', 'פסים'], ['dots', 'Polka dot', 'נקודות'], ['sequin', 'Sequin', 'פאייטים']], hat: [['stripes', 'Striped', 'פסים'], ['knit', 'Knit', 'סריג'], ['dots', 'Polka dot', 'נקודות']] };
const METALLIC = new Set(['pendant', 'necklace', 'studs', 'hoops', 'drops', 'watch', 'crown', 'bangles', 'tiara']);
const near = (a, b) => { const d = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255]; const [x, y] = [d(a), d(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 70; };
{
  const base = CLOTHES.filter((c) => c.shop && !c.reward && !c.starter && STYLE_NAME[c.style]);
  let n = 0;
  for (const c of base) {
    const metal = METALLIC.has(c.style), pool = metal ? METAL_SHADES : SHADES;
    const count = ['necklace', 'earrings', 'acc', 'glasses', 'bag', 'hat'].includes(c.slot) ? 4 : 3;
    const [sen, she] = STYLE_NAME[c.style];
    let made = 0;
    for (let k = 0; made < count && k < pool.length; k++) {
      const [col, en, he] = pool[(n * 7 + k * 5) % pool.length];
      if (near(col, c.color) || CLOTHES.some((o) => o.style === c.style && o.shop === c.shop && o.color === col && !o.pattern)) continue;
      const pr = !metal && made === count - 1 && PRINTS[c.slot] ? PRINTS[c.slot][n % PRINTS[c.slot].length] : null;
      const v = { ...c, id: `${c.id}_v${made}`, color: col, pattern: pr ? pr[0] : c.pattern, tag: n % 9 === 0 ? 'new' : undefined, rare: undefined,
        price: Math.max(4, Math.round(c.price * (pr ? 1.15 : 1))), variantOf: c.id,
        name: { en: `${sen} · ${pr ? pr[1] + ' ' : ''}${en}`, he: `${she} · ${pr ? pr[2] + ' ' : ''}${he}` } };
      CLOTHES.push(v); made++;
    }
    n++;
  }
}
// every other shop sells clothes of its own, and a colour that one big shop has is not sold again by another
{ const seen = new Map(); for (const c of CLOTHES) { if (!c.shop) continue; const k = `${c.style}|${c.color}|${c.pattern || ''}`; if (seen.has(k) && seen.get(k) !== c.shop) c.shop = undefined; else seen.set(k, c.shop); } }
makeClothes(CLOTHES, STYLE_NAME);
export const clothById = Object.fromEntries(CLOTHES.map((c) => [c.id, c]));
export const SLOTS = ['top', 'bottom', 'coat', 'shoes', 'hat', 'glasses', 'bag', 'necklace', 'earrings', 'acc', 'socks', 'hands'];
// tops that are a whole dress
export const DRESSES = ['dress', 'gown', 'minidress', 'pinafore', 'maxi', 'tutudress'];
export const OPTIONAL_SLOTS = ['coat', 'hat', 'glasses', 'bag', 'necklace', 'earrings', 'acc', 'socks', 'hands'];
export const SLOT_ICON = { top: 'shirt', bottom: 'pants', coat: 'hanger', shoes: 'shoe', hat: 'cap', glasses: 'glasses', bag: 'backpack', necklace: 'gem', earrings: 'earring', acc: 'watch', socks: 'sock', hands: 'bracelet' };

// Ready-made outfit sets (all free starter items)
export const OUTFIT_SETS = [
  { id: 'casual', name: { en: 'Casual', he: 'יומיומי' }, look: { top: 'top_tee_stripe', bottom: 'bot_jeans', coat: null, shoes: 'shoes_white', hat: null, glasses: null, bag: 'bag_tote', necklace: null, earrings: null, acc: 'acc_watch' } },
  { id: 'sporty', name: { en: 'Sporty', he: 'ספורטיבי' }, look: { top: 'top_tank_mint', bottom: 'bot_joggers', coat: null, shoes: 'shoes_white', hat: 'hat_cap_blue', glasses: null, bag: null, necklace: null, earrings: null, acc: 'acc_watch' } },
  { id: 'elegant', name: { en: 'Elegant', he: 'אלגנטי' }, look: { top: 'top_mini_black', bottom: 'bot_leggings', coat: null, shoes: 'shoes_flats_red', hat: null, glasses: null, bag: null, necklace: 'neck_pendant', earrings: 'ear_studs', acc: null } },
  { id: 'cozy', name: { en: 'Cozy', he: 'נעים וחמים' }, look: { top: 'top_sweater_cream', bottom: 'bot_chinos', coat: null, shoes: 'shoes_boots_brown', hat: 'hat_beret', glasses: null, bag: null, necklace: null, earrings: null, acc: 'acc_scarf_red' } },
  { id: 'summer', name: { en: 'Summer', he: 'קיצי' }, look: { top: 'top_dress_blue', bottom: 'bot_shorts_khaki', coat: null, shoes: 'shoes_sandals', hat: 'hat_bow', glasses: null, bag: 'bag_tote', necklace: null, earrings: 'ear_studs', acc: null } },
  { id: 'smart', name: { en: 'Smart', he: 'מחויט' }, look: { top: 'top_shirt_white', bottom: 'bot_chinos', coat: 'coat_denim', shoes: 'shoes_boots_brown', hat: null, glasses: 'glasses_square', bag: null, necklace: null, earrings: null, acc: 'acc_watch' } },
  { id: 'school', name: { en: 'Preppy', he: 'קולג׳' }, look: { top: 'top_long_lav', bottom: 'bot_skirt_pleat', coat: 'coat_cardigan', shoes: 'shoes_flats_red', hat: 'hat_headband', glasses: null, bag: 'bag_tote', necklace: null, earrings: null, acc: null } },
  { id: 'winter', name: { en: 'Winter', he: 'חורפי' }, look: { top: 'top_hoodie_grey', bottom: 'bot_jeans', coat: 'coat_puffer', shoes: 'shoes_boots_brown', hat: null, glasses: null, bag: null, necklace: null, earrings: null, acc: 'acc_scarf_red' } },
  { id: 'star', name: { en: 'Pop star', he: 'כוכב/ת פופ' }, look: { top: 'top_off_white', bottom: 'bot_tutu_pink', coat: null, shoes: 'shoes_platform', hat: 'hat_headphones', glasses: 'glasses_star', bag: null, necklace: 'neck_choker', earrings: 'ear_stars', acc: null, socks: 'sock_thigh_stripe', hands: 'hand_beads' } },
  { id: 'hero', name: { en: 'Super hero', he: 'גיבור/ת על' }, look: { top: 'top_turtle_black', bottom: 'bot_leggings', coat: 'coat_cape', shoes: 'shoes_boots_brown', hat: null, glasses: null, bag: null, necklace: null, earrings: null, acc: null, socks: null, hands: 'hand_gloves_red' } },
  { id: 'fairy', name: { en: 'Fairy', he: 'פיית יער' }, look: { top: 'top_maxi_lilac', bottom: 'bot_leggings', coat: null, shoes: 'shoes_ballet', hat: 'hat_flowers', glasses: null, bag: 'bag_wings', necklace: 'neck_beads', earrings: 'ear_stars', acc: null, socks: null, hands: null } },
  { id: 'farm', name: { en: 'Artist', he: 'אמן/ית' }, look: { top: 'top_tee_stripe', bottom: 'bot_overalls', coat: null, shoes: 'shoes_white', hat: 'hat_beret', glasses: 'glasses_round_black', bag: null, necklace: null, earrings: null, acc: null, socks: 'sock_ankle_white', hands: null } },
  { id: 'varsity', name: { en: 'Team captain', he: 'קפטן הקבוצה' }, look: { top: 'top_raglan_blue', bottom: 'bot_joggers', coat: 'coat_varsity', shoes: 'shoes_white', hat: 'hat_cap_blue', glasses: null, bag: null, necklace: null, earrings: null, acc: null, socks: 'sock_crew_white', hands: 'hand_sweat' } },
  { id: 'sailor', name: { en: 'Sailor', he: 'מלחים' }, look: { top: 'top_sailor_white', bottom: 'bot_skirt_pleat', coat: null, shoes: 'shoes_mary', hat: 'hat_clips', glasses: null, bag: null, necklace: null, earrings: null, acc: null, socks: 'sock_knee_navy', hands: null } },
  { id: 'pj', name: { en: 'Pyjama day', he: 'יום פיג׳מה' }, look: { top: 'top_sweater_cream', bottom: 'bot_joggers', coat: null, shoes: 'shoes_bunny', hat: 'hat_catears', glasses: null, bag: null, necklace: null, earrings: null, acc: null, socks: null, hands: null } },
  { id: 'retro', name: { en: 'Retro', he: 'רטרו' }, look: { top: 'top_vest_green', bottom: 'bot_flare_denim', coat: null, shoes: 'shoes_flats_red', hat: null, glasses: 'glasses_square', bag: 'bag_fanny', necklace: null, earrings: null, acc: 'acc_tie_navy', socks: null, hands: null } },
];

// Vehicles. kind = riding pose (bike / kick / moped / car / sport), model = 3D model (see world/vehicles.js).
const V = (id, kind, model, price, speed, cls, en, he, den, dhe, extra = {}) => ({ id, kind, model, price, speed, cls, icon: kind === 'car' || kind === 'sport' ? '🚗' : '🚲', name: { en, he }, desc: { en: den, he: dhe }, ...extra });
export const VEHICLES = [
  V('skate', 'kick', 'skate', 90, 1.4, 'board', 'Skateboard', 'סקייטבורד', 'Classic maple deck with soft wheels.', 'קרש מייפל קלאסי עם גלגלים רכים.'),
  V('kick', 'kick', 'kick', 150, 1.5, 'board', 'Kick scooter', 'קורקינט', 'Light and foldable.', 'קל ומתקפל.'),
  V('escooter', 'kick', 'escooter', 420, 1.9, 'board', 'E-scooter', 'קורקינט חשמלי', 'Silent electric motor and LED light.', 'מנוע חשמלי שקט ופנס LED.', { tag: 'new' }),
  V('bike', 'bike', 'bike', 250, 1.7, 'bike', 'City bicycle', 'אופני עיר', 'With a front basket and bell.', 'עם סל קדמי ופעמון.'),
  V('mtb', 'bike', 'mtb', 520, 1.95, 'bike', 'Mountain bike', 'אופני הרים', 'Thick tires for every road.', 'צמיגים עבים לכל דרך.'),
  V('scooter', 'moped', 'moped', 800, 2.2, 'moto', 'Vespa scooter', 'קטנוע וספה', 'Retro scooter with a top box.', 'קטנוע רטרו עם ארגז אחורי.'),
  V('moto', 'moped', 'moto', 2200, 2.8, 'moto', 'Sport motorbike', 'אופנוע ספורט', 'Fast, loud and shiny.', 'מהיר, רועש ומבריק.', { tag: 'hot' }),
  V('mini', 'car', 'mini', 3000, 2.8, 'car', 'Mini car', 'מכונית קטנה', 'Cute city car, easy to park.', 'מכונית עיר חמודה, קל לחנות.'),
  V('jeep', 'car', 'jeep', 6500, 2.9, 'car', 'Adventure jeep', 'ג׳יפ שטח', 'Roof rack and spare tire.', 'גגון וגלגל רזרבי.'),
  V('pickup', 'car', 'pickup', 7200, 2.9, 'car', 'Pickup truck', 'טנדר', 'Room for everything in the back.', 'מקום לכל דבר מאחור.'),
  V('van', 'car', 'van', 8000, 2.7, 'car', 'Camper van', 'קרוואן', 'Two-tone camper for road trips.', 'קרוואן דו-גוני לטיולים.'),
  V('convertible', 'car', 'convertible', 9500, 3.2, 'car', 'Convertible', 'מכונית גג נפתח', 'Feel the wind in your hair.', 'מרגישים את הרוח בשיער.', { tag: 'new' }),
  V('sport', 'sport', 'sport', 12000, 3.6, 'car', 'Sports car', 'מכונית ספורט', 'Low, wide and super fast.', 'נמוכה, רחבה ומהירה מאוד.'),
  V('limo', 'car', 'limo', 20000, 3.0, 'car', 'Limousine', 'לימוזינה', 'Arrive like a star.', 'מגיעים כמו כוכבים.', { rare: true }),
];
// top speed in m/s from the rating (1.4 = skateboard … 3.6 = sports car): always faster than running
export const vehSpeed = (def) => 13 + 9 * (def.speed - 1);
export const VEHICLE_CLASSES = [['all', { en: 'All', he: 'הכול' }], ['board', { en: 'Boards & scooters', he: 'קורקינטים וסקייט' }], ['bike', { en: 'Bicycles', he: 'אופניים' }], ['moto', { en: 'Motorbikes', he: 'קטנועים ואופנועים' }], ['car', { en: 'Cars', he: 'מכוניות' }]];
export const VEHICLE_COLORS = [0xff4d6d, 0xe63946, 0xff8a3d, 0xffbe0b, 0x8ac926, 0x2ec4b6, 0x3a86ff, 0x1d3557, 0x9b5de5, 0xff7eb6, 0xffffff, 0xc0c4cc, 0x5c5f66, 0x222222, 0xd4af37, 0x7fd8ff];
export const VEHICLE_FINISHES = [['gloss', { en: 'Gloss', he: 'מבריק' }, 0], ['matte', { en: 'Matte', he: 'מט' }, 60], ['metal', { en: 'Metallic', he: 'מטאלי' }, 150], ['pearl', { en: 'Pearl', he: 'פנינה' }, 250]];

// ---- Pets: species you can adopt or hatch. Every species has its own 3D model (world/creatures.js).
const P = (id, rarity, price, en, he, den, dhe, extra = {}) => ({ id, rarity, price, icon: '🐾', name: { en, he }, desc: { en: den, he: dhe }, ...extra });
export const PETS = [
  P('dog', 'common', 120, 'Puppy', 'גור כלבים', 'Loyal, playful and always happy to see you.', 'נאמן, שובב ותמיד שמח לראות אותך.', { icon: '🐶', adopt: true }),
  P('cat', 'common', 100, 'Kitten', 'חתלתול', 'Curious, cuddly and a little mysterious.', 'סקרן, מתכרבל וקצת מסתורי.', { icon: '🐱', adopt: true }),
  P('rabbit', 'common', 80, 'Bunny', 'ארנבון', 'Soft ears and super-fast hops.', 'אוזניים רכות וקפיצות מהירות.', { icon: '🐰', adopt: true }),
  P('hamster', 'common', 60, 'Hamster', 'אוגר', 'Round, fluffy and loves snacks.', 'עגלגל, פרוותי ואוהב חטיפים.', { adopt: true }),
  P('turtle', 'uncommon', 140, 'Turtle', 'צב', 'Slow and wise. Swims with you!', 'איטי וחכם. שוחה איתך!', { icon: '🐢', adopt: true }),
  P('redpanda', 'uncommon', 0, 'Red panda', 'פנדה אדומה', 'A fluffy tree-climber with a striped tail.', 'מטפסת עצים פרוותית עם זנב מפוספס.'),
  P('owl', 'uncommon', 0, 'Owl', 'ינשוף', 'Big eyes and wise hoots.', 'עיניים גדולות וקריאות חכמות.'),
  P('koala', 'uncommon', 0, 'Koala', 'קואלה', 'Sleepy, fuzzy and huggable.', 'ישנוני, פרוותי ומחבק.'),
  P('panda', 'rare', 0, 'Panda', 'פנדה', 'Black and white bamboo lover.', 'אוהבת במבוק בשחור-לבן.'),
  P('penguin', 'rare', 0, 'Penguin', 'פינגווין', 'Waddles on land, flies underwater.', 'מתנדנד ביבשה, עף מתחת למים.'),
  P('axolotl', 'rare', 0, 'Axolotl', 'אקסולוטל', 'A smiling pink water dragon.', 'דרקון מים ורוד ומחייך.'),
  P('parrot', 'rare', 0, 'Parrot', 'תוכי', 'Colorful and very chatty.', 'צבעוני ופטפטן מאוד.'),
  P('lion', 'rare', 0, 'Lion cub', 'גור אריות', 'A brave little king.', 'מלך קטן ואמיץ.'),
  P('unicorn', 'epic', 0, 'Unicorn', 'חד-קרן', 'A rainbow mane and a golden horn.', 'רעמת קשת וקרן מוזהבת.'),
  P('dragon', 'epic', 0, 'Baby dragon', 'דרקון תינוק', 'Tiny wings, big heart.', 'כנפיים קטנות, לב גדול.'),
  P('phoenix', 'epic', 0, 'Phoenix', 'עוף החול', 'A glowing bird of fire.', 'ציפור אש זוהרת.'),
  P('galaxycat', 'legendary', 0, 'Galaxy cat', 'חתול גלקסיה', 'Fur full of stars.', 'פרווה מלאה בכוכבים.'),
  P('moonunicorn', 'legendary', 0, 'Moon unicorn', 'חד-קרן הירח', 'Its horn glows like moonlight.', 'הקרן שלו זוהרת כמו אור ירח.'),
  P('stardragon', 'legendary', 0, 'Star dragon', 'דרקון הכוכבים', 'Born from a falling star.', 'נולד מכוכב נופל.'),
  P('fox', 'legendary', 0, 'Glowing fox', 'שועל זוהר', 'The legend of Whisper Woods.', 'האגדה של יער הלחישות.', { icon: '🦊', secret: true }),
];
export const petById = Object.fromEntries(PETS.map((p) => [p.id, p]));
export const RARITY = {
  common: { en: 'Common', he: 'נפוץ', color: '#8a94a6' }, uncommon: { en: 'Uncommon', he: 'לא שכיח', color: '#21b573' },
  rare: { en: 'Rare', he: 'נדיר', color: '#3a86ff' }, epic: { en: 'Epic', he: 'אפי', color: '#9b5de5' }, legendary: { en: 'Legendary', he: 'אגדי', color: '#f4a100' },
};

// ---- Eggs: hatch with care. More care = faster hatching, a better chance for rare animals and a stronger bond.
// pool: [species, weight]. hours: game hours to hatch with no care at all (care actions speed it up a lot).
const EG = (id, rarity, price, hours, colors, pattern, pool, en, he, den, dhe, extra = {}) => ({ id, rarity, price, hours, colors, pattern, pool, name: { en, he }, desc: { en: den, he: dhe }, ...extra });
export const EGGS = [
  EG('egg_meadow', 'common', 50, 10, [0xfff6e0, 0xffe2b0, 0xd9a066], 'spots', [['hamster', 35], ['rabbit', 30], ['cat', 20], ['dog', 15]], 'Meadow egg', 'ביצת אחו', 'A warm speckled egg from the fields.', 'ביצה מנוקדת וחמימה מהשדות.'),
  EG('egg_forest', 'uncommon', 140, 14, [0xd8f3c4, 0x9fd48a, 0x4f8f3a], 'leaves', [['redpanda', 30], ['owl', 30], ['koala', 25], ['panda', 10], ['lion', 5]], 'Forest egg', 'ביצת יער', 'Smells of moss and pine.', 'מריחה כמו טחב ואורנים.'),
  EG('egg_ocean', 'rare', 300, 18, [0xc9f0ff, 0x6ec6ff, 0xffffff], 'waves', [['turtle', 35], ['penguin', 30], ['axolotl', 25], ['phoenix', 0], ['dragon', 0]], 'Ocean egg', 'ביצת אוקיינוס', 'You can hear the waves inside.', 'אפשר לשמוע בפנים את הגלים.'),
  EG('egg_jungle', 'rare', 360, 18, [0xfff0a8, 0xffb347, 0x2ec4b6], 'stripes', [['parrot', 35], ['lion', 30], ['panda', 25], ['unicorn', 3], ['dragon', 3]], 'Jungle egg', 'ביצת ג׳ונגל', 'Striped like a tiger.', 'מפוספסת כמו נמר.'),
  EG('egg_love', 'rare', 420, 16, [0xffe3ef, 0xff9ec7, 0xff4d8d], 'hearts', [['cat', 25], ['rabbit', 25], ['unicorn', 15], ['koala', 25], ['galaxycat', 2]], 'Sweetheart egg', 'ביצת לבבות', 'Hatches the cuddliest friends.', 'בוקעים ממנה החברים הכי מתוקים.', { tag: 'new' }),
  EG('egg_mystic', 'epic', 900, 24, [0xe9dcff, 0xb69cff, 0xfff1a8], 'stars', [['unicorn', 32], ['dragon', 32], ['phoenix', 30], ['moonunicorn', 3], ['stardragon', 3]], 'Mystic egg', 'ביצה מיסטית', 'It hums with magic.', 'היא מזמזמת קסם.', { glow: 0xb69cff }),
  EG('egg_cosmic', 'legendary', 2400, 30, [0x2a1f6b, 0x0d0a2a, 0xfff6cf], 'galaxy', [['galaxycat', 34], ['moonunicorn', 33], ['stardragon', 33]], 'Cosmic egg', 'ביצה קוסמית', 'Fell from the night sky over Lumora.', 'נפלה משמי הלילה של לומורה.', { glow: 0x7c5cff, rare: true }),
];
export const eggById = Object.fromEntries(EGGS.map((e) => [e.id, e]));
export const EGG_CARE = [
  { id: 'warm', icon: '🔥', ic: 'fire', stat: 'warmth', amount: 35, cd: 30, name: { en: 'Warm up', he: 'לחמם' }, tip: { en: 'Wrap it in a blanket', he: 'עוטפים בשמיכה' } },
  { id: 'turn', icon: '🔁', ic: 'refresh', stat: 'turn', amount: 0, cd: 60, name: { en: 'Turn', he: 'לסובב' }, tip: { en: 'Gently roll the egg', he: 'מגלגלים בעדינות' } },
  { id: 'clean', icon: '✨', ic: 'sparkle', stat: 'clean', amount: 40, cd: 45, name: { en: 'Polish', he: 'לנקות' }, tip: { en: 'Keep the shell shiny', he: 'שומרים על קליפה מבריקה' } },
  { id: 'sing', icon: '🎵', ic: 'music', stat: 'love', amount: 30, cd: 20, name: { en: 'Sing', he: 'לשיר' }, tip: { en: 'It loves your voice', he: 'היא אוהבת את הקול שלך' } },
  { id: 'hug', icon: '❤️', ic: 'heart', stat: 'love', amount: 20, cd: 15, name: { en: 'Cuddle', he: 'לחבק' }, tip: { en: 'A little love goes far', he: 'קצת אהבה עושה הרבה' } },
];

// ---- Pet shop: food, treats, toys and care
const PI = (id, cat, icon, price, en, he, den, dhe, extra = {}) => ({ id, cat, icon, price, name: { en, he }, desc: { en: den, he: dhe }, ...extra });
export const PET_ITEMS = [
  PI('petfood', 'food', '🦴', 2, 'Pet food', 'אוכל לחיות', 'Everyday food. +40 fullness.', 'אוכל יומיומי. +40 שובע.', { feed: 40, bond: 3 }),
  PI('petfood_gourmet', 'food', '🍖', 6, 'Gourmet meal', 'ארוחת גורמה', 'A feast! +70 fullness, +6 friendship.', 'סעודה! +70 שובע, +6 חברות.', { feed: 70, bond: 6 }),
  PI('pettreat', 'food', '🍪', 3, 'Treats', 'חטיפים לחיות', 'Crunchy rewards. +10 fullness, +5 friendship.', 'פרסים פריכים. +10 שובע, +5 חברות.', { feed: 10, bond: 5 }),
  PI('petcake', 'food', '🧁', 9, 'Birthday cake', 'עוגת יום הולדת', 'A special cake. +50 fullness, +12 friendship.', 'עוגה מיוחדת. +50 שובע, +12 חברות.', { feed: 50, bond: 12 }),
  PI('pettoy', 'toy', '🎾', 6, 'Squeaky ball', 'כדור מצפצף', 'Play any time, even when tired.', 'משחקים בכל זמן, גם כשעייפים.', { toy: true }),
  PI('petfrisbee', 'toy', '🥏', 10, 'Frisbee', 'פריזבי', 'Big play bonus: +10 friendship.', 'בונוס משחק גדול: +10 חברות.', { toy: true, bond: 10 }),
  PI('petwand', 'toy', '✨', 8, 'Feather wand', 'שרביט נוצות', 'Sparkly play: +8 friendship.', 'משחק נוצץ: +8 חברות.', { toy: true, bond: 8 }),
  PI('petbrush', 'care', '🧴', 5, 'Grooming brush', 'מברשת טיפוח', 'Brush your pet: +6 friendship.', 'מברישים את החיה: +6 חברות.', { groom: 6 }),
  PI('eggblanket', 'care', '🧺', 7, 'Egg blanket', 'שמיכה לביצה', 'Warms an egg to the max.', 'מחממת ביצה עד הסוף.', { egg: 'warm' }),
  PI('eggvitamins', 'care', '💊', 12, 'Egg vitamins', 'ויטמינים לביצה', 'Boost: +10% hatching progress.', 'בוסט: +10% להתקדמות הבקיעה.', { egg: 'boost' }),
];

// ---- Pet clothes & accessories (shown on the pet). slot: hat / neck / back
const PW = (id, slot, style, color, accent, price, en, he, extra = {}) => ({ id, slot, style, color, accent, price, name: { en, he }, ...extra });
export const PET_WEAR = [
  PW('pw_party', 'hat', 'party', 0xff5c8a, 0xffd34e, 12, 'Party hat', 'כובע מסיבה'),
  PW('pw_crown', 'hat', 'crown', 0xffd34e, 0xff4d6d, 60, 'Royal crown', 'כתר מלכותי', { metal: true, rare: true }),
  PW('pw_beanie', 'hat', 'beanie', 0x3a86ff, 0xffffff, 14, 'Winter beanie', 'כובע גרב'),
  PW('pw_tophat', 'hat', 'tophat', 0x26262e, 0xff4d6d, 30, 'Top hat', 'מגבעת'),
  PW('pw_wizard', 'hat', 'wizard', 0x5b3fe0, 0xffd34e, 40, 'Wizard hat', 'כובע קוסם', { tag: 'new' }),
  PW('pw_flowers', 'hat', 'flowers', 0xff8fb4, 0xffffff, 18, 'Flower crown', 'זר פרחים'),
  PW('pw_bow', 'hat', 'bow', 0xff4d8d, 0xffffff, 8, 'Pink bow', 'פפיון ורוד'),
  PW('pw_cap', 'hat', 'cap', 0xff8a3d, 0xffffff, 12, 'Sport cap', 'כובע מצחייה'),
  PW('pw_collar_red', 'neck', 'collar', 0xe63946, 0xffd34e, 6, 'Red collar', 'קולר אדום'),
  PW('pw_collar_blue', 'neck', 'collar', 0x3a86ff, 0xd9d9e3, 6, 'Blue collar', 'קולר כחול'),
  PW('pw_bandana', 'neck', 'bandana', 0x2ec4b6, 0xffffff, 10, 'Bandana', 'בנדנה'),
  PW('pw_bowtie', 'neck', 'bowtie', 0x26262e, 0xffd34e, 12, 'Fancy bow tie', 'עניבת פרפר'),
  PW('pw_scarf', 'neck', 'scarf', 0xffbe0b, 0xff4d6d, 14, 'Cozy scarf', 'צעיף חמים'),
  PW('pw_pearls', 'neck', 'pearls', 0xfffaf0, 0xffffff, 45, 'Pearl necklace', 'שרשרת פנינים', { rare: true }),
  PW('pw_cape', 'back', 'cape', 0xe63946, 0xffd34e, 25, 'Hero cape', 'גלימת גיבור'),
  PW('pw_cape_royal', 'back', 'cape', 0x5b3fe0, 0xfff1c9, 55, 'Royal cape', 'גלימה מלכותית', { rare: true }),
  PW('pw_wings', 'back', 'angelwings', 0xffffff, 0xffffff, 40, 'Angel wings', 'כנפי מלאך', { tag: 'new' }),
  PW('pw_backpack', 'back', 'backpack', 0xff8a3d, 0x3a86ff, 16, 'Tiny backpack', 'תיק גב קטן'),
  PW('pw_sweater', 'back', 'sweater', 0x8ac926, 0xffffff, 20, 'Knit sweater', 'סוודר סרוג'),
  PW('pw_tutu', 'back', 'tutu', 0xff9ec7, 0xffffff, 18, 'Tutu', 'טוטו'),
];
export const PET_SLOTS = [['hat', { en: 'Hats', he: 'כובעים' }], ['neck', { en: 'Collars & scarves', he: 'קולרים וצעיפים' }], ['back', { en: 'Capes & outfits', he: 'גלימות ותלבושות' }]];

// ---- Pet furniture (appears in the pet corner at home). Incubator and nest also help eggs.
const PF = (id, cat, style, color, accent, price, en, he, den, dhe, extra = {}) => ({ id, cat, style, color, accent, price, name: { en, he }, desc: { en: den, he: dhe }, ...extra });
export const PET_HOME = [
  PF('ph_roundbed', 'bed', 'roundbed', 0x9b7bff, 0xe9e2ff, 25, 'Donut bed', 'מיטת דונאט', 'Soft round bed. Pets rest better.', 'מיטה עגולה ורכה. החיות נחות טוב יותר.'),
  PF('ph_basket', 'bed', 'basket', 0xff8fb4, 0xfff1f6, 30, 'Wicker basket', 'סל נצרים', 'Classic woven basket with a cushion.', 'סל קלוע קלאסי עם כרית.'),
  PF('ph_canopy', 'bed', 'canopy', 0xffd6e8, 0xffffff, 70, 'Princess canopy', 'מיטת אפריון', 'A dreamy bed with a little roof.', 'מיטה חלומית עם גגון.', { tag: 'new' }),
  PF('ph_castle', 'bed', 'castle', 0x7fd8ff, 0xffffff, 120, 'Castle bed', 'מיטת טירה', 'Four towers for a royal nap.', 'ארבעה מגדלים לתנומה מלכותית.', { rare: true }),
  PF('ph_bowl', 'food', 'bowl', 0xff4d6d, 0, 8, 'Food bowl', 'קערת אוכל', 'A shiny bowl.', 'קערה מבריקה.'),
  PF('ph_doublebowl', 'food', 'doublebowl', 0x3a86ff, 0, 18, 'Dining set', 'פינת אוכל', 'Food and water side by side.', 'אוכל ומים זה לצד זה.'),
  PF('ph_tower', 'play', 'tower', 0x9b7bff, 0xff5c8a, 45, 'Climbing tower', 'מגדל טיפוס', 'Climb, scratch and nap on top.', 'מטפסים, מגרדים ונחים למעלה.'),
  PF('ph_house', 'play', 'house', 0xffbe0b, 0xe63946, 55, 'Pet house', 'בית לחיה', 'A cozy little house.', 'בית קטן ונעים.'),
  PF('ph_tunnel', 'play', 'tunnel', 0x2ec4b6, 0xbff5e8, 22, 'Play tunnel', 'מנהרת משחק', 'Run through it!', 'רצים דרכה!'),
  PF('ph_playmat', 'play', 'playmat', 0xffe08a, 0xff5c8a, 20, 'Play gym', 'משטח פעילות', 'Hanging toys for little ones.', 'צעצועים תלויים לקטנטנים.'),
  PF('ph_toybox', 'play', 'toybox', 0x8ac926, 0, 15, 'Toy box', 'ארגז צעצועים', 'Full of toys.', 'מלא בצעצועים.'),
  PF('ph_aquarium', 'play', 'aquarium', 0x7fd0ff, 0, 60, 'Aquarium', 'אקווריום', 'Water pets love it.', 'חיות מים אוהבות אותו.'),
  PF('ph_nest', 'egg', 'nest', 0xfff3c4, 0, 20, 'Egg nest', 'קן לביצה', 'Eggs stay warm longer (warmth drops slower).', 'הביצים נשארות חמות יותר (החום יורד לאט).', { eggWarm: 0.6 }),
  PF('ph_incubator', 'egg', 'incubator', 0xff8a3d, 0xffffff, 90, 'Incubator', 'אינקובטור', 'Warm and clean: eggs hatch 25% faster.', 'חם ונקי: ביצים בוקעות מהר יותר ב-25%.', { eggWarm: 0.35, eggSpeed: 1.25, rare: true }),
];
export const PET_HOME_CATS = [['bed', { en: 'Beds', he: 'מיטות' }], ['food', { en: 'Bowls', he: 'קערות' }], ['play', { en: 'Furniture & play', he: 'רהיטים ומשחק' }], ['egg', { en: 'Egg care', he: 'טיפול בביצים' }]];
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
  cashier: { place: 'market', pay: 17, hours: [8, 22], name: { en: 'Cashier', he: 'קופאי' }, items: ['🍎', '🥖', '🥛', '🧃', '🧻', '🥚'] },
  nurse: { place: 'hospital', pay: 26, hours: [0, 24], name: { en: 'Care assistant', he: 'עוזר טיפול' }, items: ['🩹', '💊', '🌡️', '🧴', '🩺', '🥤'] },
  receptionist: { place: 'hotel', pay: 22, hours: [0, 24], name: { en: 'Receptionist', he: 'פקיד קבלה' }, items: ['🔑', '🧳', '🗺️', '☂️', '🛎️', '🧺'] },
  // more positions: waiters, kitchen staff and shop assistants (each place can offer several jobs)
  cafe_cook: { place: 'cafe', pay: 20, hours: [7, 22], role: 'cook', name: { en: 'Café cook', he: 'טבח/ית בבית הקפה' }, items: [] },
  burger_waiter: { place: 'burger', pay: 19, hours: [10, 24], role: 'waiter', name: { en: 'Waiter', he: 'מלצר/ית' }, items: [] },
  pizza_waiter: { place: 'pizza', pay: 19, hours: [11, 24], role: 'waiter', name: { en: 'Waiter', he: 'מלצר/ית' }, items: [] },
  street_seller: { place: 'street', pay: 21, hours: [8, 22], role: 'seller', name: { en: 'Sales stylist', he: 'מוכר/ת ויועץ/ת אופנה' }, items: [] },
  boutique_seller: { place: 'boutique', pay: 24, hours: [8, 22], role: 'seller', name: { en: 'Boutique stylist', he: 'סטייליסט/ית בבוטיק' }, items: [] },
  surf_seller: { place: 'surf', pay: 21, hours: [8, 22], role: 'seller', name: { en: 'Surf shop assistant', he: 'מוכר/ת בחנות הגלישה' }, items: [] },
};
// what each job really does during a shift: waiter (serve tables), cook (build dishes + ring the bell),
// seller (advise customers + checkout), cashier (scan + change); the rest play the classic shift game
for (const [id, role] of [['barista', 'waiter'], ['scooper', 'waiter'], ['cook', 'cook'], ['pizzaiolo', 'cook'], ['cashier', 'cashier']]) JOBS[id].role = role;
export const jobsAt = (placeId) => Object.keys(JOBS).filter((k) => JOBS[k].place === placeId);
// not every workplace is hiring: openings change every in-game week (about 2 of 3 positions are open)
export function isHiring(jobId, week) { let h = week * 131 + 7; for (const ch of jobId) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h % 3 !== 0; }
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
  // soft toys from the claw machine (TOYS in world/arcade3d.js, in the same order)
  { icon: 'teddy', name: { en: 'Honey the bear', he: 'דובי דבש' } }, { icon: 'rabbit', name: { en: 'Rosie the rabbit', he: 'הארנבת ורד' } }, { icon: 'duck', name: { en: 'Sunny the duck', he: 'הברווז שמש' } }, { icon: 'teddy', name: { en: 'Bamboo the panda', he: 'הפנדה במבוק' } }, { icon: 'cat', name: { en: 'Violet the cat', he: 'החתולה סיגל' } }, { icon: 'starItem', name: { en: 'Twinkle the star', he: 'הכוכב נצנץ' } },
  // the award of the leading actor (given in game/filmdays.js)
  { icon: 'trophy', id: 'star', name: { en: 'Golden Star of Lumora', he: 'פרס הכוכב הזהוב של לומורה' } },
];

export const NPC_NAMES = ['Noa', 'Liam', 'Maya', 'Omer', 'Tamar', 'Yuval', 'Lia', 'Ido', 'Shira', 'Ari', 'Dana', 'Eli', 'Mia', 'Ben', 'Roni', 'Gal'];
export const NPC_LINES = [
  { en: 'Have you seen the city board at the plaza? There is always news there!', he: 'ראית את לוח ההודעות בכיכר? תמיד יש שם חדשות!' },
  { en: 'Every Saturday there is a huge fair in the plaza. Don’t miss it!', he: 'בכל שבת יש יריד ענק בכיכר. אל תפספסו!' },
  { en: 'The café is hiring baristas. Easy money!', he: 'בית הקפה מחפש בריסטות. כסף קל!' },
  { en: 'They say something glows in the woods at night…', he: 'אומרים שמשהו זוהר ביער בלילה…' },
  { en: 'Take the bus! Open CityGo on your phone at any stop.', he: 'סעו באוטובוס! פותחים את CityGo בטלפון בכל תחנה.' },
  { en: 'The Mayor wants ideas for the city. Drop one in the box at City Hall.', he: 'ראש העיר מחפש רעיונות לעיר. אפשר להשאיר הצעה בתיבה בעירייה.' },
  { en: 'I adopted a puppy at Paw Palace. Best day ever!', he: 'אימצתי גור בארמון הכפות. היום הכי טוב!' },
  { en: 'The library has a book about the history of Lumora.', he: 'בספרייה יש ספר על ההיסטוריה של לומורה.' },
  { en: 'I’m saving for a sports car from Turbo Motors.', he: 'אני חוסך למכונית ספורט מטורבו מוטורס.' },
  { en: 'Concert at the plaza every Friday evening!', he: 'הופעה בכיכר בכל יום שישי בערב!' },
];

makeDuty(DUTY); Object.assign(DUTY, LINE_DUTY, bazaarGoods(), { mix: mixGoods() });
// city-wide prices are ~20% higher (food, groceries, clothes, vehicles, pets and their items, eggs)
export const PRICE_UP = 1.2;
{
  const up = (list) => { for (const it of list) if (typeof it.price === 'number' && !it._up) { it.price = Math.max(it.price + 1, Math.round(it.price * PRICE_UP)); it._up = true; } };
  for (const k in FOOD_MENUS) up(FOOD_MENUS[k]);
  for (const k in DUTY) up(DUTY[k]);
  [GROCERIES, CLOTHES, VEHICLES, EGGS, PET_ITEMS, PET_WEAR, PET_HOME].forEach(up);
}
