import json
import subprocess
import concurrent.futures

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"

DOMAINS = """pornhub.com xvideos.com xhamster.com onlyfans.com superchatlive.com luxuretv.com
bakusai.com xhamster2.com hentaihaven.xxx f95zone.to hentairead.com spankbang.party dlsite.com
sexkomix2.com rutube.ru hentaiera.com xfree.com pornhat.com donmai.us upskirt.tv e621.net
po-kaki-to.com xnxx.tv gaymaletube.com xhspot.com ukdevilz.com pussyspace.com hentaicity.com
javhdporn.net xhamster19.com hqporner.com wnacg.com tik.porn melonstube.com nhentai.to
xxbrits.com xxxbule.com colliderporn.com thothd.com bestjavporn.com porntrex.com dinotube.com
hanime1.me allporncomic.com sexvid.xxx chochox.com cums.net xasiat.com hentaimama.io
lobstertube.com xxxbp.tv javtiful.com babepedia.com multporn.net pornzog.com hentaila.tv
maturetube.com candy.ai twidouga.net fanbox.cc darknessporn.com twpornstars.com kissjav.li
camstreams.tv fetlife.com theyarehuge.com vercomicsporno.com beeg.porn jable.tv xnxx2.com
rule34.world livedoor.biz superporn.com sxyprn.net xxxvideo.link xvideos3.com xhopen.com
thefap.net""".split()


def probe(domain):
    url = 'https://' + domain + '/'
    try:
        result = subprocess.run(
            ['curl', '-sL', '--max-time', '20', '-o', '-', '-w',
             '\n@@|%{http_code}|%{size_download}|%{url_effective}',
             '-A', UA, url],
            capture_output=True, timeout=35)
        out = result.stdout.decode('utf-8', 'replace')
        if '@@|' not in out:
            return domain, 'ERR', '0', '', ''
        body, meta = out.rsplit('\n@@|', 1)
        code, size, eff = meta.split('|')
        return domain, code, size, eff, body
    except Exception as exc:
        return domain, 'EXC', '0', '', str(exc)[:40]


def features(body):
    tags = []
    if '.m3u8' in body:
        tags.append('m3u8')
    if 'kt_player' in body:
        tags.append('kt_player')
    if 'wp-content' in body:
        tags.append('wordpress')
    if 'juicebox' in body:
        tags.append('juicebox')
    if '/sites/default/files' in body:
        tags.append('drupal')
    if 'data-original' in body:
        tags.append('lazyload')
    if '<video' in body:
        tags.append('video_tag')
    if 'Just a moment' in body:
        tags.append('cf_challenge')
    return tags


def main():
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for domain, code, size, eff, body in pool.map(probe, DOMAINS):
            tags = features(body) if code == '200' else []
            rows.append({'domain': domain, 'code': code, 'size': size,
                         'effective': eff[:90], 'features': tags})
            print(f"{domain:24s} {code:>4s} {size:>9s} {','.join(tags)}")
    print('\n@@JSON@@')
    print(json.dumps(rows, ensure_ascii=False))


if __name__ == '__main__':
    main()
