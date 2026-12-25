"""Turns data/curated/events/*.tsv into src/data/events.json. Dates are checked against the cited article by the
research tool evcheck.py; this script checks structure only."""
import csv, glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TYPES = 'government election law constitution reorganisation movement conflict economy foreign court crisis party society'.split()
U = {u['id'] for u in json.load(open(ROOT + '/src/data/units.json'))}
KNOWN = {l.split('\t')[0] for l in open(ROOT + '/data/curated/sources.tsv', encoding='utf8')}
PEOPLE = {p['id'] for p in json.load(open(ROOT + '/src/data/people.json', encoding='utf8'))}
PARTIES = set(json.load(open(ROOT + '/src/data/parties.json', encoding='utf8')))


def linked(l):
    c, i = l.split('/', 1) if '/' in l else ('', l)
    if c == 'states': return i in U
    if c == 'people': return i in PEOPLE
    if c == 'parties': return i in PARTIES
    return os.path.exists(f'{ROOT}/src/content/{l}.md') or l in ('centre-state/presidents-rule', 'constitution/amendments', 'constitution/election-commission', 'parliament/officers')


out = []; bad = []; seen = set()
for f in sorted(glob.glob(ROOT + '/data/curated/events/*.tsv')):
    for n, r in enumerate(csv.DictReader(open(f, encoding='utf8'), delimiter='\t', quoting=csv.QUOTE_NONE), 2):
        where = f'{os.path.basename(f)}:{n}'
        if not re.fullmatch(r'\d{4}(-\d\d(-\d\d)?)?', r['date'] or ''): bad.append(where + ' date ' + str(r['date']))
        if r['type'] not in TYPES: bad.append(where + ' type ' + str(r['type']))
        units = [u for u in (r['units'] or '').split(',') if u]
        bad += [f'{where} unit {u}' for u in units if u not in U]
        if not r['src']: bad.append(where + ' has no source')
        if r['link'] and not linked(r['link']): bad.append(where + ' link ' + r['link'])
        i = r['date'] + '-' + re.sub(r'[^a-z0-9]+', '-', r['title'].lower()).strip('-')[:60].rstrip('-')
        if i in seen: bad.append(where + ' repeats ' + i)
        seen.add(i)
        curl = lambda s: re.sub(r'(^|[\s(])"', r'\1“', s).replace('"', '”').replace("'", '’')
        e = dict(id=i, date=r['date'], title=curl(r['title']), type=r['type'], text=curl(r['text'] or ''))
        if units: e['units'] = units
        if 'state' in os.path.basename(f): e['local'] = 1
        if r['link']: e['link'] = r['link']
        e['cites'] = [x if x in KNOWN or re.match(r'(w|s|eci)[-:]', x) else 'w:' + x for x in (y.strip() for y in r['src'].split(';')) if x]
        out.append(e)
out.sort(key=lambda e: (e['date'].ljust(10, '~'), e['title']))
json.dump(out, open(ROOT + '/src/data/events.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(out), 'events,', sum('local' in e for e in out), 'state-level')
for b in bad: print('BAD', b)
sys.exit(1 if bad else 0)
