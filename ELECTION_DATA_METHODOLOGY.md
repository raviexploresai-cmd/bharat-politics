# Election data: sources, corrections and definitions

## What there is

* **18 general elections**, 1951–52 to 2024: every seat with the winner, the runner-up, their votes, the electors and the turnout, and totals for each state and party.
* **426 State and Union Territory elections**, 1951–52 to 2026. 415 have every seat. 11 have only the seats won by each party, because their detailed results are not in the open data: Arunachal Pradesh 2014, Bihar in February and October 2005, Goa, Daman and Diu 1963, Gujarat 2007 and 2012, Haryana 2005, Himachal Pradesh 2007, Jharkhand 2005, and Jammu and Kashmir 1951 and 1957.
* **34 elections of Presidents and Vice Presidents.**

By-elections, elections to the Rajya Sabha and Legislative Councils, and local elections are not in the tables.

## Where the figures come from

The Election Commission of India publishes a statistical report on every election. Its older reports are PDF files. The open data set [india-lok-sabha-results](https://github.com/sameerumralkar/india-lok-sabha-results) by Sameer Umralkar has put them into tables, and each row there names the report it was read from. This site uses that data set. Pages of elections link to the Commission's report.

Two other sources serve as checks:

* [eci_results](https://github.com/in-rolls/eci_results) by Gaurav Sood, for elections since November 2023;
* the Wikipedia article on each election, for party totals, members and polling days.

`scripts/pipeline/build_elections.py` does the work. Nothing is typed into the output files by hand. Every correction is in a file under `data/curated` with its reason, and corrections that change a party's seats are printed on the page of that election.

## Corrections made

| What | How many | File |
|---|---|---|
| Members of seats that elected two, 1951–57 | 182 seats in 13 elections | `assembly-two-member.json` |
| Party totals: winners listed as independents because their party was new (Telugu Desam 1983, Mizo National Front 1987, Muslim United Front 1987, Zoram People's Movement 2018); seats filled without a contest; seats missing from the data | 14 elections | `assembly-fixes.json` |
| Explanations printed with an election, where nothing was changed | 11 elections | `assembly-fixes.json` |
| New Delhi and South Delhi, 1967, missing from the data | 2 seats | `patch-constituencies.json` |
| Names of constituencies garbled in the PDF reports, or spelt in several ways | 161 | `seat-spellings.tsv` |
| Polling days | 65 elections | `assembly-dates-fix.tsv` |
| Seats or candidates entered twice (Gujarat 2017, Tripura 2018, Bihar 1951, Delhi 1983) | 7 seats | `build_elections.py` |
| Electors fewer than the votes cast, which is a misprint: left out | 8 seats | `build_elections.py`, with a note on the page |

**Seats with two members.** In 1951–52 and 1957 many constituencies elected two members, one of them from the Scheduled Castes or Tribes. The second seat went to the reserved candidate with the most votes, who often came third or lower. The open data simply took the first two. The members were checked against the lists of members and, where these are silent, worked out from the rule. For Madras State and Hyderabad in 1951–52 the lists are incomplete, so some second members there may still be wrong. 

**South Delhi, 1967.** The party votes of this seat are the difference between the national totals and the other 519 seats.

**Polling days** come from the tables in Wikipedia articles, which were wrong for about one election in ten: day and month exchanged, or the day of counting or of the oath given instead. They were compared with the text of the same article, with a second article, with the dates on which ministries took office and, where these disagreed, with other sources such as debates of the Lok Sabha. 42 elections have no day that could be trusted and show only the year.

## Definitions

| Term | Meaning here |
|---|---|
| Year | The year in the Commission's report. Elections held from October 1951 to February 1952 are 1951. Polls put off to 1985 (Assam and Punjab) and 1992 (Punjab) are counted with the general elections of 1984 and 1991 |
| Vote share | A party's votes as a percentage of **valid votes**. NOTA is not counted in either |
| Turnout | Votes cast as a percentage of electors. Not given for 1951–52 and 1957, when electors in seats with two or three members had several votes, nor for State elections with such seats |
| Majority | More than half of the seats in the House |
| Margin | The winner's votes minus the runner-up's, in votes or as a percentage of valid votes |
| Others | Parties with no seat and less than 0.1% of the vote in a general election, or 0.5% in a State |
| Independents | Candidates whom the Commission lists as independents |

**Vote shares of alliances are not calculated.** Partners do not stand in every seat, so adding their shares would mislead. Coalition pages list partners and seats.

**Comparing vote shares over time** needs care. A party that contests fewer seats gets a smaller share. Parties split, merge and change names. Constituencies were redrawn, mainly for 1957, 1962–67, 1977 and 2008. The pages say so where shares are compared.

## Parties

The Commission's codes change from election to election and the same letters can mean different parties. `scripts/pipeline/partymap.py` assigns each code, by year and State, to one party. Rules:

* A party that splits keeps its page for the side that the Commission or a court recognised, and the other side gets its own page. The family tree of parties (`src/data/party-lineage.json`) records splits, mergers and changes of name.
* The Congress of 1969 to 1977 led by Indira Gandhi and the Congress (I) of 1978 are the main line of the Indian National Congress. The Congress (O) and others have their own pages.
* 224 parties have a page. Another 576 or so appear in the tables under the Commission's short name only. The most that any of them won is 12 seats, by the Kisan Mazdoor Lok Paksha in Gujarat in 1975.

## How it was checked

* `npm run validate` checks that seats add up to the size of the house, votes to the valid votes, winners have the most votes, no seat appears twice, and every party and unit exists: about 6,45,000 checks on election results.
* 369 State elections have the same party totals as the article on the election. 41 differ, mostly by one to three seats, because the two sources put new parties and independents in different places. 16 could not be compared. Where they differ, the Commission's figure is shown unless a note says otherwise.
* `tests/history.test.mjs` checks well-known results against figures written by hand.

## Known problems

* Puducherry before 1964 and Sikkim before 1979 are missing. Manipur 1990 lacks 6 of its 60 seats. Assam 1983 has 109 of 126, because voting was not held in 17.
* The first Assembly of Assam (1951) lacks constituencies 25 to 27.
* 16 State elections between 2004 and 2007 have no number of electors, so no turnout.
* For the first Lok Sabha the data gives the Ganatantra Parishad 5 seats and independents 38. The Commission's summary has 6 and 37.
* Names of candidates are as printed, with capital letters and obvious misprints corrected. Spellings of one person differ between years, so candidates are not linked to the pages of people.
* 2026 results are from the Commission's detailed results and may be revised by courts or by-elections.

## Adding an election

1. Get the new release of the data set, or prepare a table with the same columns.
2. Run `scripts/pipeline/run.sh` (see [ARCHITECTURE.md](ARCHITECTURE.md)).
3. Add new party codes to `partymap.py` if the script lists any.
4. Run `npm run validate` and compare the totals with the Commission's site.
5. Update the pages in `src/content/contemporary` and the State's article.
