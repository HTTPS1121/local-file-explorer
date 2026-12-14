import { chromium } from "playwright";
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "docs", "stitch-ref");
mkdirSync(outDir, { recursive: true });

const URL = "https://stitch.google.com/loop/";

const tokenScript = () => {
  const pick = (el) => {
    if (!el) return null;
    const s = getComputedStyle(el);
    return {
      color: s.color,
      backgroundColor: s.backgroundColor,
      backgroundImage: s.backgroundImage,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      letterSpacing: s.letterSpacing,
      lineHeight: s.lineHeight,
      borderRadius: s.borderRadius,
      border: s.border,
      boxShadow: s.boxShadow,
      backdropFilter: s.backdropFilter,
      padding: s.padding,
      gap: s.gap,
    };
  };

  const fonts = [...document.fonts].map((f) => ({
    family: f.family,
    weight: f.weight,
    style: f.style,
    status: f.status,
  }));

  const linkFonts = [...document.querySelectorAll('link[rel="stylesheet"], link[href*="font"]')].map(
    (l) => l.href
  );

  const body = pick(document.body);
  const h1 = pick(document.querySelector("h1"));
  const h2 = pick(document.querySelector("h2"));
  const p = pick(document.querySelector("p"));
  const button =
    pick(document.querySelector('button, a[class*="button"], [role="button"]')) ||
    pick(document.querySelector("a"));
  const links = [...document.querySelectorAll("a")].slice(0, 5).map((a) => ({
    text: a.textContent?.trim().slice(0, 40),
    ...pick(a),
  }));

  const allEls = document.querySelectorAll("*");
  const radii = new Set();
  const bgColors = new Set();
  const textColors = new Set();
  for (const el of allEls) {
    const s = getComputedStyle(el);
    if (s.borderRadius && s.borderRadius !== "0px") radii.add(s.borderRadius);
    if (s.backgroundColor && s.backgroundColor !== "rgba(0, 0, 0, 0)")
      bgColors.add(s.backgroundColor);
    if (s.color) textColors.add(s.color);
  }

  const root = getComputedStyle(document.documentElement);
  const cssVars = {};
  for (let i = 0; i < root.length; i++) {
    const name = root[i];
    if (name.startsWith("--")) cssVars[name] = root.getPropertyValue(name).trim();
  }

  const meta = document.querySelector('meta[name="theme-color"]')?.content;

  return {
    url: location.href,
    title: document.title,
    themeColor: meta,
    body,
    h1,
    h2,
    p,
    primaryButton: button,
    sampleLinks: links,
    fonts,
    stylesheetHrefs: linkFonts.slice(0, 20),
    uniqueBorderRadii: [...radii].slice(0, 30),
    uniqueBgColors: [...bgColors].slice(0, 40),
    uniqueTextColors: [...textColors].slice(0, 25),
    cssVariables: cssVars,
    htmlBg: pick(document.documentElement),
  };
};

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  await page.goto(URL, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(3000);

  await page.screenshot({ path: join(outDir, "ref-1440-top.png") });
  await page.screenshot({ path: join(outDir, "ref-1440-full.png"), fullPage: true });

  const narrow = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const narrowPage = await narrow.newPage();
  await narrowPage.goto(URL, { waitUntil: "networkidle", timeout: 120000 });
  await narrowPage.waitForTimeout(2000);
  await narrowPage.screenshot({ path: join(outDir, "ref-narrow-full.png"), fullPage: true });

  const tokens = await page.evaluate(tokenScript);
  writeFileSync(join(outDir, "tokens-raw.json"), JSON.stringify(tokens, null, 2));

  const hoverBtn = page.locator('button, a').first();
  let hoverStyles = null;
  try {
    await hoverBtn.hover({ timeout: 5000 });
    await page.waitForTimeout(300);
    hoverStyles = await page.evaluate(() => {
      const el = document.querySelector(":hover");
      if (!el) return null;
      const s = getComputedStyle(el);
      return {
        tag: el.tagName,
        class: el.className?.toString?.().slice(0, 80),
        color: s.color,
        backgroundColor: s.backgroundColor,
        boxShadow: s.boxShadow,
        transform: s.transform,
      };
    });
  } catch {
    /* optional */
  }
  tokens.hoverSample = hoverStyles;

  writeFileSync(join(outDir, "tokens-raw.json"), JSON.stringify(tokens, null, 2));

  await browser.close();
  console.log("Done:", outDir);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});