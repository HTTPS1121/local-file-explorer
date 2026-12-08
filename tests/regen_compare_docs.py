"""מייצר מחדש את צילומי docs/compare: אותם נתונים לישן ולחדש."""
import asyncio
import functools
import http.server
import json
import os
import re
import threading
import urllib.parse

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


async def export_new_html(scope):
    async with async_playwright() as p:
        b = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--allow-file-access-from-files", "--font-render-hinting=none"],
        )
        ctx = await b.new_context(
            viewport={"width": 1400, "height": 900}, accept_downloads=True
        )
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", D)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(900)
        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")
        await page.evaluate(
            """(scope) => {
              document.querySelectorAll('input[name="expScope"]').forEach((r) => {
                r.checked = r.value === scope;
              });
              if (scope === 'audio' || scope === 'video') {
                document.querySelectorAll('.exp-content-ct').forEach((c) => {
                  c.checked = c.value === scope;
                });
                document.querySelectorAll('.exp-content-chip').forEach((btn) => {
                  const id = { audio: 'Audio', video: 'Video', other: 'Other' }[btn.dataset.bucket];
                  const cb = document.getElementById('expCt' + id);
                  btn.classList.toggle('active', cb && cb.checked);
                });
              }
            }""",
            scope,
        )
        async with page.expect_download() as dl:
            await page.click("#expGo")
        html = f"/tmp/regen_export_{scope}.html"
        await (await dl.value).save_as(html)
        await b.close()
    return html


def parse_duration_text(s):
    s = (s or "").strip()
    if not s or s == "-":
        return None
    parts = s.split(":")
    try:
        if len(parts) == 3:
            h, m, sec = map(int, parts)
            return h * 3600 + m * 60 + sec
        if len(parts) == 2:
            m, sec = map(int, parts)
            return m * 60 + sec
    except ValueError:
        return None
    return None


def size_on_disk(name):
    path = os.path.join(D, name.replace("/", os.sep))
    if os.path.isfile(path):
        return os.path.getsize(path)
    return 0


def files_from_export_html(html_path):
    html = open(html_path, encoding="utf-8").read()
    rows = re.findall(
        r'<tr class="file-row(?: directory)?"><td><span class="file-icon">([^<]*)</span><span class="file-name"><span>(.*?)</span></span></td><td>(.*?)</td><td>(.*?)</td></tr>',
        html,
        re.S,
    )
    out = []
    for icon, name_html, size_txt, dur_txt in rows:
        name = re.sub(r"<[^>]+>", "", name_html).strip()
        is_dir = "📁" in icon or icon.strip() == "📁"
        ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
        mime = {
            "mp3": "audio/mpeg",
            "mp4": "video/mp4",
            "wav": "audio/wav",
            "txt": "text/plain",
            "pdf": "application/pdf",
        }.get(ext, "application/octet-stream")
        out.append(
            {
                "name": name,
                "isDirectory": is_dir,
                "size": 0 if is_dir else size_on_disk(name),
                "type": mime if not is_dir else None,
                "duration": None if is_dir else parse_duration_text(dur_txt),
            }
        )
    return out


async def screenshot_html(html_path, out_png):
    async with async_playwright() as p:
        b = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--allow-file-access-from-files", "--font-render-hinting=none"],
        )
        pg = await b.new_page(viewport={"width": 1920, "height": 1080})
        await pg.goto("file://" + html_path)
        await pg.wait_for_timeout(700)
        await pg.locator(".content-section").screenshot(path=out_png, animations="disabled")
        await b.close()


async def shot_old(files, indicator, out):
    q = urllib.parse.urlencode(
        {
            "files": json.dumps(files, ensure_ascii=False),
            "path": "Demo",
            "export": "1",
            **({"indicator": indicator} if indicator else {}),
        }
    )
    url = "file:///workspace/research/old-render/index.html?" + q
    async with async_playwright() as p:
        b = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--allow-file-access-from-files", "--font-render-hinting=none"],
        )
        pg = await b.new_page(viewport={"width": 1920, "height": 1080})
        await pg.goto(url)
        await pg.wait_for_timeout(700)
        await pg.locator(".content-section").screenshot(path=out, animations="disabled")
        await b.close()


async def main():
    os.makedirs(BASE + "/docs/compare", exist_ok=True)
    for scope, ind, old_name, new_name in [
        ("all", None, "compare_old.png", "compare_new.png"),
        ("audio", "audio", "compare_old_audio.png", "compare_new_audio.png"),
        ("video", "video", "compare_old_video.png", "compare_new_video.png"),
    ]:
        html = await export_new_html(scope)
        files = files_from_export_html(html)
        await screenshot_html(html, f"{BASE}/docs/compare/{new_name}")
        await shot_old(files, ind, f"{BASE}/docs/compare/{old_name}")
        print("wrote", old_name, new_name, "files", len(files))


if __name__ == "__main__":
    asyncio.run(main())