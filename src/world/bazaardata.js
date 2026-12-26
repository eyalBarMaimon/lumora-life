// The markets abroad: two in every world, three stalls in each. Every stall sells its own things and every price can be bargained over.
// item: icon | Hebrew | English | price | hunger | fun | energy | use (s smell, p play, empty = food)
const tx = (en, he) => ({ en, he });
const read = (key, s) => s.trim().split('\n').map((l, i) => { const [icon, he, en, price, hunger, fun, energy, use] = l.split('|'); return { id: `bz_${key}_${i}`, icon, name: { en, he }, price: +price, ...(+hunger ? { hunger: +hunger } : {}), ...(+fun ? { fun: +fun } : {}), ...(+energy ? { energy: +energy } : {}), ...(use ? { use: use === 's' ? 'smell' : 'play' } : {}) }; });
const S = (key, en, he, icon, c, who, items) => ({ key: 'bz_' + key, name: tx(en, he), icon, c, who, items: read(key, items) });
export const BAZAARS = {
  paradise: [
    { id: 'sea', look: 'sea', icon: '🐠', c: 0x1fa8c9, name: tx('Fishermen’s Market', 'שוק הדייגים'), stalls: [
      S('sea1', 'Catch of the Day', 'הדיג של הבוקר', '🐠', 0x2fa8e0, tx('Captain Koa', 'קפטן קואה'), `
🐠|דג צלוי על מקל|Grilled fish on a stick|9|34|6|0|
🍲|מרק דייגים|Fishermen's stew|11|42|5|4|
🌊|אצות פריכות|Crispy seaweed|4|12|5|0|
🦴|קמע שן כריש|Shark tooth charm|14|0|13|0|p`),
      S('sea2', 'Treasure Nets', 'רשתות ואוצרות', '🐚', 0xff8a5c, tx('Nani', 'נאני'), `
🐚|קונכייה ששומעים בה ים|Shell with the sound of the sea|12|0|12|0|p
📿|שרשרת פנינים קטנה|Little pearl string|24|0|18|0|p
🛟|גלגל הצלה מיניאטורי|Tiny life ring|9|0|9|0|p
🗺|מפת אוצר ישנה|Old treasure map|16|0|16|0|p`),
      S('sea3', 'Coco Boat', 'סירת הקוקוס', '🥥', 0x4caf6d, tx('Uncle Manu', 'הדוד מאנו'), `
🥥|קוקוס פתוח עם קש|Open coconut with a straw|6|8|7|14|
🍯|דבש פרחים טרופיים|Tropical flower honey|8|12|8|10|
🥭|מנגו חתוך עם ליים|Sliced mango with lime|6|18|7|5|
🍪|עוגיות קוקוס קלויות|Toasted coconut cookies|5|15|8|0|`)] },
    { id: 'flower', look: 'flower', icon: '🌷', c: 0xff6fa8, name: tx('Flower Market', 'שוק הפרחים'), stalls: [
      S('flo1', 'Lei Garden', 'גן השרשראות', '🌸', 0xff6fa8, tx('Leilani', 'ליילאני'), `
🌸|שרשרת פרחי פלומריה|Plumeria garland|9|0|13|0|s
🌷|זר מהאי|Island bouquet|12|0|14|0|s
🌵|עציץ קטן במתנה|Little potted cactus|10|0|10|0|p
🧴|שמן פרחים|Flower oil|15|0|11|6|s`),
      S('flo2', 'Woven by Hand', 'קלוע ביד', '🧺', 0xffb347, tx('Grandma Tua', 'סבתא טואה'), `
🧺|סל קש קלוע|Woven straw basket|18|0|12|0|p
🎀|סרט לשיער מעלי דקל|Palm leaf hair ribbon|7|0|9|0|p
🪀|יו־יו מאגוז|Nut yo-yo|8|0|11|0|p
🧶|ערסל לבובות|Hammock for dolls|13|0|12|0|p`),
      S('flo3', 'Rainbow Fruit', 'פירות הקשת', '🍓', 0x8bc34a, tx('Kimo', 'קימו'), `
🍓|תותי יער בעלה בננה|Berries in a banana leaf|7|17|8|4|
🍋|לימון אדום מתוק|Sweet red lemon|3|7|6|7|
🍹|שייק של שבעה פירות|Seven fruit shake|9|16|10|12|
🍭|סוכריית קנה סוכר|Sugar cane sweet|3|6|9|4|`)] }],
  metropolis: [
    { id: 'flea', look: 'flea', icon: '📷', c: 0x7a5cff, name: tx('Flea Market', 'שוק הפשפשים'), stalls: [
      S('fle1', 'Old but Gold', 'ישן וזהב', '⏱', 0xc98a4a, tx('Mr. Rusty', 'מר ראסטי'), `
⏱|שעון כיס עתיק|Antique pocket watch|32|0|20|0|p
📷|מצלמת פילם|Film camera|38|0|24|0|p
🔑|מפתח מסתורי|Mysterious key|9|0|12|0|p
💡|מנורת שולחן משנות השבעים|Seventies desk lamp|22|0|14|0|p`),
      S('fle2', 'Vinyl Van', 'הטנדר של התקליטים', '🎵', 0xff4fa3, tx('DJ Lola', 'די־ג׳יי לולה'), `
🎵|תקליט דיסקו|Disco record|14|0|16|0|p
🎤|מיקרופון זהב|Golden microphone|26|0|19|0|p
🕹|משחק ארקייד ידני|Hand held arcade game|29|0|22|0|p
🖼|פוסטר הופעה חתום|Signed concert poster|17|0|15|0|p`),
      S('fle3', 'Grandpa’s Attic', 'עליית הגג של סבא', '🎩', 0x4f8f7a, tx('Otto', 'אוטו'), `
🎩|כובע קסמים עם ארנב|Magic hat with a rabbit|21|0|18|0|p
🧸|דובי משנת 1950|Teddy from 1950|25|0|19|0|p
📕|ספר בלשים צהוב|Yellowed detective book|8|0|13|0|p
🔮|כדור בדולח|Crystal ball|28|0|20|0|p`)] },
    { id: 'night', look: 'neon', icon: '🍜', c: 0xff3f9d, name: tx('Neon Food Market', 'שוק האוכל הזוהר'), stalls: [
      S('nit1', 'Wok Star', 'ווק סטאר', '🍜', 0xff5548, tx('Chef Mia', 'שף מיה'), `
🍜|אטריות מוקפצות באש|Fire tossed noodles|11|44|8|0|
🥟|כיסונים זוהרים|Glowing dumplings|9|31|10|0|
🌶|כנפיים חריפות־מתוקות|Sweet and spicy wings|10|36|7|0|
🍵|תה קר עם בועות אור|Iced tea with light bubbles|6|5|9|15|`),
      S('nit2', 'Cloud Sugar', 'סוכר מהעננים', '🍭', 0xff8fd8, tx('Pixie', 'פיקסי'), `
🍭|שערות סבתא שמאירות|Light up cotton candy|7|8|16|0|
🍩|דונאט ענק לשניים|Giant donut for two|9|26|13|0|
🍨|גלידה מגולגלת|Rolled ice cream|8|15|14|0|
🍫|פונדו שוקולד בכוס|Chocolate fondue cup|8|17|13|0|`),
      S('nit3', 'Rooftop Grill', 'הגריל של הגגות', '🍔', 0xffa63d, tx('Big Sam', 'סאם הגדול'), `
🍔|המבורגר שלוש קומות|Three storey burger|14|52|9|0|
🌭|נקניקייה באורך חצי מטר|Half metre hot dog|10|40|11|0|
🍟|צ׳יפס עם זהב אכיל|Fries with edible gold|12|26|15|0|
🥤|סודה כחולה מהבהבת|Blinking blue soda|5|5|11|9|`)] }],
  orienta: [
    { id: 'spice', look: 'spice', icon: '🌶', c: 0xe08a1e, name: tx('Spice Bazaar', 'בזאר התבלינים'), stalls: [
      S('spi1', 'Seven Mountains', 'שבעת הרי התבלין', '🌶', 0xe5662a, tx('Master Zafar', 'מאסטר זפאר'), `
🌶|תערובת שבעת התבלינים|Seven spice blend|11|0|12|0|s
✨|זעפרן בקופסת זהב|Saffron in a golden box|34|0|21|0|s
🧴|שמן שושנים לריח טוב|Fragrant rose oil|19|0|13|5|s
🍪|לחם תבלינים חם|Warm spice bread|6|24|6|0|`),
      S('spi2', 'Tea of the Clouds', 'התה של העננים', '🫖', 0x3f9d6c, tx('Lady Mei', 'גברת מיי'), `
🫖|קומקום חרסינה מצויר|Painted porcelain teapot|30|0|17|0|p
🍵|תה פורח בכוס|Blooming tea|8|3|11|17|
🍵|תה לבן מההרים|White mountain tea|12|3|9|21|
🍯|חלת דבש שלמה|Whole honeycomb|10|16|9|11|`),
      S('spi3', 'Sweet Caravan', 'שיירת המתוקים', '🍭', 0xc04f8a, tx('Tariq', 'טאריק'), `
🍭|סוכר מסולסל בצורת דרקון|Dragon shaped sugar|8|8|15|0|
🍪|בקלוואה פיסטוק|Pistachio baklava|7|18|11|0|
🍫|אגוזים בשוקולד ורדים|Nuts in rose chocolate|9|17|12|3|
🍑|אפרסקים מסוכרים|Candied peaches|6|15|10|3|`)] },
    { id: 'silk', look: 'silk', icon: '👘', c: 0x9c2f6f, name: tx('Silk and Treasures', 'שוק המשי והעתיקות'), stalls: [
      S('sil1', 'Hall of Silk', 'היכל המשי', '🧵', 0xb4233c, tx('Lin the weaver', 'לין האורגת'), `
🧣|צעיף משי רקום|Embroidered silk scarf|33|0|18|0|p
🎀|סרט משי זהוב|Golden silk ribbon|12|0|11|0|p
☂|שמשיית נייר מצוירת|Painted paper parasol|24|0|16|0|p
🧶|כדורי חוט של מזל|Lucky thread balls|10|0|10|0|p`),
      S('sil2', 'Jade Corner', 'פינת הירקן', '💎', 0x2f9d78, tx('Old Shen', 'שן הזקן'), `
💎|אבן ירקן מלוטשת|Polished jade stone|40|0|21|0|p
💍|טבעת דרקון|Dragon ring|29|0|17|0|p
🔮|כדור חלומות|Dream orb|26|0|18|0|p
🐉|פסלון דרקון מעופף|Flying dragon figure|31|0|20|0|p`),
      S('sil3', 'Lantern Maker', 'בונה הפנסים', '🏮', 0xff7a2f, tx('Bao', 'באו'), `
🏮|פנס משאלות|Wishing lantern|13|0|16|0|p
🖼|ציור דיו על מגילה|Ink painting on a scroll|27|0|15|0|p
🪁|עפיפון פניקס|Phoenix kite|18|0|19|0|p
🎭|מסכת תיאטרון|Theatre mask|22|0|16|0|p`)] }],
  volcania: [
    { id: 'gem', look: 'gem', icon: '💎', c: 0x9b5cff, name: tx('Crystal Market', 'שוק הקריסטלים'), stalls: [
      S('gem1', 'Heart of the Mountain', 'לב ההר', '💎', 0xa06bff, tx('Miner Greta', 'גרטה הכורה'), `
💎|קריסטל סגול ענק|Huge purple crystal|42|0|23|0|p
🔺|פירמידת אובסידיאן|Obsidian pyramid|27|0|15|0|p
🥚|אבן ביצת דרקון|Dragon egg stone|36|0|22|0|p
💍|טבעת אבן אש|Fire stone ring|31|0|18|0|p`),
      S('gem2', 'Crack a Geode', 'לפצח אבן פלא', '🪨', 0x3fb8c9, tx('Rocky', 'רוקי'), `
🌈|אבן קשת מפוצחת|Cracked rainbow geode|18|0|18|0|p
🪐|מטאוריט קטן|Little meteorite|33|0|22|0|p
🦕|מאובן דינוזאור|Dinosaur fossil|29|0|20|0|p
✨|אבק כוכבים בבקבוק|Bottled stardust|16|0|15|0|s`),
      S('gem3', 'Smith of Sparks', 'צורף הניצוצות', '👑', 0xffb020, tx('Ember', 'אמבר'), `
👑|כתר מתכת מהלבה|Crown forged in lava|44|0|24|0|p
📿|צמיד זהב וולקני|Volcanic gold bracelet|28|0|16|0|p
🔑|מפתח לשער הר הגעש|Key to the volcano gate|14|0|13|0|p
🛎|פעמון ברונזה|Bronze bell|20|0|13|0|p`)] },
    { id: 'ember', look: 'fire', icon: '🔥', c: 0xe5432f, name: tx('Ember Night Market', 'שוק הגחלים'), stalls: [
      S('emb1', 'Lava Grill', 'על גחלי הלבה', '🔥', 0xff5a1f, tx('Chef Brasa', 'שף בראסה'), `
🌶|שיפוד על אבן לוהטת|Skewer on a hot stone|12|41|8|0|
🍅|עגבניות צלויות בלבה|Lava roasted tomatoes|7|22|6|0|
🧀|גבינה נמסה באש|Fire melted cheese|9|33|8|0|
🥔|תפוח אדמה באפר|Potato baked in ash|6|29|5|0|`),
      S('emb2', 'Clay and Ash', 'חימר ואפר', '🎨', 0xb5643c, tx('Terra', 'טרה'), `
🎨|כד חימר לצביעה|Clay jar to paint|15|0|16|0|p
🗿|פסלון שומר ההר|Mountain guardian figure|23|0|14|0|p
☕|ספל שחור מאפר|Black ash mug|13|0|10|0|p
♨|מלח מעיינות חמים|Hot spring bath salt|11|0|9|12|s`),
      S('emb3', 'Cool Down', 'להתקרר', '🍧', 0x4fc3f7, tx('Frosty', 'פרוסטי'), `
🍧|קרח מגורר עם רימונים|Shaved ice with pomegranate|7|10|13|6|
🥤|לימונדת אדים|Steaming lemonade|6|6|9|13|
🍦|גלידת קרמל שרוף|Burnt caramel ice cream|8|15|14|0|
💧|מי מעיין מההר|Mountain spring water|3|2|2|14|`)] }],
  sakura: [
    { id: 'fish', look: 'fish', icon: '🍣', c: 0x2f6fd8, name: tx('Morning Fish Market', 'שוק הדגים של הבוקר'), stalls: [
      S('fis1', 'Tuna King', 'מלך הטונה', '🍣', 0x2f6fd8, tx('Taro', 'טארו'), `
🍣|ניגירי של הבוקר|Morning nigiri|13|33|13|0|
🍙|אורז עטוף באצה|Seaweed rice wrap|6|25|6|0|
🍜|מרק מיסו עם צדפים|Miso soup with clams|8|28|6|7|
🎏|דגל דג צבעוני|Colourful carp flag|14|0|14|0|p`),
      S('fis2', 'Egg on a Stick', 'חביתה על מקל', '🥚', 0xffc53d, tx('Hana', 'האנה'), `
🥚|חביתת גלגול מתוקה|Sweet rolled omelette|6|24|9|0|
🥟|גיוזה פריכה|Crispy gyoza|8|30|9|0|
🍡|דנגו שלושה צבעים|Three colour dango|5|14|13|0|
🍵|תה אורז קלוי|Roasted rice tea|5|3|7|15|`),
      S('fis3', 'Sharp and Shiny', 'חד ומבריק', '🥢', 0x5b6a8a, tx('Kenji', 'קנג׳י'), `
🍽|צלחת קרמיקה כחולה|Blue ceramic plate|21|0|12|0|p
🍶|בקבוק מצויר בעבודת יד|Hand painted bottle|24|0|13|0|p
🧺|סל במבוק|Bamboo basket|16|0|11|0|p
🐚|פעמון רוח מצדפים|Shell wind chime|15|0|15|0|p`)] },
    { id: 'mask', look: 'mask', icon: '🎭', c: 0xd9528a, name: tx('Mask and Toy Market', 'שוק המסכות והצעצועים'), stalls: [
      S('mas1', 'Fox Masks', 'מסכות השועל', '🦊', 0xe5484d, tx('Yuki', 'יוקי'), `
🦊|מסכת שועל לבנה|White fox mask|22|0|20|0|p
🎭|מסכת רוח צוחקת|Laughing spirit mask|24|0|19|0|p
🏮|פנס נייר קטן|Little paper lantern|11|0|13|0|p
🛎|פעמון מזל|Lucky bell|9|0|11|0|p`),
      S('mas2', 'Robot Alley', 'סמטת הרובוטים', '🤖', 0x3a6bff, tx('Professor Pico', 'פרופסור פיקו'), `
🤖|רובוט רוח קפיצי|Wind up robot|27|0|23|0|p
🚄|רכבת קליע לצעצוע|Toy bullet train|32|0|24|0|p
👽|כדור הפתעה נדיר|Rare capsule ball|12|0|17|0|p
🎮|קלף משחק מנצנץ|Shiny trading card|15|0|18|0|p`),
      S('mas3', 'Paper Garden', 'גן הנייר', '🌸', 0xff8fc4, tx('Aiko', 'איקו'), `
🌸|אלף עגורים מנייר|Paper cranes|18|0|17|0|p
📕|מחברת פריחת הדובדבן|Cherry blossom notebook|11|0|11|0|p
☂|מטרייה שקופה עם פרחים|Clear umbrella with petals|19|0|14|0|p
🎐|קטורת יער|Forest incense|10|0|9|8|s`)] }],
};
export const bazaarGoods = () => Object.fromEntries(Object.values(BAZAARS).flat().flatMap((m) => m.stalls).map((s) => [s.key, s.items]));
