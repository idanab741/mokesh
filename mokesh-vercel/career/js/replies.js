// מנוע תשובות: בכל שיחה יש עוד הרבה תשובות, שנבנות מחלקים (פתיחה × גוף × סיום)
// לפי מי מדבר, כמה קרובים, מה נאמר עכשיו, ומה המצב שלך. בלי רשת ובלי AI.
//
// תבניות בטקסטים:
//   {זכר|נקבה}  השחקן (דרך E.g), וגם {x} = תוספת רק בזכר
//   <זכר|נקבה>  האדם השני (בתשובה: למי כותבים; בתגובה: מי שעונה). <זכר|נקבה|קבוצה> בקבוצה
//   #n שם האדם, #pt בן/בת הזוג, #co החברה שבה עובדים
// תגיות לפני "~": תפקיד (אחת מהן מספיקה) ותנאים (כולם צריכים להתקיים). "+" בסוף = מותר להוסיף סיום.
// בקבוצה עוברים רק טקסטים עם G (מתאים לרבים) או grp.
import * as E from './engine.js';
import { setAffair } from './social.js';

const rnd = () => Math.random();
const pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// ---------- תשובות של השחקן ----------
const P = {
  warm: {
    o: ['וואי', 'אוי', 'האמת', 'mom~אמא', 'dad~אבא', 'pt~מאמי', 'pt~חיים שלי', 'fr~<אחי|אחותי>', 'sib~<אחי|אחותי>', 'grp~חברים', 'near~#n'],
    c: ['bad~אני כאן בשבילך+', 'bad~זה נשמע קשה. אני איתך+', 'bad,!formal~רוצה שאבוא?', 'bad,near~אני בדרך <אליך|אלייך>', 'bad~<אתה לא לבד, שומע|את לא לבד, שומעת>?',
      'bad,work~אם צריך עזרה, <תגיד|תגידי>', 'bad,G~מה שצריך, אני פה', 'bad,G~זה יעבור. ביחד', 'good,G~איזה כיף לשמוע+', 'good~וואו, מגיע לך+', 'good~אני כל כך שמח{|ה} בשבילך+',
      'good,G~יש! ידעתי שזה יגיע', 'good,grp~מזל טוב לכולם, באמת', 'comp~תודה, זה ממש ריגש אותי', 'comp,!formal~<אתה מתוק|את מתוקה>, <דע|דעי> לך', 'comp,formal~תודה רבה, זה חשוב לי',
      'comp~עשית לי את היום+', 'comp,grp~עשיתם לי את היום', 'inv~בשמחה, אני {בא|באה}', 'inv,G~יאללה, סגור. מתי?', 'inv,G~אני בפנים', 'inv~איזה כיף, ברור שאני {בא|באה}', 'q,G~כן, ברור',
      'q,G~בטח, למה לא', 'q~בשבילך? תמיד', 'par~מתגעגע{|ת} <אליך|אלייך>+', 'grp,fam~מתגעגע{|ת} אליכם+', 'fam~אוהב{|ת} אותך+', 'love~אוהב{|ת} אותך+', 'fr,hi~אוהב{|ת} אותך, <אחי|אחותי>',
      'grp,fam~אוהב{|ת} אתכם+', 'near~חשבתי <עליך|עלייך> היום', 'near~<אתה צודק|את צודקת>', 'kid~אני כל כך גאה בך', 'kid~אני תמיד פה בשבילך', 'sib~<אתה האח הכי טוב|את האחות הכי טובה> שיש',
      'pt~מחכה לראות אותך הערב', 'pt~איזה מזל יש לי איתך', 'work~תודה, באמת מעריך{|ה}', 'boss~תודה על האמון, זה לא מובן מאליו', 'co~תודה, הצלת אותי היום', 'money~<אל תדאג|אל תדאגי>, נסתדר',
      'money,grp~אל תדאגו, נסתדר', 'conf~<בוא|בואי> נדבר רגע בשקט', 'conf~לא רוצה לריב איתך. באמת', 'sad,near~האמת שהיית <חסר|חסרה> לי', 'שמח{|ה} שכתבת+', 'grp~שמח{|ה} שכתבתם',
      'near,hi~<איזה כיף שאתה|איזה כיף שאת> בחיים שלי', 'near~מחבק{|ת} חזק', 'G,near~שולח{|ת} חיבוק ענק', 'grp~שולח{|ת} חיבוק לכולם', 'th_family,G~משפחה זה הכי חשוב, לא?', 'str~תודה, נחמד מאוד מצדך',
      'bank~תודה, אני מעריך{|ה} את העזרה'],
    t: [' באמת', '. ממש', '. תמיד', '<. שתדע|. שתדעי|. שתדעו>'],
  },
  funny: {
    o: ['חחח', 'חחחח', 'נו באמת', 'אוקיי'],
    c: ['G~אני מת{|ה}+', 'G~זה הדבר הכי מצחיק ששמעתי השבוע', 'G~רגע, אני צריך{|ה} לשבת בשביל זה', 'G~שומר{|ת} את זה בצילום מסך+', 'q,G~תלוי מי שואל', 'q,G~ספוילר: כן',
      'q,G~תשובה קצרה: כן. ארוכה: כןןן', 'inv,G~אם יש אוכל, אני שם', 'inv,G~רק אם יש קינוח', 'good~<עכשיו אתה חייב|עכשיו את חייבת> לי ארוחה', 'comp,G~<תגיד|תגידי|תגידו> את זה שוב, אני מקליט{|ה}',
      'comp,G~סוף סוף מישהו שם לב', 'money,G~כסף? שמעתי על זה פעם', 'money,G~החשבון שלי צוחק עליי כרגע', 'conf,G~אוקיי, מישהו פה צריך קפה', 'mom~אמא, את הכי דרמטית שיש',
      'mom~את נשמעת כמו סבתא עכשיו', 'dad~אבא, זאת בדיחת אבא קלאסית', 'sib~<אתה עדיין הכי מעצבן|את עדיין הכי מעצבנת> במשפחה', 'fr~<זה הכי אתה שיש|זה הכי את שיש>+', 'boss~רשמתי. וגם צחקתי בשקט',
      'co~אני מוסיף{|ה} את זה לפרוטוקול', 'kid~<ממי למדת להיות כזה מצחיק|ממי למדת להיות כזאת מצחיקה>?', 'אין עליך+', 'grp~אין עליכם+', 'G~הקטע הזה עשה לי את היום', 'G~את זה לא ראיתי מגיע',
      'G~מחכה לגרסת הסרט', 'pt~בגלל זה אני איתך+', 'G,!formal~אני צוחק{|ת} לבד ברכבת עכשיו', 'grp~הקבוצה הזאת זה סטנדאפ'],
    t: [' חחח', ' חחחח'],
  },
  sarc: {
    c: ['G~וואו, איזו הפתעה', 'G~לא, באמת? מי היה מאמין', 'G~מדהים. בדיוק מה שחסר לי היום', 'q~<תן|תני> לי לחשוב... לא', 'q,G~שאלה מצוינת. הבאה', 'inv,G~כן, כי אין לי שום דבר אחר בחיים',
      'bad,G~טוב, לפחות לא משעמם פה', 'good,G~יופי, עכשיו כולם מושלמים חוץ ממני', 'comp,G~<תמשיך|תמשיכי|תמשיכו>, אני מקשיב{|ה}', 'money,G~כן, אני מדפיס{|ה} כסף בבית', 'money,G~בטח, רק אקפוץ לשדוד בנק',
      'conf,G~תודה על הביקורת הבונה', 'conf~<אתה תמיד צודק|את תמיד צודקת>, שכחתי', 'boss~ברור, אעשה את זה אתמול', 'co~עוד ישיבה? איזה כיף', 'mom~כן אמא, אני כבר לא {בן|בת} חמש',
      'dad~כן אבא, שמעתי את זה כבר', 'sib~כן, כי <אתה|את> המבוגר האחראי פה', 'G~איזה כיף שיש מי שיסביר לי את החיים', 'G~רושם{|ת}. בעיפרון', 'G~<ספר|ספרי|ספרו> לי עוד, אני מת{|ה} מסקרנות',
      'pt~כן, כי אני תמיד אשם{|ה}', 'G~וואו, חדשות מרעישות'],
  },
  flirt: {
    c: ['pt~מתגעגע{|ת} כבר+', 'pt~<אתה יודע|את יודעת> שאני מת{|ה} <עליך|עלייך>?', 'pt~<תבוא|תבואי> הביתה מוקדם היום', 'pt~אני חושב{|ת} <עליך|עלייך> כל היום',
      'pt~<הערב רק אני ואתה|הערב רק אני ואת>', 'love~ראיתי משהו שהזכיר לי אותך', 'love~חייכתי כמו {טמבל|טמבלית} מההודעה הזאת', 'cr~נו, מתי נתראה?', 'cr~מותר להגיד שהתגעגעתי?',
      'cr~<יש בך משהו, אתה יודע|יש בך משהו, את יודעת>?', 'cr~<תפסיק|תפסיקי> לגרום לי לחייך ככה', 'cr~אז קפה? או שזה מסוכן מדי?', 'comp,love~<תגיד|תגידי> את זה עוד פעם', 'inv,love~רק אם אני לידך',
      'love~<אתה מסוכן|את מסוכנת> לבריאות שלי', 'love~זה לא הוגן כמה <אתה חמוד|את חמודה>', 'pt~שמרתי לך מקום במיטה+', 'cr~אני עדיין חושב{|ת} על הפעם הקודמת'],
    t: [' חח', '. רק אומר{|ת}'],
  },
  cold: {
    c: ['G~אוקיי', 'G~טוב', 'G~ראיתי', 'G~נראה', 'G~לא כרגע', 'G~<עזוב|עזבי|עזבו>, לא משנה', 'inv,G~לא נראה לי שאספיק', 'inv,G~אני אוותר הפעם', 'q,G~למה זה משנה?', 'q,G~אין לי תשובה כרגע',
      'bad,G~אוקיי. בהצלחה עם זה', 'conf,G~אין לי כוח לזה עכשיו', 'G~אני עסוק{|ה}, נדבר', 'money,G~זה לא באמת עניין שלי', 'comp,G~תודה', 'G~כן כן', 'work~נדבר על זה מחר', 'near~אני צריך{|ה} קצת מרחק',
      'G~אם זה מה שחשוב <לך|לך|לכם>'],
  },
  honest: {
    o: ['האמת?', 'בכנות,'],
    c: ['G~אני לא בטוח{|ה}', 'inv,G~זה פחות בשבילי, לא אשקר', 'q,G~אני עוד לא יודע{|ת}', 'q,G~כן. ואני לא מתבייש{|ת} להגיד', 'bad,G~זה מבאס, ואין מה ליפות את זה', 'bad~אני לא יודע{|ת} מה להגיד, אבל אני פה',
      'conf~<אתה צודק|את צודקת> חלקית. רק חלקית', 'conf,G~זה פגע בי, ואני אומר{|ת} את זה בשקט', 'conf,G~<בוא|בואי|בואו> נדבר בכנות', 'money,G~אין לי את הכסף הזה כרגע', 'money,broke,G~אני במינוס, אין מה להסתיר',
      'money,rich,G~יש לי, אבל אני צריך{|ה} לחשוב', 'inv,G~אני ממש רוצה, אבל אני גמור{|ה}', 'stressed,G~אני על הקצה לאחרונה', 'sad,G~לא הכי טוב לי עכשיו', 'happy,G~טוב לי. ממש', 'good,G~אני קצת מקנא{|ת}, לא אשקר',
      'comp,G~זה נעים לשמוע', 'boss~אני צריך{|ה} עוד זמן לזה, באמת', 'job,G~העבודה גומרת אותי לאחרונה', 'nojob,G~אני עדיין מחפש{|ת} עבודה, זה מתיש', 'G~אני לא אוהב{|ת} איך שזה נשמע', 'G~לא יודע{|ת}. באמת שלא',
      'near~אני צריך{|ה} קצת סבלנות ממך', 'pt~אני צריך{|ה} אותך קרוב יותר לאחרונה', 'par~אני צריך{|ה} <שתסמוך|שתסמכי> עליי קצת'],
  },
  deflect: {
    c: ['ראית מה קרה בחדשות?', 'grp~ראיתם מה קרה בחדשות?', 'G~<בוא|בואי|בואו> נדבר על זה אחר כך', 'G~משנה נושא: מה אוכלים בשישי?', 'מה איתך בכלל?', 'grp~מה איתכם בכלל?', 'G~רגע, אני באמצע משהו',
      'G~<תראה|תראי|תראו> איזה מזג אוויר היום', 'G~נדבר על זה ביום אחר, טוב?', 'q,G~<עזוב שאלות, מה אצלך|עזבי שאלות, מה אצלך|עזבו שאלות, מה אצלכם>?', 'mom~אמא, אכלת היום?', 'dad~אבא, איך הגב?',
      'fr~ראית את המשחק אתמול?', 'co~<יודע|יודעת> מה יש היום בחדר אוכל?', 'boss~אחזור <אליך|אלייך> עם זה בהמשך', 'pt~מה בא לך לאכול הערב?', 'kid~איך היה בבית ספר?', 'יש לי סיפור בשבילך, אבל אחר כך',
      'G~אוקיי, ומה עוד חדש?'],
  },
  ask: {
    c: ['bad,G~מה קרה בדיוק?', 'bad~<איך אתה מחזיק|איך את מחזיקה> מעמד?', 'bad,G~מה אני יכול{|ה} לעשות?', 'inv,G~מי עוד בא?', 'inv,G~מתי ואיפה?', 'inv,G~צריך להביא משהו?', 'good,G~רגע, איך זה קרה?',
      'good,G~<ספר|ספרי|ספרו> הכל', 'q,G~<למה אתה שואל|למה את שואלת|למה אתם שואלים>?', 'money,G~כמה מדובר בערך?', 'money,G~עד מתי צריך?', 'conf~מה בדיוק הפריע לך?', 'conf,G~מה עשיתי?', 'comp~באמת? מה הכי אהבת?',
      'G~<ומה אתה חושב|ומה את חושבת|ומה אתם חושבים>?', '!formal~מה שלומך באמת?', 'par~<איך אתה מרגיש|איך את מרגישה>?', 'work~מה הדדליין?', 'boss~מה הכי דחוף שאסגור קודם?', 'pt~<מה עובר עליך|מה עובר עלייך>?',
      'kid~<מה קרה, חמוד|מה קרה, חמודה>?', 'fr~מה הסיפור?', 'grp~מה הסיפור?', 'G~ומה הלאה?', 'str~אפשר לשאול משהו?', 'bank~מה זה אומר בפועל?'],
  },
  sorry: {
    c: ['G~סליחה, לא התכוונתי', 'G~אני מצטער{|ת}. באמת', 'conf,G~טעיתי. אני יודע{|ת}', 'conf~מגיעה לך התנצלות אמיתית', 'conf~לא הייתי בסדר איתך', 'G~סליחה שנעלמתי', 'G~סליחה שלא חזרתי <אליך|אלייך|אליכם>',
      'inv,G~סליחה, אני לא יכול{|ה} הפעם', 'bad~סליחה שלא הייתי שם', 'par~סליחה, <אבא|אמא>. אני אשתפר', 'pt~סליחה, מאמי. היה לי יום מחורבן', 'boss~סליחה, זה לא יחזור על עצמו', 'kid~סליחה, הייתי {עצבני|עצבנית}. זה לא בגללך',
      'fr~סליחה <אחי|אחותי>, פישלתי', 'G~אני יודע{|ת} שאני חייב{|ת} התנצלות', 'grp~סליחה שאני לא עונה פה'],
    t: [' באמת', '. זה לא יקרה שוב'],
  },
  push: {
    c: ['G~לא, אני לא מסכים{|ה}', 'G~רגע, זה לא הוגן', 'G~אני לא חושב{|ת} שזה נכון', 'conf,G~<הפעם אתה טועה|הפעם את טועה|הפעם אתם טועים>', 'money,G~לא, אני לא נותן{|ת} כסף לזה', 'inv,G~לא, אני צריך{|ה} ערב לעצמי',
      'q,G~למה אני צריך{|ה} להסביר את זה?', 'boss~עם כל הכבוד, זה לא ריאלי', 'boss~אני צריך{|ה} עזרה בזה, לבד זה לא יקרה', 'co~זה לא בתחום שלי, סליחה', 'par~<אבא|אמא>, אני כבר {גדול|גדולה}. אני מחליט{|ה}',
      'pt~לא, זה לא בסדר מה שאמרת', 'kid~לא. ככה זה, ולא מתווכחים', 'G~<תן|תני|תנו> לי להחליט לבד', 'G~לא, ואני לא אשנה את דעתי', 'G~אני רואה את זה אחרת', 'bank~זה לא מה שסיכמנו'],
  },
  promise: {
    c: ['G~מבטיח{|ה}', 'G~אני אהיה שם, מבטיח{|ה}', 'inv,G~אני אגיע, מבטיח{|ה}', 'bad,G~אני לא הולך{|ת} לשום מקום', 'money~אחזיר לך עד סוף החודש', 'money,grp~אחזיר לכם עד סוף החודש',
      'conf,G~מבטיח{|ה} שאני אשתפר', 'G,!formal~אתקשר מחר, באמת', 'work~זה אצלך עד מחר בבוקר', 'pt~שישי הזה רק שלנו, מבטיח{|ה}', 'kid~בשבת יוצאים, רק שנינו', 'par~אני {בא|באה} לארוחת שישי, סגור',
      'G~אני על זה', 'fr~הפעם אני באמת {בא|באה}', 'grp~הפעם אני באמת {בא|באה}'],
  },
  joke: {
    c: ['G~מה אמר הקיר לקיר? ניפגש בפינה', 'G~אני והכסף שלי: לא מכירים', 'G~המצב שלי: תה, שמיכה, וזהו', 'G~תזכורת: שתית מים היום?', 'G~אני: אלך לישון מוקדם. גם אני: שתיים בלילה',
      'G~כל החיים שלי זה "עוד חמש דקות"', 'G~הדיאטה מתחילה ביום ראשון. כל שבוע', 'work,G~פגישה שהייתה יכולה להיות מייל', 'money,G~הבנק שלי שלח לי תנחומים', 'fr~<זוכר|זוכרת> את המשמרת בשלוש בלילה?',
      'grp~<זוכר|זוכרת|זוכרים> את המשמרת בשלוש בלילה?', 'pt~מי ששוטף כלים הערב מנצח. <אתה|את>', 'G~ספורט אתגרי: לפתוח את האפליקציה של הבנק'],
  },
};

// ---------- תמונות שאפשר לשלוח, לפי נושא ----------
// [תמונה, כיתוב, תגיות]
const PICS = [
  ['feed/falafel', 'הפלאפל הכי טוב בעיר', 'G'], ['feed/shakshuka', 'שקשוקה של שישי', 'G'], ['feed/salad', 'מנסה להיות {בריא|בריאה}', 'G'], ['feed/bakery', 'עצרתי במאפייה. לא יכולתי להתאפק', 'G'],
  ['feed/shabbat', 'שולחן של שישי', 'fam,G'], ['feed/cooking', 'מבשל{|ת} לבד, <מה אתה אומר|מה את אומרת|מה אתם אומרים>?', 'fam,pt,fr,G'], ['feed/grandparents', 'מצאתי תמונה ישנה', 'fam,G'], ['feed/hanukkah', 'חנוכה בבית', 'fam,G'],
  ['feed/beach', 'הים היום', 'G'], ['feed/kinneret', 'כנרת בשקיעה', 'G'], ['feed/hiking', 'עליתי עד למעלה', 'G'], ['feed/ramon', '<תראה|תראי|תראו> את הנוף הזה', 'G'], ['feed/galilee', 'הגליל בבוקר', 'G'], ['feed/run', 'רצתי היום. <תהיה גאה|תהיי גאה|תהיו גאים>', 'G'],
  ['feed/office', 'המשרד היום. כן, שוב', 'work,fr,pt,G'], ['feed/laptop_cafe', 'עובד{|ת} מבית קפה היום', 'G'], ['feed/conference', 'בכנס. מחזיק{|ה} מעמד', 'work,fr,pt,G'], ['feed/home_office', 'עבודה מהבית, בפיג׳מה', 'G'],
  ['feed/balcony', 'קפה במרפסת', 'G'], ['feed/livingroom', 'ערב שקט בבית', 'G'], ['life/love_dinner', 'שמרתי לנו שולחן', 'love'], ['feed/breakfast_bed', 'בוקר טוב', 'pt'], ['feed/rooftop', 'הנוף מהגג. <חסר לי רק אתה|חסרה לי רק את>', 'love'],
  ['feed/flowers', 'קניתי פרחים. סתם, בלי סיבה', 'love,par'], ['feed/picnic', 'פיקניק בשבת? רק אומר{|ת}', 'near,G'], ['feed/dog', 'מי הכי חמוד פה?', 'G'], ['feed/karaoke', 'לא לשאול', 'fr,sib,G'], ['feed/board_games', 'ערב משחקים, הפסדתי', 'G'],
  ['feed/concert', 'אני בהופעה!', 'G,!formal'], ['feed/movie_night', 'סרט ושמיכה', 'G'], ['feed/rain_window', 'ככה נראה היום שלי', 'G'], ['feed/alone_bench', 'סתם ישבתי לחשוב', 'G,!formal'], ['life/job_paycheck', 'המשכורת נכנסה. רגע של אושר', 'money,!formal,G'],
];

// ---------- תגובות של הצד השני ----------
const R = {
  warm: ['G~תודה, זה הרבה בשבילי', 'G~איזה כיף שכתבת', 'fam,hi~אוהב<|ת> אותך', 'love~אוהב<|ת> אותך', 'mom~חיים שלי, אני שומרת את ההודעה הזאת', 'dad~טוב, עכשיו התרגשתי. אל {תספר|תספרי} לאמא',
    'sib~{אל תעשה|אל תעשי} ממני <בכיין|בכיינית>', 'fr~{אחי|אחותי}, אין {עליך|עלייך}', 'boss~תודה, אני מעריך<|ה> את זה', 'co~{אתה מלך|את מלכה}', 'pt~בוא{|י} כבר הביתה', 'kid~תודה {אבא|אמא}', 'kid~{אבא|אמא}, {אתה|את} הכי',
    'lo~לא ציפיתי לזה ממך, האמת. תודה', 'bad~זה עוזר, באמת', 'bad~{טוב שאתה פה|טוב שאת פה}', 'inv~יש! אז נתראה', 'inv~מעולה, מחכים לך', 'G~עשית לי את היום', 'G~וואו. לא ציפיתי. תודה', 'str~תודה רבה, נעים לשמוע',
    'bank~בשמחה. אני כאן לכל שאלה', 'cr~חח עכשיו אני מחייך<|ת> כמו <טמבל|טמבלית>'],
  funny: ['G~חחחח', 'G~חחח די', 'G~אני על הרצפה', 'G~{אתה לא נורמלי|את לא נורמלית}', 'G~שלחתי את זה לכולם', 'G~טוב, זה היה מצחיק. מודה<|ה>', 'mom~לא הבנתי, אבל צחקתי', 'dad~חחח טובה. אני גונב את זה',
    'boss~חח. טוב, {בוא|בואי} נחזור לעבודה', 'lo~חח. כן.', 'kid~{אבא|אמא}, זה היה קרינג׳', 'sib~די, {אתה עדיין לא מצחיק|את עדיין לא מצחיקה}', 'bad~<הייתי צריך|הייתי צריכה> את הצחוק הזה', 'str~חח, טוב',
    'pt~בגלל זה אני איתך'],
  sarc: ['G~וואו. תודה על התמיכה', 'G~{מצחיק|מצחיקה} מאוד', 'G~אני רואה ש{אתה|את} במצב רוח', 'G~טוב, הבנתי את הרמז', 'hi~חח {אתה בלתי נסבל|את בלתי נסבלת}, {יודע|יודעת}?', 'lo~ממש לא מצחיק',
    'boss~אני לא <בטוח|בטוחה> שהטון הזה מתאים', 'mom~ככה מדברים לאמא?', 'dad~ככה מדברים לאבא?', 'pt~באמת? עכשיו?', 'kid~{אבא|אמא}, {אתה ממש לא מצחיק|את ממש לא מצחיקה}', 'G~אוקיי, קיבלתי', 'bank~אני אתייחס לזה כשאלה'],
  flirt: ['pt~גם אני. {בוא|בואי} כבר', 'pt~{תפסיק|תפסיקי}, אני בעבודה ומסמיק<|ה>', 'pt~אז {תמהר|תמהרי} הביתה', 'cr~חח מה קורה פה?', 'cr~זה היה... מפתיע. במובן טוב', 'cr~{אתה יודע|את יודעת} שזה עובד עליי',
    'cr,lo~חח אוקיי. לאט לאט', 'cr~מתי {אתה פנוי|את פנויה}?', 'cr,haspt~רגע, ומה עם #pt?', 'love~עכשיו אני לא <מצליח|מצליחה> להפסיק לחייך', 'pt~הערב. רק אל {תאחר|תאחרי}'],
  cold: ['G~אוקיי...', 'G~הבנתי', 'G~טוב, לא משנה', 'hi~קרה משהו? {אתה נשמע רחוק|את נשמעת רחוקה}', 'mom~אוקיי {חמוד|חמודה}. אני כאן {כשתרצה|כשתרצי}', 'dad~טוב.', 'pt~למה {אתה|את} ככה?', 'boss~נדבר מחר',
    'lo~כרגיל', 'kid~אוקיי...', 'fr~מה נסגר איתך?', 'G~אזכור את זה', 'str~בסדר'],
  honest: ['G~תודה שאמרת את זה', 'G~אני מעריך<|ה> את הכנות', 'G~לא היה קל לשמוע, אבל טוב שאמרת', 'hi~בגלל זה אני סומך<|ת> {עליך|עלייך}', 'lo~אוקיי. לפחות {אתה כן|את כנה}', 'mom~אני יודעת, {חמוד|חמודה}. אני רואה',
    'dad~שומע. נדבר על זה בשקט', 'boss~אוקיי, {בוא|בואי} נחשוב איך פותרים את זה', 'pt~טוב שאמרת. {בוא|בואי} נדבר הערב', 'G~זה מה שרציתי לשמוע', 'bank~אני מבין<|ה>. נמצא פתרון'],
  deflect: ['G~חח יפה התחמקות', 'G~{אתה משנה|את משנה} נושא, אני רואה', 'G~אוקיי, נדבר על זה אחר כך', 'mom~אכלתי, תודה. ו{אתה|את} לא ענית לי', 'par~לא ענית לי, אבל בסדר', 'G~טוב, כרגע אעזוב את זה',
    'boss~אני אחכה לתשובה מסודרת', 'G~לא נורא, נחזור לזה', 'kid~אוקיי. היה בסדר'],
  ask: ['G~זה סיפור ארוך', 'G~אספר לך כשנתראה', 'G~האמת? לא <יודע|יודעת> מאיפה להתחיל', 'bad~עדיין מעכל<|ת>. אבל תודה ששאלת', 'inv~שישי בערב. {תביא|תביאי} רק את עצמך', 'money~לא הרבה. אבל זה לא פשוט',
    'good~פשוט קרה! אני עדיין בהלם', 'mom~הכל בסדר, אל {תדאג|תדאגי}. רק מתגעגעת', 'dad~הכל בסדר. רק מתגעגע', 'boss~אני צריך<|ה> את זה עד סוף השבוע', 'kid~לא משהו, סתם. יום מעצבן', 'G~טוב ששאלת, האמת',
    'G~לא משהו מיוחד. ואצלך?', 'bank~זה אומר שצריך להחליט עד סוף החודש', 'str~שאלה טובה. {תן|תני} לי לבדוק'],
  sorry: ['G~זה בסדר', 'G~אני מקבל<|ת>', 'G~תודה שאמרת', 'conf~זה חשוב לי שאמרת', 'lo~נראה. מילים זה קל', 'hi~בסדר, די. כבר שכחתי', 'par~{חמוד|חמודה} שלי, הכל בסדר', 'pt~{בוא|בואי} הנה, די', 'boss~בסדר. שזה לא יחזור',
    'kid~זה בסדר {אבא|אמא}', 'fr~{עזוב|עזבי}, הכל טוב בינינו'],
  push: ['G~אוקיי, שמעתי אותך', 'G~וואו, טוב. לא ציפיתי', 'G~בסדר, {תחליט|תחליטי} {אתה|את}', 'hi~מכבד<|ת>. גם אם אני לא מסכים<|ה>', 'lo~תמיד {אתה|את} עם התשובות האלה', 'boss~{בוא|בואי} נדבר על זה במשרד',
    'boss~אני לא <בטוח|בטוחה> שזה הטון הנכון', 'mom~אני רק אומרת, {חמוד|חמודה}', 'dad~טוב. {אתה גדול|את גדולה}. {תחליט|תחליטי}', 'pt~אז ככה {אתה רואה|את רואה} את זה?', 'kid~לא הוגן!!', 'G~טוב, מבין<|ה>', 'bank~אבדוק מה אפשר לעשות'],
  promise: ['G~אני מחזיק<|ה> אותך במילה', 'G~רושם<|ת>', 'G~{מבטיח|מבטיחה}? באמת?', 'lo~ראינו כבר הבטחות', 'hi~אני <יודע|יודעת> {שתעמוד|שתעמדי} בזה', 'par~רק {תשמור|תשמרי} על עצמך', 'boss~מצוין. סומך<|ת> {עליך|עלייך}',
    'kid~{מבטיח|מבטיחה}?? יש!', 'pt~אני מחזיק<|ה> אותך במילה'],
  joke: ['G~זאת הייתה גרועה. אהבתי', 'G~אוי לא', 'G~מאיפה {אתה מביא|את מביאה} את זה?', 'G~זה כל כך נכון שזה כואב', 'G~חחחח', 'mom~לא הבנתי, אבל צחקתי', 'kid~{אבא|אמא}, די', 'boss~חח. טוב'],
  photo: ['G~איזה יופי', 'G~וואו, איפה זה?', 'G~{שלח|שלחי} עוד', 'mom~איזה יופי, {חמוד|חמודה}. {תאכל|תאכלי} משהו', 'dad~יפה. איפה זה?', 'pt~למה אני לא שם?', 'cr~חח עכשיו אני מקנא<|ת>', 'fr~קנאה',
    'boss~נחמד', 'kid~{אבא|אמא}, אל {תשלח|תשלחי} לי תמונות כאלה', 'G~שמרתי'],
  voice: ['G~שמעתי. חח', 'G~אני בעבודה, אשמע אחר כך', 'G~איזה כיף לשמוע את הקול שלך', 'par~הקשבתי פעמיים', 'boss~אפשר בכתב?', 'kid~{אבא|אמא}, אף אחד לא שולח הקלטות', 'pt~הקול שלך עושה לי משהו',
    'G~שמעתי רק חצי, היה רעש'],
  read: ['G~?', 'G~הלו?', 'G~אוקיי, ראיתי שראית', 'hi~הכל בסדר איתך?', 'mom~{חמוד|חמודה}, ראית את ההודעה שלי?', 'dad~?', 'pt~וי כחול. יפה מאוד', 'boss~אשמח לתשובה', 'lo~כרגיל', 'kid~{אבא|אמא}!!!'],
  call: ['G~היה טוב לשמוע אותך', 'G~תודה שהתקשרת', 'par~איזה כיף שהתקשרת. {תתקשר|תתקשרי} יותר', 'boss~תודה על השיחה. נעדכן', 'pt~מתגעגע<|ת> כבר', 'G~טוב שדיברנו', 'lo~טוב. דיברנו.', 'kid~{אבא|אמא}, היה כיף'],
  nudge: ['G~נו, אז מה {אתה אומר|את אומרת}?', 'G~אז מה {אתה מחליט|את מחליטה}?', 'G~נו? מחכה'],
  bye: ['G~טוב, אני <חייב|חייבת> לרוץ. מדברים', 'G~יאללה, נדבר', 'G~היה כיף. נדבר בקרוב', 'mom~{תשמור|תשמרי} על עצמך. {ותאכל|ותאכלי}', 'dad~טוב, נדבר. ביי', 'boss~נדבר מחר במשרד', 'pt~נתראה בערב',
    'kid~ביי {אבא|אמא}', 'fr~יאללה {אחי|אחותי}, נדבר', 'G~טוב, נדבר בשבוע הבא', 'co~טוב, חוזר<|ת> לעבוד. נדבר'],
};

// ---------- צ׳אט חופשי: פתיחות של השחקן ותשובות ----------
const O = {
  howru: ['מה שלומך?', 'מה קורה?', 'מה נשמע?', 'near~מה איתך? הרבה זמן', 'par~מה שלומך, <אבא|אמא>?', 'grp~מה קורה פה? שקט מדי', 'grp~מה שלום כולם?', 'work~איך הולך היום?', 'kid~איך היה היום?',
    'pt~<איך עובר עליך היום|איך עובר עלייך היום>?', 'fr~מה קורה, <אחי|אחותי>?'],
  invite: ['!formal~בא לך קפה השבוע?', '!formal~<בוא|בואי> ניפגש בשישי', 'fr~בירה ביום חמישי?', 'par~אני {בא|באה} לארוחת שישי, בסדר?', 'pt~דייט הערב? אני מזמין{|ה}', 'grp~מי בא לעל האש בשבת?', 'grp~מתי נפגשים כולם?',
    'co~יוצאים לצהריים?', 'kid~<בא|באה> לך סרט בסופ״ש?', 'cr~קפה? בלי לחץ', 'sib~<בוא|בואי> נצא, רק שנינו'],
  sorry: ['סליחה שנעלמתי', 'אני יודע{|ת}, לא כתבתי המון זמן', 'par~סליחה שלא התקשרתי השבוע', 'grp~סליחה שאני לא עונה פה', 'near~סליחה, הייתי בבלגן רציני'],
  miss: ['near~מתגעגע{|ת}', 'near~חשבתי <עליך|עלייך> היום', 'grp~מתגעגע{|ת} אליכם', 'pt~כבר מתגעגע{|ת}', 'fr,lo~הרבה זמן לא דיברנו. חסר לי'],
  memory: ['fr~נזכרתי היום בטיול ההוא שלנו', 'sib~נזכרתי איך היינו רבים על השלט', 'par~מצאתי אלבום ישן שלנו', 'grp,fam~מצאתי תמונות מהילדות', 'grp~נזכרתי בלילה ההוא בשטח', 'pt~נזכרתי בדייט הראשון שלנו',
    'cr~אני עדיין חושב{|ת} על הערב ההוא'],
  advice: ['!formal~צריך{|ה} עצה, יש לך דקה?', 'boss~אפשר להתייעץ על משהו?', 'grp~צריך{|ה} עצה מכולכם', 'co~אפשר לשאול משהו על הפרויקט?', 'par~<אבא|אמא>, צריך{|ה} עצה'],
};
// חדשות מהחיים שלך, לפי מה שקורה בפועל: [תגיות, טקסט, טוב/רע/רגיל]
const NEWS = [
  ['job', 'העבודה ב#co סוף סוף מסתדרת', 'good'], ['job', 'יש לי חדשות מהעבודה. טובות', 'good'], ['job,stressed', 'העבודה ב#co גומרת אותי', 'bad'], ['nojob', 'עדיין מחפש{|ת} עבודה. מתיש', 'bad'],
  ['study', 'הלימודים הורגים אותי', 'bad'], ['rich', 'סוף סוף יש לי קצת כסף בצד', 'good'], ['broke', 'המינוס שלי מתחיל להלחיץ אותי', 'bad'], ['haspt', 'אני ו#pt ממש בטוב לאחרונה', 'good'],
  ['married', '#pt [partner:מוסר|מוסרת] ד״ש', 'mid'], ['nopt,!formal,!kid', 'עדיין לבד, אם תהית', 'mid'], ['athome,!par', 'עדיין גר{|ה} אצל ההורים חח', 'mid'], ['own', 'הדירה כמעט מסודרת. <תבוא|תבואי|תבואו> לראות', 'good'],
  ['kids', 'הילדים שיגעו אותי היום', 'mid'], ['happy', 'יש לי תקופה טובה. רציתי <שתדע|שתדעי|שתדעו>', 'good'], ['sad', 'תקופה לא פשוטה אצלי', 'bad'],
];
const A = {
  howru: ['G~הכל טוב, קצת עמוס. ו{אתה|את}?', 'G~בסדר. <עייף|עייפה> אבל בסדר', 'G~וואלה טוב. מה איתך?', 'G~לא משהו האמת. יום קשה', 'mom~בסדר {חמוד|חמודה}. אבא שוב עם הגב שלו', 'mom~טוב, מתגעגעת. מתי {אתה בא|את באה}?',
    'mom~הכל טוב. אכלת היום?', 'dad~בסדר. ראית את המשחק אתמול?', 'dad~הכל טוב. אמא מוסרת ד״ש', 'dad~עובד, מה אפשר לעשות. ו{אתה|את}?', 'sib~חי. אמא מציקה לי שוב', 'sib~סבבה. {אתה בא|את באה} בשישי?',
    'fr~וואלה {אחי|אחותי}, עמוס פה רצח. ו{אתה|את}?', 'fr~טוב! מתי יוצאים?', 'fr~לא משהו. בעבודה מבאס', 'boss~הכל טוב. אגב, ראית את המייל ששלחתי?', 'boss~עמוס. נדבר במשרד', 'co~שורד<|ת>. הישיבה של עשר הרגה אותי',
    'co~כרגיל, הכל בוער. ו{אתה|את}?', 'pt~מתגעגע<|ת>. מתי {אתה חוזר|את חוזרת}?', 'pt~יום ארוך. מחכה לראות אותך', 'kid~בסדר. {אבא|אמא}, אפשר כסף לטיול?', 'kid~משעמם. מתי {אתה בא|את באה}?',
    'cr~טוב יותר עכשיו שכתבת', 'ex~בסדר. למה {אתה שואל|את שואלת}?'],
  good: ['G~וואו, איזה כיף לשמוע!', 'G~כל הכבוד! מגיע לך', 'mom~אני כל כך גאה בך', 'dad~יפה מאוד. ידעתי', 'fr~יאללה, זה מצריך בירה', 'boss~יפה, שמח<|ה> בשבילך', 'pt~אני יודע<|ת>. אני הכי גאה',
    'sib~טוב, עכשיו {אתה הילד המועדף|את הילדה המועדפת}', 'kid~יש!! אז אפשר פיצה?', 'lo~יפה. טוב לשמוע'],
  bad: ['G~אוי, זה מבאס. רוצה לדבר?', 'G~זה יסתדר. באמת', 'mom~{חמוד|חמודה}, למה לא סיפרת?', 'dad~אם צריך משהו, {תגיד|תגידי}', 'fr~{אחי|אחותי}, אני פה. מה צריך?', 'boss~אני מבין<|ה>. אם צריך יום, {קח|קחי}',
    'pt~{בוא|בואי} הביתה, נדבר', 'kid~{אבא|אמא}, {אתה|את} בסדר?', 'lo~אוי. מבאס'],
  mid: ['G~אוקיי, ואיך {אתה|את} עם זה?', 'G~מעניין. {ספר|ספרי} עוד', 'G~חח קלאסי', 'mom~העיקר ש{אתה|את} בסדר', 'dad~טוב, העיקר הבריאות'],
  yes: ['G~יאללה, סגור', 'G~בשמחה! מתי?', 'mom~ברור! אני מכינה את מה ש{אתה אוהב|את אוהבת}', 'dad~{בוא|בואי}, אני על המנגל', 'fr~אני בפנים', 'boss~בשמחה. {תתאם|תתאמי} מול היומן שלי', 'pt~סגור. אני כבר <מתלבש|מתלבשת>',
    'kid~יש!!', 'cr~רק אם {אתה מזמין|את מזמינה}'],
  no: ['G~השבוע קשה לי, אולי בשבוע הבא?', 'G~לא <בטוח|בטוחה> שאספיק. אעדכן', 'lo~נראה', 'boss~לא נראה לי שזה מתאים', 'kid~{אבא|אמא}, יש לי תוכניות'],
  sorry: ['G~הכל טוב, החיים', 'G~חח קורה. מה שלומך?', 'lo~כן, שמתי לב', 'mom~העיקר ש{אתה|את} בסדר', 'hi~לא צריך סליחה, אני פה תמיד', 'boss~הכל בסדר'],
  miss: ['G~גם אני! מתי נתראה?', 'mom~גם אני {חמוד|חמודה}. {בוא|בואי} בשישי', 'lo~חח. באמת?', 'pt~{תבוא|תבואי} כבר הביתה', 'fr~גם לי. יאללה, נקבע'],
  memory: ['G~חחח איך אפשר לשכוח', 'G~וואו, איזה זמנים', 'G~{שלח|שלחי} תמונות!', 'par~דמעות. איזה {ילד|ילדה} היית', 'sib~ואני עדיין צודק<|ת> בזה', 'pt~אני עדיין זוכר<|ת> מה לבשת'],
  advice: ['G~בטח, מה קרה?', 'G~תמיד. {ספר|ספרי}', 'boss~כן, יש לי עשר דקות', 'lo~תלוי במה', 'par~תמיד, {חמוד|חמודה}. מה קרה?'],
};
const OPEN_INTENT = { howru: 'ask', news: 'honest', invite: 'warm', photo: 'photo', sorry: 'sorry', miss: 'warm', memory: 'warm', advice: 'ask', joke: 'joke', voice: 'voice', call: 'call' };

// ---------- תפקידים ותגיות ----------
const CLS = { mom: 'par', dad: 'par', sib: 'sib', halfsib: 'sib', partner: 'pt', crush: 'cr', fling: 'cr', oldfling: 'cr', first: 'cr', triplove: 'cr', tvmatch: 'cr', ex: 'ex', boss: 'boss', oldboss: 'boss', coworker: 'co', oldcoworker: 'co', rm: 'co', pet: 'pet' };
const ROLEX = { fam: ['par', 'sib', 'kid'], near: ['par', 'sib', 'kid', 'fr', 'pt', 'cr'], work: ['boss', 'co'], formal: ['boss', 'bank', 'str'], love: ['pt', 'cr'] };
const ROLES = new Set(['par', 'mom', 'dad', 'sib', 'kid', 'fr', 'pt', 'cr', 'ex', 'boss', 'co', 'bank', 'str', 'grp', ...Object.keys(ROLEX)]);
// בקבוצה התפקיד הוא סוג הקבוצה: משפחה = הורים, צוות/זוגות = חברים
const roleIs = (c, t) => (c.cls === 'grp' ? t === 'grp' || c.gt === t || (ROLEX[t] || []).includes(c.gt) : c.cls === t || c.sub === t || (ROLEX[t] || []).includes(c.cls));
const CT = {
  q: c => c.cues.has('q'), inv: c => c.cues.has('inv'), bad: c => c.cues.has('bad'), money: c => c.cues.has('money'), comp: c => c.cues.has('comp'), conf: c => c.cues.has('conf'), good: c => c.cues.has('good'),
  hi: c => c.close >= 70, lo: c => c.close < 40, sad: c => c.S.happiness < 40, happy: c => c.S.happiness >= 65, stressed: c => c.S.stress >= 65, rich: c => c.S.money >= 60000, broke: c => c.S.money < 0,
  job: c => !!c.S.job, nojob: c => !!c.S.track && !c.S.job && !c.S.study, study: c => !!c.S.study, haspt: c => !!c.S.people.partner && c.cls !== 'pt', nopt: c => !c.S.people.partner,
  married: c => !!c.S.married && !!c.S.people.partner && c.cls !== 'pt', kids: c => (c.S.children || []).length > 0, athome: c => c.S.home === 'parents' && !!c.S.track, own: c => c.S.home === 'own',
  th_love: c => c.thread === 'love', th_family: c => c.thread === 'family', th_career: c => c.thread === 'career', th_self: c => c.thread === 'self', th_home: c => c.thread === 'home', th_crisis: c => c.tone === 'crisis',
  G: () => true,
};
export const PROBLEMS = [];
const PARSED = new Map();
function parse(s) {
  let e = PARSED.get(s);
  if (e) return e;
  const i = s.indexOf('~'), tags = i >= 0 ? s.slice(0, i).split(',').map(x => x.trim()).filter(Boolean) : [];
  let text = i >= 0 ? s.slice(i + 1) : s;
  const tail = text.endsWith('+'); if (tail) text = text.slice(0, -1);
  const roles = [], cond = [], neg = [];
  for (const t of tags) { const n = t.startsWith('!'), k = n ? t.slice(1) : t; if (!ROLES.has(k) && !CT[k]) PROBLEMS.push('unknown tag ' + k + ' in ' + s); (n ? neg : ROLES.has(k) ? roles : cond).push(k); }
  const G = tags.includes('G') || roles.includes('grp');
  e = { text, tail, roles, cond, neg, G };
  PARSED.set(s, e);
  return e;
}
function fits(c, s) {
  const e = parse(s);
  if (c.cls === 'grp') { const rr = e.roles.filter(r => r !== 'grp'); if (!e.G || (rr.length && !rr.some(r => roleIs(c, r)))) return false; }
  else if (e.roles.includes('grp') || (e.roles.length && !e.roles.some(r => roleIs(c, r)))) return false;
  if (!e.cond.every(k => CT[k](c))) return false;
  if (e.neg.some(k => (ROLES.has(k) ? roleIs(c, k) : CT[k](c)))) return false;
  if (e.text.includes('#pt') && !c.S.people.partner) return false;
  if (e.text.includes('#co') && !c.S.job) return false;
  return true;
}
const pool = (c, arr) => (arr || []).filter(s => fits(c, s)).map(parse);

// טקסט סופי: קודם האדם השני, אחר כך השחקן (E.g), ואז ניקוי רווחים
const UNFIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
function res(S, c, s, og = c.pg) {
  // אות סופית לפני סיומת ("צריך{|ה}" → צריכה); E.g מחזיר אות סופית בסוף מילה
  const t = s.replace(/[ךםןףץ](?=[{<])/g, ch => UNFIN[ch]).replace(/<([^<>]*)>/g, (_, b) => { const o = b.split('|'); return og === 'grp' ? (o[2] ?? o[0]) : og === 'f' ? (o[1] ?? '') : o[0]; })
    .replace(/#n/g, c.name || '').replace(/#pt/g, S.people.partner ? S.people.partner.name : '').replace(/#co/g, S.job ? String(S.job.company).split(' · ')[0] : '');
  return E.g(S, t).replace(/\s{2,}/g, ' ').replace(/\s+([,.?!])/g, '$1').trim();
}

// ---------- מה נאמר עכשיו: רמזים מהשורה האחרונה ----------
const W = (re, pre = '[והשבלכמ]{0,2}') => new RegExp(`(^|[^\\u05d0-\\u05ea])${pre}(${re})(?![\\u05d0-\\u05ea])`);
const CUE = {
  inv: W('בוא|בואי|בואו|תבוא|תבואי|תבואו|נפגש|ניפגש|נצא|יוצאים|ארוחת שישי|מסיבה|חתונה|להצטרף|מזמין|מזמינה|קופץ|קופצת|נקבע|לקפוץ|בא לך|באה לך|נתראה|מתי את|מתי אתה'),
  bad: W('מת|נפטר|נפטרה|חולה|בית חולים|פיטרו|פוטר|פוטרה|נפרד|נפרדה|נפרדנו|קשה|עצוב|עצובה|בוכה|מפחד|מפחדת|לחוץ|לחוצה|נורא|דואג|דואגת|ניתוח|תאונה|חובות|נכשל|נכשלתי|מבאס|כואב|אבוד|לבד'),
  money: W('כסף|שקל|שקלים|משכורת|הלוואה|מינוס|חוב|לשלם|תשלום|שכר|בנק|משכנתא|העלאה|בונוס|חסכונות|אלף|ריבית') ,
  comp: W('גאה|גאים|מדהים|מדהימה|כל הכבוד|יפה|יפים|מושלם|מושלמת|אלוף|אלופה|מגיע לך|חתיך|יפהפייה|מהמם|מהממת|תותח|תותחית|מוכשר|מוכשרת'),
  conf: W('למה לא|כועס|כועסת|נמאס|מאוכזב|מאוכזבת|פגעת|לא בסדר|אף פעם|תמיד אתה|תמיד את|ריב|צועק|צועקת|שקר|שיקרת|אכזבת|איפה היית'),
  good: W('מזל טוב|התקבלתי|קיבלתי|הצלחתי|חדשות טובות|התארסנו|התחתנו|בהריון|קידום|נולד|נולדה|זכיתי|עברתי|יש!'),
};
export function cuesOf(t) {
  const s = new Set(); t = String(t || '');
  if (/\?/.test(t)) s.add('q');
  for (const [k, re] of Object.entries(CUE)) if (re.test(t)) s.add(k);
  return s;
}

// ---------- הקשר: מי, כמה קרובים, מה נאמר ----------
const personOf = (S, key) => (!key ? null : key.startsWith('kid') ? (S.children || [])[+key.slice(3)] || null : S.people[key] || null);
export function classOf(S, key, p) {
  if (!key) return 'str';
  if (key.startsWith('grp_')) return 'grp';
  if (key.startsWith('kid')) return 'kid';
  if (S.affair && S.affair.key === key) return 'cr';
  return CLS[key] || CLS[(p && p.role) || ''] || 'fr';
}
const firstName = n => String(n || '').split(' ')[0];
export function ctxOf(S, key, o = {}) {
  const view = o.view || null;
  let p = personOf(S, key), cls = classOf(S, key, p);
  if (!p && view && view.who && view.who.key === 'sp') cls = /בנק|בנקאי|יועצ|פקיד|משכנתא/.test(`${view.who.name} ${view.who.sub || ''}`) ? 'bank' : 'str';
  const members = cls === 'grp' ? ((E.GROUPS[key.slice(4)] || {}).members || []).map(r => ({ r, p: S.people[r] })).filter(x => x.p && x.p.alive !== false) : [];
  let last = o.last;
  if (last == null && view) { const ls = (view.lines || []).filter(l => l[0] === 'them'); last = ls.length ? ls[ls.length - 1][1] : view.msg || ''; }
  if (last == null) { const m = ((S.chats || {})[key] || []).filter(x => x.f === 't'); last = m.length ? m[m.length - 1].x : ''; }
  const name = cls === 'grp' ? '' : firstName(p ? p.name : view && view.who ? view.who.name : '');
  const close = cls === 'grp' ? (members.length ? members.reduce((a, x) => a + (x.p.close || 50), 0) / members.length : 50) : p ? p.close ?? 50 : 50;
  return { S, key, p, cls, sub: key === 'mom' || key === 'dad' ? key : (p && (p.role === 'mom' || p.role === 'dad') ? p.role : ''), pg: cls === 'grp' ? 'grp' : (p && p.g) || (view && view.who && view.who.g) || 'm',
    gt: cls === 'grp' ? (key === 'grp_family' ? 'par' : 'fr') : '', name, close, members, last, cues: o.cues || cuesOf(last), thread: view && view.id ? E.threadOf(view.id) : '', tone: view ? view.tone : '', mode: o.mode || (view ? 'story' : 'free'), side: o.side || 0 };
}

// ---------- בלי חזרות בתוך אותה שיחה ----------
function usedOf(S, key) {
  const U = (S.rgx ||= {}), k = key || '_';
  const u = U[k] && U[k].a === S.age ? U[k] : (U[k] = { a: S.age, t: [] });
  return u;
}
export function markUsed(S, key, texts) { const u = usedOf(S, key); for (const t of texts) if (t && !u.t.includes(t)) u.t.push(t); if (u.t.length > 120) u.t = u.t.slice(-120); }

function compose(S, c, P0, used, seen, maxLen = 34) {
  const cores = pool(c, P0.c);
  if (!cores.length) return '';
  const ops = pool(c, P0.o), tails = pool(c, P0.t);
  for (let k = 0; k < 14; k++) {
    const core = pick(cores);
    let t = core.text;
    const end = /[?!]$/.test(t);
    // פתיחה או סיום, לא שניהם ("האמת, ... באמת")
    if (ops.length && rnd() < 0.4) { const o = pick(ops).text; t = o + (/[,?]$/.test(o) ? ' ' : ', ') + t; }
    else if (core.tail && tails.length && !end && rnd() < 0.5) t += pick(tails).text;
    let out = res(S, c, t);
    if (out.length > maxLen) out = res(S, c, core.text);
    if (!out || out.length > maxLen + 6 || used.has(out) || seen.has(out)) continue;
    return out;
  }
  return '';
}
function composeR(S, c, arr, og, avoid) {
  const L = pool(c, arr);
  if (!L.length) return '';
  for (let k = 0; k < 8; k++) { const t = res(S, c, pick(L).text, og); if (t && !(avoid && avoid.has(t))) return t; }
  return res(S, c, pick(L).text, og);
}

// ---------- איזו כוונה מתאימה עכשיו ----------
const BASE = { warm: 3, funny: 2, sarc: 1, flirt: 2, cold: 1, honest: 2, deflect: 1, ask: 2, sorry: 1, push: 1, promise: 1, joke: 1, photo: 1, voice: 0.9, read: 0.5, call: 0.8 };
const MEDIA = new Set(['photo', 'voice']), ACTS = new Set(['read', 'call']);
const canFlirt = c => c.cls === 'pt' || c.cls === 'cr';
function weights(S, c) {
  const w = { ...BASE };
  if (!canFlirt(c)) w.flirt = 0;
  const cu = c.cues;
  if (cu.has('q')) { w.honest += 2; w.deflect += 1.5; w.ask += 0.5; }
  if (cu.has('inv')) { w.warm += 2; w.promise += 1.5; w.cold += 1; }
  if (cu.has('bad')) { w.warm += 3; w.ask += 1.5; w.call += 2; w.funny *= 0.15; w.joke = 0; w.sarc *= 0.1; w.push *= 0.3; w.flirt *= 0.3; w.photo *= 0.3; }
  if (cu.has('good')) { w.warm += 2; w.funny += 1; w.photo += 0.5; }
  if (cu.has('money')) { w.honest += 1.5; w.push += 1; w.promise += 1; }
  if (cu.has('comp')) { w.warm += 2; w.funny += 1; w.flirt += canFlirt(c) ? 1 : 0; }
  if (cu.has('conf')) { w.sorry += 3; w.push += 2; w.cold += 1; w.honest += 1.5; w.joke *= 0.3; }
  if (['boss', 'bank', 'str'].includes(c.cls)) { w.joke *= 0.4; w.sarc *= 0.4; w.voice *= 0.3; w.photo *= 0.3; w.read *= 0.5; }
  if (c.cls === 'bank' || c.cls === 'str') { w.photo = 0; w.voice = 0; }
  if (c.close >= 75) { w.warm += 1; w.funny += 0.5; } else if (c.close < 35) { w.cold += 0.8; w.sorry += 0.8; }
  if (S.stress >= 70) { w.cold += 0.5; w.honest += 0.5; }
  if (c.cls === 'grp') { w.flirt = 0; w.read *= 0.5; }
  return w;
}

// ---------- תמונה שמתאימה ----------
function photoFor(S, c, seen, used) {
  const L = PICS.filter(([, cap, tags]) => fits(c, tags + '~' + cap));
  for (let k = 0; k < 10 && L.length; k++) {
    const [img, cap] = pick(L), t = res(S, c, cap);
    if (!seen.has(t) && !used.has(t)) return { img, text: t };
  }
  return null;
}
const DUR = () => `0:${String(5 + Math.floor(rnd() * 44)).padStart(2, '0')}`;

// תשובה אחת: { intent, kind: text/photo/voice/read/call, text, label, icon, img, dur }
function makeReply(S, c, intent, used, seen) {
  if (intent === 'photo') { const p = photoFor(S, c, seen, used); return p ? { intent, kind: 'photo', text: p.text, img: p.img, icon: 'cam', label: p.text } : null; }
  if (intent === 'voice') { const d = DUR(); return { intent, kind: 'voice', text: `הקלטה קולית ${d}`, dur: d, icon: 'mic', label: `הודעה קולית · ${d}` }; }
  if (intent === 'read') return { intent, kind: 'read', text: '', icon: 'eye', label: 'להשאיר על קריאה' };
  if (intent === 'call') return { intent, kind: 'call', text: '', icon: 'phone', label: c.cls === 'grp' ? 'שיחה קבוצתית' : 'להתקשר במקום' };
  const t = compose(S, c, P[intent], used, seen);
  return t ? { intent, kind: 'text', text: t, label: t, icon: '' } : null;
}
function wpick(w) {
  const ks = Object.keys(w).filter(k => w[k] > 0), tot = ks.reduce((a, k) => a + w[k], 0);
  let r = rnd() * tot;
  for (const k of ks) { r -= w[k]; if (r <= 0) return k; }
  return ks[ks.length - 1];
}
// הסט: n תשובות שונות, עד שתיים מכל כוונה, תמונה/קולית אחת ופעולה אחת לכל היותר
export function genReplies(S, c, n = 8) {
  if (c.cls === 'pet') return [];
  const u = usedOf(S, c.key), used = new Set(u.t), seen = new Set(), w = weights(S, c), cnt = {};
  const out = [];
  let media = 0, acts = 0;
  for (let g = 0; out.length < n && g < 90; g++) {
    if (!Object.values(w).some(x => x > 0)) break;
    const it = wpick(w);
    if ((cnt[it] || 0) >= (MEDIA.has(it) || ACTS.has(it) ? 1 : 2)) { w[it] = 0; continue; }
    if (MEDIA.has(it) && media) { w[it] = 0; continue; }
    if (ACTS.has(it) && acts) { w[it] = 0; continue; }
    const r = makeReply(S, c, it, used, seen);
    if (!r) { w[it] = 0; continue; }
    cnt[it] = (cnt[it] || 0) + 1; w[it] *= 0.45;
    if (MEDIA.has(it)) media++; if (ACTS.has(it)) acts++;
    if (r.text) seen.add(r.text);
    out.push(r);
  }
  // טקסטים קודם, אחר כך תמונה/קולית ופעולות
  const rank = r => (r.kind === 'text' ? 0 : r.kind === 'photo' || r.kind === 'voice' ? 1 : 2);
  out.sort((a, b) => rank(a) - rank(b));
  markUsed(S, c.key, out.map(r => r.text));
  return out;
}

// ---------- צ׳אט חופשי: פתיחות ----------
export function openers(S, c, n = 8) {
  if (c.cls === 'pet') return [];
  const u = usedOf(S, c.key), used = new Set(u.t), seen = new Set(), out = [];
  const add = (type, t, extra = {}) => { if (!t || seen.has(t) || used.has(t)) return false; seen.add(t); out.push({ type, intent: OPEN_INTENT[type], kind: 'text', text: t, label: t, icon: '', ...extra }); return true; };
  const types = ['howru', 'news', 'invite', 'miss', 'memory', 'sorry', 'advice', 'joke', 'news'];
  for (const ty of types.sort(() => rnd() - 0.5)) {
    if (out.length >= n - 2) break;
    if (ty === 'news') { const L = NEWS.filter(([tg, tx]) => fits(c, `${tg}~${tx}`)); for (let k = 0; k < 4 && L.length; k++) { const [, tx, sent] = pick(L); if (add('news', res(S, c, tx), { sent })) break; } continue; }
    if (ty === 'joke') { const t = compose(S, c, P.joke, used, seen); add('joke', t); continue; }
    const L = pool(c, O[ty]);
    for (let k = 0; k < 4 && L.length; k++) if (add(ty, res(S, c, pick(L).text))) break;
  }
  const ph = c.cls !== 'bank' && c.cls !== 'str' ? photoFor(S, c, seen, used) : null;
  if (ph) out.push({ type: 'photo', intent: 'photo', kind: 'photo', text: ph.text, img: ph.img, icon: 'cam', label: ph.text });
  if (rnd() < 0.5) { const d = DUR(); out.push({ type: 'voice', intent: 'voice', kind: 'voice', text: `הקלטה קולית ${d}`, dur: d, icon: 'mic', label: `הודעה קולית · ${d}` }); }
  else out.push({ type: 'call', intent: 'call', kind: 'call', text: '', icon: 'phone', label: c.cls === 'grp' ? 'שיחה קבוצתית' : 'להתקשר' });
  markUsed(S, c.key, out.map(r => r.text));
  return out;
}

// ---------- תגובה של הצד השני ----------
// קבוצה: 1-3 חברים עונים, כל אחד לפי התפקיד והמגדר שלו, בפורמט "שם: טקסט"
function memberCtx(S, c, m) { return ctxOf(S, m.r, { cues: c.cues, mode: c.mode }); }
function voices(S, c, arr) {
  if (c.cls !== 'grp') return [composeR(S, c, arr, c.pg)].filter(Boolean);
  const ms = [...c.members].sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * Math.min(3, c.members.length)));
  const seen = new Set(), out = [];
  for (const m of ms) { const mc = memberCtx(S, c, m), t = composeR(S, mc, arr, mc.pg, seen); if (t) { seen.add(t); out.push(`${m.p.name}: ${t}`); } }
  return out;
}
export function react(S, c, r) {
  const lines = voices(S, c, R[r.intent] || R.warm);
  if (c.mode === 'story' && c.side >= 2 && r.kind !== 'read') lines.push(...voices(S, c, R.nudge).slice(0, 1));
  return { lines, eff: effOf(S, c, r) };
}

// ---------- השפעות קטנות ----------
// [קרבה מינ׳, קרבה מקס׳, שמחה, לחץ]
const EFF = { warm: [1, 4, 1, 0], funny: [1, 3, 2, -1], sarc: [-2, 1, 0, 0], flirt: [2, 5, 2, -1], cold: [-4, -1, 0, 0], honest: [0, 3, 0, -2], deflect: [-1, 1, 0, -1], ask: [1, 3, 0, 0], sorry: [1, 4, 0, -2], push: [-3, 0, 1, -1],
  promise: [2, 4, 0, 1], joke: [0, 2, 2, -1], photo: [1, 3, 1, 0], voice: [2, 4, 1, 0], read: [-6, -3, 0, -1], call: [3, 6, 1, -1] };
export const BUDGET = 6;
function effOf(S, c, r) {
  const e = EFF[r.intent] || [0, 0, 0, 0];
  let close = e[0] + Math.floor(rnd() * (e[1] - e[0] + 1)), hap = e[2], st = e[3];
  if (r.intent === 'sarc' && c.close < 45) close -= 2;
  if (r.intent === 'sorry' && c.cues.has('conf')) close += 2;
  if (['boss', 'bank'].includes(c.cls) && ['sarc', 'push', 'read', 'cold'].includes(r.intent)) { st += 2; close -= 1; }
  if (c.cls === 'boss' && r.intent === 'call') st += 2;
  if (r.intent === 'flirt' && c.cls === 'cr' && S.people.partner) st += 3;
  return { close: Math.max(-6, Math.min(6, close)), happiness: Math.max(-4, Math.min(4, hap)), stress: Math.max(-4, Math.min(4, st)) };
}
// תקציב רך: לכל אדם, לכל שנה במשחק, רק BUDGET חילופים משפיעים. אחר כך השיחה ממשיכה בלי השפעה
export function budgetLeft(S, key) { const b = (S.rbud || {})[key]; return b && b[0] === S.age ? Math.max(0, BUDGET - b[1]) : BUDGET; }
export function apply(S, c, r, eff) {
  const B = (S.rbud ||= {}), k = c.key || '_';
  if (!B[k] || B[k][0] !== S.age) B[k] = [S.age, 0];
  if (B[k][1] >= BUDGET) return null;
  B[k][1]++;
  const tg = c.cls === 'grp' ? c.members.map(m => m.p) : c.p ? [c.p] : [];
  for (const p of tg) p.close = clamp((p.close ?? 50) + (c.cls === 'grp' ? Math.sign(eff.close) : eff.close));
  if (eff.happiness) S.happiness = clamp(S.happiness + eff.happiness);
  if (eff.stress) S.stress = clamp(S.stress + eff.stress);
  // פלירט עם מי שהוא לא בן/בת הזוג, כשיש: לחץ, עקבות בטלפון, ולפעמים זה הופך לרומן
  if (r.intent === 'flirt' && c.cls === 'cr' && S.people.partner && c.p && c.key !== 'partner') {
    c.p.flirt = (c.p.flirt || 0) + 1;
    if (S.affair && S.affair.key === c.key) S.affair.trace = (S.affair.trace || 0) + 1;
    else if (!S.affair && S.people[c.key] && c.p.flirt >= 3 && c.p.g === E.loveG(S) && rnd() < 0.3) setAffair(S, c.key);
  }
  return eff;
}

// ---------- צ׳אט חופשי: תור שלם ----------
// פתיחה → תשובה באופי; אחר כך 2-3 חילופים (תגובות), ובסוף הם סוגרים ("יאללה, נדבר") וחוזרים לפתיחות.
export function freeTurn(S, c, r, fc) {
  let lines = [], next = null;
  if (!fc) {
    if (r.kind === 'photo') lines = voices(S, c, R.photo);
    else if (r.kind === 'voice') lines = voices(S, c, R.voice);
    else if (r.kind === 'call') lines = voices(S, c, R.call);
    else if (r.type === 'news') lines = voices(S, c, A[r.sent] || A.mid);
    else if (r.type === 'invite') lines = voices(S, c, c.close >= 45 || rnd() < 0.5 ? A.yes : A.no);
    else if (r.type === 'joke') lines = voices(S, c, R.joke);
    else lines = voices(S, c, A[r.type] || A.howru);
    next = { step: 1, n: 2 + (rnd() < 0.5 ? 1 : 0), last: lines.join(' ') };
  } else {
    lines = react(S, { ...c, mode: 'free' }, r).lines;
    const step = fc.step + 1;
    if (step >= fc.n || r.kind === 'read' || r.kind === 'call') lines.push(...voices(S, c, R.bye).slice(0, 1));
    else next = { step, n: fc.n, last: lines.join(' ') };
  }
  const eff = apply(S, c, r, effOf(S, c, r));
  return { lines, fc: next, eff };
}

// ---------- מיפוי לבחירה הכתובה ----------
// תשובה שנוצרה ממשיכה את הסצנה כאילו נבחרה בחירה כתובה בטון דומה:
//  1. לכל בחירה כתובה מחשבים טון (מילים בטקסט + השפעה על קרבה) ו"משקל" (תצוגה מקדימה: עבודה, פרידה,
//     מעבר דירה, כסף גדול, פתיחת מסך חדש, הימור עם סיכוי, עלות). בחירה כבדה לא נבחרת אוטומטית אף פעם:
//     החלטות גדולות נשארות בידיים של השחקן.
//  2. לכל כוונה יש רשימת טונים מועדפים (INTENT_TONES). הבחירה הקלה עם ההתאמה הגבוהה מנצחת.
//  3. אין התאמה? בחירה שמסומנת gen:'default' בסצנה, או בחירה קלה בטון ניטרלי.
//  4. עדיין כלום? מחזירים -1: "שיחת צד". התשובה והתגובה נכנסות לשיחה, והסצנה מחכה (הבחירות הכתובות נשארות).
// כך go, רצפים ו-facts שסצנות אחרות קוראות לא נשברים: הבחירה הכתובה רצה כמו שהיא, דרך E.choose.
const TONE_RE = {
  yes: /^(כן|יאללה|בטח|ברור|סגור|מעולה|בשמחה|אשמח|בכיף|אני בא|אני באה|נלך|נעשה)|לבוא|ללכת|להסכים|להגיד כן|לקבל|לקחת|להצטרף|לנסות|להיפגש|לצאת/,
  no: /(^|\s)לא(\s|$|,|\.)|לסרב|לוותר|לדחות|אין לי|לא עכשיו|אחר כך|להתחמק|להתעלם|לסגת|ללכת הביתה/,
  sorry: /סליחה|מצטער|מצטערת|להתנצל|התנצלות/,
  funny: /חח|צחוק|בדיחה|להצחיק|לצחוק|הומור/,
  support: /לחבק|אני כאן|אני פה|לעזור|לתמוך|להקשיב|לשאול|להיות שם|לנחם|לבקר|להתקשר|תודה|אוהב|אוהבת|מתגעגע/,
  assert: /להגיד|לדרוש|להתעקש|לעמוד על|לריב|להתעמת|בגלוי|לא מוכן|לא מוכנה|גבול|לומר את האמת|באמת/,
};
const INTENT_TONES = { warm: ['support', 'yes', 'warm'], funny: ['funny', 'warm', 'yes', 'neutral'], joke: ['funny', 'warm', 'neutral'], sarc: ['assert', 'cold', 'funny'], flirt: ['yes', 'warm', 'funny'],
  cold: ['no', 'cold'], honest: ['assert', 'support', 'neutral'], deflect: ['neutral', 'no'], ask: ['support', 'neutral', 'yes'], sorry: ['sorry', 'support', 'warm'], push: ['assert', 'no', 'cold'],
  promise: ['yes', 'support', 'warm'], photo: ['warm', 'yes', 'neutral'], voice: ['warm', 'support', 'neutral'], call: ['support', 'yes', 'warm'], read: ['no', 'cold', 'neutral'] };
export function toneOf(c) {
  const s = `${c.say || ''} ${c.t || ''}`, T = new Set();
  for (const [k, re] of Object.entries(TONE_RE)) if (re.test(s)) T.add(k);
  const e = c.eff && typeof c.eff === 'object' ? c.eff : null;
  if (e && e.close) { const sum = Object.values(e.close).reduce((a, b) => a + (+b || 0), 0); if (sum > 0) T.add('warm'); if (sum < 0) T.add('cold'); }
  if (e && (e.happiness || 0) > 0 && !T.has('cold')) T.add('warm');
  if (!T.size) T.add('neutral');
  return T;
}
export function heavyOf(S, view, c) {
  if (c.off) return 99;
  let h = 0;
  if (c.chance != null) h += 3;
  if (c.cost) h += 3;
  let pv;
  try { pv = E.previewChoice(S, c, view.data); } catch (err) { return 5; }
  for (const r of c.chance != null ? [pv.win, pv.lose] : [pv.res]) {
    if (!r) continue;
    const d = r.d || {};
    if (r.opens) h += 5;
    if (d.job || d.breakup || d.home || d.region) h += 5;
    if (Math.abs(d.money || 0) >= 5000) h += 2;
    if ((d.ppl || []).some(p => p.d === 'new')) h += 2;
  }
  return h;
}
export function mapChoice(S, view, intent) {
  const want = INTENT_TONES[intent] || ['neutral'];
  let best = -1, bestSc = 0, dflt = -1, neutral = -1;
  view.choices.forEach((c, i) => {
    if (c.off || heavyOf(S, view, c) >= 3) return;
    const T = toneOf(c);
    if (c.gen === 'default' && dflt < 0) dflt = i;
    if (T.has('neutral') && neutral < 0) neutral = i;
    let sc = 0;
    want.forEach((t, k) => { if (T.has(t)) sc = Math.max(sc, want.length - k); });
    if (sc > bestSc) { bestSc = sc; best = i; }
  });
  if (best >= 0) return best;
  if (dflt >= 0) return dflt;
  // סצנה עם בחירה קלה אחת בלבד: כל תשובה ממשיכה אותה
  const light = view.choices.map((c, i) => [c, i]).filter(([c]) => !c.off && heavyOf(S, view, c) < 3);
  if (neutral >= 0) return neutral;
  if (view.choices.length === 1 && light.length === 1) return light[0][1];
  return -1;
}
// שורות לתצוגה במסך החלטה (hist): מה שלחת, כשורות
export function asLines(r) {
  if (r.kind === 'photo') return [['pic', r.img], ['me', r.text]];
  if (r.kind === 'voice') return [['me', r.text]];
  if (r.kind === 'read') return [['nar', 'ההודעה נשארה על וי כחול']];
  if (r.kind === 'call') return [['nar', `שיחה · ${1 + Math.floor(rnd() * 6)}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`]];
  return [['me', r.text]];
}

// =====================================================================
// הקלדה חופשית: מה שהשחקן כתב → כוונה → בחירה כתובה, או תגובה של הדמות
// =====================================================================
// נרמול: בלי ניקוד, בלי אותיות סופיות, בלי סימנים (חוץ מ-?)
const FINAL2 = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
export const norm = t => String(t || '').replace(/[֑-ׇ]/g, '').replace(/[ךםןףץ]/g, ch => FINAL2[ch]).replace(/["'׳״`]/g, '').replace(/[^א-תa-z0-9?\s]/gi, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
const STOP = new Set(['את', 'של', 'על', 'עמ', 'זה', 'זאת', 'אני', 'אתה', 'הוא', 'היא', 'גמ', 'רק', 'כל', 'יש', 'אז', 'אבל', 'או', 'מה', 'לי', 'לכ', 'שלי', 'שלכ', 'אותי', 'אותכ', 'עוד', 'כבר', 'פה', 'שמ', 'הכי', 'ממש', 'סתמ', 'טוב', 'באמת', 'נו', 'אוקיי', 'כנ', 'לא']);
// גרסאות של מילה: עם/בלי תחיליות ו-ה-ש-ב-ל-כ-מ, ובלי סיומות נפוצות
function variants(w) {
  const out = new Set([w]);
  let x = w;
  for (let k = 0; k < 2 && x.length > 3 && /^[והשבלכמ]/.test(x); k++) { x = x.slice(1); out.add(x); }
  for (const v of [...out]) { const m = /^(.{3,}?)(ים|ות|ית|ה|ת|י|ו)$/.exec(v); if (m) out.add(m[1]); }
  return out;
}
const toks = t => norm(t).replace(/\?/g, ' ').split(' ').filter(w => w.length >= 2 && !STOP.has(w));
const stemSet = t => { const s = new Set(); for (const w of toks(t)) for (const v of variants(w)) s.add(v); return s; };
// מילות כוונה (בעברית רגילה; עוברות נרמול)
const KW = {
  pos: ['כן', 'בטח', 'סגור', 'יאללה', 'אחלה', 'ברור', 'בשמחה', 'אוקיי', 'אוקי', 'בסדר', 'מעולה', 'סבבה', 'בכיף', 'למה לא', 'נשמע טוב', 'מסכים', 'מסכימה', 'נלך', 'אני בא', 'אני באה', 'מגיע', 'מגיעה', 'בוודאי', 'אשמח', 'קדימה', 'נעשה', 'מתאים לי', 'אני בפנים', 'אין בעיה', 'זורם', 'זורמת', 'רוצה', 'נסגר', 'דיל', 'יפה'],
  neg: ['לא', 'אין מצב', 'עזוב', 'עזבי', 'לא יכול', 'לא יכולה', 'לא רוצה', 'לא מתאים', 'אחר כך', 'לא עכשיו', 'תשכח', 'תשכחי', 'ממש לא', 'בשום אופן', 'אין לי', 'לוותר', 'מוותר', 'מוותרת', 'לא בא לי', 'נראה לי שלא', 'פחות', 'לסרב', 'מסרב', 'מסרבת', 'לא תודה'],
  love: ['אוהב', 'אוהבת', 'מתגעגע', 'מתגעגעת', 'יקר', 'יקרה', 'חיבוק', 'מחבק', 'מחבקת', 'נשיקה', 'אהבה', 'חמוד', 'חמודה', 'מאמי', 'נשמה', 'חיים שלי', 'גאה'],
  sorry: ['סליחה', 'מצטער', 'מצטערת', 'סורי', 'טעיתי', 'מתנצל', 'מתנצלת', 'פישלתי'],
  angry: ['כועס', 'כועסת', 'נמאס', 'עצבני', 'עצבנית', 'מעצבן', 'די כבר', 'תפסיק', 'תפסיקי', 'שקרן', 'שקרנית', 'לא הוגן', 'חוצפה', 'שותק', 'זה לא בסדר'],
  funny: ['חח', 'חחח', 'חחחח', 'lol', 'צוחק', 'צוחקת', 'מצחיק', 'מצחיקה', 'בדיחה'],
  thanks: ['תודה', 'תודה רבה', 'מעריך', 'מעריכה', 'תנקס'],
  help: ['לעזור', 'עזרה', 'אני כאן', 'אני פה', 'מה צריך', 'איך אפשר', 'אני איתך', 'בשבילך', 'לבוא אליך', 'לבוא'],
  greet: ['היי', 'הי', 'שלום', 'אהלן', 'הלו', 'מה קורה', 'מה נשמע', 'מה שלומך', 'מה איתך', 'מה המצב', 'בוקר טוב', 'ערב טוב'],
  invite: ['ניפגש', 'נפגש', 'קפה', 'בירה', 'בוא נ', 'בואי נ', 'נצא', 'מתי נתראה', 'נתראה', 'ארוחה', 'לבוא', 'תבוא', 'תבואי'],
};
const KWN = Object.fromEntries(Object.entries(KW).map(([k, L]) => [k, L.map(norm)]));
const QW = new Set(['מה', 'למה', 'איכ', 'מי', 'מתי', 'איפה', 'כמה', 'האמ', 'מאיפה', 'לאנ', 'נכונ']);
export function classify(t) {
  const n = norm(t), pad = ` ${n.replace(/\?/g, ' ')} `, I = new Set();
  const has = ph => pad.includes(` ${ph} `) || pad.includes(` ו${ph} `) || (ph.length >= 4 && pad.includes(` ${ph}`));
  for (const [k, L] of Object.entries(KWN)) if (L.some(has)) I.add(k);
  if (/ח{2,}/.test(n)) I.add('funny');
  // "למה לא" / "לא בעיה" הם כן; "לא" בתוך משפט חיובי נבלע
  if (has('למה לא') || has('אין בעיה') || has('לא בעיה')) { I.add('pos'); I.delete('neg'); }
  if (I.has('neg') && I.has('pos') && !has('לא תודה')) { const neg = n.split(' ').filter(w => w === 'לא').length; if (!neg) I.delete('neg'); }
  if (/\?/.test(t) || QW.has(n.split(' ')[0])) I.add('q');
  return I;
}
// התאמה בין כוונת ההקלדה לטון של הבחירה (toneOf + מילות כוונה בטקסט שלה)
const COMPAT = { pos: ['pos', 'yes', 'support', 'warm'], neg: ['neg', 'no', 'cold'], love: ['love', 'warm', 'support'], sorry: ['sorry'], angry: ['angry', 'assert', 'cold'], funny: ['funny'],
  thanks: ['thanks', 'warm'], help: ['help', 'support'], q: ['q'], invite: ['invite', 'yes'] };
function choiceTraits(c) {
  const s = `${c.say || ''} ${c.t || ''}`, T = new Set([...toneOf(c), ...classify(s)]);
  if (/לשאול|\?/.test(s)) T.add('q');
  return T;
}
// ציון לכל אפשרות: מילים משותפות (עם/בלי תחיליות) + כוונה תואמת − כוונה הפוכה
export function scoreItems(text, items) {
  const I = classify(text), mine = stemSet(text);
  return items.map((c, i) => {
    if (c.off) return { i, sc: -99 };
    const words = stemSet(`${c.say || ''} ${c.t || ''} ${c.hint || ''}`);
    let lex = 0;
    for (const w of toks(text)) if ([...variants(w)].some(v => words.has(v))) lex += w.length >= 3 ? 1 : 0.5;
    const T = choiceTraits(c);
    let it = 0;
    for (const k of I) if ((COMPAT[k] || []).some(t => T.has(t))) it += 1;
    if (I.has('neg') && !I.has('pos') && (T.has('yes') || T.has('pos')) && !T.has('no') && !T.has('neg')) it -= 1.5;
    if (I.has('pos') && !I.has('neg') && (T.has('no') || T.has('neg')) && !T.has('yes') && !T.has('pos')) it -= 1.5;
    return { i, sc: lex * 1.5 + it * 2, lex, it, mine: mine.size };
  });
}
// הכי מתאימה; clear = ציון מספיק כדי לפעול
export function bestOf(text, items) {
  const L = scoreItems(text, items).filter(x => x.sc > -50).sort((a, b) => b.sc - a.sc);
  const b = L[0];
  return b ? { i: b.i, sc: b.sc, clear: b.sc >= 2 } : { i: -1, sc: 0, clear: false };
}
export function matchText(S, view, text) { const b = bestOf(text, view.choices); return b.clear ? b : { ...b, i: -1 }; }
// בחירה ניטרלית אחרי שני ניסיונות לא ברורים: gen:'default', ואז טון ניטרלי וקל, ואז הראשונה שפתוחה. אף פעם לא נתקעים
export function neutralChoice(S, view) {
  const open = view.choices.map((c, i) => [c, i]).filter(([c]) => !c.off);
  const d = open.find(([c]) => c.gen === 'default'); if (d) return d[1];
  const n = open.find(([c]) => toneOf(c).has('neutral') && heavyOf(S, view, c) < 3); if (n) return n[1];
  const l = open.find(([c]) => heavyOf(S, view, c) < 3); if (l) return l[1];
  return open.length ? open[0][1] : 0;
}
// כוונת ההקלדה → כוונה של מנוע התגובות
export function intentOf(c, I) {
  if (I.has('sorry')) return 'sorry';
  if (I.has('love')) return canFlirt(c) && c.cls !== 'pt' ? 'flirt' : 'warm';
  if (I.has('angry')) return 'push';
  if (I.has('thanks') || I.has('help')) return 'warm';
  if (I.has('funny')) return 'funny';
  if (I.has('q')) return 'ask';
  if (I.has('neg')) return 'cold';
  if (I.has('pos')) return 'warm';
  return '';
}
const RX = {
  reask: ['G~רגע, לא הבנתי. אז מה?', 'G~אז כן או לא?', 'G~{תסביר|תסבירי} לי שוב?', 'G~לא הבנתי מה {אתה אומר|את אומרת}', 'mom~{חמוד|חמודה}, לא הבנתי. אז מה {אתה אומר|את אומרת}?', 'dad~לא הבנתי. כן או לא?',
    'boss~לא הבנתי. מה התשובה?', 'kid~{אבא|אמא}, מה?', 'fr~{אחי|אחותי}, מה {אתה רוצה|את רוצה} להגיד?', 'pt~מה זאת אומרת? {תגיד|תגידי} לי ישר'],
  confused: ['G~?', 'G~חח מה?', 'G~נפל לך הטלפון על המקלדת?', 'G~לא הבנתי כלום חח', 'G~מה זה אומר?', 'G~רגע מה'],
  thanks: ['G~בכיף', 'G~אין על מה', 'G~תמיד', 'par~בשביל זה יש <אבא|אמא>'],
  qa: ['G~האמת? לא <יודע|יודעת>', 'G~תלוי', 'G~כן, למה?', 'G~חח למה {אתה שואל|את שואלת}?', 'G~בטח', 'G~טובה שאלה. אחשוב על זה', 'mom~{חמוד|חמודה}, תשאל{|י} את אבא', 'G~לא בטוח<|ה>. ו{אתה|את}?'],
};
for (const arr of Object.values(RX)) arr.forEach(parse);
// סצנה: אין התאמה ברורה. הדמות מגיבה למה שנכתב, ושואלת שוב בטבעיות
export function clarify(S, c, text) {
  const I = classify(text), it = intentOf(c, I);
  const first = it && I.size ? voices(S, c, R[it] || RX.confused) : voices(S, c, RX.confused);
  return [...first.slice(0, 1), ...voices(S, c, RX.reask).slice(0, 1)];
}
// צ׳אט חופשי: תגובה אינסופית לפי מה שנכתב, הקשר והמגדר, עם השפעה קטנה (בתוך התקציב)
export function freeChat(S, c, text) {
  const I = classify(text), cues = cuesOf(text), cc = { ...c, cues, mode: 'free' };
  let arr, it = intentOf(cc, I) || 'ask';
  if (I.has('greet')) arr = A.howru;
  else if (I.has('invite') && (I.has('q') || I.has('pos'))) { arr = cc.close >= 45 || rnd() < 0.5 ? A.yes : A.no; it = 'warm'; }
  else if (cues.has('bad') && !I.has('q')) { arr = A.bad; it = 'honest'; }
  else if (cues.has('good') && !I.has('q')) { arr = A.good; it = 'honest'; }
  else if (I.has('thanks')) arr = RX.thanks;
  else if (I.has('q')) arr = RX.qa;
  else if (intentOf(cc, I)) arr = R[intentOf(cc, I)];
  else if (toks(text).length >= 2) { arr = A.mid; it = 'honest'; }
  else { arr = RX.confused; it = 'deflect'; }
  const lines = voices(S, cc, arr);
  const eff = apply(S, cc, { intent: it, kind: 'text' }, effOf(S, cc, { intent: it }));
  return { lines, eff, intent: it };
}

// בדיקה מוקדמת של כל הטקסטים (תגיות לא מוכרות, צורת רבים חסרה): נאסף ל-PROBLEMS
// מה שהשחקן כותב לקבוצה (G) חייב צורת רבים: <זכר|נקבה|רבים>. בתגובות <> הוא מי שעונה, אז אין דרישה כזאת
const mine = [...Object.values(P).flatMap(x => [x.o, x.c, x.t]), ...Object.values(O), NEWS.map(([tg, tx]) => `${tg}~${tx}`), PICS.map(([, cap, tg]) => `${tg}~${cap}`)];
for (const arr of mine) for (const s of arr || []) { const e = parse(s); if (e.G && /<[^<>|]*\|[^<>|]*>/.test(e.text)) PROBLEMS.push('group-safe entry with 2-form: ' + s); }
for (const arr of [...Object.values(R), ...Object.values(A)]) arr.forEach(parse);
