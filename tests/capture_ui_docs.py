"""צילומי מסך לממשק אחרי עיצוב מחדש."""
import asyncio
import functools
import http.server
import threading

from playwright.async_api import async_playwright

BASE = "/workspace"
D = BASE + "/compare-data/Demo"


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


async def shot(page, path):
    await page.screenshot(path=BASE + path, animations="disabled")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for vw, vh, suffix in [(1920, 1080, ""), (1280, 800, "-1280"), (900, 800, "-narrow")]:
            ctx = await b.new_context(viewport={"width": vw, "height": vh})
            page = await ctx.new_page()
            await page.goto("http://127.0.0.1:18765/index.html")
            await shot(page, f"/docs/ui-welcome{suffix}.png")
            await page.set_input_files("#dirInput", D)
            await page.wait_for_selector("#app:not([hidden])")
            await page.wait_for_timeout(900)
            if suffix == "-1280":
                await page.click("#typeFilterBtn")
                await page.wait_for_timeout(200)
                await shot(page, "/docs/ui-filter-open.png")
            await shot(page, f"/docs/ui-main-list{suffix}.png")
            await page.click("#btnView")
            await page.wait_for_timeout(700)
            await shot(page, f"/docs/ui-gallery{suffix}.png")
            await page.click("#btnExport")
            await page.wait_for_selector("#exportOverlay:not([hidden])")
            await page.wait_for_timeout(1200)
            await page.locator(".export-shell").screenshot(
                path=BASE + f"/docs/ui-export-dialog{suffix}.png"
            )
            await ctx.close()
        # dark mode on 1280
        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.click("#btnTheme")
        await shot(page, "/docs/ui-welcome-dark.png")
        await page.set_input_files("#dirInput", D)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(800)
        await shot(page, "/docs/ui-main-dark.png")
        await b.close()
    print("docs/ui screenshots saved")


if __name__ == "__main__":
    asyncio.run(main())