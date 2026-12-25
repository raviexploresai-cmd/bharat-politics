/** What a search result can be. The order decides which label a result shows when it is more than one thing. */
export const KINDS = [
  ['pm', 'Prime Minister', 'Prime Ministers'],
  ['president', 'President', 'Presidents'],
  ['cm', 'Chief Minister', 'Chief Ministers'],
  ['leader', 'Leader', 'Other leaders'],
  ['state', 'State', 'States and territories'],
  ['party', 'Party', 'Parties'],
  ['election', 'Election', 'Elections'],
  ['seat', 'Constituency', 'Constituencies'],
  ['government', 'Government', 'Governments'],
  ['constitution', 'Constitution', 'Constitution'],
  ['amendment', 'Amendment', 'Amendments'],
  ['case', 'Judgment', 'Judgments'],
  ['policy', 'Policy or law', 'Policies and laws'],
  ['parliament', 'Parliament', 'Parliament'],
  ['movement', 'Movement', 'Movements'],
  ['idea', 'Ideology', 'Ideologies'],
  ['event', 'Event', 'Events and eras'],
  ['year', 'Year', 'Years'],
  ['centre', 'Centre and states', 'Centre and states'],
  ['document', 'Document', 'Documents and photographs'],
  ['data', 'Map or data', 'Maps and data'],
] as const;
export type KindId = (typeof KINDS)[number][0];
export const bit = (k: KindId) => 1 << KINDS.findIndex((x) => x[0] === k);

/** Page kinds, as written on the pages, to the search filter they belong to. */
const PAGE: Record<string, KindId> = {
  Person: 'leader', People: 'leader', State: 'state', States: 'state', Party: 'party', Parties: 'party', Election: 'election', Elections: 'election', 'General election': 'election', 'State election': 'election', Constituencies: 'seat',
  Constitution: 'constitution', Judgment: 'case', Judiciary: 'case', Policy: 'policy', Policies: 'policy', Parliament: 'parliament', Movement: 'movement', Movements: 'movement', Ideology: 'idea', Ideologies: 'idea',
  History: 'event', Era: 'event', Contemporary: 'event', Timeline: 'event', 'Centre and states': 'centre', 'Centre–State': 'centre', Document: 'document', Archive: 'document', Photograph: 'document', Data: 'data', Atlas: 'data', About: 'data',
};
export function kindOf(page: string): KindId {
  const k = PAGE[page] ?? KINDS.find((x) => x[0] === page)?.[0];
  if (!k) throw new Error(`No search filter for page kind "${page}"`);
  return k;
}
