import type { APIRoute } from 'astro';
import { KINDS, kind } from '@/lib/compare';
export const getStaticPaths = () => KINDS.map((k) => ({ params: { kind: k.id } }));
export const GET: APIRoute = async ({ params }) => new Response(JSON.stringify(await kind(params.kind!)), { headers: { 'content-type': 'application/json' } });
