import { recordEntry } from '../../lib/shop/outcomes';
import { recordDemand } from '../../lib/shop/demand';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isConversionEvent, recordConversion, sanitisePath } from '../../lib/conversions';

export const prerender = false;

// Beacon endpoint for the first-party conversion counter. The client sends a
// tiny JSON body as text/plain via navigator.sendBeacon (no preflight, never
// blocks navigation). No Turnstile: a challenge would break click beacons.
// Abuse is limited by same-origin enforcement, the event enum, path
// sanitisation and a small body cap; counts remain directional, not audited.
const MAX_BODY = 512;
const reply = (status: number) =>
  new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...(status === 405 ? { Allow: 'POST' } : {}) },
  });

export const ALL: APIRoute = async ({ request }) => {
  if (request.method !== 'POST') return reply(405);
  const url = new URL(request.url);
  // sendBeacon/fetch from this site always carry Origin; fall back to Referer
  // for older browsers. A request with neither, or a mismatched host, is not
  // a first-party beacon.
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const sameOrigin = origin
    ? origin === url.origin
    : !!referer && URL.canParse(referer) && new URL(referer).origin === url.origin;
  if (!sameOrigin) return reply(403);
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'text/plain' && contentType !== 'application/json') return reply(415);
  if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413);
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return reply(413);
    body = JSON.parse(text);
  } catch {
    return reply(400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400);
  if ('entry' in body) {
    if (
      Object.keys(body).length !== 2 ||
      typeof body.entry !== 'string' ||
      !('signal' in body) ||
      typeof body.signal !== 'string'
    )
      return reply(400);
    try {
      return reply((await recordEntry(env.SHOP_DB, body.entry, body.signal)) ? 204 : 400);
    } catch {
      return reply(503);
    }
  }
  if ('signal' in body && 'value' in body) {
    if (
      Object.keys(body).length !== 2 ||
      typeof body.signal !== 'string' ||
      typeof body.value !== 'string' ||
      !body.value ||
      body.value.length > 160
    )
      return reply(400);
    try {
      return reply((await recordDemand(env.SHOP_DB, body.signal, body.value.replace(/\/+$/, ''))) ? 204 : 400);
    } catch {
      return reply(503);
    }
  }
  const { event, path, ...extra } = body as Record<string, unknown>;
  if (Object.keys(extra).length > 0 || !isConversionEvent(event)) return reply(400);
  const cleanPath = sanitisePath(path);
  if (!cleanPath) return reply(400);
  if (!env.SHOP_DB) return reply(503);
  try {
    await recordConversion(env.SHOP_DB, event, cleanPath);
  } catch {
    // Never leak storage detail to an anonymous beacon.
    return reply(503);
  }
  return reply(204);
};
