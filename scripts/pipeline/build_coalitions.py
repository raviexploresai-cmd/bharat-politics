"""Coalition and outside-support arrangements in the Union ("india") and the states: data/curated/coalitions.tsv -> src/data/coalitions.json.

    build_coalitions.py

With the research snapshot given, each row is also checked: the articles named must exist and must mention every
partner by name or abbreviation. Rows are also compared with the Chief Minister table, so that no spell starts or
ends on a day when no ministry changed, unless a partner joined or left in mid-term.
"""
import csv, json, os, re, sys
from paths import WIKI_DB
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = ROOT + '/src/data/'
R = list(csv.DictReader(open(ROOT + '/data/curated/coalitions.tsv', encoding='utf8'), delimiter='\t', quoting=csv.QUOTE_NONE))
P = json.load(open(D + 'parties.json', encoding='utf8')); T = json.load(open(D + 'tenures.json', encoding='utf8')); PR = json.load(open(D + 'presidents-rule.json', encoding='utf8'))
bad, warn, out = [], [], {}
for n, r in enumerate(R, 2):
    ps = [p for p in r['parties'].split(',') if p]; w = f"{n} {r['unit']} {r['start']}"
    bad += [f'{w}: unknown party {p}' for p in ps if p not in P]
    if r['end'] and r['end'] <= r['start']: bad.append(w + ': ends before it starts')
    head = (lambda t: t['office'] == 'prime-minister') if r['unit'] == 'india' else (lambda t: t['office'] == 'chief-minister' and t.get('unit') == r['unit'])
    days = {d for t in T if head(t) for d in (t['start'], t.get('end'))} | {d for x in PR if x['unit'] == r['unit'] for d in (x['start'], x['end'])}
    for e in ('start', 'end'):
        if r[e] and r[e] not in days: warn.append(f'{w}: {e} {r[e]} is not a day on which the ministry changed')
    out.setdefault(r['unit'], []).append([r['start'], r['end'] or 0, r['name'], ps, r['note'], [s.strip() for s in r['src'].split(';')]])
for u, l in out.items():
    l.sort()
    bad += [f'{u}: {a[0]} overlaps {b[0]}' for a, b in zip(l, l[1:]) if not a[1] or a[1] > b[0]]
if os.path.exists(WIKI_DB):
    import duckdb
    db = duckdb.connect(WIKI_DB, read_only=True); names = sorted({s for l in out.values() for x in l for s in x[5]})
    text = {n: ' '.join(str(v) for v in v_) for n, *v_ in db.execute(f"select name, abstract, sections, tables, infoboxes from a where name in ({','.join('?' * len(names))})", names).fetchall()}
    warn += [f'article not found: {n}' for n in names if n not in text]
    for u, l in out.items():
        for x in l:
            t = ' '.join(text.get(s, '') for s in x[5])
            for p in [q for q in x[3] if q in P]:
                full, ab = P[p]['name'], P[p]['abbr']
                if not (re.search(re.escape(full), t, re.I) or re.search(r'(?<![A-Za-z])' + re.escape(ab) + r'(?![A-Za-z])', t)): warn.append(f'{u} {x[0]}: {full} is not named in {x[5]}')
json.dump(out, open(D + 'coalitions.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(R), 'rows for the Union and', len(out) - 1, 'states and territories')
for w in warn: print('CHECK', w)
for b in bad: print('BAD', b)
sys.exit(1 if bad else 0)
