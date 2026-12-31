// FEED: every magazine and every block, in one place. Read by the site (magazine.js) and by
// the content engine (scripts/spot), which sorts each new story into these blocks.
//
// A block is one line:  name | what belongs in it | view | rules
// Its id is the magazine and its line number (go-1 … go-10). Never reorder lines: add at the end.
//
// Views:  lead rail list grid places index guide time band truth split updates
// Rules (all optional):
//   n=2-6     fewest and most stories. Below the fewest the block is not shown at all.
//   age=30    days until a story is too old for this block
//   base=5    editorial weight, 1-10
//   we        lifts towards the weekend (the reader's own weekend)
//   am noon eve night    lifts at that part of the day
//   m=6,7,8   lifts in these months
//   mine      only from what the reader follows
//   near      prefers stories from the reader's own country
//   need=x    waits for a data source that is not connected yet, and stays hidden until it is.
//             Nothing invented is ever shown in its place.
const MAGAZINES = {
  go: { topics: ['travel'], subs: ['יפן', 'טיסות זולות', 'חופשות משפחתיות', 'מלונות', 'איטליה', 'יוון'], blocks: `
לאן טסים?|יעדים מומלצים לפי עונה והעדפות|places|n=2-5 age=90 base=8
טסים בזול|טיסות אטרקטיביות ומחירי טיסה|list|need=flights
פנינות נסתרות|יעדים ומקומות שלא כולם מכירים|split|n=2-3 age=180
מיוחד לסופ״ש|חופשות קצרות, בילויים ופעילויות|rail|n=3-8 age=60 we
המדריך המלא|מדריכי טיולים לפי מדינות וערים|guide|n=2-6 age=365
צ׳ק־אין|מלונות ומקומות לינה מיוחדים|grid|n=2-4 age=120
לפני שטסים|כללים, אזהרות וטיפים לתיירים|list|n=2-5 age=90 base=7 am
היעד הבא|יעדים שצוברים פופולריות|lead|n=1-3 age=90 base=6
חופשה בהתאמה אישית|לפי תקציב, הרכב משפחתי וסגנון|rail|n=2-6 age=120 mine
רק בשביל החוויה|אטרקציות וחוויות יוצאות דופן|band|n=1-2 age=180 night` },
  spot: { topics: ['odd'], subs: ['תעלומות', 'שיאי גינס', 'בעלי חיים', 'היסטוריה מוזרה'], blocks: `
לא תאמינו|סיפורים אמיתיים ובלתי שגרתיים|lead|n=1-3 age=45 base=8
עולם מוזר|מנהגים ותופעות חריגות|rail|n=3-8 age=120
איך זה קרה?|אירועים מפתיעים וההסברים מאחוריהם|split|n=2-3 age=90
תעלומות פתוחות|סיפורים מסתוריים בלתי פתורים|band|n=1-2 age=365 night
שיאים מטורפים|שיאים והישגים יוצאי דופן|index|n=3-5 age=180
רק במדינה הזאת|סיפורים מקומיים חריגים|places|n=2-5 age=90
אמיתי או פייק?|בדיקת סיפורים ויראליים|truth|n=1-2 age=60 base=7
אנשים לא רגילים|סיפורי חיים מיוחדים|grid|n=2-4 age=180 night
היום לפני|אירועים ביזאריים מההיסטוריה|time|n=2-5 age=400
הסיפור שישאיר אותך בהלם|הסיפור המפתיע של היום|lead|n=1-1 age=2 base=9` },
  buzz: { topics: ['trends'], subs: ['טיקטוק', 'אינסטגרם', 'יוצרי תוכן', 'ממים'], blocks: `
שובר את הרשת|תוכן ויראלי בולט|lead|n=1-3 age=10 base=8
לפני כולם|טרנדים בתחילת דרכם|band|n=1-2 age=30 base=7
מה כולם מדברים?|נושאי שיחה חמים ברשת|index|n=3-5 age=7 base=7 am
הכוכבים החדשים|יוצרי תוכן בצמיחה|grid|n=2-4 age=60
הטרנד של השבוע|התופעה הבולטת של השבוע|split|n=1-3 age=8 base=7
מעבר למסך|הסיפור מאחורי התוכן הוויראלי|split|n=2-3 age=60 night
הרשת לא נרגעת|סערות ודיונים ברשת|list|n=2-5 age=10
ויראלי בעולם|טרנדים לפי מדינות|places|n=2-5 age=30
שווה לעקוב|יוצרי תוכן בהתאמה אישית|rail|n=2-6 age=60 mine
לאן זה הולך?|מגמות מתפתחות בתרבות הדיגיטלית|list|n=2-4 age=60` },
  play: { topics: ['sport'], subs: ['NBA', 'כדורגל', 'ליגת האלופות', 'טניס', 'פורמולה 1', 'כדורסל'], blocks: `
על המגרש|תוצאות ואירועי ספורט|updates|n=2-6 age=3 base=9 am
המשחקים שאסור לפספס|משחקים ותחרויות קרובים|time|need=fixtures we
הקבוצות שלי|תוכן על הקבוצות האהובות|rail|n=2-8 age=21 mine base=8
חלון ההעברות|החתמות ועסקאות|list|n=2-6 age=14 m=1,6,7,8
הכוכב הבא|ספורטאים מבטיחים|split|n=1-3 age=60
מאחורי המשחק|סיפורים אנושיים|lead|n=1-2 age=60 night
רגעי השיא|האירועים הבולטים|rail|n=3-8 age=7
מחוץ למגרש|הצד האישי והעסקי של הספורט|grid|n=2-4 age=30
המספרים מדברים|סטטיסטיקות ושיאים|index|n=3-5 age=30
מסביב לעולם|ליגות וענפי ספורט פחות מוכרים|places|n=2-4 age=45` },
  look: { topics: [], subs: ['שבוע האופנה', 'סניקרס', 'איפור', 'טיפוח', 'יוקרה', 'אופנת רחוב'], blocks: `
מה לובשים עכשיו?|טרנדים באופנה|lead|n=1-3 age=30 base=8
מהמסלול לרחוב|תצוגות אופנה והשראה|rail|n=3-8 age=60 m=2,3,9,10
הלוק של היום|השראה בהתאמה אישית|grid|n=2-4 age=30 mine am
ביוטי על המדף|מוצרי איפור וטיפוח חדשים|grid|n=2-4 age=45
סטייל בתקציב|אופנה במחירים נגישים|list|n=2-5 age=45
הארון שלך|המלצות לפי סגנון אישי|rail|n=2-6 age=60 mine
אופנה מסביב לעולם|מגמות בינלאומיות|places|n=2-5 age=60
מאחורי המותג|סיפורי מעצבים ומותגים|split|n=1-3 age=120 night
הדבר הבא|קולקציות וטרנדים עתידיים|band|n=1-2 age=60
שווה את המחיר?|סקירות והשוואות|index|n=2-5 age=90` },
  frame: { topics: ['entertainment'], subs: ['מארוול', 'דיסני', 'הוליווד', 'נטפליקס', 'אוסקר', 'HBO'], blocks: `
עכשיו בקולנוע|סרטים חדשים|rail|n=3-8 age=30 base=8 we
מה רואים הערב?|המלצות צפייה אישיות|grid|n=2-4 age=45 base=7 eve
בקופות|הכנסות, הישגים ושיאים|index|n=2-5 age=10
בדרך למסך|סרטים וסדרות עתידיים|lead|n=1-3 age=45 base=7
מאחורי הקלעים|סיפורים מהפקות|split|n=2-3 age=60 night
מלחמת הסטרימינג|פלטפורמות וסדרות חדשות|list|n=2-5 age=21
היקום שלך|תוכן על זיכיונות אהובים|rail|n=2-6 age=60 mine
שווה צפייה|סרטים וסדרות מתחת לרדאר|band|n=1-2 age=120 eve
הוליווד עכשיו|חדשות מתעשיית הקולנוע|list|n=2-6 age=10 base=6 am
חוזרים לקלאסיקות|סרטים וסדרות מהעבר|time|n=2-4 age=400 night` },
  pixel: { topics: ['tech', 'ai'], subs: ['OpenAI', 'אפל', 'גוגל', 'רובוטיקה', 'כלי AI', 'סמארטפונים'], blocks: `
AI עכשיו|חידושים בבינה מלאכותית|lead|n=1-3 age=21 base=9
הכלי הבא שלך|גילוי כלי AI ותוכנות שימושיות|rail|n=2-6 age=60 noon
הושק עכשיו|גאדג׳טים ומוצרים חדשים|grid|n=2-4 age=21 base=7
שווה שדרוג?|השוואות וסקירות|index|n=2-5 age=60
העתיד כבר כאן|טכנולוגיות פורצות דרך|band|n=1-2 age=90 night
קרב הענקיות|חברות הטכנולוגיה הגדולות|list|n=2-5 age=30 base=6
דיגיטל חכם|מדריכים וטיפים|guide|n=2-6 age=180 noon
סטארטאפ על הרדאר|חברות חדשניות|split|n=1-3 age=60
איך זה עובד?|הסברים לטכנולוגיות מורכבות|guide|n=2-5 age=365
הטכנולוגיה שלך|תוכן מותאם למכשירים ולתחומי עניין|rail|n=2-6 age=60 mine` },
  bite: { topics: ['food'], subs: ['מישלן', 'אוכל רחוב', 'מתכונים', 'יין', 'קפה', 'טבעוני'], blocks: `
על המזלג|חדשות מעולם האוכל|list|n=2-6 age=30 base=8 am
איפה אוכלים?|מסעדות לפי מיקום וטעם אישי|places|need=restaurants near eve
נפתח עכשיו|מסעדות חדשות|grid|n=2-4 age=45
הביס של הסופ״ש|המלצות לסוף השבוע|band|n=1-2 age=45 we
מה מבשלים היום?|מתכונים בהתאמה אישית|guide|n=2-6 age=365 noon eve
טעמים מהעולם|מטבחים ומנות בינלאומיים|places|n=2-5 age=180 base=7
מאחורי המטבח|סיפורי שפים ומסעדנים|split|n=1-3 age=120 night
אוכל רחוב|שווקים ודוכנים מיוחדים|rail|n=2-6 age=180
שווה להזמין?|ביקורות והשוואות|index|n=2-5 age=90
הטרנד על הצלחת|מגמות קולינריות|lead|n=1-3 age=90 base=7` },
  earth: { topics: [], subs: ['סופות', 'רעידות אדמה', 'הרי געש', 'שלג', 'בעלי חיים', 'אקלים'], blocks: `
איתני הטבע|סופות, שיטפונות, רעידות אדמה והרי געש|lead|n=1-3 age=14 base=9
מה קורה בשמיים?|מזג האוויר בישראל ובעולם|list|n=2-5 age=4 base=8 am
ממלכת החיות|בעלי חיים והסיפורים שלהם|rail|n=2-8 age=120
תפסו את הרגע|תיעודים נדירים של הטבע|grid|n=2-4 age=60 base=6
כדור הארץ משתנה|אקלים, קרחונים, יערות ואוקיינוסים|split|n=1-3 age=60
המקומות הקיצוניים|הכי חם, הכי קר, הכי עמוק והכי גבוה|places|n=2-5 age=180 base=6
איך זה עובד?|תופעות טבע בהסבר פשוט|guide|n=2-6 age=365
לילה בטבע|סיפור אחד גדול מהעולם הפראי|band|n=1-2 age=120 night` },
  cosmos: { topics: ['science'], subs: ['נאס״א', 'חורים שחורים', 'דינוזאורים', 'אקלים', 'מוח', 'בעלי חיים'], blocks: `
מעבר לכדור הארץ|חלל ואסטרונומיה|lead|n=1-3 age=45 base=8 night
התגלית של היום|מחקרים ותגליות|split|n=1-3 age=5 base=8 am
עולם מופלא|תופעות טבע יוצאות דופן|grid|n=2-4 age=120
מסע בזמן|היסטוריה, אבולוציה וארכיאולוגיה|time|n=2-5 age=120
השאלה הגדולה|שאלות מדעיות מרתקות|band|n=1-2 age=365 night
המשימה הבאה|שיגורים ומשימות חלל|time|n=2-5 age=30
כדור הארץ שלנו|סביבה ואקלים|list|n=2-5 age=45
ממלכת החיות|בעלי חיים|rail|n=3-8 age=120
זה באמת אפשרי?|בחינת תופעות מפתיעות|truth|n=1-2 age=120
המדע של המחר|מחקרים שעשויים לשנות את חיינו|list|n=2-5 age=60` },
  gear: { topics: ['cars'], subs: ['טסלה', 'BYD', 'פורשה', 'BMW', 'רכב חשמלי', 'אופנועים'], blocks: `
על הכביש|חדשות רכב|list|n=2-6 age=14 base=8 am
נחשף עכשיו|דגמים חדשים|lead|n=1-3 age=30 base=8
מבחן דרכים|סקירות וביקורות|split|n=1-3 age=90
הרכב הבא שלך|התאמה לתקציב ולצרכים|rail|n=2-6 age=90 mine
המהפכה החשמלית|רכבים חשמליים|rail|n=2-8 age=45 base=7
מתחת למכסה המנוע|מדריכים ותחזוקה|guide|n=2-6 age=365
מכוניות החלומות|רכבי יוקרה ומכוניות־על|band|n=1-2 age=120 night
שוק היד השנייה|מחירים ומגמות|index|need=carprices
כבישי העולם|מסלולי נהיגה ותרבות מוטורית|places|n=2-4 age=365 we
עתיד התחבורה|נהיגה אוטונומית ופתרונות תחבורה|grid|n=2-4 age=90` },
  rise: { topics: ['money'], subs: ['וול סטריט', 'ריבית', 'סטארטאפים', 'נדל״ן', 'קריפטו'], blocks: `
הכסף בעולם|חדשות כלכליות|list|n=2-6 age=7 base=8 am
השווקים עכשיו|מדדים ומגמות|index|need=markets
מאחורי הכסף|הסברים לתהליכים כלכליים|guide|n=2-5 age=180
סיפור ההצלחה|יזמים וחברות|split|n=1-3 age=120 night
עסקת היום|רכישות ומיזוגים|band|n=1-2 age=5 base=7
ענקיות בתנועה|מהלכים עסקיים משמעותיים|lead|n=1-3 age=21 base=7
הכיס שלך|כלכלה אישית ויוקר מחיה|list|n=2-5 age=60 noon
האקזיט הבא|סטארטאפים ותחומים בצמיחה|rail|n=2-6 age=60
הכסף במספרים|נתונים כלכליים ויזואליים|index|need=economy
תיק המעקב שלי|חברות, ענפים ומדדים שבמעקב|updates|n=2-6 age=30 mine base=7` },
  deal: { topics: [], subs: ['זכויות צרכן', 'גאדג׳טים', 'סופר', 'איקאה', 'אמזון'], blocks: `
המציאה של היום|מבצעים אטרקטיביים|band|need=offers
שווה את הכסף?|סקירות מוצרים|index|n=2-5 age=90
סל חכם|השוואת מחירים|index|need=prices
חדש על המדף|מוצרים חדשים|grid|n=2-4 age=45 base=7
אל תיפלו בפח|תחקירים והונאות צרכניות|lead|n=1-3 age=60 base=7
יקר מול זול|השוואת חלופות|split|n=2-3 age=90
קונים בעולם|טרנדים צרכניים מחו״ל|places|n=2-5 age=60
ירד במחיר|ירידות מחיר מאומתות|list|need=prices
הקנייה הבאה שלך|תוכן בהתאמה אישית|rail|n=2-6 age=60 mine
אותיות קטנות|זכויות צרכנים ותנאים|truth|n=1-3 age=180` },
  life: { topics: ['life', 'health'], subs: ['כושר', 'תזונה', 'שינה', 'בריאות הנפש', 'זוגיות', 'עיצוב הבית'], blocks: `
חיים טוב יותר|הרגלים לשיפור איכות החיים|lead|n=1-3 age=90 base=7
בריאות עכשיו|חדשות ומחקרים רפואיים|list|n=2-5 age=21 base=8 am
זזים|כושר ופעילות גופנית|rail|n=2-6 age=90 am
אוכלים חכם|תזונה מבוססת מידע אמין|grid|n=2-4 age=90 noon
לילה טוב|שינה ומנוחה|band|n=1-2 age=180 night
רגע לנפש|בריאות נפשית ורווחה|split|n=1-3 age=120 eve
מיתוס או אמת?|בדיקת טענות בריאותיות|truth|n=1-2 age=120
חיים ביחד|משפחה וזוגיות|rail|n=2-6 age=120
בריאות בהתאמה אישית|לפי תחומי עניין שהמשתמש בחר|rail|n=2-6 age=120 mine
לחיות אחרת|אורחות חיים והרגלים מהעולם|places|n=2-5 age=180` },
  now: { topics: ['news'], subs: [], blocks: `
מבזק עכשיו|האירוע המתפרץ המרכזי|lead|n=1-1 age=1 base=10
בדקות האחרונות|עדכונים חדשים|updates|n=1-6 age=1 base=9
מתעדכן בזמן אמת|אירועים פעילים|updates|n=1-6 age=1 base=8
ישראל עכשיו|אירועים מתפרצים בישראל|updates|n=1-6 age=1 base=8 near
העולם עכשיו|אירועים מתפרצים בזירה העולמית|updates|n=1-6 age=1 base=7
מפת האירועים|מוקדי חדשות פעילים|places|need=map
מה ידוע עד כה?|העובדות המאומתות|truth|n=1-3 age=1 base=8
מה השתנה?|התפתחויות חדשות באירוע|time|n=2-6 age=1 base=7
מוקד האירוע|תמונות ותיעוד מורשים|grid|need=media
ההתראות שלי|מבזקים לפי נושאים ואזורים|updates|n=1-6 age=1 mine` },
  echo: { topics: [], subs: ['פופ', 'היפ הופ', 'רוק', 'קיי־פופ', 'פסטיבלים', 'גראמי'], blocks: `
עולה לאוויר|שירים ואלבומים חדשים|rail|n=2-8 age=21 base=8
על הבמה|הופעות ופסטיבלים|lead|n=1-3 age=45 base=7 we eve
המצעדים עכשיו|שירים בולטים בעולם|index|need=charts
הצליל הבא|אמנים בתחילת הפריצה|split|n=1-3 age=90
בשביל האוזניים שלך|המלצות לפי טעם מוזיקלי|rail|n=2-6 age=60 mine
מאחורי השיר|סיפורים מאחורי יצירות|band|n=1-2 age=180 night
כרטיסים להופעה|גילוי הופעות רלוונטיות|time|need=tickets
מוזיקה מעבר לגבול|מוזיקה ממדינות שונות|places|n=2-5 age=90
חוזרים לתקליט|אלבומים וקלאסיקות|time|n=2-4 age=400 night
התעשייה מתנגנת|הצד העסקי של המוזיקה|list|n=2-5 age=45` },
  glam: { topics: [], subs: ['השטיח האדום', 'משפחת המלוכה', 'קיי־פופ', 'הוליווד'], blocks: `
באור הזרקורים|הסיפורים החמים בעולם הסלבס|lead|n=1-3 age=10 base=8
מי עם מי?|חדשות זוגיות של מפורסמים|grid|n=2-4 age=21
השטיח האדום|אירועים, בכורות וטקסים|rail|n=2-8 age=30 m=1,2,3,5,9
נתפסו בעדשה|תצלומים פומביים ומורשים|grid|need=media
הכוכבים שלך|מפורסמים במעקב אישי|rail|n=2-6 age=45 mine
הכוכבים מדברים|ראיונות וסיפורים אישיים|split|n=1-3 age=90 night
מדברים על זה|סערות בעולם הבידור|list|n=2-5 age=10
הפנים החדשות|כוכבים שעולים לכותרות|split|n=1-3 age=60
חיי הכוכבים|עסקים, פרויקטים ואורח חיים|list|n=2-5 age=45
מה באמת קרה?|בדיקת דיווחים ושמועות|truth|n=1-2 age=30` }
};

// Seasons and events. A special block opens only inside its dates AND only when there are real
// stories about it (words found in a story's subjects or title). The manager can add more.
// from/to are month-day; a range may cross the new year.
const SEASONS = [
  { mag: 'go',     name: 'סילבסטר בעולם',      from: '12-20', to: '01-02', words: ['סילבסטר', 'השנה החדשה'] },
  { mag: 'go',     name: 'חופשת הקיץ',         from: '06-01', to: '08-31', words: ['קיץ', 'חופים', 'חופשות משפחתיות'] },
  { mag: 'deal',   name: 'בלאק פריידיי',       from: '11-15', to: '11-30', words: ['בלאק פריידיי', 'סייבר מאנדיי'] },
  { mag: 'frame',  name: 'עונת הפרסים',        from: '01-01', to: '03-31', words: ['אוסקר', 'גלובוס הזהב', 'באפט״א'] },
  { mag: 'frame',  name: 'פסטיבל קאן',         from: '05-05', to: '05-31', words: ['פסטיבל קאן'] },
  { mag: 'echo',   name: 'הדרך לגראמי',        from: '01-01', to: '02-20', words: ['גראמי'] },
  { mag: 'echo',   name: 'קיץ של פסטיבלים',    from: '06-01', to: '08-31', words: ['פסטיבלים', 'גלסטונברי'] },
  { mag: 'look',   name: 'שבוע האופנה',        from: '02-01', to: '03-15', words: ['שבוע האופנה'] },
  { mag: 'look',   name: 'שבוע האופנה',        from: '09-01', to: '10-10', words: ['שבוע האופנה'] },
  { mag: 'pixel',  name: 'CES',                from: '01-02', to: '01-15', words: ['CES'] },
  { mag: 'play',   name: 'המונדיאל',           from: '06-01', to: '07-31', words: ['מונדיאל', 'גביע העולם'] },
  { mag: 'play',   name: 'האולימפיאדה',        from: '02-01', to: '08-31', words: ['אולימפיאדה', 'המשחקים האולימפיים'] },
  { mag: 'gear',   name: 'תערוכות הרכב',       from: '01-01', to: '12-31', words: ['תערוכת הרכב', 'תערוכת רכב'] },
  { mag: 'cosmos', name: 'אירוע בשמיים',       from: '01-01', to: '12-31', words: ['ליקוי חמה', 'ליקוי ירח', 'מטר מטאורים'] }
];

const BLOCKS = Object.entries(MAGAZINES).flatMap(([mag, m]) => m.blocks.trim().split('\n').map((line, i) => {
  const [name, about, view, rules = ''] = line.split('|'), b = { id: `${mag}-${i + 1}`, mag, name, about, view, min: 2, max: 6, age: 60, base: 5, when: [], months: [] };
  for (const r of rules.split(' ').filter(Boolean)) {
    const [k, v] = r.split('=');
    if (k === 'n') [b.min, b.max] = v.split('-').map(Number);
    else if (k === 'age' || k === 'base') b[k] = +v;
    else if (k === 'm') b.months = v.split(',').map(Number);
    else if (k === 'need') b.need = v;
    else if (['am', 'noon', 'eve', 'night'].includes(k)) b.when.push(k);
    else b[k] = true;                                       // we, mine, near
  }
  return b;
}));
