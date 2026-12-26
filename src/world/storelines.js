// Every shop has its own catalogue. This file makes the stock of all the shops outside the four big fashion houses and the city
// restaurants: each clothing shop, food place, grocery, duty free counter and mall store gets its own list, and no item is ever
// sold in two shops (a register of everything already made sees to that). Ids never depend on where the player goes first.
// lineKey(place) says which list belongs to a place. Pure data: no three.js here.
const sh = (s) => s.trim().split('\n').map((l) => l.trim().split('|')).map(([k, ...r]) => [k, r.map((x) => { const [hex, en, he] = x.split(','); return [parseInt(hex, 16), en, he]; })]);

// ---------- colour worlds: eight named shades each ----------
const THEMES = Object.fromEntries(sh(`
forest|5f7d3a,Moss,אזוב|9c6b43,Acorn,בלוט|c2453f,Toadstool,פטרייה|5b3a78,Blackberry,אוכמניות|e8d9b0,Birch,ליבנה|2f5d50,Pine,אורן|d98b3a,Autumn leaf,שלכת|a7c98b,Fern,שרך
sky|eaf4ff,Cloud,ענן|ffc7d9,Dawn,זריחה|8fb8ff,Morning sky,שמי בוקר|c7b6ff,Twilight,דמדומים|ffe7a3,Sunbeam,קרן שמש|6f86d6,High sky,מרומים|b9f0e6,Breeze,רוח קלה|f7a6c4,Pink cloud,ענן ורוד
sea|0b7fb5,Lagoon,לגונה|14b8a6,Wave,גל|f4d8a8,Sandbar,שרטון|ff8066,Coral reef,שונית|083d6b,Deep sea,מצולות|d6f3f0,Sea foam,קצף ים|f4a259,Starfish,כוכב ים|7fd1ae,Seaweed,אצות
desert|d9a25f,Dune,דיונה|b5482f,Clay,חימר|f1d9a7,Oasis sand,נווה מדבר|2f8f8a,Mosaic,פסיפס|7a2e4d,Pomegranate,רימון|e8b83a,Saffron,זעפרן|5a3b2e,Date,תמר|f0ede1,Linen,פשתן
fire|d8341f,Lava,לבה|ff9f1c,Ember,גחלת|3a2430,Basalt,בזלת|ffcf56,Spark,ניצוץ|8c1c2b,Magma,מאגמה|6b5a66,Ash,אפר|ff6b4a,Flame,להבה|b8860b,Bronze,ארד
night|1b1740,Midnight,חצות|5a4fcf,Nebula,ערפילית|dfe3ff,Moonlight,אור ירח|9d7bff,Magic,קסם|2f2a5c,Shadow,צל|f6e58d,Stardust,אבק כוכבים|3f6f8f,Comet,שביט|7a1f5c,Potion,שיקוי
candy|ff8fc0,Bubblegum,מסטיק|a8e6cf,Mint candy,סוכריית מנטה|ffd3a5,Peach gummy,גומי אפרסק|d291ff,Grape candy,סוכריית ענבים|fff0a8,Lemon drop,סוכריית לימון|ff6f91,Cherry candy,סוכריית דובדבן|9bdcff,Cotton candy,צמר גפן|f7f1ff,Marshmallow,מרשמלו
royal|6a0f2e,Burgundy,בורדו|1f3b73,Royal blue,כחול מלכותי|c9a24a,Antique gold,זהב עתיק|f3efe6,Pearl,פנינה|3d1f56,Plum velvet,קטיפת שזיף|0f4c3a,Emerald velvet,קטיפת אזמרגד|b98a9a,Dusty rose,ורד עתיק|7d7f8a,Platinum,פלטינה
snow|dff0fb,Frost,כפור|8fb9d9,Glacier,קרחון|b33a3a,Holly,צינית|f7f4ee,Snowflake,פתית שלג|3f5f7f,Winter night,ליל חורף|c9b79c,Cocoa foam,קצף שוקו|4f7a5c,Fir,אשוח|e6c4d8,Alpine glow,זוהר אלפיני
neon|ff2fa0,Neon pink,ורוד ניאון|19e3ff,Neon blue,תכלת ניאון|b4ff2a,Neon lime,ירוק ניאון|2a2540,Asphalt,אספלט|ff7a18,Traffic orange,כתום רמזור|8a3ffc,Laser,לייזר|c7ccd8,Chrome,כרום|ffe81a,Taxi,צהוב מונית
silk|b4233c,Lacquer,לכה אדומה|f5c65d,Golden silk,משי זהב|2f7f79,Jade,ירקן|f7b7c6,Blossom,פריחת דובדבן|2c2a4a,Ink,דיו|f4ead6,Rice paper,נייר אורז|7b4b94,Wisteria,ויסטריה|dd6b3d,Persimmon,אפרסמון
garden|ff7aa2,Peony,אדמונית|b388eb,Lavender field,שדה לבנדר|f9d65c,Sunflower,חמנית|e4572e,Poppy,פרג|74a57f,Leaf,עלה|fbe3e8,Magnolia,מגנוליה|5b8def,Cornflower,דגנייה|f2a65a,Marigold,ציפורן חתול
earth|a47148,Caramel,קרמל|6f4e37,Coffee,קפה|e3c9a8,Oat,שיבולת שועל|8a7f6b,Stone,אבן|b7654a,Brick,לבנה|4f5b45,Khaki,חאקי|f0e2cc,Cream,שמנת|3e3a39,Charcoal,פחם
sport|1769ff,Racing blue,כחול מרוץ|e4002b,Team red,אדום נבחרת|00a86b,Court green,ירוק מגרש|ffb400,Medal gold,זהב מדליה|f2f5f9,Chalk,גיר|14213d,Stadium,אצטדיון|ff5e3a,Track orange,כתום מסלול|7bdff2,Swim lane,מסלול שחייה
pastel|ffd1dc,Baby pink,ורוד בייבי|cdeac0,Pistachio,פיסטוק|bde0fe,Powder blue,תכלת פודרה|fde2a7,Vanilla,וניל|e2c6ff,Soft lilac,לילך רך|ffcab1,Apricot,משמש|c1f0e4,Aqua mint,מנטה ימית|f3d1f4,Rosewater,מי ורדים
gems|0fa3b1,Turquoise stone,אבן טורקיז|9b2226,Garnet,גרנט|5e2ca5,Tanzanite,טנזניט|ffc8a2,Morganite,מורגניט|2b9348,Peridot,פרידוט|f1c40f,Citrine,סיטרין|e6e9f0,Diamond,יהלום|d45087,Tourmaline,טורמלין
pirate|2a2b2e,Black flag,דגל שחור|a4303f,Buccaneer red,אדום פיראטים|e0c097,Treasure map,מפת אוצר|f2f0e6,Sailcloth,מפרש|1f4e5f,Stormy sea,ים סוער|c98a1b,Doubloon,מטבע זהב|6b4a2f,Ship deck,סיפון|7a8b99,Cutlass,חרב
vintage|c8553d,Rust,חלודה|588b8b,Retro teal,טורקיז רטרו|f2d0a4,Buttercream,קרם חמאה|93827f,Taupe,טאופ|d4a373,Honeycomb,חלת דבש|5e548e,Old violet,סגול ישן|84a98c,Sage,מרווה|bc4749,Brick rose,ורד לבנים
tropic|ff6f59,Papaya,פפאיה|ffd23f,Pineapple,אננס|3bceac,Palm leaf,עלה דקל|ee4266,Hibiscus,היביסקוס|0ead69,Parrot,תוכי|fff6e0,Coconut milk,חלב קוקוס|540d6e,Passionfruit,פסיפלורה|33a1fd,Island sky,שמי האי
urban|4a4e69,Concrete,בטון|d90368,Graffiti,גרפיטי|04a777,Skate park,סקייטפארק|f0a202,Street lamp,פנס רחוב|202c59,Subway,רכבת תחתית|e5e5e5,Sidewalk,מדרכה|9a031e,Fire escape,סולם חירום|7f95d1,Denim sky,שמי ג׳ינס
`));

const W = (s) => s.split(' ');
const BY_SLOT = {
  top: W('tee tank longsleeve shirt hoodie sweater crop blouse dress minidress polo turtleneck offshoulder sailor raglan sweatervest pinafore maxi jersey gown tutudress'),
  bottom: W('pants shorts skirt pleated longskirt leggings joggers wide flare overalls tutu mini cargo tiered'),
  coat: W('jacket cardigan puffer varsity puffvest cape trench leather blazer parka'),
  shoes: W('sneaker boot sandal loafer platform maryjane ballet slipper heels hightop flip tallboot'),
  hat: W('cap beret headband bow catears flowercrown clips headphones beanie bucket sunhat bunnyears bandana tiara cowboy'),
  glasses: W('square star round cateye sun heart aviator'), bag: W('tote fannypack wings backpack crossbody handbag bearpack heartbag'),
  necklace: W('pendant beads choker necklace'), earrings: W('studs starear hoops drops heartear'), acc: W('watch scarf tie bowtie neckerchief lei'), socks: W('ankle crew knee tights'), hands: W('gloves bangles sweatband'),
};
const SLOT_OF = {}; for (const s in BY_SLOT) for (const k of BY_SLOT[s]) SLOT_OF[k] ||= s;
const BASE_PRICE = { top: 24, bottom: 26, coat: 48, shoes: 32, hat: 18, glasses: 17, bag: 30, necklace: 26, earrings: 20, acc: 18, socks: 9, hands: 14 };
const DEAR = { gown: 2.6, maxi: 1.6, tutudress: 1.7, dress: 1.3, minidress: 1.4, cape: 1.3, trench: 1.3, leather: 1.5, blazer: 1.2, parka: 1.3, tallboot: 1.4, heels: 1.4, tiara: 2, wings: 1.6, bearpack: 1.2, watch: 1.9, handbag: 1.3 };
const PRINT = { stripes: ['Striped', 'פסים'], floral: ['Floral', 'פרחוני'], dots: ['Polka dot', 'נקודות'], plaid: ['Plaid', 'משבצות'], camo: ['Camo', 'הסוואה'], knit: ['Knit', 'סריג'], denim: ['Denim', 'ג׳ינס'], sequin: ['Sequin', 'פאייטים'] };
const CAN = { tee: 'stripes camo floral plaid', tank: 'stripes plaid', longsleeve: 'stripes floral', shirt: 'plaid floral stripes', hoodie: 'camo stripes dots knit', sweater: 'knit stripes plaid', crop: 'stripes camo', blouse: 'floral knit plaid', dress: 'dots floral knit', minidress: 'sequin plaid dots', turtleneck: 'knit', sailor: 'stripes', sweatervest: 'knit plaid', pinafore: 'denim dots', maxi: 'dots', gown: 'sequin floral', jersey: 'stripes', tutudress: 'plaid',
  pants: 'denim plaid stripes', shorts: 'denim camo', skirt: 'denim', pleated: 'plaid', longskirt: 'floral denim', joggers: 'camo', wide: 'stripes', flare: 'denim', overalls: 'denim', mini: 'denim camo', cargo: 'camo plaid', tiered: 'plaid', jacket: 'denim', cardigan: 'knit plaid', trench: 'plaid', blazer: 'sequin plaid', parka: 'plaid', beanie: 'dots', bucket: 'stripes', sunhat: 'stripes', beret: 'stripes', tote: 'stripes dots sequin', backpack: 'stripes dots', crossbody: 'dots', handbag: 'sequin stripes', heartbag: 'stripes' };

// ---------- the clothing shops: [colour worlds, what they sell first, price level, icon] ----------
const JEWEL = 'pendant beads choker necklace studs starear hoops drops heartear bangles watch tiara', ALL = '*';
const CLOTHING = {
  hd_wear: ['garden pastel', 'dress cardigan blouse skirt ballet flowercrown tote maryjane sweater headband knee tiered', 1, 'hanger'],
  wood_wear: ['forest garden', 'tutudress cape flowercrown wings ballet tutu blouse tiered slipper beads catears longskirt', 1.2, 'leaf'],
  sky_wear: ['sky pastel', 'maxi cape wings tutudress starear platform sweater tiara star longskirt scarf bow', 1.4, 'cloud'],
  sha_wear: ['night royal', 'cape gown tallboot choker turtleneck longskirt gloves pendant catears trench tights star', 1.3, 'moon'],
  des_wear: ['desert earth', 'maxi wide longskirt sandal neckerchief bangles shirt sunhat scarf hoops tiered crossbody', 1.1, 'sun'],
  pir_wear: ['pirate sea', 'bandana sailor tallboot cape hoops shorts neckerchief longsleeve leather boot crossbody pants', 1.1, 'compass'],
  ori_silk: ['silk garden', 'gown blouse longskirt cape loafer beads drops cardigan wide handbag ballet scarf', 1.5, 'flower'],
  sak_style: ['candy silk', 'pleated sailor hoodie catears bearpack platform knee cardigan choker beret tutudress star', 1.6, 'sparkle'],
  ship_wear: ['sea royal', 'sailor blazer shorts loafer sunhat polo handbag aviator minidress bowtie wide watch', 1.4, 'pier'],
  snow_wear: ['snow earth', 'puffer parka sweater beanie scarf tallboot gloves turtleneck leggings puffvest boot crew', 1.2, 'cloud'],
  vol_wear: ['fire urban', 'leather boot jacket jersey cargo hightop aviator gloves hoodie bandana flare tank', 1.2, 'fire'],
  isl_surf: ['tropic sea', 'tank shorts flip sunhat lei bucket sun crop sandal raglan tote sweatband', 1, 'surf'],
  met_boutique: ['royal gems', 'gown blazer heels handbag minidress drops trench pleated cateye necklace blouse bowtie', 1.9, 'gem'],
  met_street: ['neon urban', 'hoodie cargo hightop cap varsity headphones fannypack crop joggers platform tee bucket', 1.2, 'cap'],
  met_surf: ['sport neon', 'jersey joggers sneaker sweatband leggings raglan cap backpack shorts tank crew puffvest', 1.1, 'ball'],
  cry_jewel: ['gems sky', JEWEL + ' flowercrown clips', 1.6, 'gem'],
  'Silver & gold': ['desert gems', JEWEL, 1.3, 'gem'], 'Silk stand': ['silk garden', 'scarf blouse neckerchief gown bow longskirt cape headband', 1.2, 'flower'], Jewels: ['silk gems', JEWEL, 1.3, 'gem'],
  // the big mall in the city
  mall_style: ['pastel garden', 'dress tee pants skirt cardigan sneaker tote headband blouse shorts sweater bow', 1, 'hanger'], mall_kicks: ['urban sport', BY_SLOT.shoes.join(' '), 1.1, 'shoe'], mall_tees: ['candy sport', BY_SLOT.top.slice(0, 16).join(' '), 0.9, 'shirt'], mall_denim: ['vintage earth', BY_SLOT.bottom.join(' '), 1, 'pants'],
  mall_bags: ['candy vintage', BY_SLOT.bag.join(' '), 1.1, 'backpack'], mall_jewel: ['gems candy', JEWEL, 1.4, 'gem'], mall_shades: ['tropic neon', BY_SLOT.glasses.join(' '), 1, 'glasses'], mall_hats: ['urban vintage', BY_SLOT.hat.join(' '), 1, 'cap'], mall_glitter: ['candy night', 'watch scarf bowtie clips bangles tiara starear heartear star heart gloves lei', 1.1, 'sparkle'],
  mall_urban: ['urban neon', 'hoodie joggers hightop cap tee cargo jacket fannypack beanie sweatervest sweatband overalls', 1.1, 'cap'], mall_couture: ['royal silk', 'gown blazer heels minidress handbag pleated drops trench tie loafer offshoulder cateye', 1.8, 'gem'], mall_surf: ['sea tropic', 'tank shorts flip bucket sun raglan sandal crop lei fannypack longsleeve sunhat', 1, 'surf'], mall_coats: ['earth snow', BY_SLOT.coat.join(' '), 1.1, 'hanger'],
  mall_sport: ['sport urban', 'jersey joggers sneaker leggings tank shorts polo raglan hightop hoodie', 1.1, 'ball'], mall_gifts: ['candy garden', 'watch pendant beads tote heartbag neckerchief bearpack choker scarf necklace', 1, 'gift'],
  // the airports: every country has its own collection
  'air_style@airport': ['sky vintage', 'trench backpack loafer polo wide neckerchief jacket turtleneck aviator beret', 1.2, 'hanger'], 'air_style@paradise': ['tropic pastel', 'maxi sandal sunhat tote crop shorts flowercrown tiered', 1.2, 'hanger'], 'air_style@metropolis': ['neon royal', 'blazer varsity platform crossbody mini turtleneck cap flare', 1.3, 'hanger'], 'air_style@volcania': ['fire vintage', 'leather boot cargo tee bandana jacket shorts gloves', 1.2, 'hanger'], 'air_style@orienta': ['silk sky', 'blouse cape longskirt ballet handbag cardigan bow maxi', 1.3, 'hanger'],
  'air_style@sakura': ['candy night', 'sailor pleated hoodie platform bearpack bow knee mini', 1.4, 'hanger'],
  'df_jewel@airport': ['gems royal', JEWEL, 1.3, 'gem'], 'df_jewel@paradise': ['sea tropic', JEWEL, 1.2, 'gem'], 'df_jewel@metropolis': ['royal neon', JEWEL, 1.5, 'gem'], 'df_jewel@volcania': ['fire gems', JEWEL, 1.3, 'gem'], 'df_jewel@orienta': ['silk night', JEWEL, 1.4, 'gem'],
  'df_jewel@sakura': ['candy silk', JEWEL, 1.5, 'gem'],
  'df_sun@airport': ['sky candy', 'square round sun aviator heart star cateye cap sunhat bucket beret', 1.1, 'glasses'], 'df_sun@paradise': ['tropic sea', 'sun heart star round sunhat bucket flowercrown bandana', 1.1, 'glasses'], 'df_sun@metropolis': ['neon urban', 'aviator cateye square sun cap headphones beanie beret', 1.2, 'glasses'], 'df_sun@volcania': ['fire desert', 'aviator round sun square cowboy bandana cap bucket', 1.1, 'glasses'], 'df_sun@orienta': ['silk pastel', 'round cateye heart star bow clips beret headband', 1.2, 'glasses'], 'df_sun@sakura': ['candy neon', 'heart star round cateye catears clips bow headphones', 1.3, 'glasses'],
};
// the second mall, abroad: the same kinds of stores with collections of their own
{ const swap = { style: 'neon sky', kicks: 'neon gems', tees: 'urban night', denim: 'neon night', bags: 'royal neon', jewel: 'night neon', shades: 'gems candy', hats: 'neon night', glitter: 'gems sky', urban: 'night fire', couture: 'gems night', surf: 'sky sport', coats: 'royal urban', sport: 'gems sport', gifts: 'neon pastel' }; for (const k in swap) { const b = CLOTHING['mall_' + k]; CLOTHING['met_mall_' + k] = [swap[k], b[1].split(' ').reverse().join(' '), b[2] * 1.2, b[3]]; } }

export const LINE_BRAND = {};
const hex6 = (n) => '#' + n.toString(16).padStart(6, '0');
export function makeClothes(CLOTHES, STYLE_NAME) {
  const used = new Set(CLOTHES.map((c) => `${c.style}|${c.color}|${c.pattern || ''}`));
  for (const key in CLOTHING) {
    const [worlds, sells, level, icon] = CLOTHING[key], shades = worlds.split(' ').flatMap((w) => THEMES[w]), styles = W(sells), many = styles.length <= 8 ? 20 : 26;
    LINE_BRAND[key] = [hex6(shades[0][0]), hex6(shades[4][0]), icon];
    let made = 0;
    for (let round = 0; round < 16 && made < many; round++) for (let i = 0; i < styles.length && made < many; i++) {
      const style = styles[i], name = STYLE_NAME[style], slot = SLOT_OF[style]; if (!name) continue;
      const pats = CAN[style] ? W(CAN[style]) : [], pat = pats.length && (made + round) % 3 === 2 ? pats[(made + round) % pats.length] : null;
      let s = null; for (let k = 0; k < shades.length; k++) { const q = shades[(i * 5 + round * 3 + k) % shades.length]; if (!used.has(`${style}|${q[0]}|${pat || ''}`)) { s = q; break; } } if (!s) continue;
      used.add(`${style}|${s[0]}|${pat || ''}`); const p = pat ? PRINT[pat] : null;
      CLOTHES.push({ id: `w_${style}_${s[0].toString(16)}${pat ? '_' + pat : ''}`, slot, style, color: s[0], ...(pat ? { pattern: pat } : {}), shop: key, price: Math.max(5, Math.round(BASE_PRICE[slot] * (DEAR[style] || 1) * level * (pat ? 1.12 : 1))), ...(made % 9 === 4 ? { tag: 'new' } : {}), ...(level >= 1.5 && made % 11 === 7 ? { rare: true } : {}),
        name: { en: `${name[0]} · ${p ? p[0] + ' ' : ''}${s[1]}`, he: `${name[1]} · ${p ? p[1] + ' ' : ''}${s[2]}` } });
      made++;
    }
  }
}

// ---------- food: dishes x flavours ----------
const list = (s) => Object.fromEntries(s.trim().split('\n').map((l) => { const [k, en, he, ...r] = l.trim().split('|'); return [k, [en, he, ...r]]; }));
// flavour: name, Hebrew, colour
const SWEET = list(`
mango|Mango|מנגו|ffa62b
strawberry|Strawberry|תות|ff4d6d
blueberry|Blueberry|אוכמניות|4a5fc1
raspberry|Raspberry|פטל|d6336c
cherry|Cherry|דובדבן|c1121f
peach|Peach|אפרסק|ffb27a
apricot|Apricot|משמש|ff9e4f
lemon|Lemon|לימון|ffe14d
lime|Lime|ליים|a4d233
pineapple|Pineapple|אננס|ffd23f
coconut|Coconut|קוקוס|fdf6e8
banana|Banana|בננה|ffe58a
watermelon|Watermelon|אבטיח|ff5c6c
melon|Melon|מלון|ffc48a
kiwi|Kiwi|קיווי|8ac926
passion|Passionfruit|פסיפלורה|8e3b9e
guava|Guava|גויאבה|ff8fa3
lychee|Lychee|ליצ׳י|ffd6e0
pomegranate|Pomegranate|רימון|a4133c
apple|Apple|תפוחים|b5d33d
pear|Pear|אגס|d4e157
plum|Plum|שזיפים|7b2d5e
fig|Fig|תאנים|6d3b5e
grape|Grape|ענבים|7b2cbf
orange|Orange|תפוזים|ff8c1a
vanilla|Vanilla|וניל|fff0c2
caramel|Caramel|קרמל|c98a3c
hazelnut|Hazelnut|אגוזי לוז|9a6a3f
pistachio|Pistachio|פיסטוק|a7c66a
almond|Almond|שקדים|e6cfa8
honey|Honey|דבש|f0a81c
cinnamon|Cinnamon|קינמון|b5651d
maple|Maple|מייפל|b5712a
rose|Rose|ורדים|ff9ebb
lavender|Lavender|לבנדר|b79ced
marshmallow|Marshmallow|מרשמלו|fbeaf2
halva|Halva|חלווה|d9c29c
dates|Date|תמרים|6b3e26
ginger|Ginger|ג׳ינג׳ר|e0b25a
chocolate|Chocolate|שוקולד|5a3220
mint|Mint|מנטה|7fd8b0`);
const SAVOURY = list(`
mushroom|Mushroom|פטריות|b08968
olive|Olive|זיתים|6b7a2f
tomato|Tomato|עגבניות|e63946
corn|Corn|תירס|ffd23f
sweetpotato|Sweet potato|בטטה|f3722c
avocado|Avocado|אבוקדו|8fb339
feta|Feta|פטה|fbf7ea
mozzarella|Mozzarella|מוצרלה|fff6e6
basil|Basil|בזיליקום|3f9142
spinach|Spinach|תרד|2d6a4f
eggplant|Eggplant|חציל|5a2a6e
pepper|Red pepper|גמבה|e5383b
chili|Chili|צ׳ילי|c9184a
teriyaki|Teriyaki|טריאקי|6f3b1f
bbq|Barbecue|ברביקיו|8d2f1b
pesto|Pesto|פסטו|588b3a
zucchini|Zucchini|קישואים|7cb342
pumpkin|Pumpkin|דלעת|f48c06
salmon|Salmon|סלמון|ff8c69
tuna|Tuna|טונה|d9b8a8
sesame|Sesame|שומשום|e8d3a2
cheddar|Cheddar|צ׳דר|ffb000
rosemary|Rosemary|רוזמרין|5f8d5a
coriander|Coriander|כוסברה|4fa35a`);
const HERB = list(`
jasmine|Jasmine|יסמין|f6f3c9
hibiscus|Hibiscus|היביסקוס|c9184a
chamomile|Chamomile|קמומיל|ffe08a
lemongrass|Lemongrass|עשב לימון|c5d86d
verbena|Verbena|לואיזה|9ccc65
sage|Sage|מרווה|8aa78b`);
export const FLAVOURS = { ...SWEET, ...SAVOURY, ...HERB };
// dish: English, Hebrew, model, flavours (s sweet, v savoury, d drink), hunger, fun, energy, price, icon
const DISH = list(`
cone|ice cream cone|גביע גלידת|strawberry_cone|s|12|11|0|4|🍦
cup|gelato cup|כוס גלידת|choco|s|14|12|0|5|🍨
sundae|sundae|סנדיי|sundae|s|20|17|0|7|🍨
triple|triple cone|גביע ענק בטעם|triple_cone|s|22|15|0|7|🍦
sorbet|sorbet|סורבה|sorbet|s|10|10|5|4|🍧
pop|popsicle|ארטיק|popsicle|s|8|10|0|3|🍡
shake|milkshake|מילקשייק|shake|s|14|11|4|5|🥤
muffin|muffin|מאפין|muffin|s|18|6|0|4|🧁
cheesecake|cheesecake|עוגת גבינה|cheesecake|s|22|9|0|6|🍰
pancakes|pancakes|פנקייק|pancakes|s|32|7|0|7|🥞
donut|donut|דונאט|donut|s|15|9|0|4|🍩
waffle|waffle|וופל|waffle|s|22|10|0|5|🧇
cookies|cookies|עוגיות|cookie|s|11|7|0|3|🍪
croissant|croissant|קרואסון|croissant|s|21|5|4|4|🥐
cotton|cotton candy|שערות סבתא|cotton|s|7|12|0|3|🍭
churros|churros|צ׳ורוס|churros|s|18|10|0|4|🥖
tiramisu|tiramisu|טירמיסו|tiramisu|s|16|11|3|6|🍰
kettle|popcorn|פופקורן|popcorn|s|12|9|0|3|🍿
burger|burger|המבורגר|burger|v|46|5|0|9|🍔
slice|pizza slice|משולש פיצה עם|margherita|v|41|5|0|7|🍕
pasta|pasta|פסטה|tomato_pasta|v|48|4|0|9|🍝
noodles|noodles|אטריות|tomato_pasta|v|47|6|0|9|🍜
dumplings|dumplings|כיסוני|onionrings|v|34|7|0|8|🥟
taco|taco|טאקו|taco|v|32|6|0|6|🌮
hotdog|hot dog|נקניקייה עם|hotdog|v|32|4|0|6|🌭
nuggets|bites|נגיסי|nuggets|v|28|4|0|6|🍗
sandwich|sandwich|כריך|sandwich_cafe|v|35|2|3|7|🥪
bowl|bowl|קערת|veggie|v|36|3|7|8|🥗
fries|fries|צ׳יפס עם|fries|v|20|5|0|4|🍟
loaf|bread|לחם|garlic_bread|v|21|2|0|4|🥖
bagel|bagel|בייגל|bagel|v|26|2|3|5|🥯
mac|mac and cheese|מקרוני וגבינה עם|mac_cheese|v|44|5|0|8|🧀
pretzel|pretzel|בייגלה|pretzel|v|22|4|0|4|🥨
tea|tea|תה|tea|d|4|5|13|3|🍵
lemonade|lemonade|לימונדת|lemonade|d|5|6|8|4|🍋
soda|soda|סודה|soda|d|5|6|7|3|🥤
boba|bubble tea|באבל טי|bubbletea|d|8|10|10|6|🧋
cocoa|hot chocolate|שוקו חם עם|cocoa|s|11|11|6|5|☕
latte|latte|לאטה|latte|s|8|4|15|5|🥛
smoothie|smoothie|שייק|burger_shake|s|13|8|7|6|🥤
juice|juice|מיץ|juice|d|6|3|10|3|🧃
crisps|crisps|חטיף|chips|v|12|5|0|3|🥔
bar|energy bar|חטיף אנרגיה|energybar|s|11|3|14|3|🍫
granola|granola|גרנולה|cereal|s|24|3|6|4|🥣
cheese|cheese|גבינת|cheese|v|18|2|0|4|🧀
dried|dried fruit|פירות מיובשים:|grapes|d|10|5|6|4|🍇
tin|cookie tin|קופסת עוגיות|cookies|s|18|8|0|5|🍪
box|donut box|קופסת דונאטס|donut_box|s|19|10|0|6|🍩
loafs|sliced bread|לחם פרוס עם|bread|v|22|1|0|4|🍞
milk|milk|חלב|milk|s|9|3|5|3|🥛
soup|soup|מרק|veggie|v|30|4|4|7|🍲
omelette|omelette|חביתת|pancakes|v|31|4|4|7|🍳
toast|toast|טוסט עם|garlic_bread|v|27|4|0|6|🍞
pie|pie|פאי|cheesecake|s|23|9|0|6|🥧
parfait|parfait|פרפה|sundae|s|18|13|2|6|🍨
slush|slush|ברד|sorbet|s|7|11|6|4|🍧
punch|punch|פונץ׳|lemonade|d|6|10|8|5|🍹`);
// already sold in the city restaurants under these names
const TAKEN = W('kettle_caramel cone_vanilla cone_strawberry sorbet_mango cheesecake_strawberry slice_mushroom slice_olive slice_bbq shake_vanilla lemonade_lemon juice_orange pasta_tomato latte_vanilla smoothie_vanilla smoothie_coconut soda_lemon cocoa_marshmallow cocoa_chocolate tea_jasmine cookies_honey cup_chocolate');
const CUISINE = {
  ice: 'cone cup sundae triple sorbet pop shake', bakery: 'croissant muffin loaf cheesecake cookies bagel donut sandwich', cafe: 'latte croissant cheesecake sandwich tea muffin waffle cocoa', sweets: 'cotton kettle churros donut waffle cookies', drinks: 'lemonade smoothie soda boba juice pop',
  grill: 'burger hotdog taco nuggets fries bowl soda', pizza: 'slice pasta loaf mac tiramisu soda', asian: 'noodles dumplings bowl tea cookies noodles', buffet: 'pancakes bowl sandwich juice pasta muffin cheesecake latte', plane: 'sandwich bagel juice latte cookies pasta', tea: 'tea tea boba cookies cheesecake', dogs: 'hotdog hotdog fries pretzel soda', boba: 'boba boba smoothie tea', snack: 'sandwich crisps pretzel cookies latte juice', warm: 'cocoa waffle churros tea pancakes loaf',
  poolbar: 'slush punch parfait slush punch pie', spare: 'soup omelette toast pie parfait',
  shop: 'juice crisps bar granola cheese tin loafs milk dried box', fruit: 'dried juice dried bar granola juice',
};
// key: cuisine, flavours of the house (sweet / savoury / herb), the special dishes of the place
const FOOD = {
  hd_bakery: ['bakery', 'apple cinnamon vanilla almond', 'rosemary olive cheddar'], hd_pizza: ['pizza', 'hazelnut lemon', 'pesto spinach feta corn eggplant'], hd_burger: ['grill', 'cherry apple', 'cheddar mushroom avocado bbq'], hd_sunset: ['ice', 'peach apricot guava passion'],
  'Flower Tea': ['tea', 'rose lavender honey', '', 'jasmine hibiscus chamomile verbena'], 'Coconut Juice': ['drinks', 'coconut lime pineapple'], 'Wave Ice Cream': ['ice', 'blueberry coconut lemon mint'], 'Cotton Candy Clouds': ['sweets', 'marshmallow lychee grape rose'], 'Rainbow Treats': ['sweets', 'strawberry lemon kiwi blueberry orange'],
  'Cotton Candy': ['sweets', 'raspberry caramel watermelon vanilla'], 'Park Lemonade': ['drinks', 'raspberry watermelon peach mint'], 'Platform Snacks': ['snack', 'hazelnut apple', 'tuna cheddar sesame'],
  wood_cafe: ['cafe', 'blueberry raspberry maple hazelnut', 'mushroom pumpkin', 'sage', 'forest_tea berry_pancakes'], wood_inn_buffet: ['buffet', 'plum pear honey fig', 'spinach mushroom rosemary'], hid_miner: ['grill', 'maple ginger', 'pumpkin mushroom bbq rosemary'],
  'air_cafe@airport': ['plane', 'apple caramel', 'feta tuna basil', '', 'plane_meal'], 'air_cafe@paradise': ['plane', 'mango coconut', 'avocado salmon corn'], 'air_cafe@metropolis': ['plane', 'hazelnut cherry', 'cheddar bbq olive'], 'air_cafe@volcania': ['plane', 'cinnamon orange', 'chili pepper eggplant'], 'air_cafe@orienta': ['plane', 'lychee ginger', 'sesame teriyaki coriander'],
  'air_gelato@airport': ['ice', 'caramel pistachio cherry pear'], 'air_gelato@paradise': ['ice', 'pineapple banana guava lime'], 'air_gelato@metropolis': ['ice', 'hazelnut grape orange marshmallow'], 'air_gelato@volcania': ['ice', 'cinnamon plum ginger orange'], 'air_gelato@orienta': ['ice', 'lychee rose almond fig'],
  air_cart0: ['snack', 'almond pear', 'mozzarella basil olive'], air_cart1: ['drinks', 'orange apple grape cherry'],
  cry_cafe: ['cafe', 'pear lavender lychee', 'salmon zucchini'], cry_inn_buffet: ['buffet', 'kiwi grape lavender', 'salmon zucchini mozzarella'], 'Crystal Sorbet': ['ice', 'kiwi grape melon lavender'],
  'Mint lemonade': ['drinks', 'mint pomegranate fig dates'], 'Desert sweets': ['sweets', 'dates halva honey pistachio'], des_food: ['asian', 'dates pomegranate', 'eggplant coriander pepper sesame'], des_camp_buffet: ['buffet', 'dates halva fig', 'eggplant feta olive'],
  pir_tavern: ['grill', 'banana orange', 'tuna salmon chili corn'], wha_cafe: ['cafe', 'coconut pineapple lime', 'tuna avocado'], wha_inn_buffet: ['buffet', 'pineapple melon guava', 'tuna corn avocado'],
  'Bubble Tea': ['boba', 'mango peach lychee grape', '', 'jasmine lemongrass', 'neon_boba'], 'Metro Dogs': ['dogs', 'cherry orange', 'chili cheddar corn mushroom bbq', '', 'metro_dog'], met_diner: ['grill', 'cherry chocolate', 'mozzarella pepper bbq avocado', '', 'sky_waffle'], met_cafe: ['cafe', 'pistachio caramel cherry', 'mozzarella pesto'], met_hotel_buffet: ['buffet', 'cherry chocolate hazelnut', 'pepper mozzarella basil'],
  met_games_bar: ['snack', 'chocolate cherry', 'corn chili mozzarella'], sha_club_bar: ['snack', 'plum mint', 'pumpkin olive spinach'], ship_club_bar: ['snack', 'coconut lemon', 'salmon feta rosemary'], vol_games_bar: ['snack', 'orange ginger', 'pepper bbq eggplant'],
  ori_tea: ['tea', 'lychee almond ginger', '', 'lemongrass sage jasmine', 'jasmine_tea honey_cookies'], ori_noodles: ['asian', 'ginger mango', 'teriyaki sesame mushroom chili', '', 'palace_noodles'], ori_inn_buffet: ['buffet', 'plum lychee almond', 'teriyaki sesame coriander'], 'Peach buns': ['bakery', 'peach plum lychee', 'sesame'], Dumplings: ['asian', 'orange', 'spinach pumpkin salmon corn zucchini', '', 'silk_dumplings'], 'Tea and sweets': ['tea', 'rose fig mango', '', 'chamomile verbena hibiscus', 'rose_cake'],
  sak_ramen: ['asian', 'ginger plum', 'salmon mushroom sesame teriyaki', '', 'taro_ramen'], sak_cats: ['cafe', 'peach strawberry vanilla', 'salmon tuna', '', 'matcha_latte'], sak_capsule_buffet: ['buffet', 'melon apple', 'teriyaki corn'], sak_ryokan_buffet: ['buffet', 'plum peach ginger', 'salmon sesame mushroom'], sak_arcade_bar: ['snack', 'grape melon', 'teriyaki salmon'],
  'Dango and mochi': ['bakery', 'strawberry rose melon plum', 'sesame', '', 'sakura_mochi'], 'Octopus balls': ['asian', 'lemon', 'tuna teriyaki corn pepper', '', 'takoyaki'], 'Matcha ice': ['ice', 'fig apricot raspberry dates'], 'Rice balls': ['asian', 'pear', 'salmon tuna avocado sesame', '', 'onigiri'], 'Bento boxes': ['plane', 'melon grape', 'teriyaki salmon zucchini', '', 'tamago_sushi'],
  'air_cafe@sakura': ['plane', 'peach plum', 'salmon mushroom teriyaki'], 'air_gelato@sakura': ['ice', 'melon peach plum pear'],
  isl_food: ['grill', 'mango pineapple', 'salmon avocado corn pepper', '', 'fish_taco sun_pizza fruit_bowl'], isl_gelato: ['ice', 'mango passion coconut melon'], 'Ice Pops': ['ice', 'watermelon lime orange apple', '', '', 'island_pop'], 'Pool Bar': ['drinks', 'pineapple mango guava kiwi', '', '', 'coconut_shake'], isl_resort_buffet: ['buffet', 'mango banana coconut', 'avocado sweetpotato basil'], isl_villa0_buffet: ['buffet', 'passion lime', 'corn tomato'], isl_villa1_buffet: ['buffet', 'mint kiwi', 'spinach feta'], isl_villa2_buffet: ['buffet', 'orange apricot', 'pumpkin cheddar'],
  sha_cafe: ['cafe', 'plum grape chocolate', 'eggplant spinach'], 'Moon Cookies': ['bakery', 'marshmallow vanilla hazelnut fig', 'sesame'],
  ship_food: ['pizza', 'lemon orange', 'salmon tuna basil olive', '', 'captain_pasta sea_burger'], ship_gelato: ['ice', 'lemon blueberry apricot vanilla'], ship_cafe: ['cafe', 'lemon apricot blueberry', 'feta basil'], ship_lounge: ['drinks', 'lychee blueberry kiwi lime'], 'Sunny Bar': ['drinks', 'orange apricot banana melon'], 'Popcorn & Candy': ['sweets', 'caramel cherry chocolate banana'], ship_cabin_buffet: ['buffet', 'grape lemon', 'tomato mozzarella'],
  sky_cafe: ['ice', 'marshmallow vanilla lavender rose peach'], snow_cocoa: ['warm', 'hazelnut caramel cinnamon', 'cheddar', 'chamomile', 'snow_cocoa'], 'Hot Chocolate': ['warm', 'mint orange cherry vanilla', 'rosemary'], snow_lodge_buffet: ['buffet', 'maple cinnamon apple', 'pumpkin mushroom cheddar'],
  vol_food: ['grill', 'orange cinnamon', 'chili bbq pepper sweetpotato', '', 'lava_burger magma_pizza ember_wings'], 'Volcano Cakes': ['bakery', 'cinnamon chocolate orange', 'chili', '', 'volcano_cake'], 'Cool Down Ice': ['ice', 'pomegranate raspberry lime mint'], vol_resort_buffet: ['buffet', 'orange pomegranate ginger', 'pepper chili sweetpotato', '', 'fire_tea'],
  hotel_pool: ['ice', 'melon kiwi raspberry pear'], hotel_rest: ['buffet', 'raspberry vanilla almond', 'basil tomato zucchini'],
  mall_burger: ['grill', 'grape lime', 'sweetpotato mozzarella corn teriyaki'], mall_pizza: ['pizza', 'chocolate caramel', 'sweetpotato corn pepper basil'], mall_cafe: ['cafe', 'orange pear almond', 'zucchini tomato'], mall_gelato: ['ice', 'pistachio strawberry banana cherry'], mall_sweets: ['sweets', 'pineapple mango mint apple'], mall_tea: ['boba', 'strawberry kiwi passion melon', '', 'hibiscus chamomile'],
  isl_resort_pool: ['poolbar', 'coconut mango pineapple'], met_hotel_pool: ['poolbar', 'grape cherry raspberry'], ori_inn_pool: ['poolbar', 'lychee plum rose'], vol_resort_pool: ['poolbar', 'orange cinnamon pomegranate'], sak_capsule_pool: ['poolbar', 'melon strawberry kiwi'], sak_ryokan_pool: ['poolbar', 'peach pear blueberry'],
  met_mall_burger: ['grill', 'plum pear', 'pesto spinach salmon zucchini'], met_mall_pizza: ['pizza', 'pistachio halva', 'zucchini mozzarella chili teriyaki'], met_mall_cafe: ['cafe', 'grape fig melon', 'pepper corn'], met_mall_gelato: ['ice', 'halva chocolate honey apple'], met_mall_sweets: ['sweets', 'peach guava grape kiwi'], met_mall_tea: ['boba', 'blueberry raspberry apple pear', '', 'verbena sage'],
};
const GROCERY = {
  mall_grocery: ['shop', 'peach vanilla banana almond', 'cheddar rosemary'], met_mall_grocery: ['shop', 'cherry chocolate caramel', 'olive bbq'], met_market: ['shop', 'blueberry hazelnut apple', 'basil mozzarella'], isl_market: ['shop', 'mango coconut pineapple', 'avocado corn'], ori_market: ['shop', 'ginger lychee plum', 'sesame coriander'], vol_market: ['shop', 'cinnamon orange pomegranate', 'chili pepper'],
  sak_market: ['shop', 'melon peach grape', 'teriyaki sesame salmon'], 'Festival fruit': ['fruit', 'peach melon grape'], 'air_market@sakura': ['shop', 'cherry kiwi melon', 'salmon tuna'],
  'air_market@airport': ['shop', 'strawberry honey pear', 'feta tomato'], 'air_market@paradise': ['shop', 'banana passion guava', 'sweetpotato pesto'], 'air_market@metropolis': ['shop', 'grape marshmallow raspberry', 'mushroom spinach'], 'air_market@volcania': ['shop', 'plum apricot maple', 'eggplant pumpkin'], 'air_market@orienta': ['shop', 'fig rose melon', 'teriyaki zucchini'],
  'Spices & dates': ['fruit', 'dates fig apricot'], 'Fresh Fruit': ['fruit', 'mango pineapple kiwi'], 'Fruit cart': ['fruit', 'lychee pear plum'],
};
const taken = new Set(TAKEN), cap = (s) => s[0].toUpperCase() + s.slice(1);
function cook(key, [cuisine, sweet = '', savoury = '', herb = ''], count) {
  const own = { s: sweet ? W(sweet) : [], v: savoury ? W(savoury) : [], d: [...(herb ? W(herb) : []), ...(sweet ? W(sweet) : [])] }, rest = { s: Object.keys(SWEET), v: Object.keys(SAVOURY), d: [...Object.keys(SWEET).slice(0, 25), ...Object.keys(HERB)] };
  const out = [];
  // when the kitchen runs out of new ideas, the spare dishes complete the menu
  for (const dishes of [W(CUISINE[cuisine]), W(CUISINE.spare)]) for (let round = 0; round < 9 && out.length < count; round++) for (let i = 0; i < dishes.length && out.length < count; i++) {
    const d = dishes[i], [en, he, , kind, hunger, fun, energy, price, icon] = DISH[d], n = own[kind].length, pool = [...own[kind].map((_, k) => own[kind][(k + i + round) % n]), ...rest[kind].map((_, k) => rest[kind][(k + key.length * 3 + i) % rest[kind].length])];
    const f = pool.find((q) => !taken.has(d + '_' + q)); if (!f) continue; taken.add(d + '_' + f); const [fe, fh] = FLAVOURS[f];
    out.push({ id: `f_${d}_${f}`, icon, price: +price, hunger: +hunger, fun: +fun, energy: +energy, name: { en: d === 'dried' ? `Dried ${fe.toLowerCase()}` : cap(`${fe} ${en}`), he: `${he} ${fh}` } });
  }
  return out;
}
export const LINE_FOOD = {}, LINE_GROCERY = {}, LINE_DUTY = {};
export function makeFood(FOOD_MENUS) {
  const special = {}; for (const k of Object.keys(FOOD_MENUS)) for (const f of FOOD_MENUS[k]) special[f.id] = f;
  for (const key in FOOD) { const own = (FOOD[key][4] ? W(FOOD[key][4]) : []).map((id) => special[id]).filter(Boolean); LINE_FOOD[key] = [...own, ...cook(key, FOOD[key], 10 - own.length)]; }
  for (const key in GROCERY) LINE_GROCERY[key] = cook(key, GROCERY[key], 12);
}
// the model and the colour of a dish made here: used by the product photos
export function dishOf(id) { const m = /^f_([a-z]+)_([a-z]+)$/.exec(id); if (!m || !DISH[m[1]] || !FLAVOURS[m[2]]) return null; return { model: DISH[m[1]][2], colour: parseInt(FLAVOURS[m[2]][2], 16), kind: DISH[m[1]][3] }; }

// ---------- duty free abroad: goods with the heroes of the country ----------
const HERO = { paradise: [['Dolphin', 'דולפין', '#5bc8f5'], ['Palm', 'דקל', '#6fd08c'], ['Turtle', 'צב ים', '#3fc1a5'], ['Shell', 'צדף', '#ffb3a7']], metropolis: [['Robot', 'רובוט', '#9fb4d9'], ['Skyline', 'קו הרקיע', '#7a6cf0'], ['Alley cat', 'חתול רחוב', '#ffb35c'], ['Neon', 'ניאון', '#ff6fc8']], volcania: [['Dragon', 'דרקון', '#e8604c'], ['Lava', 'לבה', '#ff9a3c'], ['Phoenix', 'עוף החול', '#ffcf4d'], ['Crystal', 'קריסטל', '#b58cf0']], orienta: [['Panda', 'פנדה', '#a9b0bd'], ['Lotus', 'לוטוס', '#ff9ec4'], ['Crane', 'עגור', '#8fc7e8'], ['Lantern', 'עששית', '#e5484d']], sakura: [['Lucky cat', 'חתול המזל', '#ffd34e'], ['Robot Tetsu', 'טטסו הרובוט', '#5b8def'], ['Kaijiro', 'קאיג׳ירו', '#58c9a4'], ['Cherry blossom', 'פריחת הדובדבן', '#ff8fc4']] };
const GOODS = {
  beauty: [['perfume', 'בושם', '🌷', 26, { fun: 15, use: 'smell' }], ['hand cream', 'קרם ידיים', '🧴', 14, { fun: 8, energy: 4, use: 'smell' }], ['lip balm', 'שפתון לחות', '🎀', 10, { fun: 7, use: 'smell' }], ['glitter spray', 'ספריי נצנצים', '✨', 13, { fun: 11, use: 'smell' }]],
  sweets: [['chocolate bar', 'שוקולד', '🍫', 7, { hunger: 14, fun: 9 }], ['pralines', 'פרלינים', '🎁', 17, { hunger: 16, fun: 16 }], ['lollipop', 'סוכריית', '🍭', 4, { hunger: 5, fun: 9 }], ['cupcakes', 'קאפקייקס', '🧁', 9, { hunger: 18, fun: 11 }]],
  toys: [['plush toy', 'בובת', '🧸', 22, { fun: 20, use: 'play' }], ['rocket', 'טיל צעצוע', '🚀', 19, { fun: 16, use: 'play' }], ['ball', 'כדור', '🎾', 7, { fun: 9, use: 'play' }], ['paint set', 'ערכת ציור', '🎨', 13, { fun: 13, use: 'play' }]],
};
export function makeDuty(DUTY) {
  for (const w in HERO) for (const dept in DUTY) {
    const kinds = GOODS[dept] || DUTY[dept].slice(0, 4).map((it) => [it.name.en, it.name.he, it.icon, it.price, { ...it, id: undefined, name: undefined, price: undefined, icon: undefined }]);
    const heroes = HERO[w]; LINE_DUTY[`${dept}@${w}`] = Array.from({ length: 8 }, (_, i) => { const [en, he, icon, price, more] = kinds[i % kinds.length], q = heroes[(i < 4 ? i : i + 2) % heroes.length]; return { ...more, tint: q[2], id: `d_${dept}_${w}_${i}`, icon, price: Math.round(price * 1.05), name: { en: `${q[0]} ${en.toLowerCase()}`, he: `${he} ${q[1]}` } }; });
  }
}

// ---------- which list belongs to a place ----------
export function lineKey(place) {
  if (!place) return null; const has = (k) => k && (CLOTHING[k] || FOOD[k] || GROCERY[k]) ? k : null;
  return has(place.line) || has(place.at && `${place.id}@${place.at}`) || has(place.id && `${place.id}@airport`) || has(place.id) || has(place.name?.en);
}
export const dutyOf = (place, DUTY) => LINE_DUTY[`${place.dept}@${place.at}`] || DUTY[place.dept];
// goods that exist only once (vehicles, pets, eggs...) are shared out between the city shop and the two malls
export const shareOf = (items, place, weights = [3, 2, 2]) => { const who = /^met_mall/.test(place.line || '') ? 2 : /^mall/.test(place.line || '') ? 1 : 0, all = weights.reduce((a, b) => a + b), at = (i) => { const k = i % all; return k < weights[0] ? 0 : k < weights[0] + weights[1] ? 1 : 2; }; return items.filter((_, i) => at(i) === who); };
