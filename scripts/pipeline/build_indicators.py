"""Economic and social series used on the government comparison pages -> src/data/indicators.json.

    build_indicators.py

Read from tables in the research snapshot: IMF growth and inflation (1980 on), United Nations estimates of life
expectancy, infant deaths and fertility (1950 on), and literacy at each census. Average growth during the first
five plans is entered by hand from the article on the plans, because it appears there only in the text.
"""
import json, os, re, sys, duckdb
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from paths import WIKI_DB
db = duckdb.connect(WIKI_DB, read_only=True)
def table(title, key):
    for t in json.loads(db.execute('select tables from a where name = ?', [title]).fetchone()[0]):
        if t['identifier'] == key: return [[c.get('value', '') for c in r] for r in t['headers'][:1] + t['rows']]
    raise SystemExit(f'{title}: no table {key}')
def num(s):
    m = re.search(r'[-−]?\d[\d,]*\.?\d*', s or ''); return float(m.group(0).replace(',', '').replace('−', '-')) if m else None
def column(rows, pattern):
    i = [k for k, h in enumerate(rows[0]) if re.search(pattern, h, re.I)][0]
    return [[int(num(r[0])), num(r[i])] for r in rows[1:] if num(r[0]) and len(r) > i and num(r[i]) is not None]
eco = table('Economy of India', 'data_table1'); un = table('Demographics of India', 'vital_statistics.un_estimates_table1'); lit = table('Literacy in India', 'history_and_progress.post-independence_table1'); pop = table('Demographics of India', 'population_size_and_structure_table2')
print('columns:', un[0])
last = 2025
O = {
    'growth': [p for p in column(eco, r'GDP growth') if p[0] <= last], 'inflation': [p for p in column(eco, r'Inflation') if p[0] <= last],
    'life': column(un, r'life expect'), 'infant': column(un, r'infant'), 'fertility': column(un, r'fertility'),
    'literacy': column(lit, 'Combined'), 'literacyWomen': column(lit, 'Female'), 'population': [[y, round(v / 1e7, 1)] for y, v in column(pop, 'Population')],
    'plans': [['First Plan', 1951, 1956, 2.1, 3.6], ['Second Plan', 1956, 1961, 4.5, 4.27], ['Third Plan', 1961, 1966, 5.6, 2.4], ['Fourth Plan', 1969, 1974, 5.6, 3.3], ['Fifth Plan', 1974, 1978, 4.4, 4.8], ['Sixth Plan', 1980, 1985, 5.2, 5.7], ['Seventh Plan', 1985, 1990, 5.0, 6.01], ['Eighth Plan', 1992, 1997, 5.6, 6.8]],
}
for k, v in O.items(): print(k, len(v), v[0], v[-1])
json.dump(O, open(ROOT + '/src/data/indicators.json', 'w'), indent=0)
