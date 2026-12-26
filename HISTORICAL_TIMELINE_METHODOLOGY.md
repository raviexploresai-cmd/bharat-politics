# Dates, terms of office and events

## What there is

| Table | Rows | File read by the site | Made from |
|---|--:|---|---|
| Events | 556 | `src/data/events.json` | `data/curated/events/*.tsv` |
| Terms of office | 2,032 | `src/data/tenures.json` | Lists of office holders, with corrections in `data/curated/office_overrides.py` |
| Heads of Union ministries | 1,271 | `src/data/ministers.json` | Lists in the articles on each ministry. Every term was compared with the article on the government of the time (`check_ministers.py`); corrections and reasons are in `data/curated/minister_overrides.py` |
| Spells of central rule | 135 | `src/data/presidents-rule.json` | `data/curated/presidents-rule.tsv` |
| States and territories, present and former | 54 | `src/data/units.json` | `data/curated/units.tsv` |
| Governments of the Union | 18 | `src/data/governments.json` | `data/curated/governments.txt` |
| Coalitions in the States | 134 | `src/data/coalitions.json` | `data/curated/coalitions.tsv` |
| Constitutional amendments | 107 | `src/data/amendments.json` | `data/curated/amendments.tsv` |

## The timeline

It has two layers.

* **Written events.** 273 are national and 283 belong to one State or territory. Each has a date, a title, a kind, a line or two of text and at least one source. The build stops if a source is unknown.
* **Events that follow from the records.** A State's timeline adds each new Chief Minister, each spell of President's Rule and each Assembly election from the tables. They are not written twice, so a correction in the table corrects the timeline too. When a written event falls on the same day as a change of government, only the written one is shown.

**How national events were chosen.** An event is in if it changed who governed, the map, the Constitution or a major law, or if it is needed to follow one that did. Elections, wars, peace accords, mass movements, large outbreaks of violence, landmark judgments and turning points in the economy are included by that test. The list favours events of national effect. It is a selection, and [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md) lists what is thin.

**Kinds**: government, election, law, constitution, reorganisation, movement, conflict, economy, foreign relations, court, crisis, party, society.

## Dates

* Dates are written `YYYY-MM-DD`. When a source gives only the month or the year, only that is stored (`1975-06`, `1950`) and only that is shown. A day is never filled in by guessing.
* For a law, the date is that of assent or of coming into force, and the text says which. For a judgment it is the day it was given. For a long event it is the first day.
* The day of an election is the **last day of polling**.
* When sources disagree, the primary source wins. If none can be read, the date that fits the other records is used, or the date is cut back to the month, and the reason is written beside it in the table.

## Terms of office

One row is one unbroken period in one office. A Chief Minister who wins an election and stays has one row. One who leaves and returns has two.

* **Start** is the day of the oath, **end** the day of resignation, dismissal, death or handing over. A minister who carried on until a successor came is counted to that day.
* **Acting** holders are included and marked.
* **Party** is the party at the start. Changes during a term are in `data/curated/party-shifts.tsv`.
* **How a term ended** is written by hand with a source for 272 terms of Chief Ministers. For 130 more it is the recorded reason for the President's Rule that followed. For the rest the page states what the tables show: an election, a new leader of the same party, a death in office or the reorganisation of the State.
* **Events during a term** are the written events of that State whose date lies inside the term. An event known only by its month or year counts if the whole of it does. Being listed there does not mean that the Chief Minister caused the event.
* Heads of government of Jammu and Kashmir before 30 March 1965 were called Prime Ministers. They are listed with the Chief Ministers under that title.

Offices covered: President, Vice President, Governor-General, Prime Minister, Deputy Prime Minister, the ministers of finance, home, defence and external affairs, Speaker and Deputy Speaker, Deputy Chairman of the Rajya Sabha, Leaders of the Opposition in both Houses, Chief Justice, Chief Election Commissioner, Attorney General, Governors and Chief Ministers.

## Central rule

The register holds President's Rule under Article 356, and Governor's Rule in Jammu and Kashmir. There is one row for each proclamation. The reason is put into one of eleven classes: loss of a majority, instability, defections, law and order, change of government at the Centre, and so on. The class follows the reason given at the time or in the reference work. It does not judge whether the step was right. The article on President's Rule gives the tests set out by the Sarkaria Commission and the Bommai judgment.

## Corrections made to the sources

The first check of the data (`npm run validate`) found these errors in the reference articles or in how they had been read. All are corrected.

* 27 terms of office were linked to another person of the same or a similar name.
* The table of President's Rule gave 2 November 1967 for Haryana (it was 21 November) and 1978 for Sikkim (it was 1979).
* In three States a Chief Minister's term ran on to the day the Assembly was dissolved, after central rule had begun.
* 21 polling days were wrong, such as Tripura 1993, for which the article gives the day first fixed and not the day on which the postponed poll was held. See [ELECTION_DATA_METHODOLOGY.md](ELECTION_DATA_METHODOLOGY.md).
* Founding and closing dates of about 110 small parties, first written from general knowledge, were often wrong. They were replaced with dated, sourced notes, and `?` marks a party that is gone but whose last year was not found.

## Checks that run every time

`npm run validate` reports a term that ends before it starts, two Chief Ministers of one State at the same time, a Chief Minister during central rule, a gap with neither, an office held before the age of 24 or after death, a ministry that took office on a polling day, a Governor or minister with an unknown party or State, and any date that does not exist. `tests/history.test.mjs` compares well-known dates and successions with values written by hand.

## Known gaps

* 42 elections have no polling day.
* Three terms of Chief Ministers have no written reason for their end, because the sources give none: Madhya Bharat in 1949, Manipur in January 1980 and Nagaland in January 1989.
* The Comptrollers and Auditors General and State ministers are not in the table.
* The Rajpramukhs and Chief Commissioners of most former units before 1956 are missing.
* The timelines of Goa, Puducherry, Mizoram, Meghalaya, Ladakh and the Andaman and Nicobar Islands have only four written events each.

## Adding an event

Add a line to a file in `data/curated/events` (a file with "state" in its name marks its events as local), then run `build_events.py` and `build_sources.py`:

```
date        title                               units       type     text                     link                src
1969-07-19  Fourteen banks are nationalised     (empty)     economy  An ordinance took over…  policies/banking    w:Bank nationalisation in India
```

Write the title in the present tense and in plain words. Say what happened and leave the interpretation to the article it links to.
