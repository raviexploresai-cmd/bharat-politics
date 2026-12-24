"""Union governments for the comparison page: data/curated/governments.txt -> src/data/governments.json."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEYS = ['id', 'name', 'start', 'end', 'type', 'priorities', 'laws', 'institutions', 'challenges', 'outcome', 'cites']
out, bad = [], []
for block in open(ROOT + '/data/curated/governments.txt', encoding='utf8').read().strip().split('\n\n'):
    g = {}
    for line in block.splitlines():
        k, _, v = line.partition(':')
        if k not in KEYS: bad.append(f'unknown field: {line[:60]}')
        q = 0; t = ''
        for ch in v.strip():                       # straight quotes become typographic ones
            if ch == '"': t += '“' if q % 2 == 0 else '”'; q += 1
            else: t += '’' if ch == "'" else ch
        g[k] = t
    bad += [f"{g.get('id')}: {k} is missing" for k in KEYS if k != 'end' and not g.get(k)]
    g['laws'] = [[x.strip() for x in l.split('>')] for l in g['laws'].split(';')]
    g['cites'] = ['w:' + x.strip().replace('’', "'") for x in g['cites'].split(';')]
    out.append(g)
for a, b in zip(out, out[1:]):
    if a['end'] > b['start']: bad.append(f"{a['id']} overlaps {b['id']}")
if bad: sys.exit('\n'.join(bad))
json.dump(out, open(ROOT + '/src/data/governments.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(out), 'governments')
