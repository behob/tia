import { getCollection } from 'astro:content';

export interface StylesheetAsset {
  href: string;
  preload?: boolean;
  deferred?: boolean;
}

export interface ScriptAsset {
  src: string;
  routes?: readonly string[];
}

export const stylesheetAssets: readonly StylesheetAsset[] = [
  { href: '/assets/css/bootstrap.min.css', preload: true },
  { href: '/assets/css/swiper.min.css', preload: true },
  { href: '/assets/css/fontawesome-subset.css', preload: true, deferred: true },
  { href: '/assets/css/venobox.min.css', deferred: true },
  { href: '/assets/css/odometer.min.css', deferred: true },
  { href: '/assets/css/animation.css', deferred: true },
] as const;

const sectors = (await getCollection('sectors')).map(({ id }) => '/spaces/' + id);
const carouselRoutes = ['/', '/pricing', '/about', ...sectors];

export const legacyScriptAssets = [
  { src: '/assets/js/vendor/venobox.min.js' },
  { src: '/assets/js/vendor/swiper.min.js', routes: carouselRoutes },
  { src: '/assets/js/carousels.js', routes: carouselRoutes },
  { src: '/assets/js/vendor/split-type.min.js' },
  { src: '/assets/js/vendor/gsap.min.js' },
  { src: '/assets/js/vendor/scroll-trigger.min.js' },
  {
    src: '/assets/js/slider.js',
    routes: ['/', '/spaces/apartments', '/spaces/villas', '/spaces/fit-out-custom-joinery'],
  },
  { src: '/assets/js/banner-process.js', routes: ['/spaces/apartments', '/spaces/villas'] },
  { src: '/assets/js/main.min.js' },
] as const satisfies readonly ScriptAsset[];

export function usesSimpleAssets(pathname: string) {
  return (
    pathname === '/shop/directory' ||
    /^\/portfolio\/.+/.test(pathname) ||
    /^\/(?:blog(?:-|\/)|(?:contact|search|404|privacy|shop|team|portfolio-3|portfolio-details|error-page)(?:\/)?$)/.test(
      pathname,
    )
  );
}

export function shouldLoadScript(asset: ScriptAsset, pathname: string) {
  const currentPath = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;

  if (usesSimpleAssets(currentPath)) return false;
  if (asset.src.endsWith('venobox.min.js'))
    return (
      (carouselRoutes.includes(currentPath) && !['/pricing', '/spaces/villas'].includes(currentPath)) ||
      /^\/(gallery-[12]|shop-details|shop\/.+)$/.test(currentPath)
    );
  if (/^\/shop(?:-|\/)/.test(currentPath) && !asset.src.endsWith('main.min.js')) return false;
  if (asset.src.endsWith('split-type.min.js') && /^\/(services?\/|service-details|team)/.test(currentPath))
    return false;
  return !asset.routes || asset.routes.includes(currentPath);
}
