import asyncio, os, functools, http.server, threading
from playwright.async_api import async_playwright
BASE='/workspace'; D=BASE+'/compare-data/Demo'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
try:
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 18765), functools.partial(H, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError:
    pass
async def export(page, scope='all'):
    await page.click('#btnExport'); await page.wait_for_selector('#exportOverlay:not([hidden])')
    await page.evaluate(
        """(scope) => {
          document.querySelectorAll('input[name="expScope"]').forEach((r) => { r.checked = r.value === scope; });
          if (scope === 'audio' || scope === 'video') {
            document.querySelectorAll('.exp-content-ct').forEach((c) => { c.checked = c.value === scope; });
            document.querySelectorAll('.exp-content-chip').forEach((btn) => {
              const id = {audio:'Audio',video:'Video',other:'Other'}[btn.dataset.bucket];
              const cb = document.getElementById('expCt' + id);
              btn.classList.toggle('active', cb && cb.checked);
            });
          }
        }""",
        scope,
    )
    await page.wait_for_timeout(400)
    async with page.expect_download() as dl:
        await page.click('#expGo')
    d = await dl.value
    out = f'{BASE}/tests/downloads/new_{scope}.html'
    await d.save_as(out)
    return out, d.suggested_filename
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 1400, 'height': 900}, accept_downloads=True)
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://localhost:18765/index.html')
        await page.set_input_files('#dirInput', D)
        await page.wait_for_selector('#app:not([hidden])'); await page.wait_for_timeout(800)
        for scope, dst in [('all', 'compare_new.png'), ('audio', 'compare_new_audio.png'), ('video', 'compare_new_video.png')]:
            out, name = await export(page, scope)
            print(scope, name)
            p2 = await ctx.new_page(); p2.on('pageerror', lambda e: errs.append('export:'+str(e)))
            await p2.set_viewport_size({'width': 1920, 'height': 1080})
            await p2.goto('file://' + out); await p2.wait_for_timeout(600)
            await p2.locator('.content-section').screenshot(path=f'{BASE}/docs/compare/{dst}')
            await p2.close()
        print('errors', errs)
        await b.close()
asyncio.run(main())
