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
export const detailPages = [
  '/spaces/apartments',
  '/spaces/fit-out-custom-joinery',
  '/spaces/hotels-resorts',
  '/spaces/offices-workspaces',
  '/spaces/renovation-makeovers',
  '/spaces/restaurants-cafes',
  '/spaces/retail-spaces',
  '/spaces/villas',
  '/portfolio/bohemian-rhapsody-residential',
  '/portfolio/coastal-harmony-home-commercial-2',
  '/portfolio/coastal-harmony-home-commercial-3',
  '/portfolio/coastal-harmony-home-commercial-4',
  '/portfolio/coastal-harmony-home-commercial-5',
  '/portfolio/coastal-harmony-home-commercial-6',
  '/portfolio/coastal-harmony-home-commercial',
  '/portfolio/coastal-harmony-home-hospitality-2',
  '/portfolio/coastal-harmony-home-hospitality-3',
  '/portfolio/coastal-harmony-home-hospitality-4',
  '/portfolio/coastal-harmony-home-hospitality',
  '/portfolio/coastal-retreat-residential',
  '/portfolio/living-innovation-residential',
  '/portfolio/luxury-skyline-residential',
  '/portfolio-details',
  '/portfolio/titan-office-interior-residential',
  '/portfolio/vintage-glamour-residential',
];
const pages = new Set([
  ...detailPages,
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
export const recoverySignals = ['search_submitted_empty', 'search_recovered', 'search_alternative'] as const;
export function validEntry(page: unknown, signal: unknown) {
  if (
    page === '/shop' &&
    ['search_hit', 'search_empty', 'search_enquiry', ...recoverySignals].some((key) => key === signal)
  )
    return true;
  return typeof page === 'string' && entryPage(page) === page && entrySignals.some((key) => key === signal);
}
