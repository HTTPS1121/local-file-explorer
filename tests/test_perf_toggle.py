"""זמן תגובה למתגי תצוגה ואפשרויות ייצוא (תיקייה גדולה מדומה)."""
import asyncio
import functools
import http.server
import threading
import time

from playwright.async_api import async_playwright

BASE = "/workspace"
N = 2000
LIMIT_MS = 100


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


def inject_entries(page, n):
    return page.evaluate(
        """(n) => {
      const files = [];
      for (let i = 0; i < n; i++) {
        const ext = i % 5 === 0 ? 'mp3' : i % 5 === 1 ? 'mp4' : i % 5 === 2 ? 'jpg' : 'txt';
        const kind = ext === 'mp3' ? 'audio' : ext === 'mp4' ? 'video' : ext === 'jpg' ? 'image' : 'text';
        files.push({
          name: `קובץ_${String(i).padStart(4, '0')}.${ext}`,
          isDir: false,
          size: 1000 + i,
          mtime: Date.now() - i,
          kind,
          getFile: async () => new File(['x'], `f_${i}.${ext}`)
        });
      }
      window.__lfe.state.entries = files;
      window.__lfe.state.path = [];
      window.__lfe.state.root = { name: 'Perf', kind: 'snapshot' };
      window.__lfe.durationCache.clear();
      window.__lfe.renderLight();
      return files.length;
    }""",
        n,
    )


async def measure_view_toggle(page):
    await page.evaluate("() => { window.__lfe.lastRenderMs = null; }")
    await page.click("#btnView")
    await page.wait_for_function(
        "() => window.__lfe && window.__lfe.lastRenderMs != null",
        timeout=5000,
    )
    return float(await page.evaluate("() => window.__lfe.lastRenderMs"))


async def main():
    times = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        page = await (await b.new_context(viewport={"width": 1400, "height": 900})).new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", BASE + "/test-data/תיקיית בדיקה")
        await page.wait_for_selector("#app:not([hidden])")
        await inject_entries(page, N)

        times["view_gallery_ms"] = await measure_view_toggle(page)
        times["view_list_ms"] = await measure_view_toggle(page)

        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")
        times["export_type_toggle_ms"] = float(
            await page.evaluate(
                """() => {
              const t0 = performance.now();
              document.getElementById('expCtVideo').checked = false;
              document.getElementById('expCtOther').checked = false;
              document.querySelector('.exp-content-chip[data-bucket="video"]').classList.remove('active');
              document.querySelector('.exp-content-chip[data-bucket="other"]').classList.remove('active');
              return performance.now() - t0;
            }"""
            )
        )

        times["export_ext_checkbox_ms"] = float(
            await page.evaluate(
                """() => {
              const t0 = performance.now();
              const el = document.getElementById('expExt');
              el.checked = !el.checked;
              el.dispatchEvent(new Event('change', {bubbles:true}));
              return performance.now() - t0;
            }"""
            )
        )

        await b.close()

    print("PERF_TIMES", times)
    fails = [k for k, v in times.items() if v > LIMIT_MS]
    if fails:
        print(f"FAIL over {LIMIT_MS}ms:", fails)
        raise SystemExit(1)
    print(f"PASS all toggles under {LIMIT_MS}ms (n={N})")


if __name__ == "__main__":
    asyncio.run(main())