import type { ShopCard } from './catalogue';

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
