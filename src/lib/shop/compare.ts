import { priceLabel, productUrl, thumbnail, type Product, type ShopCard } from './catalogue';
import { checkQuoteCards } from './cards';
import { lineFils } from './quotes';
export class UnavailableDesign extends Error {}
export async function compareDesigns(
  panel: HTMLElement,
  cards: ShopCard[],
  counts: Map<string, number>,
  signal: AbortSignal,
) {
  panel.textContent = 'Loading specifications…';
  const details = await Promise.all(
    cards.map(async (card) => {
      const res = await fetch('/api/shop/catalogue?item=' + encodeURIComponent(card.id), {
        signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      }).catch(() => null);
      if (res?.status === 404) return null;
      if (!res?.ok) return undefined;
      const p: Product = ((await res.json()) as { products: Product[] }).products[0];
      if (p?.id !== card.id || !(p.price === null || (Number.isFinite(p.price) && p.price >= 0)))
        throw Error('Invalid item');
      return p;
    }),
  );
  if (signal.aborted) return;
  const notice: string[] = [];
  if (details.some((p, i) => !p || p.price !== cards[i].price)) {
    const current = await checkQuoteCards(cards.map((card) => card.id));
    if (signal.aborted) return;
    const missing = current.findIndex((p) => !p);
    if (missing >= 0) throw new UnavailableDesign(cards[missing].name);
    if (details.some((p, i) => p === null || (p && p.price !== current[i]!.price))) throw Error('Conflicting prices');
    if (current.some((p, i) => p!.price !== cards[i].price)) notice.push('Prices updated. Review the new estimate.');
    current.forEach((p, i) => Object.assign(cards[i], p));
  }
  if (details.includes(undefined)) notice.push('Some specifications are unavailable. Reopen the comparison to retry.');
  const products = details.map(
    (p, i) =>
      p ?? { ...cards[i], description: '', material: '', finish: '', dimensions: '', status: 'published' as const },
  );
  const totals: (() => void)[] = [];
  const table = document.createElement('table');
  const caption = table.createCaption();
  caption.textContent = 'Compare designs';
  const head = table.createTHead().insertRow();
  for (const p of products) {
    const th = document.createElement('th');
    th.scope = 'col';
    const link = document.createElement('a');
    link.href = productUrl(p.id);
    const img = new Image(150, 160);
    img.alt = '';
    img.src = thumbnail(p.images[0]);
    link.replaceChildren(img, p.name);
    th.replaceChildren(link);
    head.appendChild(th);
  }
  const rows: [string, (p: Product) => string][] = [
    ['Per design', (p) => priceLabel(p.price, p.estimate)],
    ['Quantity', (p) => String(counts.get(p.id) || 1)],
    [
      'Line estimate',
      (p) => {
        const amount = lineFils(p, counts);
        return priceLabel(amount === null ? null : amount / 100);
      },
    ],
    ['Scope', (p) => p.scope || ''],
    ['Material', (p) => p.material],
    ['Finish', (p) => p.finish],
    ['Dimensions', (p) => p.dimensions],
  ];
  const missing: string[] = [];
  for (const [label, read] of rows) {
    const values = products.map((p) => read(p)?.trim());
    if (!values.some(Boolean)) {
      missing.push(label);
      continue;
    }
    const body = table.createTBody();
    const heading = document.createElement('th');
    heading.colSpan = products.length;
    heading.scope = 'rowgroup';
    const name = document.createElement('span');
    name.textContent = label;
    heading.appendChild(name);
    body.insertRow().replaceChildren(heading);
    const row = body.insertRow();
    for (const [i, value] of values.entries()) {
      const cell = row.insertCell();
      cell.textContent = value || 'Ask the studio';
      if (label === 'Quantity' || label === 'Line estimate')
        totals.push(() => {
          cell.textContent = read(products[i]);
        });
    }
  }
  panel.replaceChildren(table);
  if (missing.length) {
    const note = document.createElement('p');
    note.className = 'missing-specs';
    note.textContent = missing.join(' · ') + ' — ask the studio to confirm.';
    panel.appendChild(note);
  }
  if (document.activeElement === panel) panel.scrollIntoView({ block: 'start' });
  return { refresh: () => totals.forEach((refresh) => refresh()), notice: notice.join(' ') };
}
