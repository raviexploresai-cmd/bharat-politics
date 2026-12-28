# Content schema

Articles live in `src/content/<collection>/<id>.md`. The file name is the id and the last part of the address. The fields are checked by `src/content.config.ts` when the site is built, and by `npm run validate`. Records live in `src/data/*.json` and are made by the pipeline from open data and from the tables in `data/curated/`.

## An article

```markdown
---
title: "The Emergency"
summary: "One or two sentences, 20 to 420 characters. Shown in lists, search results and previews."
verified: "2026-12-24"
kind: event
era: "The Indira Gandhi years"
start: "1975-06-25"
end: "1977-03-21"
people: [indira-gandhi, fakhruddin-ali-ahmed]
parties: [inc, janata]
units: [gujarat, tamil-nadu]
related: [constitution/emergency-provisions, cases/adm-jabalpur]
aliases: ["Emergency of 1975", "Internal Emergency"]
---

## Background

Text, with a source after each paragraph or claim [@w:The Emergency (India); @some-source-id].

[[allegation]] A charge is labelled, and says who made it and what the reply was [@source].
```

### Fields that every collection has

| Field | Needed | Meaning |
|---|---|---|
| `title`, `summary` | yes | As above |
| `verified` | yes | Date on which the text was last checked against its sources |
| `people`, `parties`, `units` | no | Ids. They create links in both directions |
| `related` | no | Pages as `collection/id`, shown at the foot |
| `aliases` | no | Other names. They are found by the search |
| `further` | no | Source ids for further reading |
| `image` | no | Id of a picture in `images.json` |
| `order` | no | Position in lists |

Dates are `YYYY`, `YYYY-MM` or `YYYY-MM-DD`: give only what the source gives. Lists are written `[a, b]`.

### Fields of each collection

| Collection | Address | Extra fields (needed ones in bold) |
|---|---|---|
| `history` | `/history/<id>/` | **`kind`** (`era` or `event`), **`start`**, `end`, **`era`**, `turning` (a turning point, shown on the front page) |
| `states` | `/states/<id>/` | `facts` |
| `parties` | `/parties/<id>/` | **`founded`**, `ended`, `founders`, `leaders`, `headquarters`, `symbol`, `eci`, `alliances`, **`status`** (`national`, `state`, `registered`, `dissolved`, `merged`), **`family`** |
| `people` | `/people/<id>/` | `known` (up to three lines on what the person is known for), `roles` |
| `constitution` | `/constitution/<id>/` | `articles`, **`group`** |
| `cases` | `/judiciary/cases/<id>/` | **`decided`**, **`citation`**, `court`, **`bench`**, `split`, `articles`, **`topic`**, `judgment` (address of the text), **`standing`** (whether it is still good law) |
| `parliament` | `/parliament/<id>/` | `group` |
| `policies` | `/policies/<id>/` | **`category`**, **`government`**, `announced`, `enacted`, `inForce`, `ended`, `ministry`, `law`, **`status`** |
| `movements` | `/movements/<id>/` | **`type`**, **`start`**, `end`, **`region`** |
| `ideologies` | `/ideologies/<id>/` | none |
| `centre-state` | `/centre-state/<id>/` | `articles` |
| `contemporary` | `/contemporary/<id>/` | **`eventDate`**, **`published`**, **`topic`**, **`status`** |
| `elections` | `/elections/general/<id>/` | **`year`**, **`polled`**, `counted` |
| `state-elections` | section “What happened” of `/elections/states/<unit>/<key>/` | only **`title`** and **`verified`**; no `summary`. The file is `<unit>/<key>.md`, 45 to 180 words |
| `documents` | `/archive/documents/<id>/` | **`date`**, **`type`**, **`holder`**, **`url`** |

A party profile must have a section on how the party describes itself and one on how others describe it. A person, party, state or election has a page even without an article: it then shows the records alone and says that no article has been written.

### Citations and labels

* `[@id]` cites an entry of `data/curated/sources.tsv`. `[@w:Article title]` cites a Wikipedia article at the revision that was read. Several are separated by semicolons.
* Election reports have ready-made ids: `eci-ge-1977` and `eci-ae-bihar-1990`.
* Labels: `[[fact]] [[official]] [[allegation]] [[court]] [[scholarly]] [[described]] [[analysis]] [[position]] [[disputed]]`. See [POLITICAL_RESEARCH_STANDARDS.md](POLITICAL_RESEARCH_STANDARDS.md).

After adding a citation run `python3 scripts/pipeline/build_sources.py`.

## Tables written by hand (`data/curated/`)

Tab-separated files with a header line. Lists inside a cell are separated by semicolons, except ids, which are separated by commas.

| File | Columns |
|---|---|
| `sources.tsv` | id, kind, title, author, publisher, date, url, accessed, note |
| `events/*.tsv` | date, title, units, type, text, link, src. Files with "state" in the name hold state events. If the place belonged to another State at the time, give both, as in `andhra-pradesh,madras-state`: the event then appears on both timelines and under the Chief Minister of that day |
| `units.tsv` | id, name, native name, language, kind (`state`, `ut`, `former`), code, region, capital, formed, note, seats, districts, area, population of 2011, languages, high court, earlier units, other names |
| `presidents-rule.tsv` | unit, start, end, kind, reason |
| `coalitions.tsv` | unit, start, end, name, parties, note, src |
| `term-notes/chief-ministers.tsv` | unit, person, start, exit, note, src |
| `party-notes.tsv` | id, founded, ended (`?` if gone but undated), note, src |
| `../curated-parties.tsv` | id, abbreviation, name, colour, founded, ended, family (no header) |
| `party-shifts.tsv` | Chief Ministers who changed party during a term |
| `amendments.tsv` | number, year, date, theme, prime minister, what changed, effect, note |
| `head-of-state-elections.tsv` | Presidential and vice-presidential elections |
| `governments.txt` | Union governments for the comparison page, in blocks |
| `archive.tsv` | Captions, places and dates of historical photographs |
| `people-extra.tsv` | People who held no listed office but have a page |
| `search-aliases.tsv` | page, other names |
| `seat-spellings.tsv` | unit, name, spellings of a constituency in other reports |
| `capitals.tsv` | unit, place, latitude, longitude, from, to |
| `state-economy.tsv` | Income of each state compared with the national average |
| `assembly-fixes.json`, `assembly-two-member.json`, `patch-constituencies.json`, `assembly-extra.json`, `assembly-dates-fix.tsv`, `office_overrides.py` | Corrections to open data, each with its reason |

## Records (`src/data/`)

| File | One record |
|---|---|
| `tenures.json` | `office`, `person`, `start`; and where they apply `unit`, `end`, `party` (list), `acting`, `con` (constituency), `by` (appointed by), `exit`, `note`, `shift` (change of party in mid-term), `cites` |
| `ministers.json` | `ministries`: `id`, `name`, `post`, `group`, `note`, `cites`, `names` (what the post was called, with the first day). `terms`: `ministry`, `person`, `start`, `end`, `party`, `part` (food or civil supplies, when they were two ministries), `rank` (`cabinet`, `independent`, `state`, `below-cabinet`, `state-then-cabinet`), `cites`. Made by `build_ministers.py` from `data/curated/ministries.tsv` and `minister_overrides.py` |
| `people.json` | `id`, `name`; `born`, `died`, places, education, `desc`, `article`, `partyText`, `img` |
| `parties.json` | By id: `abbr`, `name`, `color`, `founded`, `ended`, `family`, `note`, `cites`. `auto` marks small parties known only by a code in the reports |
| `units.json` | As in `units.tsv`, with sources |
| `events.json` | `id`, `date`, `title`, `type`, `text`, `units`, `link`, `cites`; `local` for state events |
| `presidents-rule.json` | `unit`, `start`, `end`, `days`, `kind`, `reason` |
| `coalitions.json` | By unit: start, end (0 if it lasts), name, parties, note, sources |
| `amendments.json` | `no`, `year`, `date`, `theme`, `pm`, `changed`, `what`, `note` |
| `governments.json`, `indicators.json`, `state-economy.json` | Comparison pages and charts |
| `party-lineage.json` | Parties with dates, and events (`split`, `merger`, `rename`) that link them |
| `elections/general.json`, `elections/assembly.json` | `seats`, `constituencies`, `candidates`, `electors`, `valid`, `turnout`, `parties` as `[party, contested, won, votes, share]`, `source` |
| `elections/assembly-dates.json` | Last day of polling, the dates as printed, the article |
| `images.json` | `id`, `src`, `subject`, `file`, `page`, `licence`, `licenceUrl`, `artist`, `date`; captions for the archive |
| `sources.json` | As in `sources.tsv` |
| `meta.json` | Date to which the records run, and the version |

`public/data/ge/<year>.json` and `public/data/ae/<state>-<year>.json` hold the seats: `n` number, `name`, `res` (`SC` or `ST`), `k` members, `el` electors, `to` turnout, `valid` votes, `w` winners and `r` runner-up as `[name, party, votes, share]`, `m` margin, `c` candidates, `unc` unopposed, `g` shape on the map.

## Adding something

**An article:** write the Markdown file, run `build_sources.py` if it has new citations, then `npm run build`, `npm run validate` and `npm test`.

**A person:** if they held an office in the tables they already have a page at an id made from their name. Otherwise add a line to `people-extra.tsv` and run the pipeline.

**A state election:** when the open data set has it, pull the new version and run the pipeline. Until then add party totals to `assembly-extra.json`.

**A new office holder:** the terms come from lists in the research snapshot. Later changes go into `ADD` in `office_overrides.py` with a date and a source.

After any change to the data run `npm run docs`, which updates the registers and counts in the documents.
