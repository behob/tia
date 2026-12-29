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
export type QuoteCard = Pick<ShopCard, 'id' | 'name' | 'price'>;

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
export const unitFils = (price: number | null) => (price === null ? null : Math.round(price * 100));
export function estimateLabel(totals: (number | null)[]) {
  const missing = totals.filter((amount) => amount === null).length;
  if (missing === totals.length) return 'Price on request';
  const sum = totals.reduce<number>((total, amount) => total + (amount ?? 0), 0);
  return (
    (missing ? 'Estimated subtotal' : 'Estimated total') +
    ' · ' +
    priceLabel(sum / 100) +
    (missing ? ' · ' + missing + ' unpriced, excluded' : '')
  );
}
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
const aliases = new Map([
  ['kitchens', 'kitchen'],
  ['bathrooms', 'bathroom'],
  ['bedrooms', 'bedroom'],
  ['sofas', 'sofa'],
  ['vanities', 'vanity'],
  ['panels', 'panel'],
  ['gray', 'grey'],
  ['حمام', 'bathroom'],
  ['حمامات', 'bathroom'],
  ['مطبخ', 'kitchen'],
  ['مطابخ', 'kitchen'],
  ['كنب', 'sofa'],
  ['كنبة', 'sofa'],
  ['إضاءة', 'lighting'],
  ['اضاءة', 'lighting'],
]);
export function searchTokens(query: string) {
  const words =
    query
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\u0640\u064b-\u065f\u0670]/g, '')
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
      .match(/[\p{L}\p{N}]+/gu) ?? [];
  const bare = (word: string) => word.replace(/^ال(?=[\u0621-\u064a])/, '');
  const tokens: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = bare(words[i]);
    if ((word === 'غرفة' || word === 'غرف') && bare(words[i + 1] ?? '') === 'نوم') {
      tokens.push('bedroom');
      i++;
    } else tokens.push(aliases.get(word) ?? words[i]);
  }
  return tokens;
}
export function searchText(text: string) {
  return text.toLowerCase().replace(/\bgray\b/g, 'grey');
}

export function searchMatcher(query: string) {
  if (!query.trim()) return () => true;
  const tokens = searchTokens(query);
  return (haystack: string) => {
    const text = searchText(haystack);
    return tokens.length > 0 && tokens.every((token) => text.includes(token));
  };
}
export const specs = (p: Product) =>
  [
    ['Material', p.material],
    ['Finish', p.finish],
    ['Dimensions', p.dimensions],
  ]
    .filter((pair) => pair[1])
    .map((pair) => pair.join(': '))
    .join(' · ');
