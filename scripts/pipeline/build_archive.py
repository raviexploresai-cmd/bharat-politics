"""Archive pictures: joins the curated captions in data/curated/archive.tsv with the licence
record read from Wikimedia Commons, saves resized copies and writes images-archive.json.

    python build_archive.py <arch-meta.json> <exact-meta.json>

`key` in archive.tsv is x:<name> for a file chosen by name, a:<article> for the lead picture of
an article. Pictures are saved at two widths (640 and at most 1280 pixels).
"""
import csv, io, json, os, subprocess, sys, time

UA = 'static-site-image-fetch/1.0 (batch licence lookup)'
OUT = 'public/img/archive'


def curl(u, tries=3):
    for a in range(tries):
        r = subprocess.run(['curl', '-sfL', '-A', UA, '-m', '60', u], capture_output=True)
        if r.returncode == 0: return r.stdout
        time.sleep(2 * (a + 1))


def sized(m):
    """Address of a scaled copy on the thumbnail host, which is not throttled like full-size originals."""
    p = m['thumb'].split('?')[0]
    if '/thumb/' in p: return p
    w = max([b for b in (250, 330, 500, 960, 1280) if b < m['w']], default=0)
    if not w: return p
    head, tail = p.split('/commons/'); name = tail.rsplit('/', 1)[1]
    return f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{tail}/{w}px-{name}"


def main(archf, exactf):
    from PIL import Image, ImageOps
    A = json.load(open(archf)); X = json.load(open(exactf)); os.makedirs(OUT, exist_ok=True)
    recs, failed = {}, []
    for r in csv.DictReader(open('data/curated/archive.tsv', encoding='utf-8'), delimiter='\t'):
        kind, key = r['key'].split(':', 1)
        m = X.get(key) if kind == 'x' else A.get('w:' + key)
        if not m: failed.append(r['id'] + ' (no licence record)'); continue
        big, small = f"{OUT}/{r['id']}.webp", f"{OUT}/{r['id']}-640.webp"
        if not os.path.exists(big):
            b = curl(sized(m))
            if not b: failed.append(r['id']); continue
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB')
            if max(im.size) > 1280: im.thumbnail((1280, 1280), Image.LANCZOS)
            im.save(big, 'WEBP', quality=72, method=5)
            s = im.copy()
            if s.width > 640: s = s.resize((640, round(s.height * 640 / s.width)), Image.LANCZOS)
            s.save(small, 'WEBP', quality=70, method=5)
        w, h = Image.open(big).size
        recs[r['id']] = dict(id=r['id'], src='/' + big.split('/', 1)[1], small='/' + small.split('/', 1)[1], kind='archive', subject=r['subject'], alt=r['alt'], caption=r['subject'], context=r['context'], note=r['note'],
                             date=r['date'], place=r['place'], theme=r['theme'], related=r['related'], w=w, h=h, file=m['file'], page=m['page'], licence=m['licence'], licenceUrl=m['licenceUrl'],
                             artist=m['artist'], credit=m['credit'], original=dict(w=m['w'], h=m['h'], date=m['date'], desc=m['desc']), status='licence read from Commons on 24 Dec 2026')
    json.dump(recs, open('data/curated/images-archive.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(recs), 'archive pictures;', 'failed:', failed)


if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
