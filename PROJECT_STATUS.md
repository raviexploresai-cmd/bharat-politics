# Project status

**As of 26 December 2026.** Version 1.0.0 is online at https://bharat-politics.bharat-equity-intelligence.workers.dev/. Every change that is pushed to `main` on GitHub is built and published by Cloudflare within about a minute: see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

The site covers a great deal, but not everything. It does not claim that every political event or person since 1947 is in it.

## In numbers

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

[STATE_COVERAGE_MATRIX.md](STATE_COVERAGE_MATRIX.md) gives the same for each State.

## Finished

* **Pages:** homepage with 20 sections, national timeline, history, contemporary developments, archive, States, Chief Ministers, Prime Ministers, Presidents, parties and their family tree, people, Constitution, Parliament, judiciary, policies, movements, ideologies, Centre–State relations, atlas, data explorers, search, About.
* **Interactive parts:** political atlas for any date; maps of 13 general and 291 State elections; comparison of two general elections; explorer of terms of office; explorer of parties; comparison of governments, States, parties, Chief Ministers and more; national dashboard; filters for lists and timelines.
* **Search:** names, nicknames, initials, old spellings, constituencies, years and full text.
* **Sources:** numbered on every article, with a register that can be searched.
* **Rules of neutrality** and labels for kinds of claim.
* **Phones, keyboard and print.** Speed and accessibility measured: see [TESTING_REPORT.md](TESTING_REPORT.md).
* **Hosting files:** security headers, redirects, 404 page, sitemap, robots.txt.

## Partly done

| Part | What is there | What is missing |
|---|---|---|
| People | Offices, dates, party and sources for all 1,539. A written life for 1,460: every Prime Minister, President, Chief Minister, Chief Justice, Chief Election Commissioner and Attorney General of India, every presiding officer of both Houses, everyone who has headed one of 39 major Union ministries, and 255 leaders of parties and movements, makers of the Constitution, scientists and officials who held none of the offices recorded here | A written life for the other 79, all of them Governors or administrators, on whom the copy of Wikipedia used here has no article. A free portrait for four in ten |
| Parties | 224 pages | 109 of them have only a short sourced note. About 576 very small parties appear in tables by short name only |
| State elections | 426 with party totals, 415 seat by seat, all with a written account of what happened | 42 have no polling day |
| Chief Ministers' terms | Dates, parties, elections, coalitions and how it ended, for all 609 | The reason for the end of three. Events during the term for about two in three, because the timeline has none in those years |
| States | A written history of each | Districts in detail, ministers, members of the Assemblies |
| Contemporary pages | 19, checked in December 2026 | They need rereading every three months |

## Not started

By-elections, local elections, Rajya Sabha elections, lists of legislators, articles on the 18 former units, languages other than English, downloads as CSV files.

## Gaps in the sources

* **Official sites could not be opened** from the place where the site was built (`eci.gov.in`, `prsindia.org`, `legislative.gov.in`, `archive.org`). About 80% of the sources are therefore Wikipedia articles, read in a snapshot of May 2026. Later facts come from news reports.
* Results missing from the open data: Puducherry before 1964, Sikkim before 1979, 6 seats of Manipur in 1990, 3 seats of Assam in 1951.
* Detailed results of 11 State elections: party totals only.
* Boundaries of constituencies before 1977.
* The makers of the constituency shapes of 1977 to 2004 stated no clear terms: see [MAP_DATA_METHODOLOGY.md](MAP_DATA_METHODOLOGY.md).
* State income: nothing for Lakshadweep, Ladakh, and Dadra and Nagar Haveli and Daman and Diu. National growth and inflation series start in 1980.

## Data that has not been verified

* Second members of some two-member seats in Madras State and Hyderabad, 1951–52.
* Party votes in South Delhi in 1967, which are derived from the national totals.
* Party totals of 41 State elections, which differ slightly between the two sources compared.
* Exact closing dates of about 30 small parties, shown as not known.
* Dates of office before 1956 in the former units, which rest on one source.
* No person with knowledge of the subject has reviewed the text. It was written by an AI model, Claude, from the sources cited.

## Open questions for the owner

* **Licence.** Text and data are under CC BY-SA 4.0 and code under MIT. The first follows from the use of Wikipedia. The second can be changed.
* **Reports of mistakes** go to the GitHub repository. Set `PUBLIC_REPO_URL` to an empty value to remove the links.
* **Maps before 2008** may be removed if you prefer not to rely on files without clear terms.

## Next task

The first items of [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md):

1. A review of the most contested pages by people who know the subject.
2. Official sources for the main references.
3. Biographies of the other Governors.

## Taking up the work again

The repository holds everything that the site is made of. Read [ARCHITECTURE.md](ARCHITECTURE.md) and [CONTENT_SCHEMA.md](CONTENT_SCHEMA.md), run `npm ci`, `npm run build` and `npm test`, and start with the list above. Rebuilding the data from its origins also needs the open data sets and the Wikipedia snapshot named in ARCHITECTURE.md. Adding articles does not.
