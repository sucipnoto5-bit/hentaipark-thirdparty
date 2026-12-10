"""批量探测域名：可达性 + 平台特征（KVS / WordPress / Drupal / 图集）。

域名列表从 stdin 逐行读取，结果 JSON 输出到 stdout。
"""
import json
import subprocess
import sys
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"


def probe(domain):
    url = "https://" + domain + "/"
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", "15", "-o", "-", "-w",
             "\n@@|%{http_code}|%{size_download}|%{url_effective}", "-A", UA, url],
            capture_output=True, timeout=25)
        out = result.stdout.decode("utf-8", "replace")
        if "@@|" not in out:
            return domain, "ERR", "0", "", ""
        body, meta = out.rsplit("\n@@|", 1)
        code, size, eff = meta.split("|")
        return domain, code, size, eff, body
    except Exception:
        return domain, "EXC", "0", "", ""


def features(body):
    tags = []
    if "list_videos" in body and ("/get_file/" in body or "/latest-updates/" in body):
        tags.append("kvs")
    if "video_url" in body:
        tags.append("kvs_vars")
    if ".m3u8" in body:
        tags.append("m3u8")
    if "/wp-content/" in body:
        tags.append("wordpress")
    if "/sites/default/files" in body:
        tags.append("drupal")
    if "juicebox" in body:
        tags.append("juicebox")
    if "Just a moment" in body:
        tags.append("cf_turnstile")
    if "Attention Required" in body:
        tags.append("cf_blocked")
    return tags


def main():
    domains = [line.strip() for line in sys.stdin if line.strip()]
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for domain, code, size, eff, body in pool.map(probe, domains):
            tags = features(body) if code == "200" else []
            rows.append({"domain": domain, "code": code, "size": int(size or 0),
                         "effective": eff[:80], "features": tags})
    ok = [r for r in rows if r["code"] == "200" and r["size"] > 5000]
    kvs = [r for r in ok if "kvs" in r["features"] or "kvs_vars" in r["features"]]
    print(f"# 总计 {len(rows)}，200 且非空 {len(ok)}，KVS {len(kvs)}", file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == "__main__":
    main()
