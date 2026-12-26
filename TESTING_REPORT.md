# Testing report

What was tested, how, and what came out. A test that was not run is listed as not run.

**Last full run: 26 December 2026** (Indian time), on Linux with Node.js 22.24 and Google Chrome. Speed and the links to other sites were last measured on 25 December, before the newest 283 biographies.

## Results

| Check | Command | Result |
|---|---|---|
| Build | `npm run build` | Passed: 2,525 pages in about 15 seconds, 6,808 files, 170 MB, no file over 25 MiB |
| Data and articles | `npm run validate` | Passed: about 7,65,000 checks, no errors, 62 notes on overlaps and gaps that are in the record itself |
| Automatic tests | `npm test` | 33 of 33 passed. In the first run one failed, because a new biography linked to a person who has no page. It was corrected, and the whole set was run again |
| In a real browser | `npm run test:browser` | 16 of 16 passed in one run |
| Accessibility | `npm run a11y` | Passed: 110 page views, no problem found. An earlier run found two kinds of problem, which were corrected |
| Types | `npm run check` | Passed: no errors. Its first run found 13, which were corrected |
| Links inside the site | `npm run links` | Passed: 1,77,506 links and anchors, none broken, after the one just mentioned was corrected |
| Speed and search engines | Lighthouse 13.9.1, phone, slow 4G | Speed 100 on the homepage, a biography, a general election and search; 99 on the atlas and a State. Accessibility and good practice 100 on all six. Search engines 100 on five; the search page scores 66 because it asks not to be listed |
| Fresh copy | `git clone`, `npm ci`, `npm run build` | Passed on 25 December with everything installed anew, in 21 seconds. Since then each version is built, validated and checked for broken links in a clean copy before it is pushed |
| Links to other sites | `npm run links:external` | All 872 picture pages on Wikimedia Commons still answer. The addresses of the other sources were **not checked** as a set, because the network where the site was built blocks most of them. Run `npm run links:external` on an ordinary connection |
| On Cloudflare itself | By hand, in the browser of the Claude desktop app, 26 December 2026, 01:40 Indian time | Passed: main pages, the map of the election of 2024 with its 543 constituencies, the atlas at the width of a phone, search, seven redirects, the 404 page, the security headers, and the sitemap with the right address. The automatic browser tests were **not** run against the live address, because the place where they run cannot open it |

## What the tests look at

**Data** (`scripts/validate.mjs`): the shape of every record; dates that do not exist or fall outside a sensible range; terms that overlap or leave a gap; an oath on a polling day; people in office before 24 or after death; seats, votes and winners that do not add up; duplicates; links between records; sources that are missing from the register; pictures without a file, maker or licence; the limits of the hosting plan.

**Facts** (`tests/history.test.mjs`): well-known facts written by hand and compared with the tables. Examples: the winner and seats of the general elections, who was Prime Minister, President or Chief Minister on given days, that no State appears before it existed, the first spell of central rule and the longest in Punjab, and the 107 amendments without a gap.

**Maps** (`tests/maps.test.mjs`): names on constituency shapes against the positions of 5,693 towns.

**Built pages** (`tests/site.test.mjs`): each page has one main heading, a title and description of its own, a language, a canonical address and structured data; the sitemap lists real pages; no page asks another website for a file; every Chief Minister, Prime Minister, President and Chief Justice has a biography, every ended term says how it ended, and events are listed under the term in which they happened.

**Browser** (`tests/browser.spec.mjs`), at 1280 and 390 pixels: every kind of page opens without errors, missing files or sideways scrolling; menu with mouse, keyboard and on a phone; search; atlas; timeline filters; comparison pages; result maps and tables; picture gallery; addresses that keep the chosen filters; pages without JavaScript; the 404 page and redirects.

## By eye

Screenshots of the main kinds of page were looked at on a computer and at the width of a phone while the site was built: homepage, timeline, elections and their maps, States, parties, people, atlas, explorers, archive, search and About. Nobody has tested it on a real phone, in Safari or Firefox, or with a screen reader.

## Mistakes the tests found

All of these were corrected. The method papers say more.

* 27 terms of office linked to the wrong person; 182 seats with the wrong second member; 21 wrong polling days; 89 garbled names of constituencies.
* Four constituency files with names on the wrong shapes.
* Nine kinds of accessibility problem, such as weak contrast on party colours and tables that the keyboard could not scroll.
* A chart cut off on phones, and a jump in the layout while fonts loaded.
* A sentence in about three that did not follow from its source when first drafted. Each was rewritten or removed before publishing.

## Known limits of the testing

* The facts in articles were compared with their sources by the model that wrote them. That is weaker than a check by another person.
* Automatic accessibility rules find perhaps a third to a half of real problems.
* A few names on constituency maps may still be wrong where neither seat is named after a town.
