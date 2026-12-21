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
// Compact catalogue card: the fields the cards=1 index and server-rendered
// grids need, without the full product details.
export interface ShopCard {
  material?: string;
  finish?: string;
  id: string;
  name: string;
  category: string;
  group?: string;
  estimate?: boolean;
  alt: string;
  price: number | null;
  images: string[];
}
export interface Catalogue {
  revision: number;
  categories: string[];
  products: Product[];
  media: string[];
}
export const uploadId = (src: string) => /^\/api\/shop\/([a-f0-9-]{36})\.webp$/.exec(src)?.[1];
export const thumbnail = (src: string) => {
  if (src.startsWith('/designs/')) return src.replace('.webp', '-sm.webp');
  // Admin uploads may carry a generated -sm variant; the image endpoint
  // falls back to the full file when none was stored.
  return uploadId(src) ? src.replace(/\.webp$/, '-sm.webp') : src;
};
export const priceLabel = (value: number | null, estimate = false) =>
  value === null
    ? 'Price on request'
    : (estimate ? 'Est. AED ' : 'AED ') + value.toLocaleString('en-AE', { maximumFractionDigits: 2 });
export const productUrl = (id: string) =>
  /^\d+$/.test(id) ? (id === '2' ? '/shop-details/' : '/shop/' + id + '/') : '/shop/p/' + id + '/';
export const productRef = (id: string) => 'TIA-' + id;
// Carry enough context into the enquiry form that staff can identify the design
// without a follow-up question. The contact form re-validates every parameter.
export const enquiryHref = (p: Pick<Product, 'id' | 'name' | 'price' | 'estimate'>) =>
  '/contact/?' +
  new URLSearchParams({
    topic: p.name,
    ref: productRef(p.id),
    price: priceLabel(p.price, p.estimate),
    url: productUrl(p.id),
  }).toString() +
  '#enquiry';
export const whatsappHref = (
  phoneRaw: string,
  p: Pick<Product, 'id' | 'name' | 'price' | 'estimate'>,
  absoluteUrl: string,
  quantity = 1,
) =>
  'https://wa.me/' +
  phoneRaw.replace(/\D/g, '') +
  '?text=' +
  encodeURIComponent(
    [
      'Hello TIA Interior, please quote this design.',
      p.name,
      productRef(p.id),
      priceLabel(p.price, p.estimate),
      'Quantity: ' + quantity,
      absoluteUrl,
      'Please confirm the scope and installation timeline.',
    ].join('\n'),
  );
// Tokenised AND search: every word must appear somewhere in the haystack, so
// "vanity pebble" and "TIA-01001" both match "Pebble bathroom vanity · 01001".
export const searchTokens = (query: string) =>
  query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
export const matchesSearch = (haystack: string, query: string) => {
  const text = haystack.toLowerCase();
  return searchTokens(query).every((token) => text.includes(token));
};
export const specs = (p: Product) =>
  [
    ['Material', p.material],
    ['Finish', p.finish],
    ['Dimensions', p.dimensions],
  ]
    .filter((pair) => pair[1])
    .map((pair) => pair.join(': '))
    .join(' · ');
