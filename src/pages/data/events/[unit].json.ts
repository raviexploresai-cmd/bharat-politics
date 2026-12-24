import type { APIRoute } from 'astro';
import { units } from '@/lib/data';
import { eventsFor } from '@/lib/events';
import { registry } from '@/lib/links';
export const getStaticPaths = () => units.map((u) => ({ params: { unit: u.id } }));
/** Events of one state for the timeline: [date, title, type, text, href, automatic]. */
export const GET: APIRoute = async ({ params }) => {
  const reg = await registry();
  const list = eventsFor(params.unit!).map((e) => [e.date, e.title, e.type, e.text ?? '', e.href ?? (e.link ? reg.get(e.link)?.href : '') ?? '', e.auto ? 1 : 0]);
  return new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } });
};
