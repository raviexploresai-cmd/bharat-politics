"""Links election results to map polygons. Adds `g` (layer * 1000 + polygon number) to each seat in public/data/ge and
public/data/ae, and `map` (list of layers) to each file, but only where at least 90% of the seats can be matched.
A seat is matched inside its own state by name; the seat number is only used to choose between similar names, because
numbering changed when states were divided. Results from before 1976 use boundaries that no open map covers."""
import difflib, glob, json, os, re, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEO = ROOT + '/public/geo/'
SPLIT = {'dadra-and-nagar-haveli-and-daman-and-diu': ['dadra-and-nagar-haveli', 'daman-and-diu'], 'uttar-pradesh': ['uttarakhand'], 'bihar': ['jharkhand'], 'madhya-pradesh': ['chhattisgarh'], 'andhra-pradesh': ['telangana'], 'goa-daman-and-diu': ['goa', 'daman-and-diu']}
def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\b(sc|st|gen|bl)\b|\(.*?\)|[^a-z]', '', s)
    for a, b in (('aa', 'a'), ('ee', 'i'), ('oo', 'u'), ('th', 't'), ('dh', 'd'), ('sh', 's'), ('bh', 'b'), ('ph', 'f'), ('kh', 'k'), ('gh', 'g'), ('v', 'w'), ('y', 'i'), ('ck', 'k'), ('z', 'j'), ('c', 'k'), ('q', 'k'), ('h', '')): s = s.replace(a, b)
    return re.sub(r'(.)\1', r'\1', s)
def feats(layer, u=None):
    t = json.load(open(GEO + layer + '.json')); o = next(iter(t['objects'].values()))
    return [(i, g['properties'].get('u', u), int(g['properties']['k']), norm(g['properties']['n'] or '')) for i, g in enumerate(o['geometries'])]
def match(seats, F):
    """seats: [(key, number, name)], F: [(gid, number, name)] -> {key: gid}"""
    out = {}; left = {f[0]: f for f in F}; todo = []
    byname = {}
    for f in F: byname.setdefault(f[2], []).append(f)
    for k, n, nm in seats:
        c = [f for f in byname.get(nm, []) if f[0] in left]
        c = [f for f in c if f[1] == n] or (c if len(c) == 1 else [])
        if c: out[k] = c[0][0]; left.pop(c[0][0])
        else: todo.append((k, n, nm))
    cand = []
    for k, n, nm in todo:
        for f in left.values():
            r = difflib.SequenceMatcher(None, nm, f[2]).ratio()
            if f[1] == n: r += .22
            if r >= .74: cand.append((r, k, f[0]))
    used = set()
    for r, k, g in sorted(cand, reverse=True):
        if k not in out and g not in used: out[k] = g; used.add(g)
    return out
def ge(path):
    d = json.load(open(path)); y = d['year']
    if y < 1977: return
    layer = 'pc-pre2008' if y < 2009 else 'pc-post2008' if y < 2024 else 'pc-2024'
    for _, s in d['pcs']: s.pop('g', None)
    d.pop('map', None)
    if not os.path.exists(GEO + layer + '.json'):
        json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':')); return f'{y}: no map, {layer} is missing'
    F = feats(layer); tot = 0
    for u in {p[0] for p in d['pcs']}:
        us = [u, *SPLIT.get(u, [])]
        S = [(i, s['n'], norm(s['name'])) for i, (x, s) in enumerate(d['pcs']) if x == u]
        m = match(S, [(i, k, n) for i, fu, k, n in F if fu in us])
        if len(S) == 1 and not m and sum(f[1] in us for f in F) == 1: m = {S[0][0]: next(f[0] for f in F if f[1] in us)}
        for i, g in m.items(): d['pcs'][i][1]['g'] = g
        tot += len(m)
    d['map'] = [layer]; json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    return f"{y}: {tot}/{len(d['pcs'])}"
def ae(path):
    d = json.load(open(path)); u, y = d['u'], d['year']
    for s in d.get('acs', []): s.pop('g', None)
    d.pop('map', None)
    if y < 1977 or not d.get('acs') or any(s.get('k', 1) > 1 for s in d['acs']): layers = []
    # Jammu and Kashmir was outside the order of 2008: one set of 87 seats served from 1996 to 2014. No open file has the 76 seats before that.
    elif u == 'jammu-and-kashmir': layers = ['ac/jammu-and-kashmir-2022'] if y == 2024 else ['ac/jammu-and-kashmir-post2008'] if y >= 1996 else []
    else:
        era = 'post2008' if (y > 2008 or (y == 2008 and u in ('karnataka', 'madhya-pradesh', 'chhattisgarh', 'rajasthan', 'delhi', 'mizoram'))) else 'pre2008'
        layers = [f'ac/{x}-{era}' for x in [u, *(SPLIT.get(u, []) if (y < 2001 or u in ('andhra-pradesh', 'goa-daman-and-diu') and y < 2014) else [])]]
        layers = [l for l in layers if os.path.exists(GEO + l + '.json')]
        if not layers: print('no constituency map for', u, y)
    res = None
    if layers:
        F = [(li * 1000 + i, k, n) for li, l in enumerate(layers) for i, _, k, n in feats(l)]
        m = match([(i, s['n'], norm(s['name'])) for i, s in enumerate(d['acs'])], F)
        if len(m) >= .9 * len(d['acs']):
            for i, g in m.items(): d['acs'][i]['g'] = g
            d['map'] = layers
        res = (u, y, len(m), len(d['acs']), len(F))
    json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    return res
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex:
        print('\n'.join(x for x in ex.map(ge, sorted(glob.glob(ROOT + '/public/data/ge/*.json'))) if x))
        R = [x for x in ex.map(ae, sorted(glob.glob(ROOT + '/public/data/ae/*.json')), chunksize=8) if x]
    ok = [r for r in R if r[2] >= .9 * r[3]]
    print(len(ok), 'state elections mapped of', len(R), 'tried;', sum(r[2] for r in ok), 'of', sum(r[3] for r in ok), 'seats')
    print('not mapped:', '; '.join(f'{u} {y} {a}/{b}' for u, y, a, b, c in R if .9 * b > a))
