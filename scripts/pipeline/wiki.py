"""Read-only access to the local copy of the Wikimedia "structured-wikipedia" snapshot.

The snapshot (English Wikipedia, 13 May 2026, CC BY-SA 4.0) is fetched by fetch_wiki.py and
deduplicated into a DuckDB file. Nothing here runs at site build time: these helpers only
feed the curated JSON files under src/data, which are the reviewed source of truth.
"""
import datetime, json, os, re, unicodedata
import duckdb

DB = os.environ.get('WIKI_DB', '/home/user/research/wiki/wiki.duckdb')
_c = duckdb.connect(DB, read_only=True)


def get(name, cols='*'):
    r = _c.execute(f'select {cols} from a where name=?', [name])
    d = [x[0] for x in r.description]
    row = r.fetchone()
    return dict(zip(d, row)) if row else None


def cell(c):
    if isinstance(c, list):
        return ' '.join(cell(x) for x in c)
    return re.sub(r'\s+', ' ', str(c.get('value', ''))).strip() if c else ''


def tables(name):
    r = get(name, 'tables')
    return json.loads(r['tables']) if r and r['tables'] else []


def infobox_items(name):
    """Flat list of (section, label, value) from an article's infobox."""
    r = get(name, 'infoboxes')
    if not r or not r['infoboxes']:
        return []
    out = []

    def go(p, sec):
        n, v, t = p.get('name'), p.get('value'), p.get('type')
        if t == 'section':
            sec = n or sec
        elif v:
            out.append((sec, n or '', v))
        for x in p.get('has_parts', []) or []:
            if t in ('section', 'infobox'):
                go(x, sec)
            else:
                if x.get('value'):
                    out.append((sec, n or '', x['value']))
                for y in x.get('has_parts', []) or []:
                    if y.get('value'):
                        out.append((sec, n or '', y['value']))

    for b in json.loads(r['infoboxes']):
        go(b, '')
    return out


MON = {m: i + 1 for i, m in enumerate(
    'january february march april may june july august september october november december'.split())}
MON.update({k[:3]: v for k, v in list(MON.items())})


def date(s):
    """ISO date from a table cell; None for an incumbent; '?text' when it cannot be read."""
    s = s.strip().replace('\xa0', ' ')
    if re.search('incumbent|present', s, re.I):
        return None
    m = re.match(r'(\d{4}-\d\d-\d\d)', s)
    if m:
        return m.group(1)
    m = re.search(r'(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})', s)
    if m and m.group(2).lower() in MON:
        return f'{m.group(3)}-{MON[m.group(2).lower()]:02d}-{int(m.group(1)):02d}'
    m = re.search(r'([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})', s)
    if m and m.group(1).lower() in MON:
        return f'{m.group(3)}-{MON[m.group(1).lower()]:02d}-{int(m.group(2)):02d}'
    m = re.search(r'([A-Za-z]+)\s+(\d{4})', s)
    if m and m.group(1).lower() in MON:
        return f'{m.group(2)}-{MON[m.group(1).lower()]:02d}'
    m = re.fullmatch(r'(?:c\.\s*)?(\d{4})', s)
    if m:
        return m.group(1)
    return '?' + s


def nonlatin(s):
    return re.sub(r'[ऀ-෿؀-ۿꯀ-꯿᱐-᱿]+', ' ', s)


def slug(s):
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower().replace("'", '').replace('’', '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def near(a, b, days=2):
    try:
        return abs((datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days) <= days
    except (ValueError, TypeError):
        return False
