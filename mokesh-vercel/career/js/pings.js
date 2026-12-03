// הודעות קטנות בין הפרקים: לא משנות את הקו הראשי של החיים, רק נותנות להם צבע.
// who: התפקיד של השולח (או grp_unit / grp_family). if: מתי זה הגיוני. r: תשובות מהירות.
// {זכר|נקבה} לפי הדמות, [role:זכר|נקבה] לפי השולח.
const alive = (S, r) => !!(S.people[r] && S.people[r].alive !== false);
const home = S => !!(S.people.partner && (S.people.partner.livesWith || S.married));
const near = (S, r) => alive(S, r) && !String(S.people[r].loc || '').startsWith('abroad');
export const PINGS = [
  // אמא
  { id: 'mom_ate', who: 'mom', t: 'אכלת היום משהו חוץ מקפה? 🙄', r: ['כן אמא 😅', '❤️'] },
  { id: 'mom_recipe', who: 'mom', t: 'שלחתי לך את המתכון של הקציצות של סבתא. {תעשה|תעשי} ותצלם[|י]!'.replace('תצלם[|י]', '{תצלם|תצלמי}'), r: ['אין עלייך 😍', 'מבטיח[|ה] לנסות'.replace('מבטיח[|ה]', '{מבטיח|מבטיחה}')] },
  { id: 'mom_coat', who: 'mom', if: S => S.age < 40, t: 'מחר קר. {קח|קחי} מעיל. לא מעניין אותי שאתה בן 25'.replace('שאתה בן 25', '{שאתה גדול|שאת גדולה}'), r: ['😂❤️', 'לקחתי, לקחתי'] },
  { id: 'mom_dream', who: 'mom', t: 'חלמתי עלייך הלילה. הכול בסדר אצלך?'.replace('עלייך', '{עליך|עלייך}'), r: ['הכול טוב אמא ❤️', 'בסדר, סתם עמוס'] },
  { id: 'mom_neighbor', who: 'mom', if: S => !S.people.partner && !S.married && S.age < 36, t: 'הבן של השכנים מתחתן. רק אומרת 🤐', r: ['אמאאאא', '😂'] },
  { id: 'mom_proud', who: 'mom', t: 'סיפרתי לכל החברות שלי איפה {אתה עובד|את עובדת}. הן מתות עלייך'.replace('עלייך', '{עליך|עלייך}'), r: ['❤️', 'אמא די 😳'], if: S => !!S.job },
  { id: 'mom_pic', who: 'mom', t: 'מצאתי תמונה שלך מגן חובה. {היית|היית} כזה מתוק'.replace('כזה מתוק', '{כזה מתוק|כזאת מתוקה}'), r: ['🥹', 'תמחקי את זה מיד 😂'] },
  // אבא
  { id: 'dad_car', who: 'dad', t: 'מתי בדקת שמן באוטו? ככה עושים בעיות', r: ['השבוע, מבטיח[|ה]'.replace('מבטיח[|ה]', '{מבטיח|מבטיחה}'), '👍'] },
  { id: 'dad_game', who: 'dad', t: 'ראית את המשחק אתמול?? שופט גנב!!!', r: ['ראיתי, בושה', 'איזה משחק? 😅'] },
  { id: 'dad_news', who: 'dad', t: '(הועבר) "מחקר חדש: קפה מאריך את החיים" 👍', r: ['😂 תודה אבא', '👍'] },
  { id: 'dad_fix', who: 'dad', if: S => S.home !== 'parents' && near(S, 'dad'), t: 'הברז אצלך עדיין מטפטף? אני בא שבת עם הכלים', r: ['אין צורך אבא 😅', 'תודה ❤️'] },
  { id: 'dad_proud', who: 'dad', t: 'גאה בך. לא אומר את זה מספיק', r: ['❤️❤️', 'אבא, מה קרה? 😳'], if: S => S.age > 24 },
  // אח/אחות
  { id: 'sib_meme', who: 'sib', if: S => alive(S, 'dad'), t: '😂😂😂 זה בדיוק אבא בחגים', r: ['מתתתת 😂', 'שולח[|ת] לאמא'.replace('שולח[|ת]', '{שולח|שולחת}')] },
  { id: 'sib_netflix', who: 'sib', if: S => alive(S, 'mom'), t: 'מה הסיסמה של נטפליקס? אמא שינתה שוב', r: ['שולח[|ת] בפרטי'.replace('שולח[|ת]', '{שולח|שולחת}'), 'אין לי מושג 🙈'] },
  { id: 'sib_gift', who: 'sib', if: S => alive(S, 'mom'), t: 'מה קונים לאמא ליום הולדת? אני בלי רעיונות', r: ['ספא?', 'נעשה ביחד, אני בפנים'] },
  { id: 'sib_old', who: 'sib', t: 'זוכר[sib:|ת] ששברנו את האגרטל וגלגלנו על החתול? 😂'.replace('זוכר[sib:|ת]', '{זוכר|זוכרת}'), r: ['החתול לא סלח עד היום', '😂😂'] },
  // החבר/ה הכי טוב/ה
  { id: 'fr_remember', who: 'friend', if: S => !!(S.people.friend && S.people.friend.fromArmy), t: 'נזכרתי עכשיו בשמירה ההיא בשלוש בלילה 😂 איך שרדנו', r: ['אל תזכיר[friend:|י] לי'.replace('תזכיר[friend:|י]', '[friend:תזכיר|תזכירי]'), '😂😂'] },
  { id: 'fr_beer', who: 'friend', if: S => near(S, 'friend'), t: 'בירה השבוע? אני [friend:צריך|צריכה] לפרוק'.replace('[friend:צריך|צריכה]', '[friend:צריך|צריכה]'), r: ['תמיד 🍺', 'השבוע מטורף, בשבוע הבא?'] },
  { id: 'fr_song', who: 'friend', t: '🎵 שמעתי את השיר הזה ונזכרתי בך', r: ['איזה שיר זה 🥹', '❤️'] },
  { id: 'fr_tiktok', who: 'friend', t: 'תראה[friend:|י] את הסרטון הזה 😂😂'.replace('תראה[friend:|י]', '{תראה|תראי}'), r: ['😂', 'מת[|ה] 💀'.replace('מת[|ה]', '{מת|מתה}')] },
  { id: 'fr_date', who: 'friend', if: S => S.age < 40, t: 'יצאתי לדייט אתמול. [friend:צריך|צריכה] לספר לך הכול'.replace('[friend:צריך|צריכה]', '[friend:צריך|צריכה]'), r: ['ספר[friend:|י] עכשיו!!'.replace('ספר[friend:|י]', '[friend:ספר|ספרי]'), '👀'] },
  { id: 'fr_birthday', who: 'friend', t: 'מזל טוב לי היום 🎂 לא שכחת, נכון?', r: ['מזל טוב!!! 🎉', 'מי שכח? אני? 😅'] },
  // הצוות מהצבא
  { id: 'unit_photo', who: 'grp_unit', t: 'מצאתי תמונה מהטירונות 😂 תראו את הפנים של כולם', r: ['איזה ילדים היינו', '😂😂😂'] },
  { id: 'unit_bbq', who: 'grp_unit', t: 'מנגל בשישי? מי בא? 🔥', r: ['אני בפנים 🔥', 'הפעם לא אוכל 😢'] },
  { id: 'unit_mefaked', who: 'grp_unit', t: 'ראיתם מה המפקד שלנו מעלה בפייסבוק? 💀', r: ['ראיתי 💀', 'שלחו לינק'] },
  // קבוצת המשפחה
  { id: 'fam_good', who: 'grp_family', if: S => alive(S, 'mom'), t: 'בוקר טוב לכל המשפחה המדהימה ☀️🌸 (תמונה של פרחים)', r: ['בוקר טוב ❤️', '👍'] },
  { id: 'fam_shabbat', who: 'grp_family', t: 'מי מביא מה לשישי? אני על הסלטים', r: ['אני על הקינוח', 'אני מביא[|ה] שתייה'.replace('מביא[|ה]', '{מביא|מביאה}')] },
  { id: 'fam_whois', who: 'grp_family', t: 'מישהו יודע איך מורידים את הקול מהווטסאפ? כל הזמן מצפצף', r: ['😂', 'אני מתקשר[|ת] להסביר'.replace('מתקשר[|ת]', '{מתקשר|מתקשרת}')] },
  // בן/בת הזוג
  { id: 'pt_milk', who: 'partner', if: home, t: 'קנית חלב? 🥛', r: ['קונה עכשיו', 'אופס 🙈'] },
  { id: 'pt_miss', who: 'partner', if: home, t: 'סתם רציתי להגיד שאני מתגעגע[partner:|ת] ❤️'.replace('מתגעגע[partner:|ת]', '[partner:מתגעגע|מתגעגעת]'), r: ['גם אני ❤️', 'עוד שעה בבית 😘'] },
  { id: 'pt_dinner', who: 'partner', if: home, t: 'מה אוכלים הערב? ואל תגיד[partner:|י] "לא משנה"'.replace('תגיד[partner:|י]', '{תגיד|תגידי}'), r: ['סושי? 🍣', 'לא משנה 😇'] },
  { id: 'pt_show', who: 'partner', if: home, t: 'אל תעז[partner:|י] לראות את הפרק בלעדיי 😤'.replace('תעז[partner:|י]', '{תעז|תעזי}'), r: ['לא הייתי מעז[|ה]'.replace('מעז[|ה]', '{מעז|מעזה}'), '...כבר ראיתי 😬'] },
  { id: 'pt_photo', who: 'partner', t: S => `${S.people.partner.met ? 'תראה[partner:|י] איזו תמונה מצאתי מ' + S.people.partner.met : 'תראה[partner:|י] איזו תמונה מצאתי שלנו מההתחלה'} 🥹`.replace('תראה[partner:|י]', '{תראה|תראי}'), if: S => !!S.people.partner && S.age - (S.people.partner.since ?? S.age) >= 2, r: ['🥹❤️', 'איזה צעירים היינו'] },
  // מהעבודה
  { id: 'cw_coffee', who: 'coworker', if: S => !!S.job, t: 'קפה למטה? אני לא שורד[coworker:|ת] את הישיבה הזאת בלי'.replace('שורד[coworker:|ת]', '[coworker:שורד|שורדת]'), r: ['יורד[|ת] ☕'.replace('יורד[|ת]', '{יורד|יורדת}'), 'עוד 5 דקות'] },
  { id: 'cw_gossip', who: 'coworker', if: S => !!S.job, t: 'שמעת מה קרה עם המנהלת של השיווק? 👀', r: ['ספר[coworker:|י]!!'.replace('ספר[coworker:|י]', '[coworker:ספר|ספרי]'), 'לא רוצה לדעת 🙉'] },
  { id: 'cw_meeting', who: 'coworker', if: S => !!S.job, t: 'הישיבה של 9 הייתה יכולה להיות מייל 💀', r: ['כל ישיבה יכולה להיות מייל', '😂'] },
  { id: 'boss_late', who: 'boss', t: 'שאלה קטנה, יש לך דקה? (זו לא שאלה קטנה)', r: ['כן, מה צריך?', 'מחר בבוקר?'], if: S => !!S.job },
  // הודעות שנולדות מההיסטוריה
  { id: 'sib_memorial_dad', who: 'sib', if: S => S.people.dad && S.people.dad.alive === false, t: 'היום שנה לאבא 🕯️ אני [sib:הולך|הולכת] לבית העלמין בעשר. {תבוא|תבואי}?', r: ['אני שם ❤️', 'לא אוכל. תדליק[sib:|י] נר גם בשבילי'] },
  { id: 'sib_memorial_mom', who: 'sib', if: S => S.people.mom && S.people.mom.alive === false, t: 'מצאתי את המתכון של אמא לעוגת שמרים. בכיתי כמו ילד[sib:|ה] 🥲', r: ['שלח[sib:|י] לי. נאפה ביחד', '❤️'] },
  { id: 'mom_abroad', who: 'mom', if: S => !!S.abroad, t: S => `מתי {אתה בא|את באה}? ${S.abroad} רחוקה מדי בשבילי 🥲`, r: ['בפסח, מבטיח[|ה]'.replace('מבטיח[|ה]', '{מבטיח|מבטיחה}'), 'נעשה וידאו הערב ❤️'] },
  { id: 'friend_old_region', who: 'friend', if: S => !!S.movedFromName && S.people.friend && S.people.friend.loc === S.movedFrom && S.age - (S.movedAge || 0) <= 4, t: S => `מתי {באה|בא} לבקר ב${S.movedFromName}? החמישי שלנו לא אותו דבר בלעדיך`.replace('{באה|בא}', '{בא|באה}'), r: ['בשבוע הבא! תשמור[friend:|י] לי כיסא', 'גם לי חסר 🥲'] },
  { id: 'pt_anniv', who: 'partner', if: S => S.married && S.people.partner && S.people.partner.wedAge != null && S.age - S.people.partner.wedAge >= 1, t: S => `${S.age - S.people.partner.wedAge === 1 ? 'שנה' : (S.age - S.people.partner.wedAge) + ' שנים'} מאז החתונה. הזמנתי שולחן לשמונה ❤️`, r: ['הכי טוב שקרה לי ❤️', 'רגע... זה היום?! 😳'] },
  { id: 'oldcw_lunch', who: 'oldcoworker', if: S => !!S.people.oldcoworker, t: 'צהריים השבוע? אני מתגעגע[oldcoworker:|ת] לרכילות של המשרד הישן 😂', r: ['יאללה, חמישי?', 'עמוס, בחודש הבא'] },
  // ילדים
  { id: 'kid_money', who: 'kid', t: 'אפשר 50 שקל? זה דחוף (זה לא דחוף)', r: ['על מה? 🤨', 'מעביר[|ה] 🙄'.replace('מעביר[|ה]', '{מעביר|מעבירה}')], kidAge: [10, 25] },
  { id: 'kid_ride', who: 'kid',  t: 'אפשר לאסוף אותי ב-12 מהמסיבה? 🙏', r: ['אני שם', 'עד 12 וחצי, לא דקה יותר'], kidAge: [14, 19] },
  { id: 'kid_love', who: 'kid', t: 'סתם. אוהב[kid:|ת] אותך ❤️'.replace('אוהב[kid:|ת]', '[kid:אוהב|אוהבת]'), r: ['גם אני אותך ❤️', 'מה שברת? 😂'], kidAge: [8, 40] },
];
