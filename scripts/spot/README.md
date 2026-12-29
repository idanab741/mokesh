# FLOW: מערכת התוכן

התוכן נכתב על ידי צוות סוכנים של Claude Code, בלי API ובלי עלות נוספת. GitHub עושה רק עבודה טכנית וחינמית.

```
wire.mjs      GitHub, לפי שעון: קורא את כל הפידים ואת הדיווח המלא מאחורי כל ידיעה → טבלת spot_wire (פרטית, נמחקת אחרי 3 ימים)
newsroom/     ספר העבודה של הצוות: מי עושה מה, איך בוחרים, כותבים ומתחזקים. להתחיל מ-newsroom/README.md
desk.mjs      הכלי של הצוות: check, send, read, wire, photos
receive.mjs   GitHub: בודק כל כתבה ושומר אותה. באתר תוך כדקה
publish.mjs   GitHub: מחפש תמונה לכתבה שהגיעה בלי
```

## הכלל המשפטי (לא משתנה)
כל כתבה היא ניסוח מקורי בעברית של עובדות, עם קרדיט וקישור למקור. לא מתרגמים, לא מעתיקים ולא משכתבים
את הטקסט של המקור. תמונות רק ברישיון שמתיר שימוש, עם קרדיט. `lib/validate.mjs`, `lib/photos.mjs` ו-`receive.mjs` אוכפים את זה.

## סודות
`SPOT_SUPABASE_SERVICE_KEY` ב-GitHub Actions בלבד. `UNSPLASH_ACCESS_KEY` ב-Vercel. אין צורך ב-`ANTHROPIC_API_KEY`.
