"""בודק שהייצוא החדש קרוב פיקסלית לצילומי ההשוואה השמורים."""
import asyncio
import functools
import http.server
import threading

import numpy as np
from PIL import Image, ImageChops
from playwright.async_api import async_playwright

BASE = "/workspace"
D = BASE + "/compare-data/Demo"
# רף סובלני: אנטי אליאסינג, הבדלי משך מטא דאטה באודיו ווידאו
LIMITS = {
    ("compare_old.png", "compare_new.png"): 1800,
    ("compare_old_audio.png", "compare_new_audio.png"): 12000,
    ("compare_old_video.png", "compare_new_video.png"): 12000,
}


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


def diff_count(path_a, path_b):
    a = Image.open(path_a).convert("RGB")
    b = Image.open(path_b).convert("RGB")
    if a.size != b.size:
        raise AssertionError(f"size mismatch {path_a} {a.size} vs {path_b} {b.size}")
    diff = ImageChops.difference(a, b)
    arr = np.array(diff)
    return int((arr != 0).any(axis=2).sum()), diff.getbbox()


async def main():
    import subprocess

    subprocess.run(["python3", f"{BASE}/tests/regen_compare_docs.py"], check=True)
    fails = 0
    for (old, new), limit in LIMITS.items():
        px, bbox = diff_count(f"{BASE}/docs/compare/{old}", f"{BASE}/docs/compare/{new}")
        ok = px <= limit
        print(("PASS" if ok else "FAIL"), old, "vs", new, "diff", px, "limit", limit, "bbox", bbox)
        if not ok:
            fails += 1
    if fails:
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())