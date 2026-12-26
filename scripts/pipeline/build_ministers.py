"""Heads of the major Union ministries since 1947: src/data/ministers.json.

Reads the tables of ministers in the Wikipedia articles on each ministry. Names, dates and tables that needed a
decision are in data/curated/minister_overrides.py; the descriptions of the ministries are in data/curated/ministries.tsv.
"""
import csv, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki as w
from partymap import ROOT
import build_offices as bo
sys.path.insert(0, ROOT + '/data/curated')
import minister_overrides as mo

RANK = [(r'I/C|Independent', 'independent'), (r'Minister of State|\bMoS\b', 'state'), (r'without cabinet rank', 'below-cabinet')]

SHORT = {'youth-sports': 'sports', 'women-children': 'women and child development', 'science': 'science and technology', 'chemicals': 'chemicals and fertilisers', 'transport': 'transport', 'housing': 'urban development', 'information': 'information and broadcasting', 'water': 'water resources'}


def parts(t):
    """A table cut at the rows that hold nothing but a heading: (heading, rows)."""
    out, head, rows = [], '', []
    for r in t['rows']:
        c = [w.cell(x) for x in r]
        if len({x for x in c if x}) == 1 and len(c) > 2:
            if rows: out.append((head, rows))
            head, rows = next(x for x in c if x), []
        else: rows.append(r)
    if rows: out.append((head, rows))
    return out


def rank(raw):
    return next((k for p, k in RANK if re.search(p, raw)), 'cabinet')


def lists(site):
    """{ministry: [term]}; `site` maps an article to the id used on the website."""
    people, out, names, used = {}, {}, {}, set()
    for mid, art, tabs in mo.SELECT:
        T, L, N = w.tables(art), [], []
        for i in tabs:
            for head, rows in parts(T[i]):
                got = bo.rows_of({**T[i], 'rows': rows})
                if head and got: N.append((got[0]['start'], head.rstrip('.')))
                for r in got:
                    if (mid, r['name']) in mo.DROP: continue
                    a = mo.NAME_IN.get((mid, r['name'], r['start'])) or mo.NAME_IN.get((mid, r['name'])) or mo.NAME.get(r['name'])
                    if a: art_, disp = ('' if a == '-' else a), re.sub(r'\s*\(.*\)$| MP for .*$', '', r['name'] if a == '-' else a)
                    else: disp, art_ = bo.resolve(r['name'], ('India', 'politician'))
                    key = site.get(art_) or mo.ID.get(art_) or w.slug(re.sub(r'\s*\([^)]*\)$', '', art_ or disp))
                    p = people.setdefault(key, dict(id=key, name=disp, article=art_))
                    if art_ and p['article'] != art_: sys.exit(f"{key}: two articles, {p['article']} and {art_}")
                    used.add((mid, key, r['start'])); a, b = mo.FIX.get((mid, key, r['start']), (r['start'], r['end']))
                    pt = re.sub(r'\s*\((?:NF|UF)\)$', '', r['party'])
                    pt = mo.PARTY_OF.get((mid, key, r['start'])) or mo.PARTY.get(pt) or bo.party(pt)
                    L.append(dict(ministry=mid, person=key, start=a, end=b, party=pt, part=mo.PART.get((mid, i), '') if r['start'] < mo.PART_UNTIL else '', rank=rank(r['raw']), cites=mo.CITE.get((mid, key, r['start']), [])))
        for m_, key, a, start, end, party, rk, cites in mo.ADD:
            if m_ == mid:
                people.setdefault(key, dict(id=key, name=a, article=a))
                L.append(dict(ministry=mid, person=key, start=start, end=end, party=party, part='', rank=rk, cites=cites))
        L.sort(key=lambda r: (r['start'], r['end'] or '9'))
        M = []
        for r in L:
            q = next((x for x in reversed(M) if x['part'] == r['part']), None)
            if q and q['person'] == r['person'] and (q['end'] is None or r['start'] <= q['end'] or w.near(q['end'], r['start'], 2)):
                if q['end'] is not None and (r['end'] is None or r['end'] > q['end']): q['end'] = r['end']
                q['ranks'].add(r['rank']); q['party'] = q['party'] or r['party']
            else: M.append({**r, 'ranks': {r['rank']}})
        for r in M:
            k = r.pop('ranks'); r['rank'] = next(iter(k)) if len(k) == 1 else 'state-then-cabinet'
        out[mid], names[mid] = M, [n for n in sorted(N) if n]
    idle = [k for k in {**mo.FIX, **mo.CITE, **mo.PARTY_OF} if k not in used]
    if idle: sys.exit(f'corrections that match no row: {idle}')
    return people, out, names


def site_ids():
    F = json.load(open(ROOT + '/data/curated/people-facts.json', encoding='utf-8'))
    return {p['article']: k for k, p in F.items() if p.get('article')}, F


def ministries():
    with open(ROOT + '/data/curated/ministries.tsv', encoding='utf-8') as f:
        return [dict(r, cites=[c.strip() for c in r['cites'].split(';')]) for r in csv.DictReader(f, delimiter='\t')]


if __name__ == '__main__':
    site, F = site_ids()
    people, L, names = lists(site)
    new = [p for p in people.values() if p['id'] not in F]
    print(sum(map(len, L.values())), 'terms in', len(L), 'ministries;', len(people), 'people, of whom', len(new), 'not on the site; party names not mapped', bo.miss)
    # New people go to people-extra.tsv with -a; the line on what they are known for is made from their terms.
    if '-a' in sys.argv:
        with open(ROOT + '/data/curated/people-extra.tsv', 'a', encoding='utf-8') as f:
            for p in sorted(new, key=lambda p: p['id']):
                T = sorted((t for m in L.values() for t in m if t['person'] == p['id']), key=lambda t: t['start'])
                ms = list(dict.fromkeys(SHORT.get(t['ministry']) or t['ministry'].replace('-', ' ') for t in T))
                a, b = T[0]['start'][:4], '' if any(t['end'] is None for t in T) else max(t['end'] for t in T)[:4]
                what = ms[0] if len(ms) == 1 else ', '.join(ms[:-1]) + ' and ' + ms[-1] if len(ms) < 4 else f"{ms[0]}, {ms[1]} and {['two', 'three', 'four', 'five', 'six', 'seven', 'eight'][len(ms) - 4]} other ministries"
                when = f' since {a}' if not b else f' in {a}' if a == b else f', {a}–{b}' if len(T) == 1 else f' between {a} and {b}'
                f.write('\t'.join([p['id'], p['name'], p['article'], f'Union minister of {what}{when}']) + '\n')
    terms = [{k: v for k, v in t.items() if v} for m in L.values() for t in m]
    M = [dict(m, names=[[a, h] for a, h in names[m['id']] if h.startswith('Minister of')]) for m in ministries()]
    assert {m['id'] for m in M} == set(L), 'ministries.tsv and SELECT differ'
    json.dump(dict(ministries=M, terms=terms), open(ROOT + '/src/data/ministers.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
