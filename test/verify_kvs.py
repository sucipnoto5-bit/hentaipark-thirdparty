"""验证 KVS 站点的列表/详情/媒体路径是否可用，为批量生成插件做筛选。

从 stdin 读取 "domain" 列表，输出每个站点的可用路径。
"""
import json
import re
import subprocess
import sys
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

# KVS 常见列表路径
LIST_PATHS = ["/latest-updates/", "/popular/", "/top-rated/", "/most-popular/"]

# 详情页链接模板
DETAIL_PATTERNS = [
    r'href="(https?://[^/"]+/videos?/\d+/[^"]+/)"',
    r'href="(https?://[^/"]+/video/\d+/[^"]+/)"',
    r'href="(https?://[^/"]+/v/[^"]+)"',
    r'href="(/?videos/\d+/[^"/]+/)"',
]


def fetch(url, timeout=20):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
            capture_output=True, timeout=timeout + 8)
        return result.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def inspect(domain):
    base = "https://" + domain
    row = {"domain": domain, "list": "", "items": 0, "detail": "", "media": 0, "ok": False}
    # 1. 找可用的列表页
    for path in LIST_PATHS:
        html = fetch(base + path)
        if len(html) < 5000:
            continue
        links = []
        for pattern in DETAIL_PATTERNS:
            for match in re.findall(pattern, html):
                link = match if match.startswith("http") else base + match
                if link not in links:
                    links.append(link)
        if len(links) >= 3:
            row["list"] = path
            row["items"] = len(links)
            row["detail"] = links[0]
            break
    if not row["detail"]:
        return row
    # 2. 详情页拿媒体
    detail_html = fetch(row["detail"])
    media = re.findall(r"video_(?:alt_)?url\d*\s*:\s*['\"]([^'\"]+)['\"]", detail_html)
    row["media"] = len(media)
    row["ok"] = row["items"] >= 3 and len(media) >= 1
    return row


def main():
    domains = [line.strip() for line in sys.stdin if line.strip()]
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for row in pool.map(inspect, domains):
            rows.append(row)
            mark = "OK " if row["ok"] else "   "
            print(f"{mark} {row['domain']:28s} list={row['list']:18s} items={row['items']:3d} "
                  f"media={row['media']}", file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == "__main__":
    main()
