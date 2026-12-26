# Architecture

## In one paragraph

Bharat Politics is a static site built with [Astro](https://astro.build/). Articles are Markdown files. Records such as elections and terms of office are JSON files, made from open data and hand-written tables by Python scripts. `npm run build` turns both into about 2,500 HTML pages and a search index in `dist/`. Any web server can host that folder. Nothing on the site calls another server while it is being read.

```
data/curated/*.tsv ─┐
open data sets ─────┼─ scripts/pipeline/*.py ─→ src/data/*.json ─┐
research snapshot ──┘                       └→ public/data, geo ─┼─ astro build ─→ dist/ ─→ Cloudflare
src/content/**/*.md ─────────────────────────────────────────────┘      └ pagefind (full-text index)
```

The Python step has already been run and its results are in the repository. The hosting service only needs Node.js.

## Choices and reasons

| Choice | Reason |
|---|---|
| Static pages | Free to host, fast, nothing to break or patch, readable without JavaScript |
| Astro 7 with TypeScript | Content collections check the front matter of every article. Pages ship no JavaScript unless they ask for it |
| React 19 only for the interactive parts | Atlas, explorers, comparison and maps. Everything else is plain HTML and CSS |
| D3 modules and TopoJSON for charts and maps | Open source, small, and no map tiles or API keys |
| Hand-written CSS with tokens | See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Pagefind for full text | The index is a set of static files and only the parts needed for a query are loaded |
| JSON files instead of a database | Every change can be seen in Git, and the site can be rebuilt offline |
| Fonts served from the site | No request to a font service, so no tracking and no layout jump |

There are no paid services, trial plans, API keys, cookies, analytics or advertisements. All packages are open source; their notices are in `public/third-party-licences.txt`.

## Folders

```
astro.config.mjs        site address, sitemap, Markdown plugin
src/content/            articles, one folder for each collection
src/content.config.ts   the fields each article must have
src/data/               records the pages read (made by the pipeline, except where noted)
src/pages/              one file for each kind of page; the path is the address
src/layouts/            Base (every page), Article (written pages), About
src/components/         layout, ui, charts, home, data: built to HTML
src/islands/            React components that run in the browser, with their styles
src/lib/                functions used while building; data.ts is the way into the records
src/styles/global.css   tokens, fonts and shared styles
public/                 copied as it is: pictures, map files, election files, _headers, _redirects
data/curated/           tables written by hand, with sources
scripts/pipeline/       Python: from open data and curated tables to src/data
scripts/                checks, local server, registers
tests/                  automatic tests
```

## Pages

| Address | Made from |
|---|---|
| `/` | `src/lib/home.ts` names what is shown; titles and figures come from the pages and records |
| `/timeline/`, `/history/…`, `/contemporary/…` | `events.json`, content |
| `/elections/general/<year>/`, `/elections/states/<state>/<year>/` | `src/data/elections`, `public/data/ge`, `public/data/ae` |
| `/elections/constituencies/<state>/` | Lok Sabha winners by seat name |
| `/elections/compare/?a=1984&b=1989` | Two general elections side by side |
| `/states/<id>/`, `/chief-ministers/`, `/centre-state/…` | `units.json`, `tenures.json`, `presidents-rule.json`, `coalitions.json` |
| `/parties/<id>/`, `/parties/family-tree/`, `/ideologies/<id>/` | `parties.json`, `party-lineage.json` |
| `/people/<id>/`, `/prime-ministers/`, `/presidents/` | `people.json`, `tenures.json`, `ministers.json` |
| `/parliament/ministers/…` | `ministers.json`; the day chooser reads `/data/ministers.json` |
| `/constitution/…`, `/parliament/…`, `/judiciary/cases/<id>/`, `/policies/…`, `/movements/…` | content, `amendments.json` |
| `/atlas/?date=1956-11-01&layer=control` | `/data/atlas.json`, `public/geo` |
| `/data/…` | Dashboard and explorers: compare, governments, parties, tenures, events |
| `/archive/…` | `images.json`, documents |
| `/search/?q=…` | `/data/search.json` for titles and names, Pagefind for full text |
| `/about/…` | Method, sources, neutrality, licences, coverage |

Addresses end with a slash. Moved addresses are in `public/_redirects`.

## How the main parts work

**Citations.** An author writes `[@constitution-text]` or `[@w:Shah Commission; @eci-ge-1977]` after a sentence. `src/lib/remark-evidence.mjs` turns this into numbered links, and `src/components/ui/Sources.astro` prints the list. The register `src/data/sources.json` is built by scanning every article, record and page. An unknown code stops the build.

**Evidence labels.** `[[allegation]]`, `[[court]]` and seven others at the start of a passage become a printed label. Their meanings are on `/about/neutrality/`.

**Links between records.** People, parties, states and pages are named by id in the front matter (`related: [history/emergency]`). An id that does not exist stops the build. Links back are worked out in `src/lib/mentions.ts`.

**Terms of office.** One table, `tenures.json`, holds every term of 19 offices. State pages, people, the atlas and the comparison tool all read it, so a correction appears everywhere at once.

**Atlas.** `/data/atlas.json` lists, for each date on which something changed, who governed each unit. District shapes are joined into states in the browser according to `public/geo/eras.json`. See [MAP_DATA_METHODOLOGY.md](MAP_DATA_METHODOLOGY.md).

**Search.** `src/lib/search-index.ts` collects titles, names, nicknames, old spellings and constituencies into one file (about 540 KB, 140 KB when compressed) that is loaded only when somebody searches. `src/lib/search-core.ts` ranks the results. Extra names are in `data/curated/search-aliases.tsv`. Pagefind adds matches in the text of articles.

**Without JavaScript.** Articles, tables, election results, timelines and lists all work. The atlas, the explorers, the maps and the search need it, and say so.

## Security and privacy

`public/_headers` sets a Content Security Policy that lets pages load only from their own address, forbids framing, and turns off the camera, microphone and location. Preview addresses are kept out of search engines. No form sends data anywhere. `npm run test:browser` checks that no page asks another host for anything.

Because of that policy, Cloudflare Web Analytics or any other outside script will not run unless the policy is changed.

## Size and limits

| | Now | Limit on the free plan |
|---|---|---|
| Files | about 6,800 | 20,000 |
| Largest file | about 1 MB | 25 MB |
| Build | under one minute | 20 minutes |
| Redirects | 10 | 2,000 |

`tests/site.test.mjs` fails if the site comes near a limit. The largest groups of files are pages (about 2,500), search fragments (about 2,500) and pictures (about 940).

## Environment variables

None is needed. Three are read if set:

| Variable | Use | If not set |
|---|---|---|
| `SITE_URL` | Address in canonical links, sitemap and sharing pictures | `https://bharat-politics.bharat-equity-intelligence.workers.dev` |
| `PUBLIC_REPO_URL` | Link for reporting mistakes. Set it to an empty value to remove the link | The GitHub repository |
| `CHROME_PATH` | Chrome for `npm run test:browser` and `npm run a11y` | Common places are tried |

## Rebuilding the data

Only needed to change the election tables or office lists, or to add citations of new articles. It takes about a minute once the inputs are in place.

1. Python 3.11 or later: `python3 -m venv venv && venv/bin/pip install -r scripts/pipeline/requirements.txt`
2. Put the inputs in a folder called `research` beside the repository (or set the variables named in `scripts/pipeline/paths.py`):
   * `git clone https://github.com/sameerumralkar/india-lok-sabha-results research/india-lok-sabha-results`
   * unpack its `data/state_assemblies.db.gz` to `research/state_assemblies.db`
   * the research snapshot: `venv/bin/python scripts/pipeline/fetch_wiki.py` downloads 86 large files, keeps 358,000 articles about India and needs several hours on a slow line
3. `PYTHON=venv/bin/python scripts/pipeline/run.sh`

`run.sh` lists the steps in order with a line on each. Three steps are kept out of it because they are rarely needed: `build_geo.py` (maps), `build_places.py` (towns for testing the maps) and `fetch_images.py` with `build_archive.py` (pictures). Corrections to open data are never made in the output files. They are in `data/curated/`, so that a rebuild keeps them.

Adding or changing an article needs none of this, unless it cites a source that no other page uses. Then add the source to `data/curated/sources.tsv` and run `scripts/pipeline/build_sources.py`, which works without the snapshot for everything except new Wikipedia titles.

## Checks

`npm test` covers facts, data, links, maps, search and the built pages. `npm run test:browser` opens the site in Chrome. Results are in [TESTING_REPORT.md](TESTING_REPORT.md).
