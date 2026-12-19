import { createRemoteJWKSet, importSPKI, jwtVerify } from 'jose';

interface AccessSettings {
  SHOP_ACCESS_TEAM?: string;
  SHOP_ACCESS_AUD?: string;
  SHOP_TEST_PUBLIC_KEY?: string;
}

let cached: { issuer: string; keys: ReturnType<typeof createRemoteJWKSet> } | undefined;
export async function identity(request: Request, settings: AccessSettings) {
  const token = request.headers.get('cf-access-jwt-assertion');
  const { SHOP_ACCESS_TEAM: team, SHOP_ACCESS_AUD: audience, SHOP_TEST_PUBLIC_KEY: testKey } = settings;
  if (!token || !audience || !team || !/^[a-z0-9-]+$/.test(team)) return null;
  const issuer = 'https://' + team + '.cloudflareaccess.com';
  const options = { issuer, audience, algorithms: ['RS256'], requiredClaims: ['sub', 'email', 'exp'] };
  try {
    // The isolated Wrangler test fixture never contacts a real Access tenant.
    const local = new URL(request.url).hostname === '127.0.0.1' && team === 'shop-test' && testKey;
    if (!cached || cached.issuer !== issuer)
      cached = { issuer, keys: createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs')) };
    const { payload } = local
      ? await jwtVerify(token, await importSPKI(atob(local), 'RS256'), options)
      : await jwtVerify(token, cached.keys, options);
    return typeof payload.email === 'string' && payload.type === 'app' ? payload.email : null;
  } catch {
    return null;
  }
}
export function protect(headers: Headers) {
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Strict-Transport-Security', 'max-age=86400');
  headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
}
