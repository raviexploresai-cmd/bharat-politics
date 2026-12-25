"""Polling dates of assembly elections, read from the infobox of the matching Wikipedia article.

    build_ae_dates.py  ->  src/data/elections/assembly-dates.json   {"bihar-2020": ["2020-11-07", "28 October – 7 November 2020", "2020 Bihar Legislative Assembly election"]}

The date kept is the last day of polling. Elections without a dated article are left out and shown by year only.
Two corrections are applied. The infoboxes are wrong for about one election in ten: day and month exchanged, or the day the
votes were counted or the ministry took office given as the polling day. data/curated/assembly-dates-fix.tsv replaces those
dates and says where each new one comes from. "-" removes a date on which the sources disagree. The first state elections
were held with the general election that ended on 21 February 1952; many articles give a day in March 1952, which cannot be
a polling day, so those elections get the closing day of the general election.
"""
import duckdb, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from paths import WIKI_DB
db = duckdb.connect(WIKI_DB, read_only=True)
A = json.load(open(ROOT + '/src/data/elections/assembly.json')); U = {u['id']: u['name'] for u in json.load(open(ROOT + '/src/data/units.json'))}
OLD = {'odisha': ['Orissa', 'Odisha'], 'tamil-nadu': ['Madras', 'Tamil Nadu', 'Madras State'], 'karnataka': ['Mysore State', 'Karnataka', 'Mysore'], 'uttarakhand': ['Uttaranchal', 'Uttarakhand'], 'puducherry': ['Pondicherry', 'Puducherry'], 'kerala': ['Kerala'],
       'bombay-state': ['Bombay', 'Bombay State'], 'madras-state': ['Madras', 'Madras State'], 'mysore-state': ['Mysore', 'Mysore State'], 'hyderabad-state': ['Hyderabad', 'Hyderabad State'], 'pepsu': ['PEPSU', 'Patiala & East Punjab States Union', 'Patiala and East Punjab States Union'],
       'goa': ['Goa', 'Goa, Daman and Diu', 'Goa, Daman & Diu'], 'goa-daman-and-diu': ['Goa, Daman and Diu', 'Goa, Daman & Diu', 'Goa'], 'jammu-and-kashmir': ['Jammu and Kashmir', 'Jammu & Kashmir'], 'andhra-state': ['Andhra', 'Andhra State'], 'saurashtra': ['Saurashtra'], 'ajmer': ['Ajmer'], 'bhopal': ['Bhopal'], 'coorg': ['Coorg']}
key = lambda a: f"{a['u']}-{a.get('key') or a['year']}"


def titles(a):
    ys = {str(a['year'])} | ({'1952', '1951–52', '1951'} if a['year'] in (1951, 1952) else set())
    if a.get('key'): ys |= {'February ' + a['key'][:4]} if a['key'].endswith('-02') else set()
    return ([a['wiki']] if a.get('wiki') else []) + [f'{y} {n} Legislative Assembly election' for y in ys for n in OLD.get(a['u'], [U[a['u']]])]


want = {key(a): titles(a) for a in A}; names = sorted({t for v in want.values() for t in v})
rows = dict(db.execute(f"select name, infoboxes from a where name in ({','.join('?' * len(names))})", names).fetchall())
M = 'January February March April May June July August September October November December'.split(); mon = '|'.join(M)


def dates(x, out):
    if isinstance(x, dict):
        for k in ('name', 'value'):
            v = x.get(k)
            if isinstance(v, str) and len(v) < 120 and re.search(rf'({mon})\s*,?\s*\d{{4}}', v): out.append(v)
        for v in x.values(): dates(v, out)
    elif isinstance(x, list):
        for v in x: dates(v, out)
    return out


def last(s, ok):
    if 'since' in s: return None
    s = re.sub(r'\(\d{4}-\d\d-\d\d\)', '', s); d = [x for x in re.findall(rf'(\d{{1,2}})(?:st|nd|rd|th)?\s+({mon})\s*,?\s*(\d{{4}})', s) if ok(int(x[2]))]
    if d: return max(f'{y}-{M.index(m) + 1:02d}-{int(q):02d}' for q, m, y in d)
    d = [x for x in re.findall(rf'({mon})\s*,?\s*(\d{{4}})', s) if ok(int(x[1]))]
    return max(f'{y}-{M.index(m) + 1:02d}' for m, y in d) if d else None


out, none, odd = {}, [], []
for a in A:
    k = key(a); got = None
    for t in want[k]:
        if t not in rows or not rows[t]: continue
        for s in dates(json.loads(rows[t]) if isinstance(rows[t], str) else rows[t], []):
            d = last(s, lambda y: abs(y - a['year']) <= (1 if a['year'] in (1951, 1952) else 0))
            if d: got = [d, re.sub(r'\s*\(\d{4}-\d\d-\d\d\)', '', s).strip(), t]; break
            if d: odd.append((k, s))
        if got: break
    if got: out[k] = got
    else: none.append(k)
    if a['year'] == 1951 and a['u'] != 'jammu-and-kashmir' and (not got or got[0] > '1952-02-10'):
        out[k] = ['1952-02-21', 'with the first general election, 25 October 1951 – 21 February 1952', '1951–52 Indian general election']
fixes = [r.rstrip('\n').split('\t') for r in open(ROOT + '/data/curated/assembly-dates-fix.tsv', encoding='utf8')][1:]
for k, day, text, why, *article in fixes:
    assert k in {key(a) for a in A} and why, k
    if day == '-': out.pop(k, None); continue   # the sources disagree: show the year only
    out[k] = [day, text, article[0] if article else (out.get(k) or [0, 0, ''])[2]]
none = [key(a) for a in A if key(a) not in out]
json.dump(out, open(ROOT + '/src/data/elections/assembly-dates.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(out), 'dated;', len(none), 'without a date:', none); print('other years found:', odd[:12])
