"""Makes the research database: articles about India from Wikimedia's "structured-wikipedia" snapshot of English Wikipedia.

    python scripts/pipeline/fetch_wiki.py [number of files, default all 86]

Source: https://huggingface.co/datasets/wikimedia/structured-wikipedia (CC BY-SA 4.0). The 86 files are downloaded one
after another, only articles that mention India or its legislatures are kept, and each file is then deleted, so about
6 GB of free disk is enough. Finished files are skipped when the script is run again. The dataset is replaced from time
to time: a new run can give later revisions than the ones of 13 May 2026 that this site was written from, so compare
src/data/sources.json before and after.
"""
import concurrent.futures as cf, os, pickle, subprocess, sys
import duckdb
from paths import WIKI_DB, WIKI_TITLES

DIR = os.path.dirname(WIKI_DB); PARTS = os.path.join(DIR, 'parts'); os.makedirs(PARTS, exist_ok=True)
URL = 'https://huggingface.co/datasets/wikimedia/structured-wikipedia/resolve/main/enwiki/data/enwiki_namespace_0_{}.parquet'
COLUMNS = '''identifier as id, name, url, description, abstract, date_modified, version.identifier as rev, main_entity.identifier as qid,
             image.content_url as image, infoboxes, sections, tables, "references" as refs'''
STATES = ('Andhra|Arunachal|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal|Jharkhand|Karnataka|Kerala|Madhya|Maharashtra|Manipur|Meghalaya|'
          'Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil|Telangana|Tripura|Uttar|West Bengal|Delhi|Jammu|Ladakh|Puducherry|India')
KEEP = f"""description ilike '%india%' or abstract ilike '%india%'
   or infoboxes ilike '%lok sabha%' or infoboxes ilike '%rajya sabha%' or infoboxes ilike '%legislative assembly%'
   or sections ilike '%lok sabha%' or sections ilike '%rajya sabha%' or sections ilike '%constitution of india%' or tables ilike '%lok sabha%'
   or (sections ilike '%chief minister%' and sections ilike '%india%')
   or regexp_matches(name, '(?i)(chief ministers?|governors?|lieutenant governors?|elections?|speakers?|assembly) .*({STATES})')"""


def part(i):
    out = os.path.join(PARTS, f'{i:02d}.parquet'); raw = os.path.join(DIR, f'raw_{i}.parquet')
    if os.path.exists(out): return i, 'already there'
    if subprocess.run(['curl', '-sfL', '--retry', '3', '-m', '900', '-o', raw, URL.format(i)]).returncode: return i, 'DOWNLOAD FAILED'
    con = duckdb.connect(); con.execute('set threads = 2')
    con.execute(f"copy (select {COLUMNS} from '{raw}' where {KEEP}) to '{out}.new' (format parquet, compression zstd, row_group_size 5000)")
    os.rename(out + '.new', out); os.remove(raw)
    return i, 'done'


if __name__ == '__main__':
    with cf.ThreadPoolExecutor(4) as pool:
        for i, state in pool.map(part, range(int(sys.argv[1]) if len(sys.argv) > 1 else 86)): print(i, state, flush=True)
    if os.path.exists(WIKI_DB): sys.exit(f'{WIKI_DB} exists already; move it away to build a new one')
    con = duckdb.connect(WIKI_DB)
    # an article can appear twice; the latest revision is kept
    con.execute(f"create table a as select * from read_parquet('{PARTS}/*.parquet') qualify row_number() over (partition by name order by rev desc) = 1")
    con.execute('create index ia on a(name)')
    titles = {n: (rev, str(day)[:10]) for n, rev, day in con.execute('select name, rev, date_modified from a').fetchall()}
    pickle.dump(titles, open(WIKI_TITLES, 'wb')); print(len(titles), 'articles')
