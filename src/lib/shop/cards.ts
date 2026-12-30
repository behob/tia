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
      const index: Index = await response.json();
      if (
        !Number.isInteger(index?.revision) ||
        !Array.isArray(index.products) ||
        new Set(index.products.map((p) => p?.id)).size !== index.products.length ||
        !index.products.every(
          (p) =>
            typeof p?.id === 'string' &&
            /^[a-z0-9-]{1,80}$/.test(p.id) &&
            typeof p.name === 'string' &&
            p.name.trim() &&
            Array.isArray(p.images) &&
            typeof p.images[0] === 'string' &&
            p.images[0] &&
            (p.price === null || (Number.isFinite(p.price) && p.price >= 0)),
        )
      )
        throw new Error('Invalid catalogue');
      return index;
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}

export async function loadRecent(ids: string[]) {
  if (pending) {
    const { products } = await pending;
    return products.filter((p) => ids.includes(p.id)).map((p) => ({ id: p.id, name: p.name, cover: p.images[0] }));
  }
  const response = await fetch('/api/shop/catalogue?' + new URLSearchParams({ recent: ids.join(',') }), {
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Recent designs unavailable');
  const { products }: { products: { id: string; name: string; cover: string }[] } = await response.json();
  return products;
}

export async function loadHistory(ids: string[]) {
  if (pending) return (await pending).products.filter((p) => ids.includes(p.id));
  const response = await fetch('/api/shop/catalogue?' + new URLSearchParams({ history: ids.join(',') }), {
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('History unavailable');
  const { products }: { products: ShopCard[] } = await response.json();
  if (
    !Array.isArray(products) ||
    !products.every(
      (p) =>
        ids.includes(p.id) &&
        p.name &&
        p.images?.[0] &&
        (p.price === null || (Number.isFinite(p.price) && p.price >= 0)),
    )
  )
    throw new Error('Invalid history');
  return products;
}
