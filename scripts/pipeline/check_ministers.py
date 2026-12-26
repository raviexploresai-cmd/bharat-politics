"""Compare the lists of ministers with the tables in the articles on each Prime Minister's ministry.

The two are kept by different editors, so a date that agrees in both is safer than one read from a single table.
Prints the terms that differ by more than a week or are missing in the other place.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki as w
import build_offices as bo
import build_ministers as bm
from datetime import date

GOV = [('First Nehru ministry', '1947-08-15', '1952-05-13'), ('Second Nehru ministry', '1952-05-13', '1957-04-17'), ('Third Nehru ministry', '1957-04-17', '1962-04-10'), ('Fourth Nehru ministry', '1962-04-10', '1964-06-09'),
       ('Shastri ministry', '1964-06-09', '1966-01-24'), ('First Indira Gandhi ministry', '1966-01-24', '1967-03-13'), ('Second Indira Gandhi ministry', '1967-03-13', '1971-03-18'), ('Third Indira Gandhi ministry', '1971-03-18', '1977-03-24'),
       ('Desai ministry', '1977-03-24', '1979-07-28'), ('Charan Singh ministry', '1979-07-28', '1980-01-14'), ('Fourth Indira Gandhi ministry', '1980-01-14', '1984-10-31'), ('First Rajiv Gandhi ministry', '1984-10-31', '1984-12-31'),
       ('Second Rajiv Gandhi ministry', '1984-12-31', '1989-12-02'), ('V. P. Singh ministry', '1989-12-02', '1990-11-10'), ('Chandra Shekhar ministry', '1990-11-10', '1991-06-21'), ('Rao ministry', '1991-06-21', '1996-05-16'),
       ('First Vajpayee ministry', '1996-05-16', '1996-06-01'), ('Deve Gowda ministry', '1996-06-01', '1997-04-21'), ('Gujral ministry', '1997-04-21', '1998-03-19'), ('Second Vajpayee ministry', '1998-03-19', '1999-10-13'),
       ('Third Vajpayee ministry', '1999-10-13', '2004-05-22'), ('First Manmohan Singh ministry', '2004-05-22', '2009-05-22'), ('Second Manmohan Singh ministry', '2009-05-22', '2014-05-26'), ('First Modi ministry', '2014-05-26', '2019-05-30'),
       ('Second Modi ministry', '2019-05-30', '2024-06-09'), ('Third Modi ministry', '2024-06-09', None)]
WORD = {'railways': 'Railway', 'agriculture': 'Agricultur', 'commerce': 'Commerce|International Trade|Foreign Trade', 'industry': 'Industr', 'education': 'Education|Human Resource', 'law': r'\bLaw', 'health': 'Health', 'labour': 'Labour',
        'information': 'Information and B', 'petroleum': 'Petrol|Fuel', 'communications': 'Communication|Posts', 'steel': 'Steel', 'parliamentary-affairs': 'Parliamentary', 'civil-aviation': 'Aviation', 'power': 'Power|Energy', 'coal': 'Coal|Energy',
        'mines': 'Mines', 'transport': 'Transport|Shipping', 'housing': 'Housing|Urban|Works|Supply', 'rural-development': 'Rural', 'water': 'Irrigation|Water|Jal', 'food': 'Food|Civil Supplies|Consumer', 'environment': 'Environment', 'textiles': 'Textile',
        'social-justice': 'Social|Welfare', 'planning': 'Planning', 'tourism': 'Tourism', 'chemicals': 'Chemical|Fertili', 'heavy-industries': 'Heavy', 'tribal-affairs': 'Tribal', 'women-children': 'Women', 'shipping': 'Shipping|Ports', 'culture': 'Cultur',
        'youth-sports': 'Youth|Sport', 'science': 'Science|Scientific'}
day = lambda s: date(*map(int, s.split('-')))
gap = lambda a, b: abs((day(a) - day(b)).days)


def councils(site):
    """[(government index, portfolio, person, start, end, cabinet-level table?)]"""
    out = []
    for gi, (art, a0, b0) in enumerate(GOV):
        for ti, t in enumerate(w.tables(art)):
            h = [w.cell(c) for c in (t.get('headers') or [[]])[0]]
            if not h or h[0] != 'Portfolio': continue
            for r in t['rows']:
                c = [w.cell(x) for x in r]
                if len(c) < 4 or len(set(c)) < 3: continue
                nm = re.sub(r'\s*[(\[].*$', '', c[1]).strip()
                a = bm.mo.NAME.get(nm); disp, a = (nm, '' if a == '-' else a) if a else bo.resolve(nm, ('India', 'politician'))
                key = site.get(a) or bm.mo.ID.get(a) or w.slug(re.sub(r'\s*\([^)]*\)$', '', a or disp))
                iso = lambda s, d: s if re.fullmatch(r'\d{4}-\d\d-\d\d', s) else d
                out.append((gi, c[0], key, iso(c[2], a0), iso(c[3], b0), ti == 0))
    return out


if __name__ == '__main__':
    site, F = bm.site_ids()
    people, L, _ = bm.lists(site)
    C = councils(site)
    print(len(C), 'rows in the articles on ministries')
    bad = n = 0
    for mid, T in L.items():
        for t in T:
            for gi, (g, a0, b0) in enumerate(GOV):
                a, b = max(t['start'], a0), min(t['end'] or '9999-12-31', b0 or '9999-12-31')
                if a >= b: continue
                n += 1
                R = sorted((x[3], x[4] or '9999-12-31') for x in C if x[0] == gi and x[2] == t['person'] and re.search(WORD[mid], x[1]) and x[3] < b and (x[4] or '9999-12-31') > a)
                if not R:
                    bad += 1; other = sorted({x[2] for x in C if x[0] == gi and x[5] and re.search(WORD[mid], x[1]) and x[3] < b and (x[4] or '9999-12-31') > a})
                    print(f'{mid:<22}{a} {b if b[0] != "9" else "now":<11}{t["person"]:<28}NOT THERE; others: {", ".join(other)}')
                    continue
                s, e = R[0][0], R[0][1]
                for x in R[1:]:
                    if gap(x[0], min(e, '2100-01-01')) < 4 or x[0] < e: e = max(e, x[1])
                d1, d2 = gap(a, s), gap(min(b, '2100-01-01'), min(e, '2100-01-01'))
                if (d1 > 7 and s != a0) or (d1 > 7 and a != a0) or d2 > 7:
                    bad += 1; print(f'{mid:<22}{a} {b if b[0] != "9" else "now":<11}{t["person"]:<28}there {s} {e if e[0] != "9" else "now"}')
    print(n, 'terms compared,', bad, 'to look at')
