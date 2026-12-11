"""检查 WP 站点最近若干帖子的正文图片数量，判断是否适合做图集源。"""
import json
import re
import subprocess
import sys
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14, Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"


def fetch(url, timeout=20):
    try:
        r = subprocess.run(["curl", "-sL", "--max-time", str(timeout), "-A", UA,
                            "-H", "Accept: application/json", url],
                           capture_output=True, timeout=timeout + 8)
        return r.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def inspect(domain):
    row = {"domain": domain, "api": False, "counts": [], "gallery": 0}
    data = fetch("https://" + domain + "/wp-json/wp/v2/posts?per_page=20")
    try:
        posts = json.loads(data)
        if not isinstance(posts, list):
            return row
    except Exception:
        return row
    row["api"] = True
    for post in posts:
        content = (post.get("content") or {}).get("rendered", "")
        imgs = set(re.findall(r'<img[^>]+?(?:data-src|data-lazy-src|src)="([^"]+)"', content))
        row["counts"].append(len(imgs))
        if len(imgs) >= 2:
            row["gallery"] += 1
    return row


domains = [line.strip() for line in sys.stdin if line.strip()]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    for row in pool.map(inspect, domains):
        counts = row["counts"]
        print(f"{row['domain']:28s} api={int(row['api'])} gallery_posts={row['gallery']}/{len(counts)} counts={counts[:10]}",
              file=sys.stderr)
