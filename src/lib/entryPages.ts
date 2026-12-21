// Only predefined public routes leave the browser. Never persist URLs or referrers.
const services = [
  'architectural-design',
  'commercial-interior-design',
  'consulting-services',
  'interior-2d-3d-layouts',
  'interior-design-and-planning',
  'interior-design-consultation',
  'outdoor-and-landscape-design',
  'project-management',
  'renovation-and-remodeling',
  'residential-interior-design',
];
const pages = new Set([
  '/',
  '/shop',
  '/about',
  '/contact',
  '/portfolio',
  '/services',
  '/blog',
  '/pricing',
  ...services.map((slug) => '/services/' + slug),
]);
export function entryPage(path: string) {
  const clean = path.replace(/\/+$/, '') || '/';
  if (pages.has(clean)) return clean;
  for (const prefix of ['/shop/p/', '/shop/category/', '/portfolio/', '/spaces/', '/blog/', '/services/']) {
    if (clean.startsWith(prefix)) return prefix + '*';
  }
  return 'Other';
}
export const entrySignals = ['visit', 'enquiry_start', 'enquiry_exit', 'enquiry', 'whatsapp'] as const;
export function validEntry(page: unknown, signal: unknown) {
  if (page === '/shop' && (signal === 'search_hit' || signal === 'search_empty' || signal === 'search_enquiry'))
    return true;
  return typeof page === 'string' && entryPage(page) === page && entrySignals.some((key) => key === signal);
}
