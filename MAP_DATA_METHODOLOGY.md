# Map data: sources, method and limits

No map service, tile server or API key is used. The site draws every map itself from five small groups of files in `public/geo`.

| File | Shows | Shapes |
|---|---|--:|
| `districts.json`, `eras.json` | States and territories at any date since 1947, the capitals of States | 640 districts, 22 dates |
| `pc-pre2008.json` | Lok Sabha seats, elections of 1977 to 2004 | 543 |
| `pc-post2008.json` | Lok Sabha seats, 2009 to 2019 | 543 |
| `pc-2024.json` | Lok Sabha seats, 2024 | 543 |
| `ac/<state>-pre2008.json`, `-post2008.json`, `-2022.json` | Assembly seats | 61 files |
| `administered.json` | Land claimed by India and administered by Pakistan or China | 2 |

## Sources and licences

| Layer | From | Licence |
|---|---|---|
| Districts of the 2011 census, disputed areas | [DataMeet maps](https://github.com/datameet/maps) | CC BY 2.5 India |
| Lok Sabha seats since 2008 | DataMeet, `india_pc_2019` | CC BY-SA 2.5 India. The simplified files here are offered under CC BY-SA 4.0 |
| Assembly seats since 2008, 27 States and territories | DataMeet, `India_AC` | CC BY 2.5 India |
| Assembly seats of Gujarat and Sikkim since 2008; seats of Jammu and Kashmir as redrawn in 2022 and Lok Sabha seats of Assam as redrawn in 2023 | [india-constituency-maps](https://github.com/skthewimp/india-constituency-maps) by Karthik Shashidhar | MIT for the collection |
| All seats before 2008 | The same collection, from older public files | **MIT for the collection, but the makers of the original files stated no clear terms** |

**Caution.** The author of the second collection asks that its shapes be treated as reference data. Anyone who wants to use the layers from before 2008 commercially, or as evidence of a legal boundary, should first find out who made them. If a maker objects, delete the files `*-pre2008.json` and run `join_maps.py` again. The site then shows those elections as tables without a map.

## Method

All of it is in `scripts/pipeline/build_geo.py`.

1. **One flat frame.** Shapes are projected once (Lambert equal-area, centred on 22.5° N, 82.5° E) into a frame 1,000 units wide and 1,141 high. One unit is about 2.9 km. The browser does no projection, which keeps maps fast.
2. **Simplified.** `mapshaper` keeps 6% of the points of districts, 5 to 6% of Lok Sabha seats and 12% of Assembly seats. Neighbours keep a common edge. Coastlines and small seats in cities lose detail.
3. **States of the past.** `eras.json` gives, for each of 22 dates from 15 August 1947 to 26 January 2020, the State or territory to which each district of 2011 belonged. The browser joins the districts of one State into an outline.
4. **Results joined to shapes.** `join_maps.py` matches each seat to a shape by name inside its own State, and uses the number only to choose between similar names. An election is mapped only if at least 90% of its seats are matched.

## Limits

* **Old State borders are approximate.** They follow districts of 2011. Transfers of a part of a district, of which there were many in 1956 and 1966, are not shown.
* **1947 to 1949** shows the princely States in groups, because no open map has all of the 550 or so.
* **No constituency maps before 1977.** No open file has the seats of the orders of 1951, 1956, 1961 and 1966, and none was drawn by guessing. Those elections have full tables, and the political atlas shows the States as they were on that date.
* **Elections without a map since 1977:** Arunachal Pradesh 1978, 1980 and 1984; Delhi 1977 and 1983; Goa 1977, 1980 and 1984; Jammu and Kashmir 1977, 1983 and 1987; Assam 2026.
* **Seats before 2008 are shifted** by up to 12 km (Goa) and 7 to 8 km (Maharashtra, Madhya Pradesh), because the old files were traced from paper. Their arrangement is right.
* **Indore 2 to 5** are missing from the source for Madhya Pradesh since 2008, and one seat from Gujarat. The page says how many seats are missing from its map.
* The States outside the order of 2008 (Assam, Arunachal Pradesh, Jharkhand, Manipur, Nagaland, and Jammu and Kashmir) kept their older seats, so their "post-2008" file holds those.
* Jammu and Kashmir, 1996 to 2014: the far north of Ladakh is missing from the open file. The land is drawn in grey behind the seats.

## Boundaries of India

The outline follows the maps of the Government of India. Land claimed by India and administered by Pakistan or China is hatched on every map, with a line of explanation, because no Indian election is held there. This records who administers the land and takes no position on the dispute. Constituency shapes in the open files that ran past the lines of control are cut back to them.

## Errors found in the open files

Each seat's shape should hold the town that the seat is named after, or lie next to it. `build_places.py` collects the positions of 5,693 such towns, and `tests/maps.test.mjs` compares them with the shapes each time the tests run. This brought out four mistakes in the public files, all corrected here:

| File | Mistake | Correction |
|---|---|---|
| Lok Sabha before 2008 | Bhopal and Hoshangabad exchanged | Labels put right. This affected the maps of 1977 to 2004 |
| Jammu and Kashmir before 2008 | Names on the wrong shapes throughout | File not used. The seats of 1996 to 2014 come from another file |
| Madhya Pradesh since 2008 | About 25 names on the wrong shapes | DataMeet's own file used instead |
| Andhra Pradesh, order of 2008 | Holds the seats of Telangana as well | Split into two layers |

Result of the last test: in the Lok Sabha layers 97% of towns lie in their seat. In the Assembly layers since 2008 at least 88% lie within 4 km of it, and in all layers at least 84% within 15 km. A few misses are expected, since some towns share a name and some positions in the reference articles are wrong. A mistake between two neighbouring seats without towns would not be found this way.

## Rebuilding

```sh
git clone https://github.com/datameet/maps
git clone https://github.com/skthewimp/india-constituency-maps
npm install --prefix work mapshaper
export MAPSHAPER="node work/node_modules/.bin/mapshaper"
python scripts/pipeline/build_geo.py maps india-constituency-maps work/geo all   # about a minute
python scripts/pipeline/join_maps.py
python scripts/pipeline/build_places.py                                         # needs the Wikipedia snapshot
npm test
```

After a new delimitation, add a layer such as `ac/<state>-2028.json`, name it in `join_maps.py` with the first year it applies to, and run the last three lines. The next delimitation is described on the page `/contemporary/delimitation/`.
