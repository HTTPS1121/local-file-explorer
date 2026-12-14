# סייר קבצים מקומי

אתר בקובץ HTML אחד שרץ בדפדפן וניגש לקבצים ולתיקיות במחשב, בלי שרת. ממשיך של [Remote-file-documentation](https://github.com/HTTPS1121/Remote-file-documentation).

## שימוש

פותחים את `index.html` בכרום או אדג' (דאבל קליק), בוחרים תיקייה, ומסיירים. הקבצים לא עוזבים את המחשב.

ייצוא ברירת המחדל הוא טבלת תיעוד כמו בפרויקט הישן: HTML עצמאי, או PNG / JPG, או העתקת קוד HTML ללוח. בדיאלוג הייצוא יש תצוגה מקדימה חיה.

עיצוב הממשק מבוסס על מיומנות [gemini-frontend-design](https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design) מ DemoLab: פורמט כלי עבודה ישיר, היררכיית טיפוגרפיה מצומצמת, צבע מכוון, בקרים מחולקים (segmented), בלי עומס דקורטיבי.

### קיצורים

| קיצור | פעולה |
|--------|--------|
| Ctrl+E | פתיחת ייצוא |
| Ctrl+Enter | ביצוע ייצוא בדיאלוג |
| Ctrl+F | חיפוש |
| V | מעבר רשימה/גלריה |
| D | מצב כהה/בהיר |
| Backspace | תיקייה למעלה |

בחירה מרובה: Ctrl+לחיצה, Shift+לחיצה לטווח.

## מבנה (ענף rebuild)

- `index.html` — ארטיפקט יחיד לפריסה (נבנה מ-`rebuild/`)
- `rebuild/` — מקור העיצוב החדש (`template.html`, `styles.css`, `src/app.js`)
- `scripts/build-index.mjs` — `node scripts/build-index.mjs`
- `docs/rebuild/` — צילומי מסך לגרסה החדשה (1280 ורוחב צר)

## מבנה (כללי)

- `index.html` האתר
- `docs/compare/` השוואת ייצוא ישן/חדש
- `docs/ui-*.png` צילומי מסך (ברוכים הבאים, רשימה, גלריה, ייצוא, מצב כהה, רוחב צר)
- `docs/IDEAS.md` רעיונות לעתיד
- `tests/` בדיקות Playwright
- `research/old-render/` רינדור רכיב הייצוא הישן להשוואה

## בדיקות

```bash
pip install playwright pillow
python -m playwright install chromium
python3 tests/test_fallback.py
python3 tests/test_fsaccess.py
python3 tests/regen_compare_docs.py
python3 tests/test_export_pixel.py
```

ערך `google-chrome` בבדיקות מניח כרום בנתיב Debian. אפשר להחליף ל `chromium` לפי הצורך.