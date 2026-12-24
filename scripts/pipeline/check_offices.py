"""Succession checks: gaps and overlaps in Chief Minister terms, compared with President's Rule."""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from partymap import ROOT
import wiki as w
T = json.load(open(ROOT + '/data/curated/tenures-raw.json')); P = json.load(open(ROOT + '/data/curated/people-raw.json'))
D = lambda s: datetime.date.fromisoformat(s if len(s) == 10 else s + '-15' if len(s) == 7 else s + '-07-01')
PR = json.load(open(ROOT + '/src/data/presidents-rule.json')) if os.path.exists(ROOT + '/src/data/presidents-rule.json') else []
def check(office, tol=3):
    U = {}
    for t in T:
        if t['office'] == office: U.setdefault(t.get('unit'), []).append(t)
    for u, L in U.items():
        L.sort(key=lambda t: t['start'])
        for a, b in zip(L, L[1:]):
            if a['end'] is None: print('OPEN before next', u, a['person'], a['start'], '->', b['person'], b['start']); continue
            g = (D(b['start']) - D(a['end'])).days
            if g < -1: print('OVERLAP', u, a['person'], a['end'], b['person'], b['start'], g)
            elif g > tol:
                cov = [p for p in PR if p['unit'] == u and p['start'] <= b['start'] and (p['end'] or '9') >= a['end']]
                c = sum((min(D(p['end'] or b['start']), D(b['start'])) - max(D(p['start']), D(a['end']))).days for p in cov)
                if g - c > tol: print('GAP', u, a['person'], a['end'], '->', b['person'], b['start'], g, 'days; President\'s Rule covers', c)
if __name__ == '__main__':
    for o in sys.argv[1:] or ['chief-minister']: print('##', o); check(o)
