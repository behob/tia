export interface Product {
  id: string;
  name: string;
  category: string;
  group?: string;
  estimate?: boolean;
  scope?: string;
  description: string;
  images: string[];
  alt: string;
  material: string;
  dimensions: string;
  finish: string;
  price: number | null;
  status: 'draft' | 'published';
}
export interface Catalogue {
  revision: number;
  categories: string[];
  products: Product[];
  media: string[];
}
export const uploadId = (src: string) => /^\/api\/shop\/([a-f0-9-]{36})\.webp$/.exec(src)?.[1];
export const thumbnail = (src: string) => (src.startsWith('/designs/') ? src.replace('.webp', '-sm.webp') : src);
export const priceLabel = (value: number | null, estimate = false) =>
  value === null
    ? 'Price on request'
    : (estimate ? 'Est. AED ' : 'AED ') + value.toLocaleString('en-AE', { maximumFractionDigits: 2 });
export const productUrl = (id: string) =>
  /^\d+$/.test(id) ? (id === '2' ? '/shop-details/' : '/shop/' + id + '/') : '/shop/p/' + id + '/';
export const specs = (p: Product) =>
  [
    ['Material', p.material],
    ['Finish', p.finish],
    ['Dimensions', p.dimensions],
  ]
    .filter((pair) => pair[1])
    .map((pair) => pair.join(': '))
    .join(' · ');
