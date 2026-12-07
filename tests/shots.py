import asyncio, functools, http.server, threading
from playwright.async_api import async_playwright
BASE='/workspace'; TESTDIR=BASE+'/test-data/תיקיית בדיקה'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
try:
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',18765), functools.partial(H, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError: pass
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await (await b.new_context(viewport={'width':1400,'height':900})).new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:18765/index.html')
        await pg.set_input_files('#dirInput', TESTDIR)
        await pg.wait_for_selector('#app:not([hidden])'); await pg.wait_for_timeout(1200)
        if await pg.evaluate("window.__lfe.state.view")!='list': await pg.click('#btnView')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=BASE+'/tests/shot_list.png')
        await pg.locator('#content tbody tr', has_text='הערות.txt').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=BASE+'/tests/shot_text_preview.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
