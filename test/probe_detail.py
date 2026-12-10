import re
import json
import subprocess
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

SITES = {
    'sexkomix2.com': 'https://sexkomix2.com/home/',
    'xnxx.tv': 'https://www.xnxx.com/',
    'xhspot.com': 'https://xhspot.com/',
    'pussyspace.com': 'https://www.pussyspace.com/',
    'xxbrits.com': 'https://www.xxbrits.com/',
    'xxxbule.com': 'https://www.xxxbule.com/',
    'hentaimama.io': 'https://hentaimama.io/',
    'hentaila.tv': 'https://hentaila.tv/',
    'twidouga.net': 'https://www.twidouga.net/',
    'twpornstars.com': 'https://www.twpornstars.com/',
    'kissjav.li': 'https://kissjav.li/',
    'camstreams.tv': 'https://camstreams.tv/',
    'theyarehuge.com': 'https://www.theyarehuge.com/',
    'superporn.com': 'https://www.superporn.com/',
    'xxxvideo.link': 'https://xxxvideo.link/xxxx/',
    'xhopen.com': 'https://xhopen.com/',
    'thefap.net': 'https://thefap.net/',
    'sexvid.xxx': 'https://www.sexvid.xxx/',
    'beeg.porn': 'https://beeg.porn/',
    'upskirt.tv': 'https://upskirt.tv/',
    'xxxbp.tv': 'https://xxxbp.tv/',
}


def fetch(url, timeout=25):
    try:
        result = subprocess.run(['curl', '-sL', '--max-time', str(timeout), '-A', UA, url],
                                capture_output=True, timeout=timeout + 10)
        return result.stdout.decode('utf-8', 'replace')
    except Exception:
        return ''


def candidate_links(body, home):
    """收集所有站内链接，按出现频次判断哪一类是详情页。"""
    hrefs = re.findall(r'href="([^"#?]{2,160})"', body)
    counts = {}
    for href in hrefs:
        if href.startswith('http'):
            if not href.startswith(home.split('/')[0] + '//' + home.split('/')[2]):
                continue
            path = '/' + href.split('/', 3)[3] if href.count('/') > 3 else '/'
        else:
            path = href
        if not path.startswith('/'):
            continue
        # 路径模板化：数字替换成 {n}，slug 替换成 {s}
        key = re.sub(r'/\d+', '/{n}', path)
        key = re.sub(r'/[a-z0-9][a-z0-9-]{6,}', '/{s}', key)
        if key.count('/') < 2:
            continue
        counts.setdefault(key, {'n': 0, 'example': path})
        counts[key]['n'] += 1
    return sorted(counts.items(), key=lambda kv: -kv[1]['n'])[:4]


def media_of(body):
    found = []
    if re.search(r'<source[^>]+src="[^"]+\.mp4', body):
        found.append('mp4_src')
    if 'video_url' in body or 'video_alt_url' in body:
        found.append('kvs_vars')
    if '.m3u8' in body:
        found.append('m3u8')
    if re.search(r'/sites/default/files/styles/(?:juicebox|gallery)', body):
        found.append('drupal_gallery')
    if re.search(r'(?:data-src|data-original)="[^"]+\.(?:jpg|png|webp)', body):
        found.append('lazy_img')
    if 'wp-content/uploads' in body:
        found.append('wp_uploads')
    if re.search(r'"(?:contentUrl|file)"\s*:\s*"', body):
        found.append('json_file')
    if re.search(r'<iframe[^>]+src="https?://[^"]+', body):
        found.append('iframe')
    return found


def inspect(item):
    domain, home = item
    body = fetch(home)
    if not body:
        return {'domain': domain, 'patterns': [], 'media': [], 'detail': ''}
    patterns = candidate_links(body, home)
    if not patterns:
        return {'domain': domain, 'patterns': [], 'media': [], 'detail': 'NO_PATTERN'}
    # 用最高频的模板挑一个真实链接
    top = patterns[0]
    detail = top[1]['example']
    if detail.startswith('/'):
        base = home.split('/', 3)
        detail = base[0] + '//' + base[2] + detail
    detail_body = fetch(detail)
    return {'domain': domain, 'patterns': [p[0] for p in patterns],
            'media': media_of(detail_body), 'detail': detail[:110]}


def main():
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for row in pool.map(inspect, SITES.items()):
            rows.append(row)
            print(f"{row['domain']:20s} media={','.join(row['media']):32s} {row['detail']}")
            print(f"{'':20s} patterns={row['patterns']}")
    print('\n@@JSON@@')
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == '__main__':
    main()
