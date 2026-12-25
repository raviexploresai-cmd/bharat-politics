# Research standards

Rules for anyone, person or program, who writes or changes text or data on this site. The short version for readers is at `/about/neutrality/`.

## 1. Which source to use

Use the highest one on this list that you can open and read. Never cite one that you have not read.

1. The Constitution, Acts, gazettes and reports of courts.
2. The Election Commission's statistical reports.
3. Parliament's debates and papers, reports of commissions of inquiry, ministries and the Press Information Bureau.
4. University presses, journals and recognised research bodies.
5. Newspapers and magazines of record, for events of their time.
6. Reference works, including Wikipedia, for dates, offices and the outline of events.

**What the site rests on today.** Of its sources, about four in five are Wikipedia articles, read in a snapshot taken up to 13 May 2026. Most official Indian sites could not be reached from the place where the site was built. This is the main weakness of the site and it is stated on the About page. Election results come from the Commission's reports through an open data set. Judgments are linked on Indian Kanoon or the Supreme Court’s own site. Developments of 2026 rest on news reports, usually two or more. Replacing a Wikipedia reference with the source that the article itself cites is always an improvement: see [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md).

## 2. How to work

1. Collect the facts from the source first and write afterwards. When this site was written, about a third of the sentences drafted from general knowledge turned out to be wrong or unsupported when checked.
2. Give a source for each paragraph, and for each figure, quotation and disputed point on its own. Write `[@source-id]` or `[@w:Article title]`. A source that is not in the register stops the build.
3. Check every sentence against the source again after writing it.
4. Check each date and name against the tables of the site. The build and `npm run validate` will report conflicts.
5. If something cannot be verified, leave it out and record the gap in [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md). Do not write "it is said that".

**Never** invent a figure, quotation, document, case, source or photograph. **Never** attribute words to a leader without a source that prints them.

## 3. Kinds of claim

On contested subjects a sentence or paragraph starts with a label.

| In the text | Shown as | Meaning |
|---|---|---|
| `[[fact]]` | Verified fact | Not seriously disputed, or shown by more than one reliable source |
| `[[official]]` | Official claim | What a government or agency says about its own work |
| `[[allegation]]` | Allegation | A charge made but not proved, with who made it and the reply |
| `[[court]]` | Court finding | What a court or commission of inquiry held |
| `[[scholarly]]` | Scholarly interpretation | An interpretation argued by historians or political scientists |
| `[[described]]` | Outside description | How outside writers describe a party. Not its own view |
| `[[position]]` | Party position | What a party or group argues |
| `[[analysis]]` | Editorial analysis | A conclusion drawn on this site from the data shown |
| `[[disputed]]` | Unresolved controversy | Sources disagree. The competing accounts are given |

## 4. Neutrality

* No party, religion, caste, region or language group is favoured or attacked.
* Say who alleges what, and give the reply. A charge sheet is not a conviction. Report an acquittal as plainly as the charge.
* State established facts as facts, even when a party dislikes them. Balance does not mean giving a disproved claim equal room.
* Do not rank governments, and do not credit or blame one government for every result of its years. Mention oil prices, wars, droughts, earlier decisions and the part of the states.
* Keep a party's description of itself apart from the descriptions of others.
* Use words such as "communal", "secular", "appeasement" or "regime" only when quoting, and say whose word it is.
* Where counts of the dead differ, give the official one and the others, each with its source.
* Titles say what happened in plain words. Other names in use go in the text and in `aliases`, so that a search finds them.
* Use the names of the time: Madras to 1969, Bombay to 1995, Orissa to 2011, Kerala to 24 August 2026 and Keralam from the day after.

## 5. People

* Write about public acts: offices, elections, decisions, court findings. Leave out family matters and health unless they had a public effect.
* Give dates of office from the table of terms, not from memory.
* Take pronouns from the sources.
* Mention a criminal case only with its present state and a source for it.
* A person without a freely licensed photograph is shown by initials. See the rules in [IMAGE_ATTRIBUTION.md](IMAGE_ATTRIBUTION.md).

## 6. Current affairs

Pages in `src/content/contemporary` say on which day the facts were checked. They describe what has happened and what is still open. They do not predict. When a matter is settled, move the lasting part into the history or policy article and shorten the page.

## 7. How this text was made

The articles were written by an AI model, Claude, from the sources listed, and checked against them by the same model and by automatic tests. No historian, lawyer or journalist has reviewed them. The About page says so. A review by a person who knows the subject is the first item on the backlog, starting with the pages on communal violence, Kashmir, the Emergency and pending court cases.

## 8. Corrections

Anyone can report a mistake by opening an issue on GitHub. Check it against a source, correct the page, and note the change in [CHANGELOG.md](CHANGELOG.md) if it alters a fact.
