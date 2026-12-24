"""data/curated/units.tsv -> src/data/units.json (current and former states and Union Territories)."""
import csv, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from partymap import ROOT
sys.path.insert(0, os.path.join(ROOT, 'data', 'curated'))
END = {'ajmer': '1956-11-01', 'andhra-state': '1956-11-01', 'bhopal': '1956-11-01', 'bilaspur': '1954-07-01', 'bombay-state': '1960-05-01', 'coorg': '1956-11-01', 'hyderabad-state': '1956-11-01', 'kutch': '1956-11-01', 'madhya-bharat': '1956-11-01',
       'madras-state': '1969-01-14', 'mysore-state': '1956-11-01', 'pepsu': '1956-11-01', 'saurashtra': '1956-11-01', 'travancore-cochin': '1956-11-01', 'vindhya-pradesh': '1956-11-01', 'goa-daman-and-diu': '1987-05-30', 'daman-and-diu': '2020-01-26', 'dadra-and-nagar-haveli': '2020-01-26'}
INTO = {'ajmer': ['rajasthan'], 'andhra-state': ['andhra-pradesh'], 'bhopal': ['madhya-pradesh'], 'bilaspur': ['himachal-pradesh'], 'bombay-state': ['maharashtra', 'gujarat', 'karnataka'], 'coorg': ['karnataka'], 'hyderabad-state': ['andhra-pradesh', 'telangana', 'karnataka', 'maharashtra'], 'kutch': ['gujarat'],
        'madhya-bharat': ['madhya-pradesh'], 'madras-state': ['tamil-nadu', 'andhra-pradesh', 'kerala', 'karnataka'], 'mysore-state': ['karnataka'], 'pepsu': ['punjab', 'haryana'], 'saurashtra': ['gujarat'], 'travancore-cochin': ['kerala', 'tamil-nadu'], 'vindhya-pradesh': ['madhya-pradesh'],
        'goa-daman-and-diu': ['goa'], 'daman-and-diu': ['dadra-and-nagar-haveli-and-daman-and-diu'], 'dadra-and-nagar-haveli': ['dadra-and-nagar-haveli-and-daman-and-diu']}
out = []
for r in csv.DictReader(open(ROOT + '/data/curated/units.tsv', encoding='utf-8'), delimiter='\t', quoting=csv.QUOTE_NONE):
    o = {k: v for k, v in r.items() if v}
    for k in ('ls', 'rs', 'assembly', 'council', 'districts', 'area', 'pop'):
        if k in o: o[k] = int(o[k])
    for k, s in (('from', ','), ('alias', ';')):
        o[k] = o[k].split(s) if o.get(k) else []
    if o['id'] in END: o['ended'] = END[o['id']]; o['into'] = INTO[o['id']]
    out.append(o)
# the articles from which each unit's offices and elections were compiled
import office_overrides as ov
extra = {'bilaspur': ['Bilaspur State (1948–1954)'], 'jammu-and-kashmir': ['Jammu and Kashmir (union territory)', 'Jammu and Kashmir (state)'], 'pepsu': ['Patiala and East Punjab States Union'], 'bhopal': ['Bhopal State (1949–1956)'], 'andaman-and-nicobar-islands': ['List of lieutenant governors of the Andaman and Nicobar Islands'],
         'puducherry': ['Puducherry (union territory)'], 'saurashtra': ['Saurashtra (state)'], 'madras-state': ['Chief Minister of Tamil Nadu'], 'travancore-cochin': ['Travancore–Cochin'], 'coorg': ['Coorg State'], 'kutch': ['Kutch State'], 'ajmer': ['Ajmer State', 'Ajmer Legislative Assembly']}
pages = [(p, set(m.values())) for p, m in ov.CM_PAGES] + [(p, {u for u, _ in m.values()}) for p, m in ov.GOV_PAGES]
WIKI = {'kerala': 'Kerala'}
import pickle
SNAP = os.environ.get('WIKI_TITLES', '/home/user/research/wiki/titles.pkl')
known = pickle.load(open(SNAP, 'rb')) if os.path.exists(SNAP) else None
old = {u['id']: u.get('cites', []) for u in json.load(open(ROOT + '/src/data/units.json'))} if known is None else {}
for o in out:
    n = WIKI.get(o['id'], o['name'])
    c = [p for p, us in pages if o['id'] in us] + extra.get(o['id'], []) + ([n + ' Legislative Assembly'] if o.get('assembly') else []) + [n]
    c = ['w:' + x for x in dict.fromkeys(c) if known is None or x in known]
    o['cites'] = c if known is not None else old.get(o['id'], [])
    if known is not None and not c: print('no source article for', o['id'])
ids = {o['id'] for o in out}
assert all(f in ids for o in out for f in o['from'] + o.get('into', []))
C = [o for o in out if o['kind'] != 'former']
assert len([o for o in C if o['kind'] == 'state']) == 28 and len([o for o in C if o['kind'] == 'ut']) == 8
assert sum(o['ls'] for o in C) == 543, sum(o['ls'] for o in C)
print(len(out), 'units; LS', sum(o['ls'] for o in C), 'RS', sum(o['rs'] for o in C), 'assembly', sum(o['assembly'] for o in C), 'councils', {o['id']: o['council'] for o in C if o['council']})
json.dump(out, open(ROOT + '/src/data/units.json', 'w'), ensure_ascii=False, indent=1)
