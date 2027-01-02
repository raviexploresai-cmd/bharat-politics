# Bharat Politics

**The Complete Political History of India.** An encyclopaedia of Indian politics from Independence in 1947 to December 2026: governments, elections, states, parties, leaders, laws, courts and movements, with numbered sources in every article.

It is a static website. It needs no server, no database, no account and no paid service, and it is hosted free on Cloudflare.

**Read it here: https://bharat-politics.bharat-equity-intelligence.workers.dev/**

> **Status:** online since 25 December 2026. [PROJECT_STATUS.md](PROJECT_STATUS.md) says what is finished and what is missing. [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) says how it is hosted and how a change gets online.

## What is on it

<!-- counts:start -->
|  | On the site |
|---|---|
| General elections, 1951–52 to 2024 | 18, with the winner and runner-up in every seat |
| State elections, 1951–52 to 2026 | 426, of which 415 seat by seat and all with a written account of what happened |
| States and Union Territories | 36 with a written history, and 18 former units with their dates, elections and governments |
| Terms of office since 1947 | 2,032, of which 609 of Chief Ministers and 1,012 of Governors |
| Heads of other Union ministries | 1,271 terms in 35 ministries, from railways to culture |
| People | 1,539 with offices and dates, of whom 1,460 have a written biography |
| Parties | 224 with a page: 115 written profiles and 109 short notes |
| Timeline | 556 events, 283 of them in the states |
| Constitution | 33 topics, all 107 amendments and 44 judgments |
| Articles on history, policy, movements and ideas | 61 on national history, 58 on policies and laws, 25 on movements, 18 on ideologies |
| Parliament, Centre–state relations, developments since 2024 | 11, 13 and 19 articles |
| Archive | 26 documents and 66 photographs |
| Pictures | 1,017, each with its maker and licence |
| Sources | 4,801 |
<!-- counts:end -->

Things a reader can do with it:

* Put any date since 1947 into the **political atlas** and see the states as they were, and who governed each one.
* Open **every general election** and most state elections seat by seat, with maps from 1977, and compare two of them.
* Follow a **state** from its formation to today: its Chief Ministers, elections, spells of President's Rule and coalitions.
* Follow a **party** through its splits and mergers, and see its votes and seats over time.
* Read the **Constitution** by subject, with all 107 amendments and 44 judgments that changed how it is read.
* **Compare** governments, states, parties, Chief Ministers and elections side by side, without scores or rankings.
* **Search** by nickname, initials, old name or spelling, constituency or year.

## Run it on your own computer

You need [Node.js](https://nodejs.org/) 22.23.4 or later.

```sh
git clone https://github.com/raviexploresai-cmd/bharat-politics.git
cd bharat-politics
npm ci
npm run dev        # http://localhost:4321, changes appear at once (search needs a build)
npm run build      # writes the finished site to dist/
npm run serve      # serves dist/ the way Cloudflare does
```

| Command | What it does |
|---|---|
| `npm run build` | Builds the pages and the search index into `dist/` |
| `npm test` | Tests facts, data, links, maps, search and the built pages |
| `npm run test:browser` | Opens the site in Chrome at desktop and phone width (`CHROME_PATH` says where Chrome is) |
| `npm run validate` | Checks all data: dates, successions, totals, sources, links |
| `npm run check` | Checks types |
| `npm run links` | Checks every internal link of the built site |
| `npm run links:external` | Checks that sources and picture pages still answer (needs an open connection) |
| `npm run a11y` | Runs accessibility rules on sample pages |
| `npm run docs` | Rewrites the registers and counts in the documents below from the data |

## Documents

| | |
|---|---|
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | What is done, what is partial, known gaps, the next task |
| [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md) | Aims, scope, phases and decisions |
| [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md) | What to write and collect next, in order |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the site is put together, and how to rebuild the data |
| [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md) | Fields of every kind of article and table, and how to add one |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Colours, type, components and rules for charts and maps |
| [POLITICAL_RESEARCH_STANDARDS.md](POLITICAL_RESEARCH_STANDARDS.md) | Sources, citations, labels and neutrality |
| [ELECTION_DATA_METHODOLOGY.md](ELECTION_DATA_METHODOLOGY.md) | Where results come from, how they were corrected, and definitions |
| [HISTORICAL_TIMELINE_METHODOLOGY.md](HISTORICAL_TIMELINE_METHODOLOGY.md) | Dates, terms of office and events |
| [MAP_DATA_METHODOLOGY.md](MAP_DATA_METHODOLOGY.md) | Boundaries, their sources and their limits |
| [STATE_COVERAGE_MATRIX.md](STATE_COVERAGE_MATRIX.md) | What there is for each state and territory |
| [SOURCE_REGISTER.md](SOURCE_REGISTER.md) | Every source |
| [IMAGE_ATTRIBUTION.md](IMAGE_ATTRIBUTION.md) | Maker and licence of every picture |
| [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) | How it is hosted on Cloudflare, free, and how to change or move it |
| [TESTING_REPORT.md](TESTING_REPORT.md) | What was tested, with results |
| [CHANGELOG.md](CHANGELOG.md) | What changed |

## Read this before relying on it

The articles were written by an AI model, Claude, from the sources listed at the foot of each page. No historian or lawyer has reviewed them. Much of the history rests on Wikipedia articles, read in a copy of May 2026, whose own sources were not reopened. Records run to 24 December 2026. Follow the references before you use a fact, above all in a dispute that is still open.

The site does not claim to cover every event or person. Gaps are listed, not hidden.

## Mistakes and changes

Please open an issue with the page, the sentence and a source. To change something yourself, see [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md), then run `npm run build` and `npm test`.

## Licences

* Program code: [MIT](LICENSE).
* Articles and compiled tables: [CC BY-SA 4.0](LICENSE-CONTENT.md).
* Pictures: each keeps its own licence, listed in [IMAGE_ATTRIBUTION.md](IMAGE_ATTRIBUTION.md).
* Election figures come from the statistical reports of the Election Commission of India, through [india-lok-sabha-results](https://github.com/sameerumralkar/india-lok-sabha-results). Map shapes come from [DataMeet](https://github.com/datameet/maps) and [india-constituency-maps](https://github.com/skthewimp/india-constituency-maps).

The project has no link to a political party, a government or the Election Commission of India.
