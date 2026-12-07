import asyncio, json, urllib.parse
from playwright.async_api import async_playwright
async def main():
    files = json.load(open('sample.json'))
    url = 'file:///workspace/research/old-render/index.html?' + urllib.parse.urlencode({'files': json.dumps(files), 'export': '0'})
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.goto(url); await pg.wait_for_timeout(700)
        info = await pg.evaluate("""() => {
          const out = {};
          for (const sel of ['.app','.main-content','.content-wrapper','.content-table-wrapper','.content-section','.header-group','.folder-info','.folder-name','.files-count','.table-headers','.header-cell','.table-container','.content-table','tbody','.file-row','.file-row td','.file-icon','.file-name']) {
            const e = document.querySelector(sel); if (!e) { out[sel] = null; continue; }
            const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
            out[sel] = { rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width*10)/10, Math.round(r.height*10)/10], display: cs.display, font: cs.fontFamily.split(',')[0]+' '+cs.fontSize+'/'+cs.lineHeight+' w'+cs.fontWeight,
              pad: cs.padding, border: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].join(' '), borderColor: cs.borderTopColor, radius: cs.borderRadius, bg: cs.backgroundColor, color: cs.color, grid: cs.gridTemplateColumns, align: cs.textAlign, height: cs.height };
          }
          const cells = [...document.querySelectorAll('.header-cell')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width)]; });
          out.headerCells = cells;
          out.rowTds = [...document.querySelectorAll('.file-row:nth-child(2) td')].map(e => { const r = e.getBoundingClientRect(); const cs=getComputedStyle(e); return [Math.round(r.x), Math.round(r.width), cs.justifyContent, cs.borderRightWidth+' '+cs.borderRightColor, cs.borderBottomWidth+' '+cs.borderBottomColor]; });
          out.html_header = document.querySelector('.header-group').outerHTML;
          out.html_row = document.querySelectorAll('.file-row')[1].outerHTML;
          out.bodyBg = getComputedStyle(document.body).backgroundImage;
          return out;
        }""")
        print(json.dumps(info, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
