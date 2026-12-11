"""并发深爬导航站：sitemap 与分页都用线程池抓取。

相比串行版本，每个站点的页面并发抓取，单站上限 120 个页面，总超时可控。
域名池输出到 stdout。
"""
import json
import re
import subprocess
import sys
import concurrent.futures
from urllib.parse import urlparse

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

NAV_SITES = [
    "https://pornlist.org/",
    "https://thebestporn.com/",
    "https://adultlist.net/",
    "https://theporndude.com/",
    "https://toppornsites.net/",
    "https://bestpornsites.net/",
    "https://porngeek.com/",
    "https://thebestfetishsites.com/",
    "https://thepornlist.net/",
    "https://weknowporn.com/",
    "https://onlybestsex.com/",
    "https://pornsitesnow.com/",
    "https://rankedpornsites.com/",
    "https://thepornmap.com/",
    "https://blackpornsites.net/",
    "https://bestmaturepornsites.com/",
    "https://bestjapanesepornsites.com/",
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
    "realsrv.com", "tsyndicate.com", "magsrv.com", "adspyglass.com",
}

MAX_PAGES_PER_SITE = 120


def fetch(url, timeout=12):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
            capture_output=True, timeout=timeout + 6)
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


def sitemap_pages(nav_url):
    """从 sitemap 索引拿子页面，最多 MAX_PAGES_PER_SITE 个。"""
    pages = []
    for name in ("sitemap_index.xml", "sitemap.xml", "wp-sitemap.xml"):
        xml = fetch(nav_url.rstrip("/") + "/" + name, timeout=15)
        if len(xml) < 200:
            continue
        locs = [loc.strip() for loc in re.findall(r"<loc>([^<]+)</loc>", xml)]
        subs = [loc for loc in locs if loc.endswith(".xml") or loc.endswith(".gz")]
        direct = [loc for loc in locs if loc not in subs]
        pages.extend(direct[:MAX_PAGES_PER_SITE])
        # 只展开前两个子 sitemap，避免爆炸
        for sub in subs[:2]:
            sub_xml = fetch(sub, timeout=15)
            pages.extend(loc.strip() for loc in re.findall(r"<loc>([^<]+)</loc>", sub_xml))
        break
    return pages[:MAX_PAGES_PER_SITE]


def crawl_one(nav_url):
    nav_host = (urlparse(nav_url).hostname or "").lower()
    nav_host = nav_host[4:] if nav_host.startswith("www.") else nav_host
    found = {}
    urls = [nav_url]
    for pattern in ("page/{n}/", "?page={n}", "?paged={n}"):
        for n in (2, 3):
            urls.append(nav_url.rstrip("/") + "/" + pattern.format(n=n))
    urls.extend(sitemap_pages(nav_url))
    urls = urls[:MAX_PAGES_PER_SITE]

    def grab(url):
        html = fetch(url)
        return url, hosts_of(html, nav_host) if len(html) > 2000 else set()

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for url, hosts in pool.map(grab, urls):
            for host in hosts:
                found.setdefault(host, set()).add(url)
    return nav_host, found


def main():
    all_hosts = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for nav_host, found in pool.map(crawl_one, NAV_SITES):
            print(f"# {nav_host}: {len(found)} 域名", file=sys.stderr)
            for host, pages in found.items():
                all_hosts.setdefault(host, set()).update(pages)
    print(f"# 合计 {len(all_hosts)} 个唯一域名", file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(sorted(all_hosts), ensure_ascii=False))


if __name__ == "__main__":
    main()
