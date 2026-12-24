import type { APIRoute } from 'astro';

export const prerender = true;
export const GET: APIRoute = () => {
  const sha = import.meta.env.TIA_REVISION;
  return new Response(sha && /^[a-f0-9]{40}$/.test(sha) ? sha : 'local');
};
