const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The last full date named in a phrase such as "19 April to 1 June 2024". */
export function lastDay(s: string): string | undefined {
  const d = [...s.matchAll(new RegExp(`(\\d{1,2})\\s+(${MONTHS.join('|')})\\s*,?\\s*(\\d{4})`, 'g'))].map((m) => `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
  return d.sort().at(-1);
}
