"""检测 WordPress 站点的 REST API 与内容类型，筛出真正可做内容源的站点。

从 stdin 读取域名，输出每个站点的 API 状态与内容形态。
"""
import json
import re
import subprocess
import sys
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"


def fetch(url, timeout=20):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA,
             "-H", "Accept: application/json", url],
            capture_output=True, timeout=timeout + 8)
        return result.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def inspect(domain):
    row = {"domain": domain, "api": False, "posts": 0, "kind": "", "sample": ""}
    # 1. 试 WP REST API
    data = fetch("https://" + domain + "/wp-json/wp/v2/posts?per_page=3")
    try:
        rows = json.loads(data)
        if isinstance(rows, list) and rows:
            row["api"] = True
            row["posts"] = len(rows)
            first = rows[0]
            title = re.sub(r"<[^>]+>", "", (first.get("title") or {}).get("rendered", ""))
            row["sample"] = title[:60]
            # 看是否有 featured media / 图片
            content = (first.get("content") or {}).get("rendered", "")
            if re.search(r"<img[^>]+src=", content):
                row["kind"] = "article+img"
            elif re.search(r"\.mp4|\.m3u8", content):
                row["kind"] = "article+video"
            else:
                row["kind"] = "article"
    except Exception:
        pass
    # 2. 没有 API 就看首页内容形态
    if not row["api"]:
        html = fetch("https://" + domain + "/")
        if len(html) > 5000:
            if re.search(r"/gallery/\d+|/comic/[a-z0-9-]+", html):
                row["kind"] = "gallery"
            elif re.search(r"\.mp4|\.m3u8|/video/\d+", html):
                row["kind"] = "video"
            elif re.search(r"<article", html):
                row["kind"] = "blog"
    return row


def main():
    domains = [line.strip() for line in sys.stdin if line.strip()]
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        for row in pool.map(inspect, domains):
            rows.append(row)
            mark = "API" if row["api"] else "   "
            print(f"{mark} {row['domain']:32s} posts={row['posts']:2d} kind={row['kind']:12s} {row['sample']}",
                  file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == "__main__":
    main()
