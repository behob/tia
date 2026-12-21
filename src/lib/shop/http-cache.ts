// Revalidation-based caching for public shop responses. Browsers must
// revalidate on every use (max-age=0), so publishing or unpublishing takes
// effect immediately, but an unchanged catalogue costs one revision lookup
// and a 304 instead of a full D1 scan and payload.
//
// The revision bumps on every catalogue mutation (see save() in store.ts).
// Bump CACHE_VERSION when shop templates or payload shapes change in a way
// that alters these responses without a catalogue edit.
const CACHE_VERSION = 11;
export const PUBLIC_CACHE = 'public, max-age=0, must-revalidate';

export const shopEtag = (variant: string, revision: number) => `W/"shop-${variant}-r${revision}-v${CACHE_VERSION}"`;

const opaque = (tag: string) => tag.replace(/^W\//, '');

export function ifNoneMatchMatches(header: string | null, etag: string): boolean {
  if (!header) return false;
  const wanted = opaque(etag);
  // Scan quoted tags (commas may occur inside them) plus the * wildcard.
  for (const match of header.matchAll(/\*|(?:W\/)?"[^"]*"/g)) {
    if (match[0] === '*' || opaque(match[0]) === wanted) return true;
  }
  return false;
}

// Returns a 304 response when the client's copy is current, else null.
// Callers must only pass an ETag for a resource confirmed to exist and be
// published, so drafts and missing items can never answer 304.
export function notModified(request: Request, etag: string, extra?: HeadersInit): Response | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (!ifNoneMatchMatches(request.headers.get('if-none-match'), etag)) return null;
  const headers = new Headers(extra);
  headers.set('ETag', etag);
  headers.set('Cache-Control', PUBLIC_CACHE);
  return new Response(null, { status: 304, headers });
}
