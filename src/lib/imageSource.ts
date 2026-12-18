import type { ImageMetadata } from 'astro';

const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/**/*.{webp,png,jpg,jpeg,svg}', {
  eager: true,
});

export function imageSource(src: ImageMetadata | string) {
  const image = typeof src === 'string' ? images[src.replace('/assets/img/', '/src/assets/images/')]?.default : src;
  if (!image) throw new Error('Missing optimized image: ' + src);
  return image;
}
