"""BiDi: שמות קבצים ויישור עמודות בממשק (לא בייצוא)."""
import asyncio
import functools
import http.server
import threading

from playwright.async_api import async_playwright

BASE = "/workspace"
DEMO = BASE + "/compare-data/Demo"

BBOX_NEEDLE = """
(el, needle) => {
  const text = el.textContent;
  const i = text.toLowerCase().indexOf(String(needle).toLowerCase());
  if (i < 0) return null;
  const range = document.createRange();
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let node;
  while ((node = tw.nextNode())) {
    const len = node.length;
    if (pos + len > i) {
      range.setStart(node, i - pos);
      range.setEnd(node, i - pos + needle.length);
      const r = range.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width };
    }
    pos += len;
  }
  return null;
}
"""


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


try:
    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 18765), functools.partial(H, directory=BASE)
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError:
    pass

results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))


async def bbox(locator, needle):
    return await locator.evaluate(BBOX_NEEDLE, needle)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 1400, "height": 900})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", DEMO)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(600)

        mp3_row = page.locator("tbody tr").filter(has_text="פתיחה")
        nm = mp3_row.locator(".name-cell .nm").first
        full = (await nm.text_content()).strip()
        check(
            "bidi: mp3 filename text preserved",
            full == "01 - פתיחה (גרסה חדשה).mp3",
            full,
        )
        r01 = await bbox(nm, "01")
        rmp3 = await bbox(nm, "mp3")
        check("bidi: mp3 visual — 01 right of mp3", r01 and rmp3 and r01["left"] > rmp3["left"], f"01={r01}, mp3={rmp3}")

        pdf_row = page.locator("tbody tr").filter(has_text="סיכום")
        pdf_nm = pdf_row.locator(".name-cell .nm").first
        pdf_text = (await pdf_nm.text_content()).strip()
        check(
            "bidi: Hebrew pdf filename preserved",
            pdf_text == "סיכום - פרק א (חלק 2).pdf",
            pdf_text,
        )
        rsum = await bbox(pdf_nm, "סיכום")
        rpdf = await bbox(pdf_nm, "pdf")
        check(
            "bidi: pdf visual — Hebrew start right of extension",
            rsum and rpdf and rsum["left"] > rpdf["left"],
            f"סיכום={rsum}, pdf={rpdf}",
        )

        ex_row = page.locator("tbody tr").filter(has_text="Example")
        ex_nm = ex_row.locator(".name-cell .nm").first
        check(
            "bidi: Example.txt text",
            (await ex_nm.text_content()).strip() == "Example.txt",
            await ex_nm.text_content(),
        )
        rex = await bbox(ex_nm, "Example")
        rtx = await bbox(ex_nm, "txt")
        check(
            "bidi: Latin-first Example.txt reads LTR",
            rex and rtx and rex["left"] < rtx["left"],
            f"Example={rex}, txt={rtx}",
        )

        align = await page.evaluate(
            """() => {
              const thS = document.querySelector('.list th.col-size');
              const tdS = document.querySelector('tbody td.col-size');
              const thD = document.querySelector('.list th.col-date');
              const tdD = document.querySelector('tbody td.col-date');
              if (!thS || !tdS || !thD || !tdD) return null;
              const cs = (el) => getComputedStyle(el).textAlign;
              return { thSize: cs(thS), tdSize: cs(tdS), thDate: cs(thD), tdDate: cs(tdD) };
            }"""
        )
        check(
            "bidi: size/date column text-align matches header",
            align
            and align["thSize"] == align["tdSize"]
            and align["thDate"] == align["tdDate"],
            str(align),
        )

        dir_attr = await nm.evaluate("(el) => el.closest('bdi')?.getAttribute('dir') || el.dir")
        check("bidi: name bdi uses dir=auto", dir_attr == "auto", dir_attr)

        def ls_ok(ls):
            try:
                return abs(float(ls.replace("px", ""))) < 0.01
            except (ValueError, AttributeError):
                return ls in ("normal", "0px")

        for sel, label in [
            (".chrome-wordmark", "chrome wordmark"),
            (".list th", "list th"),
            (".folder-title", "folder title"),
        ]:
            ls = await page.evaluate(
                """(s) => {
                  const el = document.querySelector(s);
                  return el ? getComputedStyle(el).letterSpacing : null;
                }""",
                sel,
            )
            check(f"bidi: {label} letter-spacing normal", ls_ok(ls), ls)

        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")
        for sel, label in [
            (".export-preview-label", "export preview label"),
            ("#expContentTypesSection h3", "export section h3 תוכן"),
            (".exp-advanced-body .subhead", "export subhead"),
        ]:
            ls = await page.evaluate(
                """(s) => {
                  const el = document.querySelector(s);
                  return el ? getComputedStyle(el).letterSpacing : null;
                }""",
                sel,
            )
            check(f"bidi: {label} letter-spacing normal", ls_ok(ls), ls)

        await b.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} checks passed")
    if passed != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())