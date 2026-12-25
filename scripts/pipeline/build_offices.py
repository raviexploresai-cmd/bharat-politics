"""Office-holders: Chief Ministers, Governors and national offices.

Reads list articles from the Wikipedia snapshot, merges consecutive rows of one person into
a term, maps party names and unit names to this site's ids, applies the hand-checked
corrections in data/curated/office_overrides.py, checks each succession for gaps and overlaps,
and writes src/data/tenures.json and src/data/people-base.json.

    WIKI_DB=... python scripts/pipeline/build_offices.py
"""
import datetime, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki as w
import people_index as pi
from partymap import registry, ROOT
sys.path.insert(0, os.path.join(ROOT, 'data', 'curated'))
import office_overrides as ov

R = registry()
BYNAME = {v['name'].lower(): k for k, v in R.items()}
BYAB = {v['abbr'].lower(): k for k, v in R.items()}
miss = {}


def party(s, unit=''):
    s0 = re.sub(r'\s*\((?:NDA|MA|MY|MVA|BJP-NCP|UPA|INDIA|PUF|UFP.*|JP & CPI|BJP|CPI|INC|IND|UDF|NC)[^)]*\)', '', s).strip()
    s0 = re.sub(r'\s*\(UFP.*$', '', s0).strip()
    k = s0.lower()
    if k in ('n/a', '-', '–', '', '—') or re.fullmatch(r'[\d ]+', k):
        return ''
    if k == 'united democratic front':
        return 'udf-nagaland' if unit == 'nagaland' else 'udf-arunachal'
    r = ov.PARTY.get(k) or BYNAME.get(k) or BYAB.get(k)
    if not r:
        miss[(s0, unit)] = miss.get((s0, unit), 0) + 1
        return ''
    return r


TERM = re.compile(r'^(term|tenure|term of office|time in office|from$|took office|left office|to$|tenure of office|days in office|duration|start of term|end of term|assumed office|entered office|reign|tenure began)', re.I)
NAMECOL = re.compile(r'^(name|chief minister|officeholder|minister|governor|lieutenant|prime minister|premier|portrait name|incumbent|administrator|speaker|vice president|holder|president|attorney general|comptroller and auditor ge)', re.I)


def rows_of(t):
    """Rows of a list table as dicts. The header row used is the one whose columns yield dates."""
    H = [[w.cell(c) for c in r] for r in t.get('headers', [])]
    best = None
    for h in H:
        tc = [i for i, x in enumerate(h) if TERM.search(x)]
        if len(tc) < 2:
            continue
        ok = sum(1 for r in t['rows'][:12] if len(r) > tc[1] and re.match(r'\d{4}-\d\d', w.cell(r[tc[0]])) or
                 (len(r) > tc[0] and w.date(w.cell(r[tc[0]]) or '?') or '?')[0] != '?')
        if best is None or ok > best[0]:
            best = (ok, h, tc)
    if not best:
        return []
    _, h, tc = best

    def col(p, avoid=()):
        for i, x in enumerate(h):
            if re.search(p, x, re.I) and i not in tc and i not in avoid:
                return i
    cn = next((i for i, x in enumerate(h) if NAMECOL.search(x) and i not in tc), None)
    pc = [i for i, x in enumerate(h) if re.search('party|political affil', x, re.I) and i not in tc]
    filled = lambda i: sum(1 for r in t['rows'] if len(r) > i and w.cell(r[i]) and len({w.cell(x) for x in r}) > 3)
    cp = max(pc, key=filled) if pc else None
    ca, cc, ch, cb = col('election|assembly|lok sabha'), col('constituency', (cn,)), col('home state'), col('appoint')
    out = []
    for r in t.get('rows', []):
        c = [w.cell(x) for x in r]
        if len(c) <= max(tc[:2]) or len(set(c)) <= 2:
            continue
        raw = c[cn] if cn is not None else ''
        if re.search(r'vacant|president.s rule|governor.s rule|^position|office abolished', raw, re.I):
            continue
        a, b = w.date(c[tc[0]]), w.date(c[tc[1]])
        if a is None or a[0] == '?':
            continue
        # "Justice (Retd) A. B. Name (1931–2012)": the bracket after the title is not the end of the name.
        nm = re.sub(r'^(\s*[A-Za-z.]+(?:\s+General)?)\s*\((?:Retd?|Retired|Dr)\.?\)\s*', r'\1 ', w.nonlatin(raw), flags=re.I)
        m = re.match(r'\s*([^(\[]+)', nm)
        name = re.sub(r'\s+', ' ', m.group(1) if m else nm).strip(' *†#')
        yrs = re.search(r'\((?:b\.|born|c\.)?\s*(\d{4})?\s*[–-]?\s*(\d{4})?\s*\)', nm)
        g = lambda i: c[i] if i is not None and len(c) > i else ''
        con = g(cc)
        if not con:
            mm = re.search(r'(?:MLA|MLC|MP)[^A-Za-z]*(?:for|from)?\s*([^,(]*)', nm)
            con = (mm.group(1).strip() or ('MLC' if 'MLC' in nm else '')) if mm else ''
        out.append(dict(raw=raw, name=name, start=a, end=b, party=g(cp), asm=g(ca), con=con, home=g(ch), by=g(cb),
                        born=yrs.group(1) if yrs else None, died=yrs.group(2) if yrs else None,
                        acting=bool(re.search(r'acting|caretaker|interim|officiating|additional charge', c[0] + ' ' + raw, re.I))))
    return out


def clean_name(n):
    n = re.sub(r'\bMLA for.*$', '', n)
    n = re.sub(r'^((His|Her) (Highness|Excellency)|Shri|Smt\.?|Sri|Dr\.?|Sir|Thiru|Lt\.? Gen\.?|Lieutenant[- ]General|Maj\.? Gen\.?|Major[- ]General|General|Gen\.?|Brigadier|Brig\.?|Col\.?|Colonel|Justice|Air (Chief )?Marshal|Air Commodore|Admiral|Vice[- ]Admiral|Maharaja|Maharajadhiraj|Nawab|Raja|Prof\.?|Professor|Pandit|Commander|Captain|The Rt\. Hon\.)\s+', '', n)
    n = re.sub(r'\s+(ICS|IPS|IAS|IFS|KCIE|CIE|CSI|CStJ|OBE|MBE|PVSM|AVSM|VSM|VC|MC|GCSI|GCIE|KCSI|CBE|UYSM|YSM|SM|PC|DSO|IP|RIN|\(retd\.?\)|Retd\.?)\b.*$', '', n)
    return re.sub(r'\s+', ' ', n).strip(' ,')


def resolve(name, ctx):
    """(display name, article) for a holder; article '' when none is found."""
    # An entry keyed (name, place) wins over one keyed by the name alone: two people can share a name.
    for k in ((name, ctx[0] if ctx else ''), name, clean_name(name)):
        if k in ov.PERSON:
            v = ov.PERSON[k]
            return (v if isinstance(v, tuple) else (v, v))
    n = clean_name(clean_name(name))
    m = pi.match(n, ctx)
    if m and m[0][0] >= 104 and not (len(m) > 1 and m[1][0] >= m[0][0]):
        art = m[0][1]['n']
        if pi.norm(n) != pi.norm(art): soft[(name, art)] = m[0][1]['d'][:46]
        return re.sub(r'\s*\(.*\)$', '', art), art
    amb.append((name, ctx, [(s, p['n'], p['d'][:40]) for s, p in m[:3]]))
    return n, ''


amb = []
soft = {}
people, terms = {}, []


def pid(name, ctx):
    disp, art = resolve(name, ctx)
    key = w.slug(re.sub(r'\s*\((politician|civil servant|general|judge|administrator|actor|freedom fighter|Congress politician|Punjab politician|born \d+|politician, born \d+)\)$', '', art or disp))
    p = people.setdefault(key, dict(id=key, name=disp, article=art))
    if art and p['article'] and p['article'] != art:
        print('!! id clash', key, p['article'], art)
    return key


def merge(rows, gap=2):
    T = []
    for o in rows:
        p = next((x for x in reversed(T[-3:]) if x['person'] == o['person'] and
                  (x['end'] is None or o['start'] <= x['end'] or w.near(x['end'], o['start'], gap))), None)
        if p and (o['start'] >= p['start']):
            if p['end'] is not None and (o['end'] is None or o['end'] > p['end']):
                p['end'] = o['end']
            for k in ('party', 'asm', 'con'):
                for v in o[k]:
                    if v and v not in p[k]:
                        p[k].append(v)
        else:
            T.append(o)
    return T


def years(a):
    return [int(x) for x in dict.fromkeys(re.findall(r'(?:19|20)\d\d', a))][:1]


def add(office, unit, tabs, page, title=None, ctx=(), gap=2, floor='1947-08-15'):
    rows = []
    for i in tabs:
        rows += rows_of(w.tables(page)[i])
    out = []
    for o in rows:
        if o['end'] and o['end'] < floor:
            continue
        k = dict(office=office, person=pid(o['name'], ctx), start=o['start'], end=o['end'], party=[party(o['party'], unit)] if party(o['party'], unit) else [],
                 asm=years(o['asm']), con=[o['con']] if o['con'] and not re.search(r'^(-|–|N/A|—)$', o['con']) else [])
        if unit: k['unit'] = unit
        if title: k['title'] = title
        if o['acting']: k['acting'] = True
        if o['home']: k['home'] = o['home']
        if o['by']: k['by'] = re.sub(r'\s*\(.*$', '', o['by'])
        out.append(k)
    out = merge(out, gap)
    terms.extend(out)
    return len(out)


for page, m in ov.CM_PAGES:
    st = re.sub(r'^Chief Minister of |, India', '', page)
    for unit in dict.fromkeys(m.values()):
        add('chief-minister', unit, [i for i, u in m.items() if u == unit], page, ctx=(ov.CTX.get(unit, st), st))
for page, m in ov.GOV_PAGES:
    st = re.sub(r'^List of (lieutenant )?(governors|administrators) of (the )?|, India', '', page)
    for (unit, title) in dict.fromkeys(m.values()):
        add('governor', unit, [i for i, u in m.items() if u == (unit, title)], page, title=title, ctx=(st, 'governor'))
for office, page, tabs, ctx in ov.NATIONAL:
    add(office, None, tabs, page, ctx=ctx, gap=3)

# hand-checked corrections and additions
def key(t): return (t['office'], t.get('unit'), t['person'], t['start'])
idx = {key(t): t for t in terms}
for (office, unit, person, start), ch in ov.FIX.items():
    t = idx.get((office, unit, person, start))
    if not t:
        print('!! override target missing', office, unit, person, start); continue
    if ch is None: terms.remove(t)
    else: t.update(ch)
for t in ov.ADD:
    t = dict(t); nm = t.pop('name')
    t['person'] = pid(nm, t.pop('ctx', ('India',)))
    t.setdefault('party', []); t.setdefault('asm', []); t.setdefault('con', [])
    terms.append(t)

terms.sort(key=lambda t: (t['office'], t.get('unit') or '', t['start'], t['end'] or '9'))
if __name__ == '__main__':
    print('terms', len(terms), 'people', len(people), 'party names not mapped', miss)
    print('unresolved', len(amb))
    seen = set()
    for a in amb:
        if a[0] not in seen: seen.add(a[0]); print('  ', a)
    if '-v' in sys.argv:
        for (a, b), d in soft.items(): print(f'{a} -> {b} | {d}')
    json.dump(terms, open(os.path.join(ROOT, 'data/curated/tenures-raw.json'), 'w'), ensure_ascii=False, indent=0)
    json.dump(people, open(os.path.join(ROOT, 'data/curated/people-raw.json'), 'w'), ensure_ascii=False, indent=0)
