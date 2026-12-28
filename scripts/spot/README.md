# FLOW — מנוע התוכן (מוקש)

מנוע שמייצר כתבות FLOW בעברית מתוך דיווחים זרים, ומפרסם אותן **ישירות למסד הנתונים** (Supabase).
אתר Spot (`mokesh-vercel/spot/`) מושך את התוכן חי מ-`/api/spot-data` — כתבה חדשה מופיעה תוך
כ-דקה, **בלי build ובלי deploy**. כך המערכת עומדת בקצב של מאות כתבות ביום.

## הכלל המשפטי (לא משתנה)
כל כתבה היא **ניסוח מקורי בעברית של עובדות** מתוך דיווח זר, עם **קרדיט + קישור למקור**.
אסור לתרגם, להעתיק או לשכתב את הטקסט של המקור. המנוע אוכף את זה בקוד (`lib/validate.mjs`):
עובדות בלבד, אורך מוגבל, בלי תגיות HTML, בלי קישורים/שמות מקור בתוך הטקסט, ומדלג על פריט דליל.

## זרימה
```
run.mjs    feed → dedupe (מול ה-DB) → Claude כותב פריט → validate → טיוטה ב-drafts/
            (בודקים את הטיוטות, מוחקים מה שלא רוצים)
publish.mjs טיוטות → INSERT ל-Supabase → חי תוך ~דקה
```

## הרצה
```bash
# ייצור טיוטות (צריך ANTHROPIC_API_KEY):
node scripts/spot/run.mjs
SPOT_DRY=1 node scripts/spot/run.mjs      # הרצה יבשה בלי API (טקסט דמה)
node scripts/spot/run.mjs --topic ai      # נושא אחד
node scripts/spot/run.mjs --max 2         # לכל היותר N פריטים למקור

# פרסום ל-DB (צריך SPOT_SUPABASE_SERVICE_KEY):
node scripts/spot/publish.mjs             # מפרסם את כל הטיוטות ומנקה
node scripts/spot/publish.mjs --dry       # מראה מה יפורסם, לא כותב
node scripts/spot/publish.mjs --keep      # מפרסם אבל שומר את הטיוטות
```

## משתני סביבה
| משתנה | לְמה | איפה |
|---|---|---|
| `ANTHROPIC_API_KEY` | כתיבת הכתבות (Claude) | סביבת ההרצה / CI |
| `SPOT_SUPABASE_SERVICE_KEY` | כתיבה ל-DB (service_role) — **סוד, לא לדפדפן** | סביבת ההרצה / CI |
| `SPOT_MODEL` | מודל (ברירת מחדל `claude-haiku-5-5` לנפח גבוה; איכות גבוהה יותר: `claude-sonnet-5-6` / `claude-opus-5-6`) | רשות |
| `UNSPLASH_ACCESS_KEY` | תמונות אוטומטיות בעמוד | Vercel (על אתר מוקש). בלי מפתח — משבצת ריקה. |

> הקריאה באתר (`/api/spot-data`, `/api/spot-image`) משתמשת במפתח **ציבורי** בלבד + RLS,
> ולכן אינה צריכה סודות. רק המנוע (הכתיבה) צריך את ה-service key.

## מסד הנתונים
טבלה `public.spot_articles` בפרויקט Supabase של מוקש. RLS: קריאה ציבורית רק לשורות
`status='published'`. כתיבה דרך ה-service key (עוקף RLS). עמודות:
`id, topic, source, url (unique), date, q, title, sub, body(jsonb), why, lang, status, created_at`.

## אוטומציה (מאות כתבות ביום)
להריץ את `run.mjs` + `publish.mjs` על תזמון (GitHub Action עם `schedule`, או מתזמן אחר),
עם שני הסודות למעלה. אפשר להריץ כמה נושאים במקביל. כל הרצה מפרסמת מנה ב-INSERT אחד,
וההופעה באתר מיידית (חלון מטמון של ~דקה) — בלי deploy.
