"""Towns that give their name to a constituency, with their position on the map -> tests/seat-towns.json.

The open constituency files sometimes carry a name on the wrong shape. A seat's shape should hold the town it is named after,
or at least touch it, so the coordinates of towns (from the infoboxes of Wikipedia articles) test every layer without
relying on the files themselves. tests/maps.test.mjs reads the result. Run after build_geo.py.
"""
import glob, json, os, re, sys
import duckdb, geopandas as gpd
from join_maps import GEO, norm
from paths import ROOT, WIKI_DB

CRS = '+proj=laea +lat_0=22.5 +lon_0=82.5 +units=m'
KIND = re.compile(r'\b(town|city|municipal\w*|tehsil|taluka?|census|nagar|headquarters)\b', re.I)
NOT = re.compile(r'\b(district|railway|station|airport|temple|fort|river|dam|lake|college|school|university|hospital|block|constituency)\b', re.I)


def towns():
    db = duckdb.connect(WIKI_DB, read_only=True); out = []
    for name, desc, p, text in db.execute(r"""select name, substr(coalesce(description, ''), 1, 200), regexp_extract(infoboxes, 'params=([0-9._NSEW-]+)', 1), substr(coalesce(abstract, ''), 1, 400)
                                              from a where infoboxes like '%geohack%'""").fetchall():
        m = re.match(r'^([\d.]+)_(?:([\d.]+)_)?(?:([\d.]+)_)?N_([\d.]+)_(?:([\d.]+)_)?(?:([\d.]+)_)?E', p or ''); desc = desc.split('.mw-parser')[0]
        if not m or NOT.search(name + ' ' + desc) or not KIND.search(desc + ' ' + text): continue
        deg = lambda a, b, c: float(a) + float(b or 0) / 60 + float(c or 0) / 3600
        lat, lon = deg(*m.group(1, 2, 3)), deg(*m.group(4, 5, 6))
        if 6 < lat < 37.5 and 68 < lon < 98: out.append((name, lat, lon, f'{name} {desc} {text}'))
    return out


def frame():
    """The scale and offset of the flat map, worked out again from the census districts as in build_geo.py."""
    d = json.load(open(GEO + 'eras.json')); x0, y1, k = d['frame']
    return lambda g: ((g.x - x0) * k, (y1 - g.y) * k)


T = towns(); P = gpd.GeoSeries(gpd.points_from_xy([t[2] for t in T], [t[1] for t in T]), crs=4326).to_crs(CRS); flat = frame()
place = {}
for (name, _, _, text), g in zip(T, P): place.setdefault(norm(re.sub(r',.*|\(.*?\)', '', name)), []).append((name, text, *[round(v, 1) for v in flat(g)]))
STATE = {u['id']: [u['name'], *u.get('alias', [])] for u in json.load(open(ROOT + '/src/data/units.json'))}
STATE['jammu-and-kashmir'] += ['Ladakh']; STATE['andhra-pradesh'] += ['Telangana']; STATE['kerala'] = ['Kerala']
res = {}
for f in sorted(glob.glob(GEO + 'ac/*.json')) + sorted(glob.glob(GEO + 'pc-*.json')):
    layer = os.path.relpath(f, GEO)[:-5]; G = next(iter(json.load(open(f))['objects'].values()))['geometries']; rows = []
    for g in G:
        p = g['properties']; unit = p.get('u') or re.sub(r'-(pre2008|post2008|2022)$', '', layer[3:]); key = norm(p['n'] or '')
        c = [x for x in place.get(key, []) if any(s in x[1] for s in STATE.get(unit, []))]
        if len(key) > 3 and len(c) == 1: rows.append([unit, int(p['k']), c[0][0], c[0][2], c[0][3]])
    res[layer] = rows
json.dump(res, open(ROOT + '/tests/seat-towns.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(sum(map(len, res.values())), 'towns in', len(res), 'layers')
