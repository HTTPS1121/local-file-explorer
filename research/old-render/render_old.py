import asyncio, json, sys, urllib.parse
from playwright.async_api import async_playwright
async def main(out, export='1', indicator='', settings=None, widths=None, path='C:\\Demo'):
    files = json.load(open('/workspace/research/old-render/sample.json'))
    if indicator == 'audio': files = [f for f in files if (f['type'] or '').startswith('audio/')]
    if indicator == 'video': files = [f for f in files if (f['type'] or '').startswith('video/')]
    q = {'files': json.dumps(files), 'export': export, 'indicator': indicator, 'path': path}
    if settings: q['settings'] = json.dumps(settings)
    if widths: q['widths'] = json.dumps(widths)
    url = 'file:///workspace/research/old-render/index.html?' + urllib.parse.urlencode(q)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(700)
        await pg.locator('.content-section').screenshot(path=out)
        print('errors', errs)
        await b.close()
asyncio.run(main(*sys.argv[1:]))
