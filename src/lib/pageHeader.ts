// Use the exact Astro-generated crops for SSR too. The compile-only
// Cloudflare adapter otherwise returns the full source at runtime.
import mobile from '../assets/images/bg-img/page-header-bg.960.webp';
import phone from '../assets/images/bg-img/page-header-bg.544.webp';
export const desktop = '/assets/img/bg-img/page-header-bg.webp';
export const mobileHeader = (width: 960 | 544 = 960) => (width === 544 ? phone : mobile);
