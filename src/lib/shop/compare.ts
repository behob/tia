import { priceLabel, productUrl, thumbnail, type Product, type ShopCard } from './catalogue';
import { lineFils } from './quotes';
export async function compareDesigns(
  panel: HTMLElement,
  cards: ShopCard[],
  counts: Map<string, number>,
  signal: AbortSignal,
) {
  panel.textContent = 'Loading specifications…';
  const products = await Promise.all(
    cards.map(async (card) => {
      const res = await fetch('/api/shop/catalogue?item=' + encodeURIComponent(card.id), { signal });
      if (!res.ok) throw Error('Unavailable');
      const p: Product = ((await res.json()) as { products: Product[] }).products[0];
      if (p.id !== card.id) throw Error('Unavailable');
      return p;
    }),
  );
  if (signal.aborted) return;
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
  return () => totals.forEach((refresh) => refresh());
}
