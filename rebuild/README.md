# מקור הענף rebuild

האתר המשומש הוא `index.html` בודד בשורש הריפו. המקור החי נמצא כאן:

| קובץ | תוכן |
|------|------|
| `template.html` | מעטפת HTML (מזהים קבועים לבדיקות Playwright) |
| `styles.css` | עיצוב ממשק חדש (פרמיום, RTL) |
| `src/app.js` | לוגיקת האפליקציה, ייצוא, תצוגות |

## בנייה

```bash
node scripts/build-index.mjs
```

אחרי שינוי ב-`rebuild/` יש להריץ את הפקודה ולעשות commit ל-`index.html` המעודכן.

## בדיקות

```bash
pip install playwright pillow numpy
python3 -m playwright install chromium
python3 tests/test_fallback.py
python3 tests/capture_rebuild_docs.py
```