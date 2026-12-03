// אנשי מקצוע קבועים במשחק: דמויות עם שם, תפקיד ותמונה מ-img/pros. כולן בדיוניות.
// הבוס בעבודה נבחר לפי התחום, כך שבבית חולים הבוס נראה כמו רופא, ובצבא כמו קצין.

export const CAST = {
  banker:     { name: 'רותם', title: 'הבנקאית שלך', g: 'f', img: 'pros/banker' },
  recruiter:  { name: 'מאיה', title: 'מגייסת בג׳ובין', g: 'f', img: 'pros/recruiter' },
  agent:      { name: 'אלון', title: 'מתווך דירות', g: 'm', img: 'pros/agent' },
  doctor_f:   { name: 'ד״ר מיכל לוי', title: 'רופאת המשפחה', g: 'f', img: 'pros/doctor_f' },
  detective:  { name: 'רפ״ק שגיא', title: 'חוקר משטרה', g: 'm', img: 'pros/law_detective' },
  advisor:    { name: 'אריה גולן', title: 'יועץ פיננסי', g: 'm', img: 'pros/advisor' },
  lawyer:     { name: 'עו״ד דנה שמיר', title: 'עורכת דין', g: 'f', img: 'pros/lawyer' },
};

// מי מתקשר: שם המתקשר באירוע -> דמות
export const CALLERS = { 'רופאת המשפחה': 'doctor_f', 'צייד ראשים': 'recruiter', 'משטרת ישראל': 'detective' };
export const callerPro = name => CAST[CALLERS[name]] || null;

// בוסים לפי תחום: [תמונה, מגדר, שם קבוע או null לשם אקראי]
const B = (img, g, name = null) => ({ img: 'pros/' + img, g, name });
const OFFICE = [B('boss', 'm', 'גיל'), B('biz_ceo_f', 'f')];
const BOSS = {
  medicine: [B('med_surgeon', 'm'), B('doctor_m', 'm')], health: [B('med_surgeon', 'm'), B('med_physio_f', 'f')],
  psych_social: [B('med_psychiatrist', 'm'), B('edu_counselor_f', 'f')],
  education: [B('edu_principal_f', 'f'), B('edu_teacher', 'm')], academia: [B('edu_professor', 'm'), B('edu_phd_f', 'f')],
  security: [B('army_officer_m', 'm'), B('army_officer_f', 'f'), B('law_detective', 'm')],
  finance: [B('biz_vc', 'm'), B('biz_angel_f', 'f')], accounting: [B('law_accountant', 'm'), B('biz_ceo_f', 'f')],
  hospitality: [B('biz_chef', 'm')], media: [B('news_anchor_f', 'f'), B('reporter', 'm')], arts: [B('director_f', 'f'), B('actor', 'm')],
  government: [B('mayor_m', 'm'), B('mayor_f', 'f'), B('council_f', 'f')], politics: [B('pol_minister_f', 'f'), B('pol_opposition', 'm')],
  transport: [B('svc_pilot', 'm'), B('svc_flight_f', 'f')], sport: [B('coach_soccer', 'm'), B('coach_swim', 'f'), B('coach_bball', 'm')],
  construction: [B('biz_developer', 'm')], beauty: [B('svc_hairdresser_f', 'f'), B('svc_barber', 'm')], trades: [B('svc_electrician', 'm'), B('svc_plumber', 'm')],
  retail: [B('biz_boutique_f', 'f'), B('biz_tycoon', 'm')], design: [B('biz_designer_f', 'f'), B('boss', 'm', 'גיל')],
};
// בוס לעבודה: לא אותה תמונה כמו הבוס הקודם, אם יש ברירה
export function bossFor(j, prevImg, g = null) {
  let list = j.sector === 'army' ? BOSS.security.slice(0, 2) : j.spec === 'כבאות והצלה' ? [B('em_firefighter', 'm')] : (BOSS[j.d] || OFFICE);
  if (g) list = list.filter(b => b.g === g);
  if (!list.length) return null;
  const fresh = list.filter(b => b.img !== prevImg && b.img !== 'pros/' + prevImg);
  if (fresh.length) list = fresh;
  return list[Math.floor(Math.random() * list.length)];
}
