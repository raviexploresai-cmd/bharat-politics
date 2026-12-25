import type { APIRoute } from 'astro';
import { searchRows } from '@/lib/search-index';

/** Names of everything on the site, for the search box. Loaded when the box is first used. */
export const GET: APIRoute = async () => new Response(JSON.stringify(await searchRows()), { headers: { 'Content-Type': 'application/json' } });
