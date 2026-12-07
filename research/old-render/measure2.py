import asyncio, json, urllib.parse
from playwright.async_api import async_playwright
async def main():
    files = json.load(open('sample.json'))
    url = 'file:///workspace/research/old-render/index.html?' + urllib.parse.urlencode({'files': json.dumps(files), 'export': '1'})
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.goto(url); await pg.wait_for_timeout(700)
        info = await pg.evaluate("""() => {
          const o = {};
          for (const sel of ['.content-section','.header-group','.folder-info','.table-headers','.table-container','.content-table']) {
            const e = document.querySelector(sel); const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
            o[sel] = { x: r.x, y: r.y, w: r.width, h: r.height, bl: cs.borderLeftWidth+' '+cs.borderLeftColor, br: cs.borderRightWidth+' '+cs.borderRightColor, bt: cs.borderTopWidth+' '+cs.borderTopColor, bb: cs.borderBottomWidth+' '+cs.borderBottomColor, radius: cs.borderRadius };
          }
          o.rows = [...document.querySelectorAll('.file-row')].map(tr => { const r = tr.getBoundingClientRect(); const tds=[...tr.children].map(td=>{const c=getComputedStyle(td); return [c.borderRightWidth+' '+c.borderRightStyle+' '+c.borderRightColor, c.borderBottomWidth+' '+c.borderBottomStyle+' '+c.borderBottomColor, c.borderLeftWidth].join(' | ')}); return {y:r.y,h:r.height,tds}; });
          o.hc = [...document.querySelectorAll('.header-cell')].map(td=>{const c=getComputedStyle(td); const r=td.getBoundingClientRect(); return {x:r.x,w:r.width, br: c.borderRightWidth+' '+c.borderRightColor, bb: c.borderBottomWidth+' '+c.borderBottomColor, ta: c.textAlign, jc: c.justifyContent};});
          return o;
        }""")
        print(json.dumps(info, ensure_ascii=False, indent=1))
        await pg.locator('.content-section').screenshot(path='old_export_1x.png')
        await b.close()
asyncio.run(main())
