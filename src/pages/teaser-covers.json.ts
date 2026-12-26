import { getImage } from 'astro:assets';
import { getBlogPosts } from '../data/blog';
import { imageSource } from '../lib/imageSource';
import { imageWidths } from '../lib/imageWidths';

export const prerender = true;

// Generate both teaser crops for each source, even when only one is used
// in the build-time ordering. The Worker reads this asset only on a move.
export async function GET() {
  const covers = (await getBlogPosts()).slice(0, 4);
  const variants = await Promise.all(
    covers.flatMap(({ image }) =>
      [
        [450, 320],
        [660, 500],
      ].map(async ([width, height]) => {
        const src = imageSource(image);
        const result = await getImage({ src, width, height, widths: imageWidths(src.width, width), format: 'webp' });
        return { image, width, height, src: result.src, srcset: result.srcSet.attribute };
      }),
    ),
  );
  return Response.json(variants);
}
