"""Person records: life dates, places, parties and picture file names from article infoboxes.

Writes data/curated/people-facts.json. Editorial biographies live in src/content/people.
"""
import csv, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki as w
from partymap import ROOT, registry
import build_offices as bo
bo.miss.clear()
MONTH = '(January|February|March|April|May|June|July|August|September|October|November|December)'


def life(v):
    """date, place from a Born/Died value."""
    v = v.replace('\xa0', ' ')
    d = None
    m = re.search(r'\((\d{4}-\d\d-\d\d)\)', v)
    if m: d = m.group(1)
    if not d:
        m = re.search(r'(\d{1,2}) ' + MONTH + r',? (\d{4})', v)
        if m: d = f"{m.group(3)}-{w.MON[m.group(2).lower()]:02d}-{int(m.group(1)):02d}"
    if not d:
        m = re.search(MONTH + r' (\d{1,2}),? (\d{4})', v)
        if m: d = f"{m.group(3)}-{w.MON[m.group(1).lower()]:02d}-{int(m.group(2)):02d}"
    if not d:
        m = re.search(MONTH + r' (\d{4})', v)
        if m: d = f"{m.group(2)}-{w.MON[m.group(1).lower()]:02d}"
    if not d:
        m = re.search(r'\b(1[789]\d\d|20[012]\d)\b', v)
        if m: d = m.group(1)
    t = re.split(r'\(aged?[^)]*\)|\(\d{4}-\d\d-\d\d\)\s*|\b(?:1[789]\d\d|20[012]\d)\b(?!-)', v)
    place = re.sub(r'\s+', ' ', t[-1]).strip(' ,;)(') if len(t) > 1 else ''
    place = re.sub(r'^\(?age[^)]*\)?', '', place).strip(' ,;)(')
    if len(place) > 110 or not re.search('[A-Za-z]{3}', place): place = ''
    return d, place


def facts(article):
    r = w.get(article, 'name,description,abstract,url,rev,qid,image,date_modified')
    if not r: return None
    o = dict(article=r['name'], url=r['url'], rev=r['rev'], qid=r['qid'], asof=str(r['date_modified'])[:10], desc=r['description'] or '')
    if r['image']: o['image'] = r['image']
    P = []
    for sec, lab, v in w.infobox_items(article):
        l = lab.lower()
        if l == 'born' and 'born' not in o:
            o['born'], o['birthPlace'] = life(v)
        elif l == 'died' and 'died' not in o:
            o['died'], o['deathPlace'] = life(v)
        elif l in ('party', 'political party', 'other political affiliations'): P.append(v)
        elif l in ('education', 'alma mater') and len(v) < 200: o.setdefault('edu', v)
        elif l in ('awards',) and len(v) < 200: o.setdefault('awards', v)
    if P: o['partyText'] = P[:3]
    return {k: v for k, v in o.items() if v}


if __name__ == '__main__':
    people = json.load(open(ROOT + '/data/curated/people-raw.json'))
    # People who never held one of the tabulated offices but matter to the articles.
    with open(ROOT + '/data/curated/people-extra.tsv', encoding='utf-8') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            if r['id'] in people: sys.exit('people-extra.tsv repeats ' + r['id'])
            people[r['id']] = dict(id=r['id'], name=r['name'], article=r['article'], known=r['known'])
    out = {}
    for k, p in people.items():
        f = facts(p['article']) if p['article'] else None
        out[k] = dict(id=k, name=p['name'], **({'known': p['known']} if p.get('known') else {}), **({kk: vv for kk, vv in (f or {}).items()}))
    json.dump(out, open(ROOT + '/data/curated/people-facts.json', 'w'), ensure_ascii=False, indent=0)
    n = len(out)
    print(n, 'people;', *(f"{k}: {sum(1 for o in out.values() if o.get(k))};" for k in ('article', 'born', 'birthPlace', 'died', 'image', 'edu', 'partyText')))
