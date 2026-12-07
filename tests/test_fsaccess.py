import asyncio, os, base64, json, functools, http.server, threading
from playwright.async_api import async_playwright
BASE = '/workspace'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
try:
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 18765), functools.partial(H, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
except OSError:
    pass
TESTDIR = BASE + '/test-data/תיקיית בדיקה'
errors, results = [], []
def check(name, cond, extra=''):
    results.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f'  [{extra}]' if extra else ''))

def collect():
    files = []
    for root, dirs, fs in os.walk(TESTDIR):
        for f in fs:
            p = os.path.join(root, f)
            rel = os.path.relpath(p, os.path.dirname(TESTDIR))
            files.append({'rel': rel, 'b64': base64.b64encode(open(p, 'rb').read()).decode()})
    return files

SETUP_OPFS = """async (files) => {
  const root = await navigator.storage.getDirectory();
  for (const f of files) {
    const parts = f.rel.split('/');
    let dir = root;
    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p, {create: true});
    const fh = await dir.getFileHandle(parts[parts.length-1], {create: true});
    const w = await fh.createWritable();
    const bin = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0));
    await w.write(bin); await w.close();
  }
  const top = await root.getDirectoryHandle('תיקיית בדיקה');
  window.showDirectoryPicker = async () => top;   // מדמה בחירה של המשתמש
  return true;
}"""

async def main():
    files = collect()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 1400, 'height': 900})
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto('http://127.0.0.1:18765/index.html')
        await page.evaluate("() => { indexedDB.deleteDatabase('local-file-explorer'); }")
        await page.reload()
        await page.evaluate(SETUP_OPFS, files)
        await page.click('#btnPickWelcome')
        await page.wait_for_selector('#app:not([hidden])')
        await page.wait_for_timeout(800)
        names = await page.locator('#content .name-cell .nm').all_text_contents()
        check('fs-access: root listing via showDirectoryPicker', len(names) == 15, f'{len(names)}: {names}')
        recent = await page.locator('#recent .recent-item .r-name > span:first-child').all_text_contents()
        check('fs-access: folder saved to recent (IndexedDB)', recent == ['תיקיית בדיקה'], str(recent))

        # subfolder navigation
        await page.locator('#subdirs .dir-item', has_text='תת תיקייה').click()
        await page.wait_for_timeout(500)
        crumbs = await page.locator('#crumbs button').all_text_contents()
        n = await page.locator('#content tbody tr').count()
        check('fs-access: subfolder + breadcrumb', len(crumbs) == 2 and n == 1, f'{crumbs}, rows={n}')
        # refresh keeps location
        await page.click('#btnRefresh')
        await page.wait_for_timeout(500)
        crumbs2 = await page.locator('#crumbs button').all_text_contents()
        check('fs-access: refresh keeps current folder', crumbs2 == crumbs, str(crumbs2))
        # breadcrumb back to root
        await page.locator('#crumbs button').first.click()
        await page.wait_for_timeout(500)
        n = await page.locator('#content tbody tr').count()
        check('fs-access: breadcrumb back to root', n == 15, str(n))

        # reload page: recent persists; simulate permission needing re-request
        await page.reload()
        await page.wait_for_timeout(500)
        recent = await page.locator('#welcomeRecent .recent-item').count()
        check('fs-access: recent persists after reload', recent == 1, str(recent))
        await page.evaluate("""async () => {
          const db = await new Promise((res, rej) => { const r = indexedDB.open('local-file-explorer', 1); r.onsuccess = () => res(r.result); r.onerror = rej; });
          const rec = await new Promise((res) => { const r = db.transaction('recent').objectStore('recent').getAll(); r.onsuccess = () => res(r.result); });
          const h = rec[0].handle;
          window.__permCalls = [];
          h.queryPermission = async () => { window.__permCalls.push('query'); return 'prompt'; };
          h.requestPermission = async () => { window.__permCalls.push('request'); return 'granted'; };
        }""")
        # monkeypatching a handle stored in page memory doesn't change the DB copy; instead wrap IDB getAll
        await page.evaluate("""() => {
          const orig = IDBObjectStore.prototype.getAll;
          IDBObjectStore.prototype.getAll = function(...a) {
            const r = orig.apply(this, a);
            r.addEventListener('success', () => {
              for (const rec of r.result) {
                if (rec && rec.handle) {
                  rec.handle.queryPermission = async () => { (window.__permCalls ||= []).push('query'); return 'prompt'; };
                  rec.handle.requestPermission = async () => { (window.__permCalls ||= []).push('request'); return 'granted'; };
                }
              }
            });
            return r;
          };
        }""")
        await page.evaluate("""() => {
          const P = FileSystemDirectoryHandle.prototype; window.__permCalls = [];
          P.queryPermission = async function(){ window.__permCalls.push('query'); return 'prompt'; };
          P.requestPermission = async function(){ window.__permCalls.push('request'); return 'granted'; };
        }""")
        await page.locator('#welcomeRecent .r-name').first.click()
        await page.wait_for_timeout(900)
        calls = await page.evaluate("window.__permCalls || []")
        shown = await page.locator('#app').is_visible()
        n = await page.locator('#content tbody tr').count()
        check('fs-access: reopen recent re-requests permission and opens', shown and n == 15 and 'request' in calls, f'calls={calls}, rows={n}')

        # remove recent
        await page.locator('#recent .r-del').first.click()
        await page.wait_for_timeout(400)
        check('fs-access: remove from recent', await page.locator('#recent .recent-item').count() == 0)

        # export recursive
        await b.close()
    print('\nJS errors:', errors)
    print(f'{sum(results)}/{len(results)} checks passed')
asyncio.run(main())
