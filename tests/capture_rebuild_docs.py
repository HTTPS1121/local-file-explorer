"""צילומי מסך לענף rebuild — docs/rebuild/."""
import asyncio
import functools
import http.server
import threading

from playwright.async_api import async_playwright

BASE = "/workspace"
D = BASE + "/compare-data/Demo"
OUT = BASE + "/docs/rebuild"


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


async def shot(page, name):
    await page.screenshot(path=f"{OUT}/{name}", animations="disabled")


async def main():
    import os

    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for vw, suffix in [(1280, "1280"), (480, "narrow")]:
            ctx = await b.new_context(viewport={"width": vw, "height": 800})
            page = await ctx.new_page()
            await page.goto("http://127.0.0.1:18765/index.html")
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
            await shot(page, f"list-{suffix}.png")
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

        # dark mode — main list + gallery (folder loaded)
        ctx = await b.new_context(viewport={"width": 1280, "height": 800})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", D)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(900)
        await page.click("#btnTheme")
        await page.wait_for_timeout(200)
        await shot(page, "main-list-1280-dark.png")
        await page.click("#btnView")
        await page.wait_for_timeout(700)
        await shot(page, "gallery-1280-dark.png")
        await ctx.close()

        # exported PNG from documentation table
        ctx = await b.new_context(
            viewport={"width": 1280, "height": 800}, accept_downloads=True
        )
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", D)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(900)
        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")
        await page.locator('#expOutGroup .seg[data-out="png"]').click()
        async with page.expect_download() as dl:
            await page.click("#expGo")
        path = await (await dl.value).path()
        import shutil

        shutil.copy(path, f"{OUT}/exported-table-1280.png")
        await b.close()
    print("saved docs/rebuild/*.png")


if __name__ == "__main__":
    asyncio.run(main())