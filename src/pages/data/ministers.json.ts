/** The heads of the Union ministries in a compact form, for the day chooser on /parliament/ministers/. */
import { person, party, TODAY } from '@/lib/data';
import { ministries, headsOf, GREAT, greatHeads, rankOf } from '@/lib/ministers';
export const GET = () => {
  const people: Record<string, string> = {}, parties: Record<string, [string, string]> = {};
  const row = (h: ReturnType<typeof headsOf>[number], great = false) => {
    people[h.person] = person(h.person).name;
    if (h.party) parties[h.party] = [party(h.party).abbr || party(h.party).name, party(h.party).color];
    return [h.start, h.end ?? 0, h.person, h.party ?? '', great ? '' : [h.part, rankOf(h)].filter(Boolean).join('. ')];
  };
  const posts = Object.fromEntries([...GREAT.map(([id]) => [id, greatHeads(id).map((h) => row(h, true))]), ...ministries.map((m) => [m.id, headsOf(m.id).map((h) => row(h))])]);
  return new Response(JSON.stringify({ to: TODAY, people, parties, posts }), { headers: { 'content-type': 'application/json' } });
};
