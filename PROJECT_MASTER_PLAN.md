# Master plan

## Aim

A free, open encyclopaedia that lets anyone understand how India has been governed since 15 August 1947: who held power, how they won and lost it, what they did with it, how the States came to be, how the Constitution changed, and what is happening now. Every article has numbered sources, and the text takes no side.

**Readers in mind:** students and people preparing for examinations, teachers, journalists, and citizens who want to check a date or follow a story.

## Principles

1. **True before complete.** A gap that is stated is better than a guess that is hidden.
2. **Neutral.** The rules are in [POLITICAL_RESEARCH_STANDARDS.md](POLITICAL_RESEARCH_STANDARDS.md).
3. **History as it was.** Maps, names, States and parties are shown as they were at the time.
4. **Free for ever.** Open-source tools, open data, free hosting. No paid service, API key, tracker or advertisement.
5. **Static first.** Pages are plain files that open quickly on a cheap phone and will still open in ten years.
6. **Everything can be rebuilt.** Data comes from scripts and hand-written tables in this repository.

## Scope

In: the Union and its governments; 28 States, 8 Union Territories and 18 former units; general and State elections; parties; holders of the main offices; the Constitution, Parliament and the courts; policies; movements; ideas; relations between the Centre and the States; current developments, marked as such; documents and photographs with a clear licence.

Out, for now: local elections, by-elections, members of legislatures other than Chief Ministers, opinion polls, forecasts, and translation. Reasons and order are in [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md).

## Phases

| | Phase | State |
|--:|---|---|
| 1 | Environment and architecture | Done |
| 2 | Project set-up and design system | Done |
| 3 | Homepage and navigation | Done: 20 sections |
| 4 | Historical timeline | Done. More events for small States would help |
| 5 | National election database | Done: 18 general elections, every seat |
| 6 | Encyclopaedia of States and Union Territories | Done: 36 portals with written histories. District history is thin |
| 7 | Chief Ministers and political personalities | Done as a first release: all terms of all 417 Chief Ministers, each with a written biography, and 763 biographies in all. The other 574 people, most of them Governors, have offices and dates, or a short note, only |
| 8 | Parties | Partly done. 115 full profiles, 109 short notes |
| 9 | Constitution, Parliament, judiciary | Done: 33 topics, 107 amendments, 44 judgments, 11 pages on Parliament |
| 10 | Policies and movements | Done: 58 and 25 articles, and 18 on ideologies |
| 11 | Interactive atlas | Done, for any date since 1947 |
| 12 | Election charts and comparisons | Done: eight explorers |
| 13 | Photographs and documents | Done as a first release: 66 photographs, 26 documents |
| 14 | Search | Done |
| 15 | More content, checking of sources | Goes on. Official sources should replace encyclopaedia articles |
| 16 | Phones and accessibility | Done and tested automatically. Not yet tested by people who use a screen reader |
| 17 | Tests | Done: see [TESTING_REPORT.md](TESTING_REPORT.md) |
| 18 | Speed and search engines | Done |
| 19 | GitHub and Cloudflare | Done. Online since 25 December 2026 at https://bharat-politics.bharat-equity-intelligence.workers.dev/: see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) |
| 20 | Documents and handover | Done, and kept up to date |

[PROJECT_STATUS.md](PROJECT_STATUS.md) has the details.

## Decisions

| Decision | Why | What was rejected |
|---|---|---|
| Astro with Markdown and JSON files | Pages are ready-made HTML, and every article's fields are checked at build time | Next.js (more JavaScript than a reference work needs), a hosted database or CMS (cost, upkeep) |
| A Cloudflare Worker that only serves files, Free plan | Enough room for 20,000 files, no limit on visitors, and it is what Cloudflare offers new accounts first | A paid host. Cloudflare Pages is just as good and free, and the repository works there too |
| Own maps from open shape files | No key, no cost, past borders can be shown | Google Maps, Mapbox |
| Pagefind and a small index of names | Search works without a server | Algolia, which has a free tier but needs an account and a key |
| A snapshot of Wikipedia as the ground layer for dates and offices, with the Commission's data for elections | Official sites could not be reached from the building environment, and the licence allows reuse | Copying figures from memory or from pages without a licence |
| Text under CC BY-SA 4.0, code under MIT | The text adapts Wikipedia, whose licence asks for the same terms | |
| Kinds of claim are labelled in the text | Readers can tell a finding from a charge | A separate "controversies" page for each person |
| No scores or rankings of governments | They hide more than they show, and would make the site a judge | |
| Pictures only from Wikimedia Commons, with the licence read for each | Reuse conditions can be checked | Photographs from news sites or government sites with unclear terms |
| Months instead of days where a day is doubtful | A false day looks as certain as a true one | |

## What would make a second release

1. A review by a historian and a lawyer, beginning with the most contested pages.
2. Encyclopaedia references replaced by official or academic ones on the 50 most read pages.
3. Written biographies of the Chief Justices, Chief Election Commissioners and Attorneys General, and then of the Governors.
4. State Council of Ministers lists and Legislative Assembly members for recent terms.
5. Hindi, then other languages.
