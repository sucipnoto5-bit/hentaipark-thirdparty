"""从种子站首页外链扩域名池。

种子从 stdin 读取（每行一个 https URL）。对每个种子抓首页，提取外链域名，
把「域名 -> 来源站」的 JSON 打到 stdout，由调用方做池去重。
"""
import json
import re
import subprocess
import sys
import concurrent.futures
from urllib.parse import urlparse

UA = "Mozilla/5.0 (Linux; Android 14, Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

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
    "adtng.com", "trafficstars.com", "pornhub.com", "xvideos.com",
    "s.xlink3.com", "xlink3.com", "exosrv.com",
}


def fetch(url, timeout=15):
    try:
        r = subprocess.run(["curl", "-sL", "--max-time", str(timeout), "-A", UA, url],
                           capture_output=True, timeout=timeout + 8)
        return r.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def hosts_of(html, own):
    out = set()
    for href in re.findall(r'href="(https?://[^"#?\s]{4,220})"', html):
        try:
            host = (urlparse(href).hostname or "").lower().strip(".")
        except Exception:
            continue
        bare = host[4:] if host.startswith("www.") else host
        if not bare or bare == own or bare in SKIP:
            continue
        if re.search(r"(cdn|static|img\d|image|assets|fonts|jsdelivr|cloudfront|akamai|"
                     r"google|facebook|twitter|cloudflare|adservice|adserver)", bare):
            continue
        if not re.match(r"^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$", bare):
            continue
        out.add(bare)
    return out


def one(url):
    own = (urlparse(url).hostname or "").lower()
    own = own[4:] if own.startswith("www.") else own
    html = fetch(url)
    if len(html) < 2000:
        return own, set(), 0
    return own, hosts_of(html, own), len(html)


seeds = [l.strip() for l in sys.stdin if l.strip()]
found = {}
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
    for own, hosts, size in pool.map(one, seeds):
        print(f"# {own}: {len(hosts)} 外链 ({size}B)", file=sys.stderr, flush=True)
        for h in hosts:
            found.setdefault(h, set()).add(own)

print(f"# 合计 {len(found)} 域名", file=sys.stderr)
print(json.dumps({h: sorted(found[h]) for h in found}, ensure_ascii=False))
