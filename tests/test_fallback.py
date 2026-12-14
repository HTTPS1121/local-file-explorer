import asyncio, os, sys, functools, http.server, threading, json
from playwright.async_api import async_playwright

BASE = '/workspace'
TESTDIR = BASE + '/test-data/תיקיית בדיקה'
DL = BASE + '/tests/downloads'
os.makedirs(DL, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
try:
  srv = http.server.ThreadingHTTPServer(('127.0.0.1', 18765), functools.partial(H, directory=BASE))
  threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError: pass

errors = []
results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + (f'  [{extra}]' if extra else ''))

async def run_mode(p, url, label, disable_fs=False, browser_name='chromium'):
    browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = await browser.new_context(viewport={'width': 1400, 'height': 900}, accept_downloads=True)
    if disable_fs:
        await ctx.add_init_script('''try { delete Window.prototype.showDirectoryPicker; } catch(e){} try { delete window.showDirectoryPicker; } catch(e){} Object.defineProperty(window, "showDirectoryPicker", { value: undefined, configurable: true });''')
    page = await ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'{label} pageerror: {e}'))
    page.on('console', lambda m: errors.append(f'{label} console.{m.type}: {m.text}') if m.type == 'error' else None)
    await page.goto(url)
    await page.wait_for_timeout(300)
    has_fs = await page.evaluate("typeof window.showDirectoryPicker === 'function'")
    check(f'{label}: showDirectoryPicker present={has_fs}', has_fs != disable_fs)
    await page.screenshot(path=f'{BASE}/tests/shot_welcome_{label}.png')

    # fallback: choose folder via webkitdirectory input
    await page.set_input_files('#dirInput', TESTDIR)
    await page.wait_for_selector('#app:not([hidden])')
    await page.wait_for_timeout(800)
    rows = await page.locator('#content tbody tr').count()
    names = await page.locator('#content .name-cell .nm').all_text_contents()
    check(f'{label}: root listing rows', rows == 15, f'{rows} rows: {names}')
    crumbs = await page.locator('#crumbs button').all_text_contents()
    check(f'{label}: breadcrumb root', crumbs and crumbs[0].strip().endswith('תיקיית בדיקה'), str(crumbs))

    # search
    await page.fill('#search', 'photo')
    await page.wait_for_timeout(200)
    n = await page.locator('#content tbody tr').count()
    check(f'{label}: search "photo"', n == 3, str(n))
    await page.fill('#search', '')
    # type filter images
    await page.click('#typeFilterBtn')
    await page.locator('#typeFilterAll').uncheck()
    await page.check('#typeFilterPanel input[value="image"]')
    await page.wait_for_timeout(200)
    n = await page.locator('#content tbody tr').count()
    check(f'{label}: filter images', n == 6, str(n))
    await page.check('#typeFilterAll')
    await page.wait_for_timeout(200)

    # sort by size desc
    await page.select_option('#sortBy', 'size')
    await page.click('#btnSortDir')
    await page.wait_for_timeout(200)
    names = await page.locator('#content .name-cell .nm').all_text_contents()
    check(f'{label}: sort by size (dirs first)', names[0] in ('מסמכים', 'תת תיקייה'), str(names))

    # enter subfolder
    await page.select_option('#sortBy', 'name')
    await page.locator('#content tbody tr', has_text='תת תיקייה').first.click()
    await page.wait_for_timeout(500)
    crumbs = await page.locator('#crumbs button').all_text_contents()
    check(f'{label}: entered subfolder', len(crumbs) == 2 and 'תת תיקייה' in crumbs[1], str(crumbs))
    await page.click('#btnUp')
    await page.wait_for_timeout(500)
    crumbs = await page.locator('#crumbs button').all_text_contents()
    check(f'{label}: up to root', len(crumbs) == 1, str(crumbs))

    # gallery view
    await page.click('#btnView')
    await page.wait_for_timeout(1200)
    cards = await page.locator('.card').count()
    thumbs = await page.evaluate("[...document.querySelectorAll('.card img')].filter(i=>i.src.startsWith('blob:') && i.naturalWidth>0).length")
    check(f'{label}: gallery cards', cards == 15, str(cards))
    check(f'{label}: gallery thumbnails loaded', thumbs >= 6, str(thumbs))
    if label == 'localhost':
        await page.screenshot(path=f'{BASE}/screenshot.png')

    # lightbox on image
    await page.locator('.card', has_text='photo_2.png').click()
    await page.wait_for_selector('#overlay:not([hidden])')
    await page.wait_for_timeout(600)
    ok = await page.evaluate("(()=>{const i=document.querySelector('#lbContent img');return i && i.naturalWidth>0})()")
    check(f'{label}: lightbox image shown', ok)
    t1 = await page.locator('#lbTitle').text_content()
    await page.keyboard.press('ArrowLeft')
    await page.wait_for_timeout(400)
    t2 = await page.locator('#lbTitle').text_content()
    check(f'{label}: lightbox next', t1 != t2, f'{t1} -> {t2}')
    await page.screenshot(path=f'{BASE}/tests/shot_lightbox_{label}.png')
    await page.keyboard.press('Escape')
    check(f'{label}: lightbox closed by Esc', await page.locator('#overlay').is_hidden())

    # text preview
    await page.locator('.card', has_text='הערות.txt').click()
    await page.wait_for_timeout(500)
    txt = await page.locator('#lbContent pre').text_content()
    check(f'{label}: text preview', 'שלום עולם' in txt, txt[:30])
    await page.keyboard.press('Escape')
    # pdf preview
    await page.locator('.card', has_text='מסמך.pdf').click()
    await page.wait_for_timeout(500)
    check(f'{label}: pdf preview iframe', await page.locator('#lbContent iframe').count() == 1)
    await page.keyboard.press('Escape')
    # video preview
    await page.locator('.card', has_text='סרטון.mp4').click()
    await page.wait_for_timeout(800)
    v = await page.evaluate("(()=>{const v=document.querySelector('#lbContent video');return v? {w:v.videoWidth, d:v.duration}:null})()")
    check(f'{label}: video preview', v and v['w'] > 0, str(v))
    await page.keyboard.press('Escape')
    # audio preview
    await page.locator('.card', has_text='צליל.wav').click()
    await page.wait_for_timeout(800)
    a = await page.evaluate("(()=>{const a=document.querySelector('#lbContent audio');return a? a.duration:null})()")
    check(f'{label}: audio preview', a and a > 2, str(a))
    await page.keyboard.press('Escape')

    # list view back
    await page.click('#btnView')
    await page.wait_for_timeout(300)

    # export HTML gallery
    await page.click('#btnExport')
    await page.wait_for_selector('#exportOverlay:not([hidden])')
    await page.screenshot(path=f'{BASE}/tests/shot_export_dialog_{label}.png')
    await page.click('#expLayoutGroup .seg[data-mode="both"]')
    await page.locator('#expAdvanced').evaluate('el => el.open = true')
    await page.check('#expRecursive')
    # duration is always computed for mp3/mp4 now
    async with page.expect_download() as dl:
        await page.click('#expGo')
    d = await dl.value
    out = f'{DL}/export_{label}.html'
    await d.save_as(out)
    html = open(out, encoding='utf-8').read()
    nimg = html.count('data-full=')
    check(f'{label}: export HTML created, embedded images incl. subfolders', nimg == 8, f'{nimg} images, {len(html)//1024} KB, name={d.suggested_filename}')
    check(f'{label}: export has file list table', 'class="lst"' in html and 'צליל.wav' in html)
    check(f'{label}: export self contained (no external urls)', 'http://' not in html and 'https://' not in html)

    # open exported file
    p2 = await ctx.new_page()
    exp_err = []
    p2.on('pageerror', lambda e: exp_err.append(str(e)))
    await p2.goto('file://' + out)
    await p2.wait_for_timeout(800)
    loaded = await p2.evaluate("[...document.images].filter(i=>i.naturalWidth>0).length")
    check(f'{label}: exported HTML opens, images render', loaded >= 8 and not exp_err, f'{loaded} imgs, errs={exp_err}')
    await p2.locator('.g-item a').first.click()
    await p2.wait_for_timeout(300)
    check(f'{label}: exported lightbox opens', await p2.locator('#lb.on').count() == 1)
    await p2.screenshot(path=f'{BASE}/tests/shot_exported_{label}.png', full_page=False)
    await p2.close()

    await browser.close()

async def main():
    async with async_playwright() as p:
        await run_mode(p, 'http://127.0.0.1:18765/index.html', 'localhost', disable_fs=True)
        await run_mode(p, 'file://' + BASE + '/index.html', 'file', disable_fs=True)
        # also check native-API availability on file:// and localhost (no disable)
        for url, lab in [('http://127.0.0.1:18765/index.html', 'localhost'), ('file://' + BASE + '/index.html', 'file')]:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
            pg = await b.new_page()
            await pg.goto(url)
            info = await pg.evaluate("({fs: typeof window.showDirectoryPicker === 'function', secure: window.isSecureContext, idb: !!window.indexedDB})")
            # try IndexedDB
            idb_ok = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('t',1);q.onsuccess=()=>r(true);q.onerror=()=>r(false)})")
            print(f'NATIVE {lab}: {info} idb_open={idb_ok}')
            await b.close()
    print('\nJS errors captured:', len(errors))
    for e in errors: print('  ', e)
    fails = [r for r in results if not r[1]]
    print(f'\n{len(results)-len(fails)}/{len(results)} checks passed')

asyncio.run(main())
