import type { APIRoute } from 'astro';
import { thumbnail } from '@/lib/control';
import { MAP_DATES } from '@/lib/home';
export const getStaticPaths = () => MAP_DATES.map((d) => ({ params: { date: d.date } }));
export const GET: APIRoute = ({ params }) => new Response(thumbnail(params.date!), { headers: { 'Content-Type': 'image/svg+xml' } });
