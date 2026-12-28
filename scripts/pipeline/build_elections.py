"""Builds election JSON from the ECI-derived database (see ELECTION_DATA_METHODOLOGY.md).

Input: a clone of github.com/sameerumralkar/india-lok-sabha-results (MIT), whose rows carry the URL of
the Election Commission report each seat was parsed from. Output: src/data/elections/*.json (build time)
and public/data/{ge,ae}/*.json (loaded by the explorers).
"""
import difflib, csv, gzip, html, json, os, re, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from partymap import NAMES, eci, registry, ROOT
from paths import ASSEMBLY_DB, ELECTIONS as SRC
OUT_B = os.path.join(ROOT, 'src/data/elections'); OUT_P = os.path.join(ROOT, 'public/data')
for d in (OUT_B, OUT_P + '/ge', OUT_P + '/ae'): os.makedirs(d, exist_ok=True)

UNIT = {'Madras':'madras-state','Bombay':'bombay-state','Mysore':'mysore-state','Hyderabad':'hyderabad-state','PEPSU':'pepsu','Goa, Daman & Diu':'goa-daman-and-diu',
 'Dadra & Nagar Haveli and Daman & Diu':'dadra-and-nagar-haveli-and-daman-and-diu','Andaman & Nicobar Islands':'andaman-and-nicobar-islands','Jammu & Kashmir':'jammu-and-kashmir',
 'Dadra & Nagar Haveli':'dadra-and-nagar-haveli','Daman & Diu':'daman-and-diu'}
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', ' and ')).strip('-')
def unit(s): return UNIT.get(s) or slug(s)

SMALL = {'and','of','the','alias','urf','de','da','e'}
KEEP = {'II','III','IV','VIII'}
# table headings that the PDF transcription ran into the last name on a page
JUNK = re.compile(r'\s*(?:%\s*Votes\b|\bCand Sl\b|\bCandidate Name\b|\bSex Age Category\b|\bGeneral Postal Total\b).*$', re.I | re.S)
def person(n, year):
    n = JUNK.sub('', html.unescape(html.unescape(n)))
    n = re.sub(r"\s*(?:'+\s*E\s*'+|\[\s*E\s*\])\s*$", '', n, flags=re.I)   # an "E" for "elected" printed behind the name
    n = re.sub(r'\bDR\s*\|\|\s*\.?', 'DR. ', n, flags=re.I)
    n = re.sub(r'(?<=\b[A-Za-z])>', '.', re.sub(r'\\(?=O\b)', '/', n, flags=re.I)).replace('\\', '').rstrip('* ')     # slips of the transcription
    n = re.sub(r'(?<=[A-Za-z])0(?=[A-Za-z])', 'O', n)
    n = re.sub(r'"\s+(?=\w)', lambda m: '"' if n.count('"', 0, m.start()) % 2 == 0 else m[0], re.sub(r"'{2,}", '"', n))
    n = re.sub(r'-Ë"$', '', n)
    n = re.sub(r'\[\s*([^\]]+?)\s*\]', r'(\1)', n)
    n = re.sub(r'\s+', ' ', n.replace('\n', ' ')).strip(' .,')
    n = re.sub(r'^\d{1,2}[ .)]+(?=[A-Za-z(])', '', n)   # serial number
    if ',' in n and int(year) <= 1962:
        a, b = n.split(',', 1); n = b.strip() + ' ' + a.strip()
    n = re.sub(r'\((?:[^)]*(?:WINNER|ELECTED)[^)]*)\)', '', n)
    n = re.sub(r'\s*\(\s*(?:S\.?\s*[CT]\.?|GEN)\s*\)?\s*$', '', n, flags=re.I)   # the 1957 reports print the category after the name
    n = re.sub(r'^(?:SHRI|SMT|SH|KUM|KUMARI|SRI|MR|MRS|MS|THIRU|TMT|ADV|ADVOCATE)[\. :]+(?=\w)', '', n, flags=re.I).replace('Prof:', 'Prof.')
    def w(t):
        if not t: return t
        if t.upper() in KEEP: return t.upper()
        m = re.fullmatch(r"((?:[A-Za-z]\.)+)([A-Za-z].*)?", t)
        if m:
            ini = ' '.join(x + '.' for x in m.group(1).upper().split('.') if x)
            return ini + (' ' + w(m.group(2)) if m.group(2) else '')
        if len(t) == 1: return t.upper()
        if t.upper() in ('DR', 'DR.'): return 'Dr.'
        if t.lower() in SMALL and t.lower() != 'de': return t.lower()
        parts = re.split(r"([-'’(\"/])", t.lower())
        return ''.join(p[:1].upper() + p[1:] if i % 2 == 0 else p for i, p in enumerate(parts))
    s = ' '.join(w(t) for t in n.split(' '))
    s = re.sub(r"'S\b", "'s", s)
    return s[:1].upper() + s[1:]
def place(n):
    n = JUNK.sub('', n)
    n = re.sub(r'\s*\((SC|ST|GEN|BL|S\.C\.|S\.T\.)\)\s*$', '', n.strip(), flags=re.I)
    n = re.sub(r'\s+', ' ', n)
    s = ' '.join(re.sub(r"(^|[-(/'.])([a-z])", lambda m: m.group(1) + m.group(2).upper(), t.lower()) for t in n.split(' '))
    return re.sub(r'(?<![A-Za-z])(Ii|Iii|Iv|Vi|Vii|Viii)(?![A-Za-z])', lambda m: m[1].upper(), re.sub(r'\b([IV])(?: ([IV]))(?: ([IV]))?$', lambda m: ''.join(x for x in m.groups() if x), s))

names = collections.defaultdict(collections.Counter)
import sqlite3
def num(x, f=int):
    try: return f(float(x))
    except Exception: return None

reg = registry(); auto = {}
code_names = collections.defaultdict(collections.Counter)   # id -> names printed for it
printed = {}                                               # (state or '', year, code) -> name printed in that report
def tidy(nm):
    nm = re.sub(r"\bParty Of\b", 'Party of', nm).replace(" Of ", " of ").replace("'S", "'s").replace("’S", "’s").replace(' And ', ' and ')
    nm = re.sub(r' Par$', ' Party', nm)   # the reports cut long names at fifty letters
    return re.sub(r'\(([a-z])', lambda m: '(' + m[1].upper(), nm)
def plain(n): return re.sub(r'[^a-z]', '', n.lower().replace('bhartiya', 'bharatiya').replace('party', '').replace('the ', ''))
def alike(a, b): return difflib.SequenceMatcher(None, plain(a), plain(b)).ratio() >= .55
for r in csv.DictReader(open(SRC + '/parties.csv', encoding='utf8')):
    if r['name'] and r['name'].lower() not in ('xxx', 'abc'): code_names[eci(r['party'], r['year'])][r['name']] += 1; printed['', r['year'], r['party']] = r['name']
for st, y, p, nm in sqlite3.connect(ASSEMBLY_DB).execute('select state,year,party,name from ae_parties'):
    if nm and nm.lower() not in ('xxx', 'abc'): code_names[eci(p, y, st)][nm] += 1; printed[st, str(y), p] = nm
def pid(code, year, state):
    """Site id for a party code. The Commission reuses codes, so an unlisted code is split by the name printed beside it."""
    i = eci(code, year, state)
    if i in reg: return i
    if i in NAMES: nm = NAMES[i]
    else:
        nm = code_names[i].most_common(1)
        nm = nm[0][0] if nm else code
        own = printed.get((state, str(year), code)) or printed.get(('', str(year), code))
        if own and not alike(own, nm):
            i += '-' + '-'.join(w for w in re.sub(r'[^a-z0-9 ]', '', own.lower()).split() if w not in ('party', 'the', 'of'))[:24].strip('-'); nm = own
    if i not in auto: auto[i] = dict(id=i, abbr=code, name=tidy(nm), color='#a8a294', founded=None, ended=None, family='minor', auto=True)
    return i

def bare(n): return re.sub(r'\((sc|st|gen)\)|[^a-z]', '', n.lower())
class Cands(dict):
    """Candidate rows by (year, state, seat number). Where the source gives two seats one number, rows are told apart by name."""
    def of(self, y, st, c, nk):
        rows = self.get((y, st, int(c[nk + '_no'])), [])
        names = {bare(r[nk + '_name']) for r in rows if r.get(nk + '_name')}
        return rows if len(names) < 2 else [r for r in rows if bare(r[nk + '_name']) == bare(c[nk + '_name'])]
def load(cand_iter, cons_iter, key):
    C = Cands()
    for r in cand_iter: C.setdefault((r['year'], r['state'], int(r[key])), []).append(r)
    E = collections.defaultdict(list); nk = key[:2]
    for r in cons_iter: E[(r['year'], r['state'])].append(r)
    # the same seat listed twice under two spellings, once without any votes: keep the row that has the votes
    for (y, st), cons in E.items():
        byno = collections.defaultdict(list)
        for c in cons: byno[int(c[key])].append(c)
        for no, cs in byno.items():
            full = [c for c in cs if num(c['valid_votes'])]
            for c in cs:
                if len(cs) > 1 and full and not num(c['valid_votes']) and any(difflib.SequenceMatcher(None, bare(c[nk + '_name']), bare(f[nk + '_name'])).ratio() > .6 for f in full):
                    cons.remove(c); C[(y, st, no)] = [r for r in C[(y, st, no)] if bare(r[nk + '_name']) != bare(c[nk + '_name'])]
                    print('dropped duplicate', y, st, no, c[nk + '_name'], '| kept', full[0][nk + '_name'])
    return C, E

def undouble(C, E, nk):
    """A few seats list every candidate twice, which doubles the votes. Keep one of each and add the votes up again."""
    for (y, st), cons in E.items():
        for c in cons:
            rows = [r for r in C.of(y, st, c, nk)]; seen = {}
            for r in rows: seen.setdefault((bare(r['candidate']), r['party'], r['votes']), []).append(r)
            if len(rows) < 4 or len(seen) > 0.6 * len(rows): continue
            for same in seen.values():
                for r in same[1:]: C[(y, st, int(c[nk + '_no']))].remove(r); same[0]['won'] = max(same[0]['won'], r['won'])
            kept = [x[0] for x in seen.values()]; tot = sum(num(r['votes']) or 0 for r in kept if r['party'] != 'NOTA')
            for r in kept: r['vote_share'] = str(100 * (num(r['votes']) or 0) / tot)
            c['valid_votes'] = str(tot); print('doubled rows removed', y, st, c[nk + '_no'], c[nk + '_name'], len(rows), '->', len(kept))
TWO = json.load(open(os.path.join(ROOT, 'data/curated/assembly-two-member.json'))); FIXED2 = collections.defaultdict(collections.Counter)
def two_member_note(y, st):
    n = FIXED2.get((y, st))
    if not n: return ''
    many = lambda k: 'one such seat' if k == 1 else f'{k} such seats'
    how = 'from the list of members in the article listed below' if not n['rule'] else 'by this rule, from the reserved candidates marked in the report' if not n['article'] else 'from the list of members in the article listed below or, where that is unclear, by this rule'
    return f"Some seats elected two members, one of them reserved. The reserved seat went to the reserved candidate with the most votes, who often came third or lower, but the open data marks the first two candidates as elected. The members of {many(sum(n.values()))} have been corrected {how}."
def two_member(C, E):
    """Members of the two-member seats of 1951-57 and clean names, from data/curated/assembly-two-member.json."""
    for p in TWO['rows']:
        cons = [c for c in E[(p['y'], p['st'])] if c['ac_no'] == p['no'] and c['ac_name'] == p['was']]; assert len(cons) == 1, p
        c = cons[0]; rows = C.of(p['y'], p['st'], c, 'ac')
        if 'won' in p:
            assert len(p['won']) == p.get('seats', 2), p
            for r in rows: r['won'] = '0'
            for w in p['won']:   # the name alone, or "name|party" where two candidates share a name
                hit = [r for r in rows if w in (r['candidate'], r['candidate'] + '|' + r['party'])]; assert hit, (p, w)
                max(hit, key=lambda r: num(r['votes']) or 0)['won'] = '1'
            FIXED2[(p['y'], p['st'])][p['from']] += 1
        if 'seats' in p: c['seats'] = str(p['seats'])
        if 'res' in p: c['reserved'] = p['res']
        if 'name' in p:
            c['ac_name'] = p['name']
            for r in rows: r['ac_name'] = p['name']
def seat(rows, c, nk, year, state):
    rows = [r for r in rows if r['party'] not in ('NOTA',)]
    rows.sort(key=lambda r: -(num(r['votes']) or 0))
    W = [r for r in rows if r['won'] == '1']; L = [r for r in rows if r['won'] != '1']
    k = int(c['seats'] or 1)
    # a number of electors smaller than the votes cast is a slip in the source: leave it out
    if k == 1 and num(c['electors']) and max(num(c['valid_votes']) or 0, num(c['voters']) or 0) > num(c['electors']): c = dict(c, electors='', turnout='')
    out = dict(n=int(c['pc_no' if nk == 'pc' else 'ac_no']), name=place(c['pc_name' if nk == 'pc' else 'ac_name']), res=c['reserved'] if c['reserved'] in ('SC', 'ST') else '', k=k,
               el=num(c['electors']) or None, to=(num(c['turnout'], float) or None) if k == 1 else None, valid=num(c['valid_votes']))
    out['w'] = [[person(r['candidate'], year), pid(r['party'], year, state), num(r['votes']), round(num(r['vote_share'], float) or 0, 2)] for r in W]
    if L and k == 1: r = L[0]; out['r'] = [person(r['candidate'], year), pid(r['party'], year, state), num(r['votes']), round(num(r['vote_share'], float) or 0, 2)]
    if k == 1 and W and L and num(W[0]['votes']) is not None and num(L[0]['votes']) is not None: out['m'] = num(W[0]['votes']) - num(L[0]['votes'])
    if any(r['uncontested'] == '1' for r in W): out['unc'] = 1
    out['c'] = len(rows)
    return out

def party_table(rows, year, state=None):
    """rows: candidate rows. contested/won counts and vote shares over valid votes excluding NOTA."""
    A = {}; tot = 0
    for r in rows:
        if r['party'] == 'NOTA': continue
        p = pid(r['party'], year, r['state']); a = A.setdefault(p, [p, 0, 0, 0])
        a[1] += 1; a[2] += r['won'] == '1'; v = num(r['votes']) or 0; a[3] += v; tot += v
    T = sorted(A.values(), key=lambda a: (-a[2], -a[3]))
    return [a + [round(100 * a[3] / tot, 2) if tot else None] for a in T], tot

FIXES = {(f['u'], f['key']): f for f in json.load(open(os.path.join(ROOT, 'data/curated/assembly-fixes.json')))}
def apply_fix(rec, f):
    """Corrections with a stated reason; every one is printed on the page of the election."""
    row = {p[0]: p for p in rec['parties']}
    def get(p):
        assert p in reg or p in auto, p
        if p not in row: row[p] = [p, 0, 0, 0, None]; rec['parties'].append(row[p])
        return row[p]
    for a, b, n in f.get('move', []):   # winners listed under another label; votes cannot be split
        get(a)[2] -= n; get(b)[2] += n; row[a][3] = row[b][3] = 0; row[a][4] = row[b][4] = None; row[b][1] = 0
    for p, n in f.get('add', []): get(p)[2] += n
    for p, n in f.get('won', {}).items(): get(p)[2] = n
    if 'seats' in f: rec['seats'] = f['seats']
    rec['note'] = f['note']
    if 'wiki' in f: rec['wiki'] = f['wiki']
    rec['parties'].sort(key=lambda a: (-a[2], -a[3]))
    if f.get('won') or f.get('add') or 'seats' in f: assert sum(p[2] for p in rec['parties']) == rec['seats'], (f['u'], f['key'], sum(p[2] for p in rec['parties']), rec['seats'])

def main():
    # ---------------------------------------------------------------- general elections
    # polls deferred to 1985 (Assam, Punjab) and 1992 (Punjab) belong to the 1984 and 1991 general elections
    CYC = {'1985': '1984', '1992': '1991'}
    # Surat was filled without a poll in 2024 and the source gives its number, 24, to the next seat as well
    RENUM = {('2024', 'Gujarat', 'Navsari'): '25', ('2024', 'Gujarat', 'Valsad'): '26'}
    def cyc(it):
        for r in it:
            r['year'] = CYC.get(r['year'], r['year'])
            r['pc_no'] = RENUM.get((r['year'], r['state'], r['pc_name'].title()), r['pc_no'])
            yield r
    C, E = load(cyc(csv.DictReader(open(SRC + '/candidates.csv', encoding='utf8'))), cyc(csv.DictReader(open(SRC + '/constituencies.csv', encoding='utf8'))), 'pc_no')
    # seats that the dataset lacks, entered by hand with their own sources
    fix = json.load(open(os.path.join(ROOT, 'data/curated/patch-constituencies.json')))
    for c in fix['general']:
        tot = sum(x[2] for x in c['candidates']); y, st = c['year'], c['state']
        E[(y, st)].append(dict(c, reserved='GEN', seats='1', valid_votes=str(tot)))
        C[(y, st, int(c['pc_no']))] = [dict(year=y, state=st, party=p, pc_name=c['pc_name'], candidate=n, votes=str(v), vote_share=str(100 * v / tot), won=str(w), uncontested='0') for n, p, v, w in c['candidates']]
    years = sorted({y for y, _ in E}); ge = []
    summ = {r['year']: r for r in csv.DictReader(open(SRC + '/election_summary.csv'))}
    byyear = collections.defaultdict(list)
    for (y, s, n), rows in C.items(): byyear[y] += rows
    for y in years:
        nat, tot = party_table(byyear[y], y); S = summ[y]
        states = []; pcs = []; srcs = collections.Counter()
        for (yy, st), cons in sorted(E.items()):
            if yy != y: continue
            rows = [r for c in cons for r in C.of(y, st, c, 'pc')]
            t, tv = party_table(rows, y)
            el = sum(num(c['electors']) or 0 for c in cons)
            vo = sum(num(c['voters']) or 0 for c in cons)
            multi = any(int(c['seats'] or 1) > 1 for c in cons)
            states.append(dict(s=unit(st), name=st, seats=sum(int(c['seats'] or 1) for c in cons), el=el, valid=tv, to=None if multi or not el else round(100 * vo / el, 2),
                               p=[a for a in t if a[2] > 0 or (a[4] or 0) >= 0.5]))
            for c in sorted(cons, key=lambda c: int(c['pc_no'])):
                srcs[c['source']] += 1
                pcs.append([unit(st), seat(C.of(y, st, c, 'pc'), c, 'pc', y, st)])
        extra = [c for c in fix['general'] if c['year'] == y]; O = fix['official'].get(y, {})
        rec = dict(year=int(y), ls=int(S['lok_sabha']), seats=int(S['seats']) + len(extra), constituencies=int(S['constituencies']) + len(extra), candidates=int(S['candidates']) + sum(len(c['candidates']) for c in extra),
                   electors=O.get('electors', int(S['electors'])), valid=tot, turnout=None if y in ('1951', '1957') else O.get('turnout', float(S['turnout'])),
                   parties=[a for a in nat if a[2] > 0 or (a[4] or 0) >= 0.1], others=sum(1 for a in nat if not (a[2] > 0 or (a[4] or 0) >= 0.1)), source=srcs.most_common(1)[0][0])
        ge.append(rec)
        json.dump(dict(**rec, states=states, pcs=pcs), open(f'{OUT_P}/ge/{y}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(ge, open(OUT_B + '/general.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    # ---------------------------------------------------------------- assembly elections
    C, E = load(csv.DictReader(gzip.open(SRC + '/ae_candidates.csv.gz', 'rt', encoding='utf8')), csv.DictReader(open(SRC + '/ae_constituencies.csv', encoding='utf8')), 'ac_no')
    undouble(C, E, 'ac'); two_member(C, E)
    notes = collections.defaultdict(list)
    for (n,) in sqlite3.connect(ASSEMBLY_DB).execute('select * from ae_data_notes'):
        m = re.match(r'(.+?) (\d{4}): (.+)', n)
        if m and 'multi-member seat' not in m.group(3): notes[(m.group(2), m.group(1))].append(m.group(3))
    ae = []
    def emit(y, st, cons, name=None, label=None, renum=0):
        rows = [r for c in cons for r in C.of(y, st, c, 'ac')]
        t, tv = party_table(rows, y, st)
        slip = [c for c in cons if int(c['seats'] or 1) == 1 and num(c['electors']) and max(num(c['valid_votes']) or 0, num(c['voters']) or 0) > num(c['electors'])]
        el = sum(num(c['electors']) or 0 for c in cons if c not in slip)
        multi = any(int(c['seats'] or 1) > 1 for c in cons)
        cc = [c for c in cons if num(c['voters']) and num(c['electors']) and c not in slip]
        u = unit(name or st)
        rec = dict(u=u, name=name or st, year=int(y), seats=sum(int(c['seats'] or 1) for c in cons), constituencies=len(cons), candidates=sum(a[1] for a in t), electors=el or None, valid=tv,
                   turnout=None if multi or not cc else round(100 * sum(num(c['voters']) for c in cc) / sum(num(c['electors']) for c in cc), 2),
                   parties=[a for a in t if a[2] > 0 or (a[4] or 0) >= 0.5], source=collections.Counter(c['source'] for c in cons).most_common(1)[0][0])
        if notes.get((y, st)): rec['notes'] = notes[(y, st)]
        if label: rec['label'] = label
        fx = FIXES.pop((u, str(y)), None)
        if fx: apply_fix(rec, fx)
        extra = [two_member_note(y, st)] if u != 'telangana' else []
        if slip and el: extra.append(f"The number of electors printed for {' and '.join(place(c['ac_name']) for c in slip)} is smaller than the votes cast there. It has been left out, so the total number of electors is slightly low.")
        if any(extra): rec['note'] = ' '.join(x for x in [rec.get('note'), *extra] if x)
        if extra and extra[0] and f'{u}-{y}' in TWO['articles']: rec.setdefault('wiki', TWO['articles'][f'{u}-{y}'])
        if not rec.get('note', 1): del rec['note']
        ae.append(rec)
        acs = [seat(C.of(y, st, c, 'ac'), c, 'ac', y, st) for c in sorted(cons, key=lambda c: int(c['ac_no']))]
        for a in acs:
            new = (fx or {}).get('relabel', {}); w = a['w'][0] if a['w'] else None
            if w and w[1] == 'ind' and (a['name'] in new or '*' in new): w[1] = new.get(a['name']) or new['*']
        json.dump(dict(**rec, acs=acs), open(f'{OUT_P}/ae/{u}-{y}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    for (y, st), cons in sorted(E.items(), key=lambda x: (x[0][1], x[0][0])):
        if st == 'Andhra Pradesh' and y == '2014':
            emit(y, st, [c for c in cons if int(c['ac_no']) >= 120]); emit(y, st, [c for c in cons if int(c['ac_no']) <= 119], name='Telangana')
        elif st == 'Andhra Pradesh' and y == '1955': emit(y, st, cons, name='Andhra State')
        elif st == 'Bombay' and y == '1957': emit(y, st, cons, label='bilingual Bombay')
        else: emit(y, st, cons)
    # elections the dataset lacks: party totals entered by hand, no constituency table
    names = {r['u']: r['name'] for r in ae}
    for x in json.load(open(os.path.join(ROOT, 'data/curated/assembly-extra.json')))['elections']:
        assert sum(p[2] for p in x['p']) == x['seats'], (x['u'], x['year'])
        for p in x['p']: assert p[0] in reg, p[0]
        rec = dict(u=x['u'], name=names.get(x['u'], x['u'].replace('-', ' ').title().replace(' And ', ' and ')), year=x['year'], seats=x['seats'], parties=x['p'], turnout=x.get('turnout'), wiki=x['w'], extra=1)
        rec.update({k: x[k] for k in ('key', 'label', 'note') if k in x and x.get(k) != str(x['year'])})
        ae.append(rec)
    assert not FIXES, FIXES
    ae.sort(key=lambda r: (r['u'], r['year'], r.get('key', '~')))
    json.dump(ae, open(OUT_B + '/assembly.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    used = {a[0] for r in ge + ae for a in r['parties']}
    P = {**reg, **{k: v for k, v in auto.items()}}
    json.dump(P, open(os.path.join(ROOT, 'src/data/parties.json'), 'w'), indent=0, ensure_ascii=False)
    print('GE', len(ge), 'AE', len(ae), 'parties', len(reg), 'auto', len(auto), 'auto with seats', len([k for k in auto if any(a[0] == k and a[2] for r in ge + ae for a in r['parties'])]))
main()
