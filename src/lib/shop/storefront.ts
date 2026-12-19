import { priceLabel, productUrl, specs, type Product } from './catalogue';

function replaceImage(img: HTMLImageElement, p: Product) {
  img.alt = p.alt || p.name;
  if (img.getAttribute('src') === p.images[0]) return;
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
  img.src = p.images[0];
}
function link(el: HTMLAnchorElement, p: Product) {
  el.textContent = p.name;
  el.href = productUrl(p.id);
}
function updateCard(card: HTMLElement, p: Product) {
  card.dataset.shopId = p.id;
  replaceImage(card.querySelector('img')!, p);
  link(card.querySelector('.title a')!, p);
  card.querySelector('.price')!.textContent = priceLabel(p.price);
  const [enquiry, zoom] = card.querySelectorAll<HTMLAnchorElement>('.shop-list a');
  enquiry.href = '/contact/?topic=' + encodeURIComponent(p.name) + '#enquiry';
  enquiry.setAttribute('aria-label', 'Enquire about ' + p.name);
  zoom.href = p.images[0];
  zoom.setAttribute('aria-label', 'Enlarge ' + p.name);
}
function catalogue(products: Product[]) {
  const grid = document.querySelector<HTMLElement>('.shop-grid')!;
  const template = grid.querySelector<HTMLElement>('[data-category]')!;
  const list = grid.querySelector('.sidebar-list')!;
  const checked = new Set([...list.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value));
  const filters = Array.from(new Set(products.map((p) => p.category)), (name, i) => {
    const li = document.createElement('li'),
      box = document.createElement('input'),
      label = document.createElement('label');
    box.id = 'cat-' + i;
    box.type = 'checkbox';
    box.value = name;
    box.checked = checked.has(name);
    label.htmlFor = box.id;
    label.textContent = ' ' + name;
    li.replaceChildren(box, label);
    return li;
  });
  const cards = products.map((p) => {
    const el = template.cloneNode(true) as HTMLElement;
    el.dataset.category = p.category;
    el.dataset.name = p.name;
    updateCard(el.querySelector('.shop-item')!, p);
    return el;
  });
  const featured = grid.querySelector('.sidebar-items')!;
  const items = products.slice(0, 4).map((p) => {
    const el = featured.firstElementChild!.cloneNode(true) as HTMLElement;
    replaceImage(el.querySelector('img')!, p);
    link(el.querySelector('a')!, p);
    el.querySelector('.content span')!.textContent = p.category;
    return el;
  });
  list.replaceChildren(...filters);
  featured.replaceChildren(...items);
  template.parentElement!.replaceChildren(...cards);
  document.dispatchEvent(new Event('shop-ready'));
}

function details(products: Product[]) {
  const section = document.querySelector<HTMLElement>('[data-product]')!;
  const p = products.find((item) => item.id === section.dataset.product);
  if (!p) return;
  document.title = p.name + ' - TIA Interior';
  document.querySelector('.page-header [aria-current]')!.textContent = p.name;
  section.querySelector('.category')!.textContent = p.category;
  section.querySelector('.product-inner .title')!.textContent = p.name;
  section.querySelector('.product-list li')!.textContent = 'Category: ' + p.category;
  section.querySelector('.price')!.textContent = priceLabel(p.price);
  section.querySelector('.pricing-desc')!.textContent = p.description;
  section.querySelector<HTMLInputElement>('[name=topic]')!.value = p.name;
  document.querySelector('#description p')!.textContent = p.description;
  if (specs(p)) document.querySelector('#information p')!.textContent = specs(p);
  const enquiry = '/contact/?topic=' + encodeURIComponent(p.name) + '#enquiry';
  section.querySelector<HTMLAnchorElement>('.product-meta a')!.href = enquiry;
  const contact = document.querySelector<HTMLAnchorElement>('#enquiries a')!;
  contact.href = enquiry;
  contact.textContent = 'Enquire about ' + p.name;
  replaceImage(section.querySelector('.product-details-img img')!, p);
  document.querySelector('#shop-gallery')!.replaceChildren(
    ...p.images.slice(1).map((src, i) => {
      const anchor = document.createElement('a'),
        img = new Image(76, 76);
      anchor.href = img.src = src;
      img.alt = p.name + ' view ' + (i + 2);
      anchor.appendChild(img);
      return anchor;
    }),
  );
  const related = products.filter((item) => item.id !== p.id);
  document.querySelectorAll<HTMLElement>('.shop-inner .shop-item').forEach((el, i) => updateCard(el, related[i]));
}

async function refresh() {
  const response = await fetch('/api/shop/catalogue');
  if (!response.ok) return;
  const { products, revision } = (await response.json()) as { products: Product[]; revision: number };
  if (!revision) return;
  if (document.querySelector('.shop-grid')) catalogue(products);
  else details(products);
}
// The static catalogue and enquiries stay usable when storage is offline.
void refresh().catch(() => console.warn('Live shop unavailable. Showing the original collection.'));
