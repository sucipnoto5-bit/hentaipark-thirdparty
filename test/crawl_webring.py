"""以已有 KVS 站点首页为入口，抓外链域名，找出域名池之外的新站。

输出到 stdout 的 @@JSON@@ 之后，同时写 /tmp/webring_new.txt。
"""
import json
import re
import subprocess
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


def one(row):
    key, url = row.split("\t")
    own = (urlparse(url).hostname or "").lower()
    own = own[4:] if own.startswith("www.") else own
    html = fetch(url)
    if len(html) < 2000:
        return own, set(), 0
    return own, hosts_of(html, own), len(html)


rows = [l for l in open("/tmp/kvs_home_urls.txt").read().splitlines() if l.strip()]
found = {}
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
    for own, hosts, size in pool.map(one, rows):
        print(f"# {own}: {len(hosts)} 外链 ({size}B)", flush=True)
        for h in hosts:
            found.setdefault(h, set()).add(own)

# 已知域名池
known = set()
try:
    raw = open("/tmp/crawl_out.json", encoding="utf-8").read()
    raw = raw.split("@@JSON@@", 1)[-1]
    known |= set(json.loads(raw).keys())
except Exception as e:
    print("# crawl_out 读取失败", e)
for line in open("/tmp/deep_fresh.txt", encoding="utf-8"):
    if line.strip():
        known.add(line.strip())
for line in open("/tmp/kvs_home_urls.txt", encoding="utf-8"):
    if "\t" in line:
        h = (urlparse(line.split("\t")[1].strip()).hostname or "").lower()
        known.add(h[4:] if h.startswith("www.") else h)

new = sorted(h for h in found if h not in known)
print(f"# 合计 {len(found)} 域名，池外 {len(new)}", flush=True)
print("@@JSON@@")
print(json.dumps({h: sorted(found[h]) for h in new}, ensure_ascii=False))
# 池外域名清单由调用方从 stdout 的 JSON 里取，脚本本身不落盘。
