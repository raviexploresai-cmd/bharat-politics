"""Builds src/data/sources.json, the register behind every numbered reference.

  data/curated/sources.tsv   sources entered by hand (id kind title author publisher date url accessed note)
  w:Title                    Wikipedia articles cited in content; the exact revision consulted comes from the
                             research snapshot, or from data/curated/wiki-extra.tsv for pages read on the web
  eci-ge-YYYY, eci-ae-...    Election Commission reports, taken from the election files

Prints ids that content cites but that cannot be resolved, with close titles, and exits 1 if there are any.
"""
import csv, difflib, glob, json, os, pickle, re, sys, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SNAP = os.environ.get('WIKI_TITLES', '/home/user/research/wiki/titles.pkl')
OUT = os.path.join(ROOT, 'src/data/sources.json')
VERIFIED = json.load(open(os.path.join(ROOT, 'src/data/meta.json')))['verified']

def tsv(path):
    if not os.path.exists(path): return []
    return [r for r in csv.DictReader((l for l in open(path, encoding='utf8') if l.strip() and not l.startswith('#')), delimiter='\t', quoting=csv.QUOTE_NONE)]

def cited():
    ids = {}
    for f in glob.glob(ROOT + '/src/content/**/*.md', recursive=True) + glob.glob(ROOT + '/src/data/**/*.json', recursive=True) + glob.glob(ROOT + '/src/pages/**/*.astro', recursive=True):
        if f.endswith('sources.json') or '/elections/' in f and f.endswith('.json'): continue
        t = open(f, encoding='utf8').read()
        for m in re.finditer(r'\[(@[^\]]+)\]', t):
            for x in m[1].split(';'):
                x = x.strip().lstrip('@')
                if x: ids.setdefault(x, os.path.relpath(f, ROOT))
        for m in re.finditer(r'(?m)^further: \[(.*)\]$', t):
            for x in re.findall(r'"([^"]+)"|([^,\[\]"]+)', m[1]):
                x = (x[0] or x[1]).strip()
                if x: ids.setdefault(x, os.path.relpath(f, ROOT))
        if f.endswith('.json'):
            for m in re.finditer(r'"cites":\s*\[(.*?)\]', t, re.S):
                for x in re.findall(r'"([^"]+)"', m[1]): ids.setdefault(x, os.path.relpath(f, ROOT))
        if f.endswith('.astro'):
            for m in re.finditer(r"cites=\{\[(.*?)\]\}|const cites[^=]*=(.*)|'(w:[^']+)'", t):
                for x in ([m[3]] if m[3] else [a or b for a, b in re.findall(r"'([\w:][^'$]*)'|\"([\w:][^\"$]*)\"", m[1] or m[2])]):
                    if x.startswith('w:') or '-' in x and x[-1].isdigit(): ids.setdefault(x, os.path.relpath(f, ROOT))
    return ids

def main():
    old = {s['id']: s for s in json.load(open(OUT))} if os.path.exists(OUT) else {}
    S = {r['id']: {k: v.strip() for k, v in r.items() if k and v and v.strip()} for r in tsv(ROOT + '/data/curated/sources.tsv')}
    for g in json.load(open(ROOT + '/src/data/elections/general.json')):
        y = g['year']; lab = '1951–52' if y == 1951 else str(y)
        S[f'eci-ge-{y}'] = dict(id=f'eci-ge-{y}', kind='eci', title=f'Statistical Report on the General Election, {lab}', publisher='Election Commission of India', date=str(y), url=g['source'], accessed=VERIFIED,
                                note='Read in the constituency-level transcription india-lok-sabha-results (MIT licence). Totals on this site are added up from its rows.')
    names = {u['id']: u['name'] for u in json.load(open(ROOT + '/src/data/units.json'))}
    for a in json.load(open(ROOT + '/src/data/elections/assembly.json')):
        if not a.get('source'): continue
        k = f"{a['u']}-{a.get('key') or a['year']}"; lab = a.get('label') or a['year']
        S[f'eci-ae-{k}'] = dict(id=f'eci-ae-{k}', kind='eci', title=f"Statistical Report on the election to the Legislative Assembly of {names[a['u']]}, {lab}", publisher='Election Commission of India', date=str(a['year']), url=a['source'], accessed=VERIFIED,
                                note='Read in the open transcription india-lok-sabha-results (MIT licence).')
    extra = {r['title']: r for r in tsv(ROOT + '/data/curated/wiki-extra.tsv')}
    titles = pickle.load(open(SNAP, 'rb')) if os.path.exists(SNAP) else {}
    bad = []; ids = cited(); low = None
    for a in json.load(open(ROOT + '/src/data/elections/assembly.json')):
        if a.get('wiki'): ids.setdefault('w:' + a['wiki'], 'assembly.json')
    for p in json.load(open(ROOT + '/src/data/people.json')):
        if p.get('article'): ids.setdefault('w:' + p['article'], 'people.json')
    for i, where in sorted(ids.items()):
        if not i.startswith('w:'):
            if i not in S: bad.append((i, where, []))
            continue
        t = i[2:]
        if t in titles:
            rev, day = titles[t]
            S[i] = dict(id=i, kind='encyclopedia', title=t, publisher='Wikipedia', url=f"https://en.wikipedia.org/w/index.php?title={urllib.parse.quote(t.replace(' ', '_'))}&oldid={rev}", accessed=VERIFIED, note=f'Revision {rev} of {day}.')
        elif t in extra:
            r = extra[t]; S[i] = dict(id=i, kind='encyclopedia', title=t, publisher='Wikipedia', url=r['url'], accessed=r['accessed'], note='Read on the web on that date.')
        elif i in old: S[i] = old[i]
        else:
            low = low or {k.lower(): k for k in titles}
            near = [low[t.lower()]] if t.lower() in low else difflib.get_close_matches(t, [k for k in titles if k[:3].lower() == t[:3].lower()], 4, .72)
            bad.append((i, where, near))
    out = [S[k] for k in sorted(S) if k in ids or k.startswith('eci-') or not k.startswith('w:')]
    json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(len(out), 'sources,', len(ids), 'cited')
    for i, w, near in bad: print('UNRESOLVED', i, 'in', w, '->', near)
    sys.exit(1 if bad else 0)
main()
