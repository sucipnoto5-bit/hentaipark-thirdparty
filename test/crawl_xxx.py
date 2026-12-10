"""通过 xxx.xxx 的 sitemap 爬取全部页面的外链站点。

sitemap 里有 post-sitemap、page-sitemap、category-sitemap 等，逐个抓取页面再提取外链域名。
输出到 stdout，JSON 在 @@JSON@@ 之后。
"""
import json
import re
import subprocess
import sys
import concurrent.futures
from urllib.parse import urlparse

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
BASE = "https://www.xxx.xxx"
SITEMAPS = [
    "post-sitemap.xml", "post-sitemap2.xml", "page-sitemap.xml",
    "category-sitemap.xml", "blog-sitemap.xml", "blog_category-sitemap.xml",
]

SKIP_HOSTS = {
    "www.xxx.xxx", "xxx.xxx", "gmpg.org", "googletagmanager.com", "google-analytics.com",
    "facebook.com", "twitter.com", "x.com", "instagram.com", "reddit.com", "youtube.com",
    "cloudflare.com", "wordpress.org", "w3.org", "schema.org", "gstatic.com", "google.com",
    "yoast.com", "t.me", "telegram.me", "discord.gg", "discord.com", "linkedin.com",
    "pinterest.com", "tiktok.com", "patreon.com", "ko-fi.com", "buymeacoffee.com",
}


def fetch(url, timeout=25):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
            capture_output=True, timeout=timeout + 10)
        return result.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def sitemap_pages():
    pages = []
    for name in SITEMAPS:
        xml = fetch(BASE + "/" + name)
        found = re.findall(r"<loc>([^<]+)</loc>", xml)
        pages.extend(u for u in found if u.startswith(BASE))
    # 去重，保持顺序
    seen = set()
    return [p for p in pages if not (p in seen or seen.add(p))]


def outbound_hosts(html):
    hosts = set()
    for href in re.findall(r'href="(https?://[^"#?\s]{4,200})"', html):
        try:
            host = urlparse(href).hostname or ""
        except Exception:
            continue
        host = host.lower().strip(".")
        bare = host[4:] if host.startswith("www.") else host
        if not bare or bare in SKIP_HOSTS:
            continue
        # 过滤明显的 CDN/静态资源域名
        if re.search(r"(cdn|static|img|image|assets|fonts|jsdelivr|cloudfront|akamai)", bare):
            continue
        hosts.add(bare)
    return hosts


def main():
    pages = sitemap_pages()
    print(f"# sitemap 共 {len(pages)} 个页面", file=sys.stderr)
    all_hosts = {}
    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for url, html in zip(pages, pool.map(fetch, pages)):
            done += 1
            if not html:
                continue
            for host in outbound_hosts(html):
                all_hosts.setdefault(host, set()).add(url)
            if done % 20 == 0:
                print(f"# 已处理 {done}/{len(pages)}，累计 {len(all_hosts)} 域名", file=sys.stderr)
    print(f"# 完成，共 {len(all_hosts)} 个唯一域名", file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps({h: sorted(v)[:5] for h, v in sorted(all_hosts.items())},
                     ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
