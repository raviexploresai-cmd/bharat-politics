#!/bin/sh
# Rebuilds src/data and public/data from the tables in data/curated and the outside inputs (see paths.py).
# The site itself does not need this: it builds from the finished files, which are in the repository.
#
#   PYTHON=/path/to/venv/bin/python scripts/pipeline/run.sh
#
# Takes about a minute. The order matters: later steps read what earlier ones wrote.
set -eu
cd "$(dirname "$0")/../.."
PY="${PYTHON:-python3}"
step() { echo "== $1"; "$PY" "scripts/pipeline/$1.py"; }

step build_elections         # results of general and state elections, from the Election Commission's reports
step join_maps               # links each result to a shape on the constituency maps
step build_ae_dates          # polling dates of state elections
step build_offices           # terms of office
step build_ministers         # heads of the major Union ministries
step build_people            # life dates and pictures of the people named in them
step build_units             # states and Union Territories, present and past
step build_presidents_rule
step finalize                # joins people, terms and pictures into the files that the pages read
step build_coalitions
step build_indicators        # growth and inflation
step build_governments
step build_state_economy
step build_lineage           # splits, mergers and renamings of parties
step build_events            # timeline
step build_sources           # must come last: reads every citation on the site and stops at one it cannot resolve
