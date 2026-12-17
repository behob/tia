import { getImage } from 'astro:assets';
import restaurant from '../assets/images/bg-img/hero-bg-1.webp';
import villa from '../assets/images/bg-img/slider-img-3.webp';

export const phoneMedia = '(max-width: 480px)';

export function sectorPhone(hero: 'restaurants' | 'villas') {
  return getImage({
    src: hero === 'restaurants' ? restaurant : villa,
    width: hero === 'restaurants' ? 720 : 600,
    height: 720,
    fit: 'cover',
    position: 'center',
    format: 'avif',
    quality: 55,
  });
}
