import type { ShopCard, QuoteCard } from './catalogue';

// A fresh, ordered availability check, independent of a failed or stale grid.
export async function checkQuoteCards(ids: string[]): Promise<(QuoteCard | null)[]> {
  const query = new URLSearchParams({ designs: ids.join(',') });
  const response = await fetch('/api/shop/catalogue?' + query, {
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Lookup failed');
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== 'object' || !('products' in payload)) throw new Error('Missing selection');
  const { products } = payload;
  if (
    !Array.isArray(products) ||
    products.length !== ids.length ||
    !products.every(
      (p, i) =>
        p === null ||
        (p?.id === ids[i] &&
          typeof p.name === 'string' &&
          p.name.trim() &&
          (p.price === null || (Number.isFinite(p.price) && p.price >= 0))),
    )
  )
    throw new Error('Invalid selection response');
  return products;
}

interface Index {
  products: ShopCard[];
  revision: number;
}
let pending: Promise<Index> | undefined;
// One compact index per document, shared by the grid and mood board.
export function loadCards() {
  return (pending ??= fetch('/api/shop/catalogue?cards=1', { signal: AbortSignal.timeout(15000) })
    .then(async (response) => {
      if (!response.ok) throw new Error('Catalogue unavailable');
      return (await response.json()) as Index;
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}
