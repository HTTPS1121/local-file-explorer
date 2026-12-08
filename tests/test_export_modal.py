"""מודל ייצוא: סיווג mp3/mp4/m4a/MP4, צ'יפים, תווית שמירה."""
import asyncio
import functools
import http.server
import os
import shutil
import threading

from playwright.async_api import async_playwright

BASE = "/workspace"
DEMO = BASE + "/compare-data/Demo"
MEDIA = BASE + "/test-data/export-media-types"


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

results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))


def seed_media_dir():
    os.makedirs(MEDIA, exist_ok=True)
    shutil.copy(os.path.join(DEMO, "03 - סרטון הסבר.mp4"), os.path.join(MEDIA, "movie.mp4"))
    shutil.copy(os.path.join(DEMO, "01 - פתיחה (גרסה חדשה).mp3"), os.path.join(MEDIA, "song.mp3"))
    shutil.copy(os.path.join(DEMO, "01 - פתיחה (גרסה חדשה).mp3"), os.path.join(MEDIA, "podcast.m4a"))
    shutil.copy(os.path.join(DEMO, "03 - סרטון הסבר.mp4"), os.path.join(MEDIA, "UPPER.MP4"))


async def preview_file_rows(page):
    fr = page.frame_locator("#expPreview")
    return await fr.locator("tbody tr").evaluate_all(
        """els => els.map(tr => {
          const icon = tr.querySelector('.file-icon')?.textContent?.trim();
          const nameEl = tr.querySelector('.file-name > span:first-child');
          const name = (nameEl?.textContent || '').trim();
          const tag = tr.querySelector('.filter-indicator')?.textContent?.trim() || '';
          return { icon, name, tag };
        })"""
    )


async def set_content_chips(page, buckets):
    want = set(buckets)
    for b in ["audio", "video", "other"]:
        chip = page.locator(f'.exp-content-chip[data-bucket="{b}"]')
        active = await chip.evaluate("el => el.classList.contains('active')")
        if (b in want) != active:
            await chip.click()
    await page.wait_for_timeout(700)


async def main():
    seed_media_dir()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 1400, "height": 900})
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:18765/index.html")
        await page.set_input_files("#dirInput", MEDIA)
        await page.wait_for_selector("#app:not([hidden])")
        await page.wait_for_timeout(600)

        kinds = await page.evaluate(
            """() => state.entries.filter(e => !e.isDir && /\\.(mp3|mp4|m4a)$/i.test(e.name))
              .map(e => ({ n: e.name, k: e.kind, b: (e.kind==='audio'?'audio':e.kind==='video'?'video':'other') }))"""
        )
        mp4_names = [x["n"] for x in kinds if x["n"].lower().endswith(".mp4")]
        check("classify: all .mp4 are video kind", all(x["k"] == "video" for x in kinds if x["n"].lower().endswith(".mp4")), str(kinds))
        check("classify: m4a is audio", any(x["n"].endswith(".m4a") and x["k"] == "audio" for x in kinds), str(kinds))

        await page.click("#btnExport")
        await page.wait_for_selector("#exportOverlay:not([hidden])")

        chip_text = await page.locator(".exp-content-chip").all_inner_texts()
        check("chips: live counts on audio/video", any("שמע ·" in t for t in chip_text) and any("וידאו ·" in t for t in chip_text), str(chip_text))

        await set_content_chips(page, ["audio"])
        rows = await preview_file_rows(page)
        names = [r["name"] for r in rows]
        check("audio-only: no mp4 in preview", not any(n.lower().endswith(".mp4") for n in names), str(names))
        check(
            "audio-only: m4a included",
            any(n.endswith(".m4a") for n in names),
            str(names),
        )
        for r in rows:
            if r["name"].lower().endswith(".mp3") or r["name"].endswith(".m4a"):
                check(f"audio-only: icon audio {r['name']}", r["icon"] == "🎵", r["icon"])

        await set_content_chips(page, ["video"])
        rows = await preview_file_rows(page)
        for r in rows:
            if r["name"].upper().endswith(".MP4") or r["name"].endswith(".mp4"):
                check(f"video-only: mp4 video icon {r['name']}", r["icon"] == "🎬", r["icon"])
                check(f"video-only: mp4 tag וידאו not שמע {r['name']}", r["tag"] != "שמע", r["tag"])

        await set_content_chips(page, ["audio", "video"])
        rows = await preview_file_rows(page)
        for r in rows:
            if r["name"].lower().endswith(".mp4"):
                check(f"multi av: mp4 row tag {r['name']}", r["tag"] == "וידאו", r["tag"])
            elif r["name"].endswith(".m4a"):
                check(f"multi av: m4a row tag {r['name']}", r["tag"] == "שמע", r["tag"])

        summary = await page.locator("#expSummary").inner_text()
        check("footer: mentions export counts", "ייצוא:" in summary and "שמע" in summary and "וידאו" in summary, summary)

        await page.locator('#expOutGroup .seg[data-out="png"]').click()
        await page.wait_for_timeout(100)
        go_txt = await page.locator("#expGo").inner_text()
        check("format label: שמור PNG", "שמור PNG" in go_txt, go_txt)
        copy_hidden = await page.locator("#expCopy").is_hidden()
        check("copy HTML hidden for PNG", copy_hidden, str(copy_hidden))

        await b.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} checks passed")
    if passed != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())