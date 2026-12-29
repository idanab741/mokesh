// The magazines and blocks, read from the very file the site uses, so there is one list only.
import fs from "node:fs";
const code = fs.readFileSync(new URL("../../../mokesh-vercel/spot/blocks.js", import.meta.url), "utf8");
export const { MAGAZINES, BLOCKS } = new Function(code + "; return { MAGAZINES, BLOCKS };")();

// What each magazine is, for the writer. The story decides, never the site it came from:
// a business site also reports wars, and a technology site also reports politics.
const ABOUT = {
  now: "חדשות: ביטחון, צבא, מלחמות ותקיפות, מדיניות ודיפלומטיה, ממשלה, כנסת ובחירות, מנהיגים ונשיאים, חוק ומשפט, משטרה, אסונות, מזג אוויר קיצוני, חינוך וחברה",
  rise: "כלכלה: שווקים, ריבית, חברות, שכר, מיסים, נדל״ן וסטארטאפים. לא מלחמה או פוליטיקה, גם אם דווחו באתר כלכלי",
  deal: "צרכנות: מחירים, קניות, זכויות צרכן, רשתות ומוצרים לבית",
  pixel: "טכנולוגיה: מוצרים, אפליקציות, בינה מלאכותית, גיימינג וסייבר. לא פוליטיקה או צבא",
  go: "תיירות: יעדים, טיסות, מלונות וטיולים. כולל שיבושים שמשפיעים על נוסעים",
  bite: "אוכל: מסעדות, מתכונים, שפים ומשקאות",
  play: "ספורט",
  frame: "קולנוע וטלוויזיה: סרטים, סדרות, סטרימינג ופרסים",
  echo: "מוזיקה: שירים, אלבומים, הופעות ואמנים",
  look: "אופנה, סטייל, ביוטי וטיפוח",
  glam: "סלבס: חיי המפורסמים, זוגיות, מלוכה ושטיח אדום",
  gear: "רכב ותחבורה פרטית",
  cosmos: "מדע וחלל: מחקרים, תגליות, אסטרונומיה, ארכיאולוגיה והמוח. טבע, חיות ומזג אוויר שייכים ל-earth",
  earth: "מזג אוויר וטבע: סופות, שלג, גלי חום, שיטפונות, רעידות אדמה, הרי געש, בעלי חיים, ים, יערות ואקלים. אסון עם נפגעים בישראל נשאר ב-now",
  life: "בריאות, כושר, משפחה, זוגיות ועיצוב הבית",
  buzz: "טרנדים, רשתות חברתיות ותופעות",
  spot: "ביזאר: סיפורים מוזרים וחריגים באמת",
};
export const magazineOf = (topic) => Object.keys(MAGAZINES).find((m) => MAGAZINES[m].topics.includes(topic)) || "buzz";

/** What the writer is told about the magazines and their blocks. */
export const GUIDE = Object.keys(ABOUT).map((m) => `${m} = ${ABOUT[m]}${MAGAZINES[m].subs.length ? `\n  נושאים למעקב: ${MAGAZINES[m].subs.join(", ")}` : ""}\n` +
  BLOCKS.filter((b) => b.mag === m && !b.need && !b.mine).map((b) => `  ${b.id} = ${b.name} (${b.about})`).join("\n")).join("\n");
