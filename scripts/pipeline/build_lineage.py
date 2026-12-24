"""Party splits, mergers and renamings (india-lok-sabha-results, MIT) -> src/data/party-lineage.json with this site's party ids."""
import csv, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/user/sameerumralkar/india-lok-sabha-results/data'
C = {l.split('\t')[0]: l.rstrip('\n').split('\t') for l in open(ROOT + '/data/curated-parties.tsv', encoding='utf8') if l.strip()}
low = {v[2].lower(): k for k, v in C.items()}; ab = {v[1].lower(): k for k, v in C.items()}
M = {'JNP': 'janata', 'SOCP': 'socialist', 'SOC71': 'socialist-1971', 'TMC': 'tmc-m', 'TMC2': 'tmc-m', 'JD': 'janata-dal', 'TRS': 'brs', 'PDP': 'jkpdp', 'CPIML': '', 'CPIMLL': 'cpiml', 'AIML': '', 'CSP': '', 'LKD': 'lok-dal', 'ADMK': 'aiadmk', 'SSPS': 'ssp-sikkim', 'SP': 'sp', 'NC': 'jkn'}
P = list(csv.DictReader(open(SRC + '/lineage_parties.csv', encoding='utf8'))); ids = {}
for r in P:
    k = M[r['id']] if r['id'] in M else low.get(r['name'].lower()) or ab.get(r['id'].lower()) or ''
    assert not k or k in C, k
    ids[r['id']] = k or 'n-' + r['id'].lower()
nodes = {}
for r in P:
    i = ids[r['id']]
    n = dict(id=i, name=C[i][2] if i in C else r['name'], abbr=C[i][1] if i in C else '', family=r['family'], start=int(r['start_year']), end=int(r['end_year']) if r['end_year'] else None, page=i in C, color=C[i][3] if i in C else '#8f8a80', how=r['end_how'], note=r['note'])
    if i in nodes: nodes[i]['spans'] = [[nodes[i]['start'], nodes[i]['end']], [n['start'], n['end']]]; nodes[i]['end'] = n['end']
    else: nodes[i] = n
ev = []
for e in csv.DictReader(open(SRC + '/lineage_events.csv', encoding='utf8')):
    f = [ids[x] for x in e['from_ids'].split(',') if x]; t = [ids[x] for x in e['to_ids'].split(',') if x]
    ev.append({'year': int(e['year']), 'type': e['type'], 'from': f, 'to': t, 'text': re.sub(r"'", '’', e['text'])})
json.dump(dict(parties=list(nodes.values()), events=ev), open(ROOT + '/src/data/party-lineage.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(nodes), 'parties,', len(ev), 'events; without a page here:', [n['name'] for n in nodes.values() if not n['page']])
