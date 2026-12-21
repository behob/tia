import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleDesignSearch } from '../../lib/shop/design-search';

export const prerender = false;

// Natural-language design search. Same-origin POST only; the handler
// caches at the edge and caps monthly AI Search queries, answering
// 429/503 so the storefront falls back to tokenised search.
export const ALL: APIRoute = ({ request }) => handleDesignSearch(request, env);
