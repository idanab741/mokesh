// מאגר הקריירות: כל קריירה היא שילוב של תחום × התמחות × מסלול × דרגה × מגזר.
// הדרישות (req) הן רשימת "אחת מאלה": deg:X תואר, cert:X תעודה, adv:X תואר מתקדם,
// tag:X תגית מהעבר (למשל יחידה בצבא), skill:domain:N מיומנות מינימלית.
// התמחות יכולה לדרוס את דרישת התחום: [שם, req] או [שם, 'open'].

export const SECTORS = {
  pub:    { n: 'שירות ציבורי',     mult: 0.85, risk: 0.02, stress: 0 },
  corp:   { n: 'חברה גדולה',       mult: 1.1,  risk: 0.05, stress: 5 },
  start:  { n: 'סטארטאפ',          mult: 1.15, risk: 0.14, stress: 12 },
  small:  { n: 'עסק קטן-בינוני',   mult: 0.9,  risk: 0.07, stress: 4 },
  npo:    { n: 'עמותה',            mult: 0.75, risk: 0.06, stress: 2 },
  abroad: { n: 'חו"ל',             mult: 1.55, risk: 0.07, stress: 8 },
  army:   { n: 'צבא קבע',          mult: 1.0,  risk: 0.0,  stress: 8 },
};

export const ROLES = {
  pro:  { n: 'שכיר|שכירה', mult: [1, 1.35, 1.8, 2.3, 2.9, 3.6], stress: 0,
          lv: ['מתחיל|מתחילה', 'צובר ניסיון|צוברת ניסיון', 'בכיר|בכירה', 'מומחה|מומחית', 'מוביל מקצועי|מובילה מקצועית', 'סמכות בתחום|סמכות בתחום'] },
  mgr:  { n: 'ניהול|ניהול', mult: [1.6, 2.1, 2.8, 3.6, 4.8, 6.5], stress: 12,
          lv: ['ראש צוות|ראשת צוות', 'מנהל קבוצה|מנהלת קבוצה', 'מנהל מחלקה|מנהלת מחלקה', 'מנהל אגף|מנהלת אגף', 'סמנכ"ל|סמנכ"לית', 'מנכ"ל|מנכ"לית'] },
  ind:  { n: 'עצמאי|עצמאית', mult: [0.6, 1.0, 1.6, 2.4, 3.4, 5], stress: 8, volatile: 0.3,
          lv: ['עצמאי בתחילת הדרך|עצמאית בתחילת הדרך', 'עם לקוחות ראשונים|עם לקוחות ראשונים', 'עם לקוחות קבועים|עם לקוחות קבועים', 'משרד קטן|משרד קטן', 'שם מוכר בשוק|שם מוכר בשוק', 'מוביל שוק|מובילת שוק'] },
  own:  { n: 'בעלים ויזמות|בעלים ויזמות', mult: [0.2, 0.5, 1.2, 2.2, 4, 8], stress: 16, volatile: 0.45,
          lv: ['רעיון ראשון|רעיון ראשון', 'מיזם בהקמה|מיזם בהקמה', 'עסק פעיל|עסק פעיל', 'עסק בצמיחה|עסק בצמיחה', 'חברה מבוססת|חברה מבוססת', 'מוביל בענף|מובילה בענף'] },
  acad: { n: 'אקדמיה|אקדמיה', mult: [0.45, 0.7, 1.2, 1.5, 1.9, 2.3], stress: 6,
          lv: ['דוקטורנט|דוקטורנטית', 'פוסט-דוקטורט|פוסט-דוקטורט', 'מרצה|מרצה', 'מרצה בכיר|מרצה בכירה', 'פרופסור חבר|פרופסורית חברה', 'פרופסור מן המניין|פרופסורית מן המניין'] },
};

// דרגות בצבא קבע — שני סולמות
export const ARMY_RANKS = {
  officer: ['סגן|סגנית', 'סרן|סרן', 'רב-סרן|רב-סרן', 'סגן-אלוף|סגנית-אלוף', 'אלוף-משנה|אלופת-משנה', 'תת-אלוף|תת-אלופה'],
  nco:     ['סמל ראשון|סמלת ראשונה', 'רב-סמל|רב-סמלת', 'רב-סמל ראשון|רב-סמלת ראשונה', 'רב-סמל מתקדם|רב-סמלת מתקדמת', 'רב-סמל בכיר|רב-סמלת בכירה', 'רב-נגד|רב-נגדת'],
};

const ANYDEG = ['deg:cs','deg:eng','deg:med','deg:nursing','deg:law','deg:econ','deg:acc','deg:psych','deg:edu','deg:arts','deg:humanities','deg:sciences','deg:arch','deg:comm'];

// base = שכר ברוטו חודשי למתחיל/ה. stress = עומס בסיסי. ai = חשיפה לשינויי בינה מלאכותית.
export const DOMAINS = {
  hitech_dev: { e: '💻', n: 'פיתוח תוכנה', base: 16000, stress: 10, ai: 3,
    req: ['deg:cs','deg:eng','deg:sciences','cert:bootcamp','tag:army_tech'],
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','small','abroad','pub'],
    specs: ['Backend','Frontend','Full Stack','פיתוח מובייל','DevOps','תשתיות ענן','Embedded','פיתוח משחקים','בינה מלאכותית','למידת מכונה','הנדסת נתונים','אוטומציה ובדיקות','אבטחת אפליקציות','מערכות מבוזרות','SRE','פיתוח כלים פנימיים','מערכות בזמן אמת','פיתוח למערכות רפואיות','פיתוח פינטק','ראייה ממוחשבת'] },
  cyber: { e: '🛡️', n: 'סייבר', base: 17000, stress: 12, ai: 1,
    req: ['deg:cs','cert:cyber','tag:army_tech','tag:army_intel'],
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','pub','abroad','small'],
    specs: ['מחקר חולשות','מרכז ניטור (SOC)','בדיקות חדירה','תגובה לאירועים','מודיעין איומים','הגנת רשתות','אבטחת ענן','הנדסה לאחור','פורנזיקה דיגיטלית','ציות ורגולציה','אבטחת מערכות תעשייתיות','קריפטוגרפיה','אבטחת זהויות','אבטחת רכב'] },
  data: { e: '📊', n: 'דאטה ואנליטיקה', base: 14000, stress: 7, ai: 3,
    req: ['deg:cs','deg:econ','deg:sciences','deg:eng','cert:data','tag:army_intel'],
    roles: ['pro','mgr','ind','own','acad'], sectors: ['corp','start','pub','abroad','small'],
    specs: ['אנליסט/ית מוצר','BI','מדעי הנתונים','סטטיסטיקה','אנליטיקה שיווקית','אנליטיקה פיננסית','ניתוח סיכונים','מחקר כמותי','ויזואליזציה','אנליטיקת תפעול','אנליטיקה רפואית','ניתוח הונאות'] },
  product: { e: '📱', n: 'מוצר וחוויית משתמש', base: 15000, stress: 9, ai: 2,
    req: ['cert:ux','deg:cs','deg:arts','deg:econ','deg:psych','deg:eng','tag:army_tech','tag:army_intel','skill:hitech_dev:30'],
    roles: ['pro','mgr','ind'], sectors: ['corp','start','abroad','small'],
    specs: ['ניהול מוצר','עיצוב UX','עיצוב UI','מחקר משתמשים','כתיבת UX','ניהול פרויקטים טכנולוגיים','Growth','תפעול מוצר','מוצר B2B','מוצר למובייל'] },
  engineering: { e: '⚙️', n: 'הנדסה', base: 15000, stress: 8, ai: 1,
    req: ['deg:eng'],
    roles: ['pro','mgr','ind','own','acad'], sectors: ['corp','start','pub','small','abroad'],
    specs: ['הנדסה אזרחית','הנדסת מכונות','הנדסת חשמל','תעשייה וניהול','הנדסה כימית','הנדסה ביו-רפואית','אווירונאוטיקה','הנדסת חומרים','הנדסת סביבה','אלקטרוניקה','תכנון שבבים','רובוטיקה','אופטיקה','הנדסת תחבורה','אנרגיה מתחדשת','הנדסת מים','בטיחות','הנדסת מבנים'] },
  medicine: { e: '🩺', n: 'רפואה', base: 14000, stress: 18, ai: 0,
    req: ['deg:med'],
    roles: ['pro','mgr','ind','acad'], sectors: ['pub','corp','small','abroad'],
    specs: ['רפואה פנימית','כירורגיה כללית','רפואת ילדים','נשים ויולדות','רפואה דחופה','רפואת משפחה','הרדמה','קרדיולוגיה','אונקולוגיה','אורתופדיה','נוירולוגיה','פסיכיאטריה','רדיולוגיה','רפואת עור','רפואת עיניים','אף אוזן גרון','גריאטריה','רפואה תעסוקתית','טיפול נמרץ','גסטרואנטרולוגיה'] },
  health: { e: '💉', n: 'מקצועות הבריאות', base: 11000, stress: 13, ai: 0,
    req: ['deg:nursing'],
    roles: ['pro','mgr','ind','own'], sectors: ['pub','corp','small','abroad','npo','start'],
    specs: ['סיעוד','פיזיותרפיה','ריפוי בעיסוק','קלינאות תקשורת','דיאטה ותזונה','רוקחות','רפואת שיניים','אופטומטריה',['פרמדיק/ית',['cert:paramedic','tag:army_medic']],'דימות רפואי','מעבדה רפואית','סיעוד טיפול נמרץ','מיילדות','סיעוד בקהילה','שיננות'] },
  law: { e: '⚖️', n: 'משפטים', base: 10000, stress: 14, ai: 2,
    req: ['deg:law'],
    roles: ['pro','mgr','ind','own','acad'], sectors: ['corp','small','pub','start','npo','abroad'],
    specs: ['משפט מסחרי','ליטיגציה','משפט פלילי','דיני משפחה','מקרקעין','מיסים','קניין רוחני','דיני עבודה','הייטק וחברות','בנקאות ושוק ההון','משפט ציבורי ומנהלי','נזיקין','הגירה','בוררות וגישור','משפט צבאי','פרטיות ומידע'] },
  finance: { e: '💹', n: 'פיננסים והשקעות', base: 13000, stress: 13, ai: 2,
    req: ['deg:econ','deg:acc','cert:invest','deg:sciences'],
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','small','abroad','pub'],
    specs: ['בנקאות קמעונאית','בנקאות השקעות','ניהול תיקים','אנליזת מניות','הון סיכון','פרייבט אקוויטי','ניהול סיכונים','אשראי עסקי','מסחר','ייעוץ פנסיוני','ביטוח','תכנון פיננסי','קרנות גידור','פינטק','גיוס הון','מימון נדל"ן','ניהול עושר','חיתום'] },
  accounting: { e: '🧮', n: 'ראיית חשבון וכספים', base: 11000, stress: 11, ai: 3,
    req: ['deg:acc','cert:bookkeeping'],
    roles: ['pro','mgr','ind','own'], sectors: ['corp','small','pub','start','npo','abroad'],
    specs: ['ביקורת','מיסוי','כספים בחברה','הנהלת חשבונות','חשבות שכר','בקרה תקציבית','חשבות ממשלתית','ייעוץ כלכלי','דוחות כספיים','מיזוגים ורכישות'] },
  business: { e: '💼', n: 'ניהול ועסקים', base: 10000, stress: 9, ai: 2, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','small','pub','npo','abroad'],
    specs: ['ייעוץ אסטרטגי','תפעול','שרשרת אספקה','רכש','משאבי אנוש','גיוס עובדים','פיתוח עסקי','ניהול פרויקטים','הצלחת לקוחות','ניהול סניף','ניהול איכות','אדמיניסטרציה','ניהול משרד','שירות לקוחות','ניהול מוצר פיזי','קיימות ואחריות תאגידית','ניהול חדשנות','ניהול זכיינות'] },
  marketing: { e: '📣', n: 'שיווק ופרסום', base: 9500, stress: 9, ai: 3, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','small','npo','abroad','pub'],
    specs: ['שיווק דיגיטלי','ניהול מותג','קופירייטינג','קמפיינים ממומנים','קידום אורגני','רשתות חברתיות','שיווק תוכן','יחסי ציבור','מחקר שוק','אסטרטגיה פרסומית','שיווק B2B','שיווק משפיענים','קריאייטיב','שיווק אפליקציות','ניהול קהילות','מיתוג מעסיק'] },
  sales: { e: '🤝', n: 'מכירות', base: 8500, stress: 12, ai: 1, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['corp','start','small','abroad'],
    specs: ['מכירות B2B','מכירות שטח','ניהול לקוחות','מכירות טכנולוגיה','מכירות טלפוניות','מכירות רכב','נציגות רפואית','מכירות בינלאומיות','מכירות קמעונאות','מכירות ציוד תעשייתי','מכירות פרסום','מכירות ביטוח','מכירות נדל"ן מסחרי'] },
  education: { e: '🍎', n: 'חינוך והוראה', base: 8000, stress: 12, ai: 1,
    req: ['deg:edu','cert:teaching'],
    roles: ['pro','mgr','own','acad'], sectors: ['pub','small','npo','corp','abroad'],
    specs: ['הוראה ביסודי','מתמטיקה בתיכון','אנגלית','מדעים','חינוך מיוחד','גננות','ספרות ולשון','היסטוריה ואזרחות','ייעוץ חינוכי','הוראה טכנולוגית',['חינוך בלתי פורמלי','open'],['הדרכת מבוגרים','open'],'מחשבים ורובוטיקה','חינוך גופני'] },
  academia: { e: '🔬', n: 'אקדמיה ומחקר', base: 13000, stress: 9, ai: 1,
    req: ['adv:ma'],
    roles: ['acad','mgr'], sectors: ['pub','abroad'],
    specs: ['מדעי המחשב','פיזיקה','ביולוגיה','כימיה','מתמטיקה','היסטוריה','כלכלה','פסיכולוגיה','מדעי המדינה','ספרות','ארכיאולוגיה','מדעי המוח','חקלאות ומזון','סוציולוגיה','פילוסופיה','משפטים','הנדסה','רפואה'] },
  psych_social: { e: '🧠', n: 'טיפול ורווחה', base: 8500, stress: 12, ai: 0,
    req: ['deg:psych'],
    roles: ['pro','mgr','ind','own','acad'], sectors: ['pub','npo','small','corp','start'],
    specs: ['פסיכולוגיה קלינית','פסיכולוגיה חינוכית','עבודה סוציאלית','טיפול זוגי ומשפחתי','טיפול באמנות','קרימינולוגיה','ייעוץ תעסוקתי','שיקום','טיפול בהתמכרויות','פסיכולוגיה ארגונית','טיפול בטראומה'] },
  architecture: { e: '📐', n: 'אדריכלות ותכנון', base: 9500, stress: 10, ai: 2,
    req: ['deg:arch'],
    roles: ['pro','mgr','ind','own'], sectors: ['small','corp','pub','start','abroad'],
    specs: ['אדריכלות מגורים','מבני ציבור','תכנון ערים','אדריכלות נוף',['עיצוב פנים',['deg:arch','deg:arts','cert:design']],'שימור','תכנון בטכנולוגיית BIM','התחדשות עירונית'] },
  design: { e: '🎨', n: 'עיצוב ויצירה חזותית', base: 8000, stress: 8, ai: 3,
    req: ['deg:arts','cert:design','cert:ux'],
    roles: ['pro','mgr','ind','own','acad'], sectors: ['small','corp','start','abroad','pub'],
    specs: ['עיצוב גרפי','אנימציה','איור','עיצוב תעשייתי','עיצוב אופנה','צילום','עריכת וידאו','תלת-ממד','מושן גרפיקס','עיצוב תכשיטים','טיפוגרפיה','עיצוב אריזות'] },
  media: { e: '🎙️', n: 'תקשורת ועיתונות', base: 8000, stress: 12, ai: 2, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['corp','small','pub','npo','start','abroad'],
    specs: ['כתבות ודיווח','הפקת טלוויזיה','רדיו','עריכת חדשות','עיתונות כלכלית','תחקירים','פודקאסטים','דוברות','כתבות ספורט','עיתונות מקומית','הגשה'] },
  arts: { e: '🎭', n: 'אמנות ובידור', base: 6000, stress: 10, ai: 1, req: null,
    roles: ['pro','ind','own','acad','mgr'], sectors: ['small','npo','corp','abroad','pub'],
    specs: ['משחק','מוזיקה','הפקה מוזיקלית','בימוי','תסריטאות','סטנד-אפ','מחול','אמנות פלסטית','כתיבת ספרים','תיאטרון','קולנוע דוקומנטרי'] },
  security: { e: '🎖️', n: 'ביטחון ושיטור', base: 11000, stress: 14, ai: 0, req: null,
    roles: ['pro','mgr','own'], sectors: ['pub','corp','small','army'],
    specs: ['שריון','חי"ר','מודיעין','חיל האוויר','חיל הים','טכנולוגיה ולוגיסטיקה','תקשוב','משטרה','שירות בתי הסוהר','כבאות והצלה','אבטחה ומודיעין עסקי','משמר הגבול','הגנת מתקנים','ייעוץ ביטחוני','חינוך והדרכה בצבא'] },
  government: { e: '🏛️', n: 'שירות המדינה', base: 10000, stress: 7, ai: 2,
    req: ANYDEG,
    roles: ['pro','mgr'], sectors: ['pub','abroad'],
    specs: ['תקציבים','שלטון מקומי','רגולציה','תכנון ובנייה','דיפלומטיה','תעסוקה','ביטוח לאומי','רשות המסים','ביקורת המדינה','עבודה פרלמנטרית','מדיניות בריאות','מדיניות חינוך','הגנת הסביבה'] },
  trades: { e: '🔧', n: 'מקצועות טכניים', base: 9000, stress: 9, ai: 0,
    req: ['cert:trade','tag:army_tech_maint'],
    roles: ['pro','mgr','ind','own'], sectors: ['small','corp','pub','start'],
    specs: ['חשמלאות','אינסטלציה','מיזוג אוויר','נגרות','מכונאות רכב','ריתוך','טכנאות מחשבים','מעליות','מערכות סולאריות','שיפוצים','טכנאות סלולר','רכבים חשמליים','מסגרות','איטום'] },
  construction: { e: '🏗️', n: 'בנייה ונדל"ן', base: 10000, stress: 11, ai: 1, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['small','corp','pub'],
    specs: ['ניהול עבודה','יזמות נדל"ן',['תיווך',['cert:realestate']],'שמאות','ניהול פרויקטי בנייה','ניהול נכסים','פיקוח בנייה','השקעות נדל"ן','ניהול אחזקה'] },
  hospitality: { e: '🍽️', n: 'אירוח ומזון', base: 7500, stress: 12, ai: 0, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['small','corp','abroad','start'],
    specs: [['בישול מקצועי',['cert:culinary','skill:hospitality:30']],'קונדיטוריה','ניהול מסעדה','בר ומשקאות','ניהול מלון','הפקת אירועים','קייטרינג','הדרכת תיירים','יין','בית קפה'] },
  retail: { e: '🛒', n: 'מסחר ולוגיסטיקה', base: 7000, stress: 10, ai: 1, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['small','corp','start','abroad'],
    specs: ['ניהול חנות','מסחר מקוון','יבוא','סיטונאות','לוגיסטיקה ומחסנים','הפצה','רשתות מזון','אופנה','רהיטים ובית','אלקטרוניקה'] },
  transport: { e: '✈️', n: 'תחבורה ותעופה', base: 9000, stress: 11, ai: 1, req: null,
    roles: ['pro','mgr','own','ind'], sectors: ['corp','pub','small','abroad','start'],
    specs: [['טיס אזרחי',['cert:pilot','tag:army_pilot']],'דיילות אוויר','בקרת טיסה','נהיגה מקצועית','ספנות וימאות','רכבות','שילוח בינלאומי','ניהול צי רכב','תחבורה ציבורית'] },
  agriculture: { e: '🌾', n: 'חקלאות וסביבה', base: 8000, stress: 9, ai: 0, req: null,
    roles: ['pro','mgr','own','acad'], sectors: ['small','pub','start','npo','corp','abroad'],
    specs: ['גידולי שדה','מטעים','רפת ולול','אגרוטק','הדרכה חקלאית','שמירת טבע','מים והשקיה','איכות סביבה','חממות','דבוראות'] },
  sport: { e: '🏃', n: 'ספורט וכושר', base: 7000, stress: 8, ai: 0, req: null,
    roles: ['pro','mgr','ind','own'], sectors: ['small','pub','npo','corp','abroad'],
    specs: [['אימון אישי',['cert:fitness']],'אימון כושר קבוצתי','ספורט מקצועני','אימון קבוצות','פיזיולוגיה של מאמץ','ניהול מועדון','יוגה ופילאטיס','שיפוט','אימון שחייה'] },
  beauty: { e: '💇', n: 'יופי וטיפוח', base: 6500, stress: 7, ai: 0,
    req: ['cert:beauty'],
    roles: ['pro','ind','own','mgr'], sectors: ['small','corp','abroad'],
    specs: ['עיצוב שיער','קוסמטיקה','איפור','ציפורניים','עיסוי','אסתטיקה רפואית','ברברים'] },
  science_industry: { e: '🧪', n: 'מדע ותעשייה', base: 12000, stress: 9, ai: 1,
    req: ['deg:sciences','deg:eng'],
    roles: ['pro','mgr','own','acad','ind'], sectors: ['corp','start','pub','abroad','small'],
    specs: ['ביוטכנולוגיה','תרופות','מחקר ופיתוח','מכשור רפואי','טכנולוגיית מזון','כימיה תעשייתית','ניסויים קליניים','רגולציה רפואית','אבטחת איכות','גנטיקה','ננוטכנולוגיה'] },
  nonprofit: { e: '🫶', n: 'חברה וקהילה', base: 7500, stress: 10, ai: 1, req: null,
    roles: ['pro','mgr','own','ind'], sectors: ['npo','pub','abroad'],
    specs: ['ניהול עמותה','גיוס כספים','עבודה קהילתית','זכויות אדם','פעילות סביבתית','עלייה וקליטה','נוער בסיכון','ביטחון תזונתי','שוויון בתעסוקה'] },
  languages: { e: '✍️', n: 'שפות ותוכן כתוב', base: 8000, stress: 7, ai: 3, req: null,
    roles: ['pro','mgr','ind','own','acad'], sectors: ['small','corp','pub','start','abroad','npo'],
    specs: ['תרגום','עריכה לשונית','מתורגמנות','כתיבה טכנית','כתיבה שיווקית','עריכת ספרים','לוקליזציה','כתוביות','הוראת עברית','הוצאה לאור'] },
  religion: { e: '🕍', n: 'דת ומסורת', base: 7500, stress: 8, ai: 0, req: null,
    roles: ['pro','mgr','own','acad'], sectors: ['pub','npo','small','abroad'],
    specs: ['רבנות קהילתית','השגחת כשרות','חזנות','שליחות בקהילות','הוראה בישיבה','הדרכת בר/בת מצווה','ייעוץ זוגי דתי','סופרות סת"ם','לימודי יהדות'] },
  politics: { e: '🗳️', n: 'פוליטיקה ומדיניות', base: 9000, stress: 15, ai: 0, req: null,
    roles: ['pro','mgr','ind'], sectors: ['pub','npo','small'],
    specs: ['עוזר/ת פרלמנטרי/ת','ייעוץ אסטרטגי','מועצת העיר','לובינג','ניהול קמפיינים','מחקר מדיניות'] },
};

// תארים ותעודות שאפשר ללמוד. years=משך, cost=שכר לימוד לשנה, diff=קושי קבלה (0-3).
export const QUALS = {
  'deg:cs':         { s: 'מדעי המחשב', e: '💻', n: 'תואר במדעי המחשב', years: 3, cost: 13000, diff: 2, grants: { hitech_dev: 25, cyber: 10, data: 15, product: 5 } },
  'deg:eng':        { s: 'הנדסה', e: '⚙️', n: 'תואר בהנדסה', years: 4, cost: 13000, diff: 2, grants: { engineering: 30, hitech_dev: 10, science_industry: 10 } },
  'deg:med':        { s: 'רפואה', e: '🩺', n: 'לימודי רפואה', years: 6, cost: 14000, diff: 3, grants: { medicine: 35, health: 10 } },
  'deg:nursing':    { s: 'סיעוד ובריאות', e: '💉', n: 'תואר במקצועות הבריאות', years: 4, cost: 11000, diff: 1, grants: { health: 30 } },
  'deg:law':        { s: 'משפטים', e: '⚖️', n: 'תואר במשפטים (כולל התמחות)', years: 4, cost: 14000, diff: 1, grants: { law: 30, government: 10, politics: 5 } },
  'deg:econ':       { s: 'כלכלה ומנהל', e: '📈', n: 'תואר בכלכלה ומנהל עסקים', years: 3, cost: 13000, diff: 1, grants: { finance: 20, business: 15, data: 10, government: 5 } },
  'deg:acc':        { s: 'ראיית חשבון', e: '🧮', n: 'תואר בראיית חשבון', years: 3, cost: 13000, diff: 1, grants: { accounting: 30, finance: 10 } },
  'deg:psych':      { s: 'פסיכולוגיה', e: '🧠', n: 'תואר בפסיכולוגיה ועבודה סוציאלית', years: 3, cost: 12000, diff: 1, grants: { psych_social: 25, education: 5, business: 5 } },
  'deg:edu':        { s: 'הוראה', e: '🍎', n: 'תואר בחינוך ותעודת הוראה', years: 3, cost: 10000, diff: 0, grants: { education: 30 } },
  'deg:arts':       { s: 'אמנות ועיצוב', e: '🎨', n: 'תואר באמנות ועיצוב', years: 4, cost: 15000, diff: 1, grants: { design: 30, arts: 10, product: 5 } },
  'deg:humanities': { s: 'מדעי הרוח', e: '📚', n: 'תואר במדעי הרוח והחברה', years: 3, cost: 11000, diff: 0, grants: { media: 10, government: 10, nonprofit: 10, education: 5, politics: 5 } },
  'deg:sciences':   { s: 'מדעים', e: '🔬', n: 'תואר במדעים מדויקים', years: 3, cost: 12000, diff: 2, grants: { science_industry: 25, data: 15, hitech_dev: 5 } },
  'deg:arch':       { s: 'אדריכלות', e: '📐', n: 'תואר באדריכלות', years: 5, cost: 15000, diff: 2, grants: { architecture: 35, construction: 10 } },
  'deg:comm':       { s: 'תקשורת', e: '🎙️', n: 'תואר בתקשורת', years: 3, cost: 12000, diff: 0, grants: { media: 25, marketing: 15, politics: 5 } },
  'adv:ma':         { s: 'תואר שני', e: '🎓', n: 'תואר שני מחקרי', years: 2, cost: 16000, diff: 1, needs: ANYDEG, grants: { academia: 20 } },
  'adv:mba':        { s: 'MBA', e: '💼', n: 'MBA', years: 2, cost: 35000, diff: 1, needs: ANYDEG, grants: { business: 15, finance: 10 }, mgrBoost: true },
  'cert:bootcamp':  { s: 'קורס פיתוח', e: '⌨️', n: 'קורס פיתוח תוכנה מקצועי', years: 1, cost: 30000, diff: 1, grants: { hitech_dev: 18 } },
  'cert:cyber':     { s: 'קורס סייבר', e: '🛡️', n: 'קורס סייבר מקצועי', years: 1, cost: 25000, diff: 1, grants: { cyber: 18 } },
  'cert:data':      { s: 'קורס דאטה', e: '📊', n: 'קורס דאטה ואנליטיקה', years: 1, cost: 22000, diff: 0, grants: { data: 18 } },
  'cert:ux':        { s: 'קורס UX', e: '📱', n: 'קורס UX/UI', years: 1, cost: 18000, diff: 0, grants: { product: 15, design: 10 } },
  'cert:design':    { s: 'עיצוב גרפי', e: '✏️', n: 'לימודי עיצוב גרפי', years: 1, cost: 15000, diff: 0, grants: { design: 18 } },
  'cert:trade':     { s: 'חשמל ומיזוג', e: '🔧', n: 'הכשרה מקצועית (חשמל, מיזוג, אינסטלציה)', years: 1, cost: 9000, diff: 0, grants: { trades: 22 } },
  'cert:culinary':  { s: 'בישול', e: '👨‍🍳', n: 'בית ספר לבישול', years: 1, cost: 28000, diff: 0, grants: { hospitality: 25 } },
  'cert:realestate':{ s: 'תיווך', e: '🏠', n: 'רישיון תיווך', years: 1, cost: 4000, diff: 0, grants: { construction: 12 } },
  'cert:invest':    { s: 'ייעוץ השקעות', e: '💹', n: 'רישיון ייעוץ השקעות', years: 1, cost: 12000, diff: 1, grants: { finance: 15 } },
  'cert:paramedic': { s: 'פרמדיקים', e: '🚑', n: 'קורס פרמדיקים', years: 1, cost: 8000, diff: 1, grants: { health: 15 } },
  'cert:fitness':   { s: 'מאמן כושר', e: '🏋️', n: 'הסמכת מאמן/ת כושר', years: 1, cost: 7000, diff: 0, grants: { sport: 20 } },
  'cert:beauty':    { s: 'קוסמטיקה', e: '💅', n: 'לימודי קוסמטיקה ועיצוב שיער', years: 1, cost: 14000, diff: 0, grants: { beauty: 25 } },
  'cert:pilot':     { s: 'טיס אזרחי', e: '✈️', n: 'רישיון טיס מסחרי', years: 2, cost: 110000, diff: 2, grants: { transport: 30 } },
  'cert:bookkeeping':{ s: 'הנהלת חשבונות', e: '📒', n: 'הנהלת חשבונות', years: 1, cost: 8000, diff: 0, grants: { accounting: 15 } },
  'cert:teaching':  { s: 'תעודת הוראה', e: '🍎', n: 'תעודת הוראה', years: 1, cost: 7000, diff: 0, needs: ANYDEG, grants: { education: 20 } },
};

export const ANY_DEGREE = ANYDEG;

// ספירת כל השילובים האפשריים במאגר
export function countCareers() {
  let total = 0;
  for (const d of Object.values(DOMAINS)) {
    for (const r of d.roles) {
      const sectors = d.sectors.filter(s => s !== 'army' || r === 'pro' || r === 'mgr');
      total += d.specs.length * 6 * sectors.length;
    }
    // בצבא יש שני סולמות דרגות (קצינים ונגדים)
    if (d.sectors.includes('army')) total += d.specs.length * 6;
  }
  return total;
}

export function specName(s) { return Array.isArray(s) ? s[0] : s; }
export function specReq(d, s) {
  if (Array.isArray(s)) return s[1] === 'open' ? null : s[1];
  return d.req;
}

// ---------- משפחות מקצוע: פסגה, תמונה, אווירה ----------
export const CLUSTERS = {
  tech:   { n: 'הייטק', img: 'w_tech', top: 'CTO או מייסד/ת יוניקורן', domains: ['hitech_dev', 'cyber', 'data', 'product'] },
  med:    { n: 'רפואה וטיפול', img: 'w_med', top: 'מנהל/ת מחלקה, מנכ"ל/ית בית חולים', domains: ['medicine', 'health', 'psych_social'] },
  law:    { n: 'משפט וכספים', img: 'w_law', top: 'שופט/ת עליון או שותף/ה מנהל/ת', domains: ['law', 'accounting'] },
  army:   { n: 'צבא קבע', img: 'w_army', top: 'אלוף/ה במטכ"ל', domains: [] },
  biz:    { n: 'עסקים', img: 'w_biz', top: 'מנכ"ל/ית של חברה ציבורית', domains: ['business', 'finance', 'marketing', 'sales', 'retail', 'construction'] },
  edu:    { n: 'חינוך ומחקר', img: 'w_edu', top: 'פרופסור/ית או מנהל/ת בית ספר מוביל', domains: ['education', 'academia', 'languages', 'religion'] },
  arts:   { n: 'יצירה ובמה', img: 'w_arts', top: 'כוכב/ת, פרס ישראל', domains: ['arts', 'media', 'design', 'architecture'] },
  public: { n: 'ציבור ופוליטיקה', img: 'w_public', top: 'שר/ה בממשלה', domains: ['government', 'politics', 'nonprofit', 'security'] },
  craft:  { n: 'מקצוע ועסק עצמאי', img: 'w_craft', top: 'בעלים של רשת', domains: ['trades', 'hospitality', 'beauty', 'sport', 'transport', 'agriculture', 'engineering', 'science_industry'] },
};
export function clusterOf(j) {
  if (!j) return null;
  if (j.sector === 'army') return 'army';
  for (const [k, c] of Object.entries(CLUSTERS)) if (c.domains.includes(j.d)) return k;
  return 'biz';
}
export const clusterImg = j => (j && j.d === 'hospitality' ? 'w_kitchen' : CLUSTERS[clusterOf(j)]?.img);

// תחביבים
export const HOBBIES = {
  guitar: { n: 'גיטרה', e: '🎸', happy: 3, social: 1, creative: 4 },
  running: { n: 'ריצה', e: '🏃', happy: 2, health: 3 },
  painting: { n: 'ציור', e: '🎨', happy: 3, creative: 5 },
  surf: { n: 'גלישה', e: '🏄', happy: 4, health: 2 },
  cooking: { n: 'בישול', e: '🍳', happy: 3, social: 1 },
  gaming: { n: 'גיימינג', e: '🎮', happy: 3, health: -1 },
  photo: { n: 'צילום', e: '📷', happy: 2, creative: 5 },
  volunteer: { n: 'התנדבות', e: '🤲', happy: 4, social: 2 },
};
