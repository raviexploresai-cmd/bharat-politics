"""data/curated/presidents-rule.tsv -> src/data/presidents-rule.json, compared with the source table."""
import csv, json, os, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from partymap import ROOT
rows = list(csv.DictReader(open(ROOT + '/data/curated/presidents-rule.tsv'), delimiter='\t', quoting=csv.QUOTE_NONE))
D = datetime.date.fromisoformat
out = []
for r in sorted(rows, key=lambda r: (r['start'], r['unit'])):
    assert D(r['end']) > D(r['start']), r
    out.append(dict(id=f"pr-{r['unit']}-{r['start']}", unit=r['unit'], start=r['start'], end=r['end'], days=(D(r['end']) - D(r['start'])).days, kind=r['kind'], reason=r['reason']))
json.dump(out, open(ROOT + '/src/data/presidents-rule.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'proclamations')
if '--check' in sys.argv:
    import wiki as w
    M = {'Andhra State': 'andhra-state', 'Goa, Daman and Diu': 'goa-daman-and-diu', 'Jammu and Kashmir (State)': 'jammu-and-kashmir', 'Jammu and Kashmir (Union Territory)': 'jammu-and-kashmir', 'Patiala and East Punjab States Union': 'pepsu'}
    S = {}
    for r in w.tables("President's rule")[0]['rows']:
        c = [w.cell(x) for x in r]; u = M.get(c[0], w.slug(c[0])); S.setdefault(u, []).append((c[2], c[3]))
    for u, L in S.items():
        for a, b in L:
            m = [o for o in out if o['unit'] == u and abs((D(o['start']) - D(a)).days) <= 5]
            if not m: print('in source, not here:', u, a, b)
            elif abs((D(m[0]['end']) - D(b)).days) > 3 or m[0]['start'] != a: print('differs', u, (a, b), (m[0]['start'], m[0]['end']))
    for o in out:
        if not any(abs((D(o['start']) - D(a)).days) <= 5 for a, b in S.get(o['unit'], [])): print('here, not in source:', o['unit'], o['start'])
