import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { photo } from '../../../lib/blog/store';
export const prerender = false;
export const GET: APIRoute = ({ params, request }) => photo(env, request, params.file ?? '');
