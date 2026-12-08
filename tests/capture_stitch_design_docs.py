"""Screenshots for stitch-design branch — docs/stitch-design/."""
import asyncio
import functools
import http.server
import os
import threading

from playwright.async_api import async_playwright

BASE = "/agent/repos/local-file-explorer"
D = BASE + "/compare-data/Demo"
OUT = BASE + "/docs/stitch-design"


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


try:
    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 18766), functools.partial(H, directory=BASE)
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError:
    pass


async def shot(page, name):
    await page.screenshot(path=f"{OUT}/{name}", animations="disabled")


async def main():
    os.makedirs(OUT, exist_ok=True)
    chrome = "/usr/bin/google-chrome"
    if not os.path.isfile(chrome):
        chrome = None
    async with async_playwright() as p:
        launch_kw = {"executable_path": chrome} if chrome else {}
        b = await p.chromium.launch(**launch_kw)
        for vw, suffix in [(1280, "1280"), (480, "narrow")]:
            ctx = await b.new_context(viewport={"width": vw, "height": 800})
            page = await ctx.new_page()
            await page.goto("http://127.0.0.1:18766/index.html")
            await shot(page, f"welcome-{suffix}.png")
            await page.set_input_files("#dirInput", D)
            await page.wait_for_selector("#app:not([hidden])")
            await page.wait_for_timeout(900)
            await shot(page, f"main-list-{suffix}.png")
            await page.click("#typeFilterBtn")
            await page.wait_for_timeout(200)
            await shot(page, f"filter-open-{suffix}.png")
            await page.locator("#typeFilterPanel").evaluate("el => el.hidden = true")
            await page.click("#btnView")
            await page.wait_for_timeout(800)
            await shot(page, f"gallery-{suffix}.png")
            await page.click("#btnView")
            await page.wait_for_timeout(400)
            await page.click("#btnExport")
            await page.wait_for_selector("#exportOverlay:not([hidden])")
            await page.wait_for_timeout(1200)
            await page.locator(".export-shell").screenshot(
                path=f"{OUT}/export-modal-{suffix}.png", animations="disabled"
            )
            if suffix == "1280":
                await page.locator("#expAdvanced").evaluate("el => el.open = true")
                await page.wait_for_timeout(200)
                await page.locator(".export-shell").screenshot(
                    path=f"{OUT}/export-modal-advanced-1280.png", animations="disabled"
                )
            await ctx.close()

        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18766/index.html")
        await page.set_input_files("#dirInput", D)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(900)
        await page.click("#btnTheme")
        await page.wait_for_timeout(200)
        await shot(page, "welcome-1280-dark.png")
        await shot(page, "main-list-1280-dark.png")
        await page.click("#btnView")
        await page.wait_for_timeout(500)
        await shot(page, "gallery-1280-dark.png")
        await ctx.close()
        await b.close()


if __name__ == "__main__":
    asyncio.run(main())