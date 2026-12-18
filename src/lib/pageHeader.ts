import { getImage } from 'astro:assets';
import background from '../assets/images/bg-img/page-header-bg.webp';

// Keep the original full-width artwork without a second lossy encode.
export const desktop = '/assets/img/bg-img/page-header-bg.webp';
// Only the middle of the wide artwork is visible on narrow screens.
export const mobileHeader = (width: 960 | 544 = 960) =>
  getImage({
    src: background,
    width,
    height: background.height,
    fit: 'cover',
    position: 'center',
    format: 'webp',
    quality: 85,
  });
