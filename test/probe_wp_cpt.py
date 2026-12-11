"""探测 WordPress 站点的自定义内容类型，找漫画/图集/视频类 CPT。

Madara（漫画主题）、WP Manga、各类视频站都会注册自定义 post type，
正文和图片往往在这些 CPT 里，而不是默认的 posts。
"""
import json
import subprocess
import sys
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

# 值得尝试的内容型 CPT
WANTED = {
    "wp-manga", "manga", "chapter", "comic", "comics", "gallery", "galleries",
    "video", "videos", "movie", "movies", "jav", "hentai", "doujin", "post",
    "portfolio", "item", "items", "photo", "photos", "image", "images",
    "album", "albums", "series", "episode", "episodes", "release", "releases",
}


def fetch(url, timeout=18):
    try:
        result = subprocess.run(
            ["curl", "-sL", "--max-time", str(timeout), "-A", UA,
             "-H", "Accept: application/json", url],
            capture_output=True, timeout=timeout + 8)
        return result.stdout.decode("utf-8", "replace")
    except Exception:
        return ""


def inspect(domain):
    row = {"domain": domain, "types": [], "usable": []}
    data = fetch("https://" + domain + "/wp-json/wp/v2/types")
    try:
        types = json.loads(data)
        if not isinstance(types, dict):
            return row
        row["types"] = [k for k in types if k not in ("page", "attachment", "nav_menu_item",
                                                     "wp_block", "wp_template", "wp_template_part",
                                                     "wp_navigation", "wp_global_styles")]
    except Exception:
        return row
    # 对每个内容型 CPT 拉一条，看有没有可用内容
    for cpt in row["types"]:
        if cpt not in WANTED:
            continue
        sample = fetch(f"https://{domain}/wp-json/wp/v2/{cpt}?per_page=1")
        try:
            rows = json.loads(sample)
            if isinstance(rows, list) and rows:
                content = (rows[0].get("content") or {}).get("rendered", "")
                title = (rows[0].get("title") or {}).get("rendered", "")
                has_img = "<img" in content
                has_vid = ".mp4" in content or ".m3u8" in content
                row["usable"].append({"cpt": cpt, "img": has_img, "video": has_vid,
                                      "title": title[:40]})
        except Exception:
            pass
    return row


def main():
    domains = [line.strip() for line in sys.stdin if line.strip()]
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        for row in pool.map(inspect, domains):
            rows.append(row)
            if row["usable"]:
                detail = "; ".join(f"{u['cpt']}(img={u['img']},vid={u['video']})" for u in row["usable"])
                print(f"{row['domain']:32s} types={','.join(row['types'])[:60]:60s} {detail}",
                      file=sys.stderr)
    print("\n@@JSON@@")
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == "__main__":
    main()
