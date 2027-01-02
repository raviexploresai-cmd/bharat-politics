"""Join curated inputs into the JSON the site reads: people.json, tenures.json, images.json."""
import json, os, re, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from partymap import ROOT
C, D = ROOT + '/data/curated/', ROOT + '/src/data/'
load = lambda p, d=None: json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d
T, F = load(C + 'tenures-raw.json'), load(C + 'people-facts.json')
IMG = load(C + 'images-people.json', {})
over = load(C + 'people-overrides.json', {})

images = {}
for k, m in IMG.items():
    if os.path.exists(f'{ROOT}/public/img/people/{k}.webp'):
        images['p-' + k] = dict(id='p-' + k, src=f'/img/people/{k}.webp', subject=F.get(k, {}).get('name', k), kind='portrait', file=m['file'], page=m['page'], licence=m['licence'], licenceUrl=m['licenceUrl'], artist=m['artist'], credit=m['credit'], date=m['date'], desc=m['desc'], status='licence read from Commons between 24 and 28 Dec 2026', **({'cropped': True} if m.get('cropped') else {}))
for f in ('images-archive.json',):
    for k, m in (load(C + f, {}) or {}).items(): images[k] = m

people = []
for k, p in F.items():
    p = {**p, **over.get(k, {})}
    o = dict(id=k, name=p['name'])
    for a in ('born', 'birthPlace', 'died', 'deathPlace', 'edu', 'awards', 'desc', 'article', 'rev', 'asof', 'partyText', 'sort', 'note', 'known'):
        if p.get(a): o[a] = p[a]
    for a in ('birthPlace', 'deathPlace'):
        if o.get(a):
            s = re.sub(r'\((?:now|present-day|present day|currently|in present-day|then|today)[: ]*', '(now ', o[a])
            if s.count('(') > s.count(')'): s += ')'
            o[a] = s.replace('(now in ', '(now in ').strip()
    if 'p-' + k in images: o['img'] = f'/img/people/{k}.webp'
    people.append(o)
people.sort(key=lambda o: o['id'])
json.dump(people, open(D + 'people.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

notes = load(C + 'term-notes.json', {}) or {}
KNOWN = {l.split('\t')[0] for l in open(C + 'sources.tsv', encoding='utf-8')}
for f in sorted(glob.glob(C + 'term-notes/*.tsv')):
    for line in open(f, encoding='utf-8'):
        if line.strip() and not line.startswith(('#', 'unit-or-office')):
            u, per, st, ex, tx, src = (line.rstrip('\n').split('\t') + [''] * 6)[:6]
            notes[f'{u}|{per}|{st}'] = dict(exit=ex, note=tx, cites=[x if x in KNOWN else 'w:' + x for x in (y.strip() for y in src.split(';')) if x])
shifts = {}
for line in open(C + 'party-shifts.tsv', encoding='utf-8'):
    if line.strip() and not line.startswith(('#', 'unit\t')):
        u, per, st, first, sh = (line.rstrip('\n').split('\t') + [''])[:5]
        shifts[(u, per, st)] = (first, [x.strip().split(' ') for x in sh.split(';') if x.strip()])
out, used = [], set()
for t in T:
    t = {k: v for k, v in t.items() if v not in (None, [], '')}
    key = f"{t.get('unit') or t['office']}|{t['person']}|{t['start']}"
    if key in notes and t['office'] in ('chief-minister', 'prime-minister', 'president'):
        t.update({k: v for k, v in notes[key].items() if v}); used.add(key)
    sh = shifts.pop((t.get('unit'), t['person'], t['start']), None) if t['office'] == 'chief-minister' else None
    if sh:
        t['party'] = [sh[0]] + [x[1] for x in sh[1]]
        if sh[1]: t['shift'] = sh[1]
    out.append(t)
for k in shifts: print('!! party change without a term:', k)
for k in notes:
    if k not in used: print('!! note without a term:', k)
json.dump(out, open(D + 'tenures.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
P = load(D + 'parties.json')
json.dump({k: [v.get('abbr') or v['name'], v['name'], v['color']] + ([] if v.get('auto') else [1]) for k, v in P.items()}, open(ROOT + '/public/data/parties.json', 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
json.dump(list(images.values()), open(D + 'images.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(people), 'people;', sum(1 for p in people if p.get('img')), 'with a licensed portrait;', len(out), 'terms;', len(used), 'with notes;', len(images), 'image records')
import csv
hs = [{k: v for k, v in r.items() if v and v.strip()} for r in csv.DictReader(open(C + 'head-of-state-elections.tsv', encoding='utf-8'), delimiter='\t')]
json.dump(hs, open(D + 'head-of-state-elections.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
am = [{k: (int(v) if k in ('no', 'year') else v) for k, v in r.items() if v and v.strip()} for r in csv.DictReader(open(C + 'amendments.tsv', encoding='utf-8'), delimiter='\t')]
assert [a['no'] for a in am] == list(range(1, len(am) + 1)), 'amendments must run 1, 2, 3 ...'
json.dump(am, open(D + 'amendments.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
