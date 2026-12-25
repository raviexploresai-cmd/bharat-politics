/** Lower-case form of a seat's name without accents, reservation marks and punctuation. It matches names between reports and makes the page anchor. */
export const seatKey = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\((sc|st|gen|bl)\)/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
export const seatSlug = (s: string) => seatKey(s).replaceAll(' ', '-');
