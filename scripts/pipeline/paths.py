"""Where the outside inputs of the pipeline are kept.

They are too large for the repository, and none of them is needed to build the site. By default they are looked for
in a folder called "research" beside the repository; set RESEARCH, or one of the variables below, to use another place.
See "Rebuilding the data" in ARCHITECTURE.md for where each input comes from.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RESEARCH = os.environ.get('RESEARCH', os.path.join(os.path.dirname(ROOT), 'research'))
WIKI_DB = os.environ.get('WIKI_DB', os.path.join(RESEARCH, 'wiki/wiki.duckdb'))            # made by fetch_wiki.py
WIKI_TITLES = os.environ.get('WIKI_TITLES', os.path.join(RESEARCH, 'wiki/titles.pkl'))     # made by fetch_wiki.py
ELECTIONS = os.environ.get('ELECTION_DATA', os.path.join(RESEARCH, 'india-lok-sabha-results/data'))  # clone, MIT licence
ASSEMBLY_DB = os.environ.get('ASSEMBLY_DB', os.path.join(RESEARCH, 'state_assemblies.db'))  # state_assemblies.db.gz, unpacked
