"""תצוגות רשימה/גלריה, סינון מרובה, ייצוא מרובה סוגים."""
import asyncio
import functools
import http.server
import re
import threading

from playwright.async_api import async_playwright

BASE = "/workspace"
DEMO = BASE + "/compare-data/Demo"
TESTDIR = BASE + "/test-data/תיקיית בדיקה"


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


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 1400, "height": 900})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", TESTDIR)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(700)

        rows = await page.locator("#content tbody tr").count()
        check("views: list shows rows", rows == 15, str(rows))
        hebrew = await page.locator("#content .nm", has_text="מסמך").count()
        check("views: list Hebrew names", hebrew >= 1, str(hebrew))

        await page.click("#btnView")
        await page.wait_for_selector(".gallery")
        cards = await page.locator(".gallery .card").count()
        check("views: gallery card count", cards == 15, str(cards))
        await page.locator(".gallery .card").first.scroll_into_view_if_needed()
        await page.wait_for_timeout(1200)
        thumbs = await page.evaluate(
            "[...document.querySelectorAll('.gallery img')].filter(i=>i.src.startsWith('blob:')).length"
        )
        check("views: gallery image thumbs", thumbs >= 4, str(thumbs))
        await page.click("#btnView")
        await page.wait_for_selector(".list")

        await page.click("#typeFilterBtn")
        await page.locator("#typeFilterAll").uncheck()
        await page.check('#typeFilterPanel input[value="video"]')
        await page.wait_for_timeout(150)
        n = await page.locator("#content tbody tr").count()
        check("filter: video only", n == 1, str(n))
        await page.check("#typeFilterAll")
        await page.wait_for_timeout(150)

        await page.set_input_files("#dirInput", DEMO)
        await page.wait_for_timeout(600)
        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")
        shell = await page.locator(".export-shell").bounding_box()
        vp = page.viewport_size
        check(
            "export: centered modal",
            shell and abs((shell["x"] + shell["width"] / 2) - vp["width"] / 2) < 80,
            str(shell),
        )

        await page.evaluate(
            """() => {
              ['audio','video','other'].forEach(v => {
                const id = {audio:'Audio',video:'Video',other:'Other'}[v];
                const cb = document.getElementById('expCt' + id);
                cb.checked = v === 'audio' || v === 'video';
              });
              document.querySelectorAll('.exp-content-chip').forEach(btn => {
                const id = {audio:'Audio',video:'Video',other:'Other'}[btn.dataset.bucket];
                const cb = document.getElementById('expCt' + id);
                btn.classList.toggle('active', cb.checked);
              });
            }"""
        )
        await page.wait_for_timeout(500)
        frame = page.frame_locator("#expPreview")
        tags = await frame.locator(".filter-indicator").count()
        check("export multi: header tags", tags >= 2, str(tags))
        row_tags = await frame.locator("tbody .filter-indicator").count()
        check("export multi: row tags", row_tags >= 3, str(row_tags))

        preview_frame = await page.query_selector("#expPreview")
        pfr = await preview_frame.content_frame()
        cols_ok = await pfr.evaluate(
            """() => {
              const w = document.documentElement.clientWidth;
              return [...document.querySelectorAll('.header-cell')].every((c) => {
                const r = c.getBoundingClientRect();
                return r.left >= 0 && r.right <= w + 1;
              });
            }"""
        )
        check("export preview: all header columns visible in iframe", cols_ok, str(cols_ok))

        await b.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} checks passed")
    if passed != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())