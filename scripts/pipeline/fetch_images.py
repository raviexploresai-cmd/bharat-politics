"""Licence metadata and resized copies for Wikimedia Commons pictures.

    python fetch_images.py meta  <list.json> <meta.json>       licence, author, date, description per file
    python fetch_images.py get   <meta.json> <outdir> <width>  resized WebP copies for accepted licences

list.json maps a local id to a Commons file name or upload.wikimedia.org URL. Only files whose
Commons licence allows free reuse are kept; the rest are listed as rejected with the reason.
"""
import concurrent.futures as cf, html, io, json, os, re, subprocess, sys, time, urllib.parse
UA = 'static-site-image-fetch/1.0 (batch licence lookup)'
API = 'https://commons.wikimedia.org/w/api.php'
OK = re.compile(r'^(public domain|pd|cc0|cc[- ]by([- ]sa)?[- ]?[0-9.]*|attribution|godl|no restrictions|gfdl|copyrighted free use)', re.I)


def curl(args):
    for a in range(4):
        r = subprocess.run(['curl', '-sfL', '-A', UA, '-m', '60', *args], capture_output=True)
        if r.returncode == 0: return r.stdout
        time.sleep(1.5 * (a + 1))
    return None


def fname(s):
    if s.startswith('http'):
        if '/commons/' not in s: return None
        p = s.split('/commons/')[1].split('/')
        s = p[3] if p[0] == 'thumb' else p[-1]
    return urllib.parse.unquote(s).replace('File:', '').replace('_', ' ')


def text(v): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', v or ''))).strip()


def meta(lst, out, width=640):
    L = json.load(open(lst)); M = {k: fname(v) for k, v in L.items()}
    names = sorted({v for v in M.values() if v}); info = {}
    def batch(b):
        q = dict(action='query', format='json', prop='imageinfo', titles='|'.join('File:' + x for x in b), iiprop='url|size|mime|extmetadata', iiurlwidth=str(width), iiextmetadatafilter='LicenseShortName|License|LicenseUrl|Artist|Credit|DateTimeOriginal|ImageDescription|UsageTerms|AttributionRequired|Restrictions|Permission', redirects='1')
        r = curl(['--data', urllib.parse.urlencode(q), API])
        return b, json.loads(r) if r else {}
    with cf.ThreadPoolExecutor(3) as ex:
        for b, j in ex.map(batch, [names[i:i + 40] for i in range(0, len(names), 40)]):
            qy = j.get('query', {}); norm = {}
            for k in ('normalized', 'redirects'):
                for n in qy.get(k, []): norm[n['from']] = n['to']
            pages = {p['title']: p for p in qy.get('pages', {}).values()}
            for x in b:
                t = 'File:' + x
                for _ in range(3): t = norm.get(t, t)
                p = pages.get(t) or {}
                if p.get('imageinfo'): info[x] = (t, p['imageinfo'][0])
    res = {}; bad = {}
    for k, f in M.items():
        if not f: bad[k] = 'not on Commons: ' + str(L[k])[:120]; continue
        if f not in info: bad[k] = 'missing on Commons: ' + f; continue
        t, i = info[f]; e = {a: text(b.get('value')) for a, b in i.get('extmetadata', {}).items()}
        lic = e.get('LicenseShortName', '')
        o = dict(file=t.replace('File:', ''), page='https://commons.wikimedia.org/wiki/' + urllib.parse.quote(t.replace(' ', '_')), licence=lic, licenceUrl=e.get('LicenseUrl', ''), artist=e.get('Artist', '')[:200], credit=e.get('Credit', '')[:260],
                 date=e.get('DateTimeOriginal', '')[:80], desc=e.get('ImageDescription', '')[:400], w=i['width'], h=i['height'], thumb=i.get('thumburl') or i['url'], restrictions=e.get('Restrictions', ''))
        if not OK.search(lic): bad[k] = 'licence not accepted: ' + lic; continue
        res[k] = o
    json.dump(res, open(out, 'w'), ensure_ascii=False, indent=0); json.dump(bad, open(out.replace('.json', '-rejected.json'), 'w'), ensure_ascii=False, indent=0)
    from collections import Counter
    print(len(res), 'accepted', len(bad), 'rejected', Counter(o['licence'] for o in res.values()).most_common(20)); print(Counter(v.split(':')[0] for v in bad.values()))


def get(metaf, outdir, width, quality=74):
    from PIL import Image, ImageOps
    M = json.load(open(metaf)); os.makedirs(outdir, exist_ok=True)
    def one(kv):
        k, o = kv; dst = f'{outdir}/{k}.webp'
        if os.path.exists(dst): return k, 'have'
        b = curl([o['thumb']])
        if not b: return k, 'FAIL'
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB')
        except Exception as ex: return k, 'BAD ' + str(ex)[:60]
        if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=quality, method=4); return k, 'ok'
    with cf.ThreadPoolExecutor(int(os.environ.get("JOBS", 4))) as ex: R = list(ex.map(one, M.items()))
    from collections import Counter
    print(Counter(r[1].split()[0] for r in R), [r for r in R if r[1] not in ('ok', 'have')][:20])


if __name__ == '__main__':
    if sys.argv[1] == 'meta': meta(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 640)
    else: get(sys.argv[2], sys.argv[3], int(sys.argv[4]))
