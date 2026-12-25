# Design system

## The idea

Two things run through the design. The first is the **printed public record** of India: the gazette, the reports of debates, the framed photograph with a caption. That gives the ivory paper, the double gold rule, the narrow labels and the large year in the margin. The second is the **chamber**: seats drawn as dots in a half circle, which is the logo, the chart of every election result and the picture on the homepage.

Things left out on purpose: the State Emblem and the Ashoka Chakra (their use is restricted by law), the colours of the flag as decoration, and any party's colour as part of the site's own look.

The tokens are at the top of [src/styles/global.css](src/styles/global.css). Use them by name and do not write new colours into a component.

## Colour

| Token | Value | Use |
|---|---|---|
| `--ivory` | `#f7f2e7` | Page |
| `--parchment`, `--parchment-deep` | `#ece3d0`, `#ddd0b6` | Panels, pressed states |
| `--card` | `#fffcf5` | Cards, menus, inputs |
| `--rule`, `--rule-strong` | `#d6cab0`, `#b3a27c` | Lines between rows; borders of controls |
| `--ink`, `--ink-2`, `--ink-3` | `#1b1c2b`, `#46475a`, `#605f6d` | Text, secondary text, captions |
| `--indigo`, `--indigo-soft` | `#262c68`, `#dfe0ee` | Links, buttons, chosen items |
| `--midnight`, `-2`, `-3` | `#0e1230`, `#171c44`, `#262d60` | Header, footer and dark sections |
| `--on-dark`, `-2`, `-3` | `#f3ecdc`, `#bdbdd4`, `#9294b6` | Text on dark, in order of weight |
| `--gold`, `--gold-text`, `--gold-light` | `#a47c2b`, `#7d5c17`, `#dcbd74` | Double rule and list marks; small text on light; links on dark |
| `--bronze` | `#99742a` | Large years only |
| `--saffron` | `#cf7f22` | The ring around the item in focus, and nothing else |
| `--terracotta` | `#ab4a28` | Links under the pointer, the label "Allegation" |
| `--maroon`, `--forest` | `#6d1d2f`, `#2c5a40` | The labels "Unresolved controversy" and "Court finding" |

All text has a contrast of at least 4.5 to 1 against its background. Text on a party's colour is white or near black, whichever can be read: `inkOn()` in [src/lib/format.ts](src/lib/format.ts) decides.

## Type

Four open-source families, served from the site itself.

| Token | Family | Use |
|---|---|---|
| `--serif` | Eczar | Headings. A serif made for Latin and Devanagari together |
| `--sans` | Mukta 400, 600 | Text and tables |
| `--cond` | Anek Latin, narrow widths | Labels, years, table heads, buttons |
| `--quote` | Tiro Devanagari Hindi | Quotations |

Each family has a stand-in made from a system font of the same width, so lines do not jump when the web font arrives. Names of States in their own scripts use the fonts of the reader's device, because fonts for a dozen scripts would weigh more than the pages.

Sizes run from `--step--1` (14 px) to `--step-5` (40 to 72 px). The three largest grow with the window. Reading text is 18 px on a line of 42 rem.

## Space and layout

* `.wrap` holds the page: 78 rem at most, with side margins of 1 to 2.5 rem.
* Sections are 3 to 6 rem apart. Rows are separated by a line, not by boxes in boxes.
* Pages are written for a wide window first and fold at 62 rem (tablet) and 40 rem (phone). At 40 rem every grid has one column, written `minmax(0, 1fr)` so that a wide table cannot stretch the page.
* Wide tables scroll inside `.tbl-scroll`. The page itself never scrolls sideways.

## Shared pieces

| Piece | Where | Note |
|---|---|---|
| Page head with the large year | `components/ui/PageHead.astro` | The year or span stands in the margin |
| Chamber of dots | `components/ui/Hemicycle.astro` | One dot for each seat, parties from largest to smallest, a dashed line at the majority |
| Ribbon of terms | `components/charts/Ribbon.astro` | Length shows time in office. President's Rule is hatched |
| Votes against seats | `components/charts/VotesSeats.astro` | Two bars on one scale |
| Party tag | `components/ui/PartyTag.astro` | Square of colour, short name, link |
| Portrait | `components/ui/Portrait.astro` | Photograph, or initials when there is no free one |
| Figure | `components/ui/Figure.astro` | Picture with caption, maker, licence and link to the original |
| Sources | `components/ui/Sources.astro` | Numbered list that the small numbers in the text point to |
| Labels for kinds of claim | `lib/remark-evidence.mjs` | Written `[[court]]`, `[[allegation]]` and so on in the text |
| Buttons, tables, swatches | `styles/global.css` | `.btn`, `.btn.ghost`, `table.data`, `.swatch` |

## Charts and maps

1. **Colour follows the party.** A party has one colour everywhere, set in `data/curated-parties.tsv`, and keeps it when others are filtered out. Small parties are grouped as "Others" in grey.
2. **Never colour alone.** Two or more series have a legend, names stand beside the marks where there is room, and every chart has the same numbers in a table.
3. **One scale to a chart.** Two measures of different kinds get two charts.
4. **Text is in text colours**, never in the colour of a series.
5. **Amounts use one colour from light to dark**: `#efe6d2 #d9d3da #b9b8d3 #9496c3 #6e72ae #4a4f94 #2b3173`, for turnout and margins.
6. **Hatching has two meanings and both are explained beside it**: President's Rule on ribbons and tables, and on maps the land that India claims and does not administer.
7. **No ranking by colour.** Red and green are not used to say good and bad. Governments are never scored.
8. Numbers are grouped the Indian way (12,34,567), with lakh and crore in text. Vote shares are of valid votes, without NOTA.

## Movement and input

* Nothing moves by itself. Changes of state take half a second at most and stop altogether when the reader's system asks for less motion.
* Everything works with the keyboard. The focus ring is 3 px of saffron. A "Skip to content" link comes first on every page.
* Controls are at least 24 by 24 px.
* Pages can be read without JavaScript. The atlas, the explorers and the search need it and say so.
* Pages print without the header, menus and controls.

## Words

Plain, neutral Indian English. Headings say what the section holds. Dates are written 26 January 1950. Names are those of the time: Madras before 1969, Bombay before 1995. Titles of events describe what happened. See [POLITICAL_RESEARCH_STANDARDS.md](POLITICAL_RESEARCH_STANDARDS.md).
