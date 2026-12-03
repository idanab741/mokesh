# מסלול: פרומפטים לעיצוב (Liquid Glass)

## איך עובדים עם הקובץ

**הפרומפטים באנגלית.** מחוללי תמונות מבינים אנגלית הרבה יותר טוב.

**כל פרומפט מורכב משני חלקים:**
1. **בלוק הסגנון.** אותו בלוק בדיוק בכל האייקונים, וזה מה שמבטיח שכולם ייראו כמו סט אחד.
2. **השורה הייחודית** של אותו אייקון.

**הגדרות קבועות לכל תמונה:**
- **גודל:** 1024×1024, ריבוע מלא עד הקצוות (Full-bleed), בלי פינות מעוגלות, בלי צל חיצוני, בלי מסגרת. את הפינות של אייפון והצל אני מוסיף בקוד, כך שזה יתאים בדיוק.
- **בלי שום טקסט בתמונה.** מספרים, שמות ותאריכים יגיעו מהמשחק בזמן אמת.
- **כל אפליקציה דומה בעיצוב למקור, אבל היא מזויפת:** שם אחר וסמל אחר, באותה תחושה ובאותם צבעים. לא לוגו אמיתי.

**כשמשהו יוצא טוב:**
- שמור את הקובץ בשם שכתוב ליד הכותרת שלו, למשל `ic_chat.png`, ותעלה לי.
- אם רק חלק יצא טוב, תשלח רק אותו. אני משלב כל קובץ ברגע שהוא מגיע.

---

## 1. בלוק הסגנון (מדביקים בתחילת כל פרומפט של אייקון)

```
Premium iOS 26 "Liquid Glass" app icon, square full-bleed 1024x1024 artwork filling the entire canvas edge to edge, no rounded corners, no outer shadow, no border, no text, no letters, no numbers, no logos of real brands.
Background: rich smooth vertical gradient in the app's colors, subtle soft radial glow behind the symbol.
Symbol: one bold, simple, centered symbol made of thick translucent liquid glass, floating slightly above the background, occupying about 58% of the canvas, with soft inner refraction, bright specular highlight along the top-left edges, gentle caustic light inside, tiny soft contact shadow under it.
Lighting: soft studio light from top-left, consistent across the whole set. Ultra clean, high detail, Apple-quality product render, crisp edges, no noise.
```

### גרסאות נוספות (אופציונלי, לשלושת מצבי האייקונים)

**כהה:** מוסיפים בסוף הפרומפט את הבלוק הבא ושומרים עם הסיומת `_dark`.

```
Dark mode variant: deep near-black graphite background (#141416 to #1E1E22) instead of the color gradient; the glass symbol keeps the app's color as a glowing tinted glass.
```

**שקוף:** מוסיפים בסוף הפרומפט את הבלוק הבא ושומרים עם הסיומת `_clear`.

```
Clear variant: neutral frosted transparent glass background (light gray #D9D9DE to #BFC0C6), the symbol is colorless clear glass with white highlights, monochrome.
```

---

## 2. אייקונים: אפליקציות מזויפות שנראות אמיתיות

### `ic_chat.png` · **צ'אטים** (בהשראת וואטסאפ)
```
[STYLE BLOCK]
App colors: fresh green gradient (#6AF59A top to #18B847 bottom).
Symbol: a rounded speech bubble with a small tail at the bottom-left, with three glass dots inside it (not a phone handset).
```

### `ic_pix.png` · **פיקס** (בהשראת אינסטגרם)
```
[STYLE BLOCK]
App colors: warm diagonal gradient from golden yellow (bottom-left) through orange and hot pink to violet (top-right).
Symbol: a rounded-square instant camera outline with a large circular lens in the center and a small round flash dot at the top-right (outline style glass, not filled).
```

### `ic_spark.png` · **ניצוץ** (אפליקציית היכרויות, בהשראת טינדר)
```
[STYLE BLOCK]
App colors: coral to hot pink gradient (#FF8A7A top to #FF2D6A bottom).
Symbol: a plump glass heart with a small four-point sparkle star at its upper-right shoulder.
```

### `ic_meet.png` · **מפגשים** (בהשראת Meetup)
```
[STYLE BLOCK]
App colors: lavender to deep purple gradient (#D99BFF top to #9A45F0 bottom).
Symbol: two friendly rounded people silhouettes side by side, the front one slightly larger.
```

### `ic_fly.png` · **טיסות**
```
[STYLE BLOCK]
App colors: sky blue to deep blue gradient (#6CC6FF top to #0A62F5 bottom).
Symbol: a sleek airplane seen from above, angled diagonally upward to the top-right.
```

### `ic_luck.png` · **מזל** (בהשראת הלוטו)
```
[STYLE BLOCK]
App colors: sunny yellow to orange gradient (#FFD95C top to #FF8A00 bottom).
Symbol: a four-leaf clover with a short curved stem, each leaf heart-shaped.
```

### `ic_bank.png` · **בנק**
```
[STYLE BLOCK]
App colors: emerald to deep green gradient (#5BE38A top to #11914A bottom).
Symbol: a classic bank building with a triangular roof and four columns on a base.
```

### `ic_work.png` · **קריירה** (בהשראת לינקדאין)
```
[STYLE BLOCK]
App colors: periwinkle to indigo gradient (#8E8CFF top to #4441DE bottom).
Symbol: a briefcase with a handle and a small clasp in the middle.
```

### `ic_phone.png` · **טלפון**
```
[STYLE BLOCK]
App colors: fresh green gradient (#6AF59A top to #18B847 bottom).
Symbol: a classic phone handset tilted diagonally.
```

### `ic_settings.png` · **הגדרות**
```
[STYLE BLOCK]
App colors: light silver to graphite gradient (#C8C8CD top to #6B6B70 bottom).
Symbol: a gear with eight rounded teeth and a round hole in the center.
```

### `ic_calendar.png` · **יומן**
```
[STYLE BLOCK]
App colors: clean white to very light gray background (#FFFFFF to #EDEDF0).
Symbol: a glass calendar page with a red glass top band and two rings on top, a soft grid of small rounded squares on the page, no numbers.
```

### `ic_photos.png` · **גלריה**
```
[STYLE BLOCK]
App colors: clean white to very light gray background (#FFFFFF to #EDEDF0).
Symbol: a flower made of eight overlapping translucent petals in rainbow colors (orange, yellow, green, cyan, blue, purple, pink, red) arranged in a circle.
```

### `ic_contacts.png` · **אנשי קשר**
```
[STYLE BLOCK]
App colors: soft gray gradient (#D2D2D7 top to #8E8E93 bottom).
Symbol: a single person bust silhouette (round head and shoulders).
```

### `ic_me.png` · **אני** (עמוד הדמות, עם הטבעות)
```
[STYLE BLOCK]
App colors: black to graphite gradient (#2A2A2E top to #0C0C0E bottom).
Symbol: three concentric glass rings, the outer ring glowing pink-red, the middle ring blue, the inner ring green, each ring an open arc about 75% complete with rounded ends.
```

### `ic_health.png` · **בריאות**
```
[STYLE BLOCK]
App colors: turquoise to teal gradient (#63E6DD top to #0A9E99 bottom).
Symbol: a heart with a heartbeat pulse line crossing through it.
```

### `ic_news.png` · **חדשות**
```
[STYLE BLOCK]
App colors: bright red to deep red gradient (#FF6B6B top to #C0141B bottom).
Symbol: a folded newspaper with a large picture block and lines of text represented as simple bars (no letters).
```

### `ic_weather.png` · **מזג אוויר**
```
[STYLE BLOCK]
App colors: daytime sky gradient (#5AB8FF top to #1E7BEA bottom).
Symbol: a glowing golden glass sun partly behind a soft white glass cloud.
```

### `ic_maps.png` · **ניווט** (בהשראת וייז)
```
[STYLE BLOCK]
App colors: light cyan to sky blue gradient (#9BE7FF top to #33B5F0 bottom).
Symbol: a cute rounded map pin with a small curved road line below it (no face, not a real logo).
```

### `ic_camera.png` · **מצלמה**
```
[STYLE BLOCK]
App colors: light gray to mid gray gradient (#E5E5EA top to #A1A1A6 bottom).
Symbol: a classic camera body with a big round lens.
```

---

## 3. ווידג'טים

**איך זה עובד:** בווידג'טים כל המספרים והטקסטים חיים, והם מגיעים מהמשחק. מהמחולל צריך רק את האמנות שבתוכם: אייקוני מזג אוויר, רקעים ומסגרות.

### 3א. מזג אוויר: 8 מצבים (`wx_*.png`)

**הגדרות:** 1024×1024, אובייקט אחד במרכז, על רקע לבן נקי (#FFFFFF). את הרקע אני מוריד בקוד.

**בלוק הסגנון של מזג האוויר:**
```
3D liquid glass weather icon, single centered object on a pure flat white background, no text, soft studio light from top-left, translucent glass with inner refraction and bright specular highlights, tiny soft contact shadow, Apple iOS 26 quality, ultra clean.
```

**ממשיכים את הבלוק עם אחת מהשורות הבאות:**
| קובץ | השורה |
|---|---|
| `wx_sun.png` | `A glowing golden sun with short rounded rays.` |
| `wx_partly.png` | `A golden sun partly hidden behind a fluffy white glass cloud.` |
| `wx_cloud.png` | `Two overlapping fluffy white-gray glass clouds.` |
| `wx_rain.png` | `A gray-blue glass cloud with four blue glass raindrops falling.` |
| `wx_storm.png` | `A dark slate glass cloud with a bright yellow glass lightning bolt.` |
| `wx_night.png` | `A pale silver crescent moon with two tiny glowing stars.` |
| `wx_hot.png` | `An intense orange-red sun with heat haze waves below it (Israeli sharav heatwave).` |
| `wx_snow.png` | `A white glass cloud with three delicate glass snowflakes (Mount Hermon).` |

**רקעים לווידג'ט מזג האוויר:** אנכי 1024×1024, בלי אובייקטים.
```
Smooth soft abstract sky gradient background for an iOS weather widget, no objects, no text, subtle grain. [VARIANT]
```

**ממשיכים עם אחת מהשורות הבאות:**
- `wxbg_day.png`: `Bright clear daytime blue (#4FA8FF to #2368E8).`
- `wxbg_night.png`: `Deep night navy to indigo (#1B2350 to #0B0F24) with a few faint stars.`
- `wxbg_rain.png`: `Moody blue-gray (#6E7F96 to #3E4A5C).`
- `wxbg_sunset.png`: `Warm sunset peach to magenta (#FFB37A to #D9487A).`

### 3ב. בנק (`bank_card.png`)

**הגדרות:** 1600×1000.
```
Abstract premium background for a bank balance widget, deep emerald and teal liquid glass waves flowing diagonally, soft light reflections, subtle depth, elegant and calm, plenty of empty space on the right for numbers, no text, no logos, no card numbers, Apple-quality render.
```

**אייקוני תנועות קטנים:** 512×512 כל אחד, על רקע לבן. מתחילים עם בלוק הסגנון של מזג האוויר, ומחליפים בו את `weather icon` ב-`category icon`.

**ממשיכים עם אחת מהשורות הבאות:**
| קובץ | השורה |
|---|---|
| `cat_salary.png` | `a glass briefcase with a small green glow.` |
| `cat_rent.png` | `a small glass house.` |
| `cat_flight.png` | `a glass airplane.` |
| `cat_food.png` | `a glass coffee cup with steam.` |
| `cat_gift.png` | `a glass gift box with a ribbon.` |
| `cat_ring.png` | `a glass engagement ring with a sparkling diamond.` |
| `cat_car.png` | `a small glass car.` |
| `cat_shop.png` | `a glass shopping bag.` |

### 3ג. הדמות: עמוד הבסיס עם הטבעות (`me_frame.png`)

**איך זה עובד:** הטבעות עצמן מצוירות בקוד, כדי שההתקדמות תזוז באמת. מהמחולל צריך רק מסגרת לתמונת הדמות ורקע לווידג'ט.

**הגדרות:** 1024×1024.
```
Circular premium avatar frame made of liquid glass, a thin luminous glass ring with soft pink, blue and green light reflections, empty transparent-looking center (pure white center area), on pure white background, no text, Apple iOS 26 style.
```

**רקע לווידג'ט** (`me_bg.png`):
```
Dark graphite liquid glass background with very subtle colored light leaks (pink top-left, blue center, green bottom-right), smooth, elegant, no objects, no text.
```

### 3ד. רגעים אחרונים: תמונות מאירועים (`moments_frame.png`)

**איך זה עובד:** את התמונות עצמן נעצב בהמשך, כמו שאמרת. כרגע צריך רק מסגרת בסגנון אחיד, ותמונת אירוע אחת לדוגמה כדי לקבע את הסגנון.

**מסגרת** (`moments_frame.png`). **הגדרות:** 1024×1024.
```
A stack of three slightly rotated rounded photo cards made of glass, seen from the front, the photo areas are empty pure white, soft shadows, liquid glass edges with highlights, on pure white background, no text.
```

**סגנון לתמונות אירועים** (לשימוש בהמשך):
```
Warm cinematic illustrated scene in a soft painterly style, golden-hour Mediterranean light, Israeli setting, expressive but natural characters, rich warm palette, gentle film grain, 4:3, no text. Scene: [SCENE]
```

---

## 4. טפטים (`wall_*.png`)

**הגדרות:** אנכי 1290×2796 (או היחס הכי קרוב), בלי טקסט.

**בלוק הסגנון של הטפטים:**
```
iOS 26 style phone wallpaper, large soft flowing translucent liquid glass ribbons and folded light, smooth gradients, subtle grain, calm, elegant, lots of soft empty space for icons, abstract, no text, no objects. Palette: [PALETTE]
```

**ממשיכים עם אחת מהשורות הבאות:**
- `wall_sunset.png`: `coral, peach, amber and magenta melting into deep violet at the bottom.`
- `wall_sea.png`: `turquoise, aqua and deep Mediterranean blue.`
- `wall_night.png`: `midnight navy, indigo and a hint of electric purple.`
- `wall_desert.png`: `sand, terracotta, dusty rose and soft lilac (Negev dawn).`
- `wall_green.png`: `fresh mint, olive and deep forest green (Galilee spring).`

---

## 5. רשימת בדיקה לפני ששולחים לי

- **בלי טקסט ובלי אותיות.** אם יצא טקסט בתמונה, מייצרים מחדש.
- **הסמל באמצע** וגודלו בערך חצי עד שני שלישים מהריבוע.
- **אותה תאורה בכל הסט:** אור משמאל-למעלה.
- **רקע מלא עד הקצוות** באייקונים. רקע לבן נקי באייקוני מזג האוויר והתנועות.
- **שמות קבצים** בדיוק כמו בקובץ הזה.
