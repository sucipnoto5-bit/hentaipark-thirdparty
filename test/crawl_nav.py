"""从多个导航/评测站爬取外链域名池。

导航站（theporndude、toppornsites 等）收录的站点远比单个目录站多。
每个站抓首页 + 常见分类页 + sitemap，提取所有外链域名。
域名列表从内置常量读取，结果 JSON 输出到 stdout。
"""
import json
import re
import subprocess
import sys
import concurrent.futures
from urllib.parse import urlparse

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

NAV_SITES = [
    "https://theporndude.com/",
    "https://toppornsites.net/",
    "https://toppornsites.porn/",
    "https://bestpornsites.net/",
    "https://porngeek.com/",
    "https://thebestfetishsites.com/",
    "https://thepornlist.net/",
    "https://www.xxx.xxx/",
    "https://www.porn.com/",
    "https://thepornmap.com/",
    "https://weknowporn.com/",
    "https://rankedpornsites.com/",
    "https://honestpornreviews.com/",
    "https://nichepornsites.com/",
    "https://onlybestsex.com/",
    "https://pornsitesnow.com/",
    "https://topcamslist.com/",
    "https://reachporn.com/",
    "https://bestaipornsites.com/",
    "https://vrpornsites.xxx/",
    "https://virtualrealitypornsites.com/",
    "https://blackpornsites.net/",
    "https://bestmaturepornsites.com/",
    "https://bestjapanesepornsites.com/",
]

# 抓这些后缀的页面，覆盖导航站的分类目录
EXTRA_PATHS = [
    "", "porn-sites/", "sites/", "list/", "top/", "best/", "categories/",
    "category/", "reviews/", "porn/", "sitemap.xml", "sitemap_index.xml",
    "page/2/", "page/3/", "2/", "3/",
]

SKIP = {
    "gmpg.org", "googletagmanager.com", "google-analytics.com", "google.com",
    "facebook.com", "twitter.com", "x.com", "instagram.com", "reddit.com",
    "youtube.com", "cloudflare.com", "wordpress.org", "w3.org", "schema.org",
    "gstatic.com", "yoast.com", "t.me", "telegram.me", "discord.gg",
    "discord.com", "linkedin.com", "pinterest.com", "tiktok.com",
    "patreon.com", "ko-fi.com", "buymeacoffee.com", "jquery.com",
    "bootstrapcdn.com", "fontawesome.com", "cloudflareinsights.com",
    "doubleclick.net", "adnxs.com", "criteo.com", "taboola.com", "outbrain.com",
    "exoclick.com", "juicyads.com", "trafficjunky.com", "adsterra.com",
    "propellerads.com", "popads.net", "hilltopads.net", "clickadu.com",
}


def fetch(url, timeout=20):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
            capture_output=True, timeout=timeout + 8)
        return result.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def hosts_of(html, nav_host):
    out = set()
    for href in re.findall(r'href="(https?://[^"#?\s]{4,220})"', html):
        try:
            host = (urlparse(href).hostname or "").lower().strip(".")
        except Exception:
            continue
        bare = host[4:] if host.startswith("www.") else host
        if not bare or bare == nav_host or bare in SKIP:
            continue
        if re.search(r"(cdn|static|img\d|image|assets|fonts|jsdelivr|cloudfront|akamai|"
                     r"google|facebook|twitter|cloudflare|adservice|adserver)", bare):
            continue
        if not re.match(r"^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$", bare):
            continue
        out.add(bare)
    return out


def crawl_one(nav_url):
    nav_host = (urlparse(nav_url).hostname or "").lower()
    nav_host = nav_host[4:] if nav_host.startswith("www.") else nav_host
    found = {}
    urls = [nav_url.rstrip("/") + "/" + p if p else nav_url for p in EXTRA_PATHS]
    for url in urls:
        html = fetch(url)
        if len(html) < 2000:
            continue
        for host in hosts_of(html, nav_host):
            found.setdefault(host, set()).add(url)
    return nav_host, found


def main():
    all_hosts = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for nav_host, found in pool.map(crawl_one, NAV_SITES):
            print(f"# {nav_host}: {len(found)} 域名", file=sys.stderr)
            for host, pages in found.items():
                all_hosts.setdefault(host, set()).update(pages)
    print(f"# 合计 {len(all_hosts)} 个唯一域名", file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(sorted(all_hosts), ensure_ascii=False))


if __name__ == "__main__":
    main()
