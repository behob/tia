import { discovery } from './discovery';
import { chatLink } from './quotes';
import { site } from '../../data/site';
import { loadCards } from './cards';
import {
  thumbnail,
  priceLabel,
  productUrl,
  productRef,
  enquiryHref,
  whatsappHref,
  matchesSearch,
  specs,
  type Product,
  type ShopCard,
} from './catalogue';
import { categoryUrl } from './taxonomy';

function replaceImage(img: HTMLImageElement, p: ShopCard) {
  img.alt = p.alt || p.name;
  if (img.getAttribute('src') === p.images[0]) return;
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
  img.src = p.images[0];
}
function link(el: HTMLAnchorElement, p: ShopCard) {
  el.textContent = p.name;
  el.href = productUrl(p.id);
}
function updateCard(card: HTMLElement, p: ShopCard) {
  card.dataset.shopId = p.id;
  replaceImage(card.querySelector('img')!, { ...p, images: [thumbnail(p.images[0])] });
  const anchor = card.querySelector<HTMLAnchorElement>('.product-photo')!;
  anchor.href = productUrl(p.id);
  anchor.setAttribute('aria-label', p.name);
  card.querySelector('.design-label')!.textContent = p.group || p.category;
  link(card.querySelector('.title a')!, p);
  card.querySelector('.price')!.textContent = priceLabel(p.price, p.estimate);
  const enquiry = card.querySelector<HTMLAnchorElement>('.enquire-link')!;
  enquiry.href = enquiryHref(p);
  enquiry.setAttribute('aria-label', 'Get quote for ' + p.name);
  const chat = card.querySelector<HTMLAnchorElement>('.card-chat')!;
  chat.href = whatsappHref(site.phoneRaw, p, new URL(productUrl(p.id), location.origin).href);
  chat.setAttribute('aria-label', 'WhatsApp about ' + p.name);
  const zoom = card.querySelector<HTMLAnchorElement>('.preview-photo')!;
  zoom.href = p.images[0];
  zoom.setAttribute('aria-label', 'Enlarge ' + p.name);
}

// Category attribution for the first-party counter: filtering /shop/ by a
// category or group counts as a category view of that landing-page path,
// so enquiries can be compared with category demand in the dashboard.
function categoryView(path: string) {
  window.dispatchEvent(new CustomEvent('tia:filter', { detail: path }));
  window.dispatchEvent(new CustomEvent('tia:conversion', { detail: { event: 'category', path } }));
}

function browse(grid: HTMLElement) {
  const field = grid.querySelector<HTMLInputElement>('input[type=search]')!;
  const list = grid.querySelector('.sidebar-list')!;
  function select(selector: string): HTMLSelectElement {
    const control = grid.querySelector(selector);
    if (!(control instanceof HTMLSelectElement)) throw new Error('Missing shop filter');
    return control;
  }
  const type = select('#design-type');
  const sort = select('#order');
  const results = grid.querySelector<HTMLElement>('.collection-grid')!;
  const pager = grid.querySelector<HTMLElement>('#product-pages')!;
  const [prev, next] = pager.querySelectorAll('button');
  const status = grid.querySelector<HTMLElement>('.top-grid-content [role=status]')!;
  const empty = grid.querySelector<HTMLElement>('#empty-products')!;
  const original = [...results.querySelectorAll<HTMLElement>('[data-category]')];
  const template = original[0];
  const serverRendered = results.dataset.serverRendered === '1';
  const params = new URLSearchParams(location.search);
  const selected = new Set(params.getAll('category'));
  const size = 12;
  let page = Number.parseInt(params.get('page') || '1', 10) || 1;
  let products: ShopCard[] = [];
  field.value = params.get('q') || '';
  sort.value = params.get('sort') || '';
  const search = discovery(grid, field, params, filter);
  results.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) search.save();
  });
  const mobile = matchMedia('(max-width:850px)');
  const drawer = grid.querySelector<HTMLDialogElement>('#filter-drawer')!;
  const open = grid.querySelector<HTMLButtonElement>('#filters-open')!;
  const aside = grid.querySelector('aside')!;
  const browseArea = aside.parentElement!;
  const floating = grid.querySelector<HTMLAnchorElement>('.chat-float')!;
  const originalChat = floating.href;
  const chips = grid.querySelector<HTMLElement>('#active-filters')!;
  function adapt() {
    drawer.close();
    open.hidden = !mobile.matches;
    if (mobile.matches) drawer.appendChild(aside);
    else browseArea.insertBefore(aside, browseArea.firstChild);
  }
  adapt();
  mobile.addEventListener('change', adapt);
  open.onclick = () => {
    aside.querySelector('details')!.open = true;
    drawer.showModal();
  };
  drawer.querySelector('button')!.onclick = () => drawer.close();
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
  function chip(label: string, clear: () => void) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label + ' ×';
    button.setAttribute('aria-label', 'Remove ' + label);
    button.onclick = () => {
      clear();
      filter();
      (chips.querySelector('button') ?? field).focus({ preventScroll: true });
    };
    chips.appendChild(button);
  }
  const checked = () => [...list.querySelectorAll<HTMLInputElement>('input:checked')].map((el) => el.value);
  function types(value: string) {
    const cats = checked();
    const all = products
      .filter((p) => !cats.length || cats.includes(p.category))
      .map((p) => p.group)
      .filter((v): v is string => !!v);
    type.replaceChildren(new Option('All design types', ''), ...[...new Set(all)].sort().map((n) => new Option(n, n)));
    type.value = all.includes(value) ? value : '';
  }
  function render(keepFirst = false) {
    const cats = checked();
    for (const button of list.querySelectorAll<HTMLButtonElement>('button[data-group]')) {
      const active = button.dataset.group === type.value && (!cats.length || cats.includes(button.dataset.parent!));
      button.setAttribute('aria-pressed', String(active));
      if (active) button.closest('details')!.open = true;
    }
    const query = field.value.trim().toLowerCase();
    const focus = type.value || cats.join(', ');
    floating.href = focus
      ? chatLink('Hello TIA Interior, I would like advice on ' + focus + ' designs. ' + location.origin + '/shop/')
      : originalChat;
    chips.replaceChildren();
    if (query)
      chip(field.value.trim(), () => {
        field.value = '';
      });
    list.querySelectorAll<HTMLInputElement>('input:checked').forEach((box) =>
      chip(box.value, () => {
        box.checked = false;
        types('');
      }),
    );
    if (type.value) chip(type.value, () => types(''));
    const range = search.bounds();
    for (const [label, input] of [
      ['From', search.low],
      ['Up to', search.high],
    ] as const) {
      if (input.value)
        chip(label + ' AED ' + input.value, () => {
          input.value = '';
        });
    }
    open.textContent = 'Filters' + (chips.childElementCount ? ' · ' + chips.childElementCount : '');
    const match = (name: string, category: string) =>
      (!cats.length || cats.includes(category)) && matchesSearch(name, query);
    if (!products.length) {
      // The server-rendered default first page is already correct; leave
      // its cards, count and pager untouched until the catalogue arrives.
      // Filtered or deep-linked views keep the interim filtering below.
      if (serverRendered && !cats.length && !query && page === 1) return;
      // Deep links to design categories match none of the static legacy
      // cards; keep them visible until the catalogue arrives instead of
      // flashing an empty grid.
      const known = cats.filter((c) => original.some((el) => el.dataset.category === c));
      let total = 0;
      for (const el of original) {
        el.hidden = !(
          (!known.length || known.includes(el.dataset.category!)) &&
          matchesSearch(el.dataset.name + ' ' + el.dataset.category, query)
        );
        if (!el.hidden) total++;
      }
      status.textContent = total + ' items';
      return;
    }
    const candidates = range.active ? products.filter(range.accept) : products;
    const filtered = candidates.filter(
      (p) =>
        (!type.value || p.group === type.value) &&
        match([p.name, p.category, p.group, 'TIA-' + p.id, p.alt].join(' '), p.category),
    );
    if (sort.value === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort.value)
      filtered.sort((a, b) =>
        a.price === null
          ? Number(b.price !== null)
          : b.price === null
            ? -1
            : (a.price - b.price) * (sort.value === 'low' ? 1 : -1),
      );
    search.update(filtered, candidates);
    const count = filtered.length,
      pages = Math.ceil(count / size);
    page = Math.max(1, Math.min(page, pages));
    const offset = (page - 1) * size;
    empty.hidden = count > 0;
    drawer.querySelector('button')!.textContent = 'Show results · ' + count;
    if (!keepFirst || range.active || query || cats.length || type.value || sort.value || page !== 1)
      results.replaceChildren(
        ...filtered.slice(offset, offset + size).map((p, i) => {
          const el = template.cloneNode(true) as HTMLElement;
          el.hidden = false;
          const image = el.querySelector('img')!;
          image.loading = i === 0 ? 'eager' : 'lazy';
          image.fetchPriority = i === 0 ? 'high' : 'auto';
          el.dataset.category = p.category;
          el.dataset.name = p.name;
          updateCard(el.querySelector('.shop-item')!, p);
          return el;
        }),
      );
    status.textContent = count
      ? offset + 1 + '–' + Math.min(offset + size, count) + ' of ' + count + ' items'
      : 'No matches. Try clearing filters.';
    pager.hidden = pages < 2;
    pager.querySelector('span')!.textContent = page + ' / ' + pages;
    prev.disabled = page === 1;
    next.disabled = page === pages;
    const url = new URL(location.href);
    for (const k of ['q', 'category', 'type', 'sort', 'page', 'min', 'max']) url.searchParams.delete(k);
    if (search.low.value) url.searchParams.set('min', search.low.value);
    if (search.high.value) url.searchParams.set('max', search.high.value);
    if (query) url.searchParams.set('q', field.value.trim());
    for (const c of cats) url.searchParams.append('category', c);
    if (type.value) url.searchParams.set('type', type.value);
    if (sort.value) url.searchParams.set('sort', sort.value);
    if (page > 1) url.searchParams.set('page', String(page));
    history.replaceState(history.state, '', url);
  }
  function filter() {
    page = 1;
    render();
  }
  field.oninput = type.onchange = sort.onchange = filter;
  field.form!.onsubmit = (e) => {
    e.preventDefault();
    filter();
    search.hide();
  };
  list.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.checked) categoryView(categoryUrl(e.target.value));
    types('');
    filter();
  });
  empty.querySelector('button')!.onclick = grid.querySelector<HTMLButtonElement>('#clear-products')!.onclick = () => {
    selected.clear();
    params.delete('type');
    search.low.value = search.high.value = field.value = sort.value = '';
    list.querySelectorAll('input').forEach((el) => (el.checked = false));
    list.querySelectorAll('details').forEach((branch) => (branch.open = false));
    types('');
    filter();
    drawer.close();
    field.focus();
  };
  function turn(step: number) {
    page += step;
    render();
    status.scrollIntoView({ block: 'center' });
    results.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  }
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  render();
  window.addEventListener('pagehide', () => {
    history.replaceState({ ...history.state, shopScroll: window.scrollY }, '');
  });
  return ({ products: items, revision }: Awaited<ReturnType<typeof loadCards>>) => {
    products = items;
    grid.querySelector('#loading-index')?.remove();
    for (const c of checked()) selected.add(c);
    const groups = new Map<string, Map<string, number>>();
    for (const { category, group } of items) {
      if (!group) continue;
      const children = groups.get(category) ?? new Map<string, number>();
      children.set(group, (children.get(group) ?? 0) + 1);
      groups.set(category, children);
    }
    const counts = new Map<string, number>();
    for (const p of items) counts.set(p.category, (counts.get(p.category) || 0) + 1);
    list.replaceChildren(
      ...[...counts]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, count]) => {
          const li = document.createElement('li'),
            row = document.createElement('div'),
            label = document.createElement('label'),
            box = document.createElement('input'),
            link = document.createElement('a'),
            badge = document.createElement('small');
          row.className = 'category-row';
          box.type = 'checkbox';
          box.value = name;
          box.checked = selected.has(name);
          box.setAttribute('aria-label', 'Filter by ' + name);
          // The name navigates to the category landing page; the
          // checkbox keeps filtering in place on /shop/.
          link.href = categoryUrl(name);
          link.textContent = name;
          link.className = 'category-link';
          badge.textContent = String(count);
          label.replaceChildren(box);
          row.replaceChildren(label, link, badge);
          li.appendChild(row);
          const children = groups.get(name);
          if (children) {
            const branch = document.createElement('details');
            const toggle = document.createElement('summary');
            toggle.setAttribute('aria-label', name + ' subcategories');
            branch.appendChild(toggle);
            branch.open = box.checked;
            box.addEventListener('change', () => (branch.open = box.checked));
            for (const [group, total] of [...children].sort(([a], [b]) => a.localeCompare(b))) {
              const groupRow = document.createElement('div');
              groupRow.className = 'group-row';
              const button = document.createElement('button');
              button.type = 'button';
              button.dataset.group = group;
              button.dataset.parent = name;
              const count = document.createElement('small');
              count.textContent = String(total);
              button.replaceChildren(group, count);
              button.onclick = () => {
                const active = button.getAttribute('aria-pressed') === 'true';
                list.querySelectorAll('input').forEach((input) => (input.checked = input === box));
                if (!active) categoryView(categoryUrl(name, group));
                types(active ? '' : group);
                filter();
              };
              const pageLink = document.createElement('a');
              pageLink.href = categoryUrl(name, group);
              pageLink.className = 'group-link';
              pageLink.textContent = 'View';
              pageLink.setAttribute('aria-label', 'View ' + group + ' designs');
              groupRow.replaceChildren(button, pageLink);
              branch.appendChild(groupRow);
            }
            li.appendChild(branch);
          }
          return li;
        }),
    );
    types(params.get('type') || '');
    render(serverRendered && results.dataset.revision === String(revision));
    const y = history.state?.shopScroll;
    if (typeof y === 'number' && !location.hash) window.scrollTo({ top: y, behavior: 'instant' });
  };
}
function details(products: Product[]) {
  const section = document.querySelector<HTMLElement>('[data-product]')!;
  const p = products.find((item) => item.id === section.dataset.product);
  if (!p) return;
  document.title = p.name + (p.estimate ? ' Dubai | TIA Interior' : ' - TIA Interior');
  document.querySelector('.page-header [aria-current]')!.textContent = p.name;
  section.querySelector('.category')!.textContent = p.category;
  section.querySelector('.product-inner .title')!.textContent = p.name;
  section.querySelector('.product-list li')!.textContent = 'Category: ' + p.category;
  section.querySelector('.price')!.textContent = priceLabel(p.price, p.estimate);
  section.querySelector('.pricing-desc')!.textContent = p.description;
  section.querySelector<HTMLInputElement>('[name=topic]')!.value = p.name;
  const setField = (name: string, value: string) => {
    const field = section.querySelector<HTMLInputElement>('[name=' + name + ']');
    if (field) field.value = value;
  };
  setField('ref', productRef(p.id));
  setField('price', priceLabel(p.price, p.estimate));
  setField('url', productUrl(p.id));
  document.querySelectorAll<HTMLAnchorElement>('.whatsapp-cta').forEach((whatsapp) => {
    if (whatsapp.dataset.phone)
      whatsapp.href = whatsappHref(
        whatsapp.dataset.phone,
        p,
        new URL(productUrl(p.id), location.origin).href,
        Number(quantity?.value) || 1,
      );
  });
  section.querySelector<HTMLAnchorElement>('.quick-link')!.href = enquiryHref(p);
  section.querySelector<HTMLAnchorElement>('.open-photo')!.href = p.images[0];
  section.querySelector('.specs p')!.textContent =
    specs(p) || 'Contact the studio for measurements and finish options.';
  document.querySelector('#description p')!.textContent = p.description;
  if (specs(p)) document.querySelector('#information p')!.textContent = specs(p);
  const enquiry = enquiryHref(p);
  document.querySelectorAll<HTMLAnchorElement>('.sticky-enquire').forEach((el) => (el.href = enquiry));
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
  const template = document.querySelector<HTMLTemplateElement>('#related-card')!;
  const container = document.querySelector<HTMLElement>('.shop-inner')!;
  container.querySelector('.row')!.replaceChildren(
    ...related.map((item) => {
      const card = template.content.cloneNode(true) as DocumentFragment;
      updateCard(card.querySelector('.shop-item')!, item);
      return card;
    }),
  );
  container.hidden = !related.length;
}

const quantity = document.querySelector<HTMLInputElement>('#item-enquiry [name=quantity]');
if (quantity) {
  const updateQuantity = () => {
    document.querySelectorAll<HTMLAnchorElement>('.whatsapp-cta').forEach((link) => {
      const url = new URL(link.href);
      const text = url.searchParams.get('text');
      if (text)
        url.searchParams.set(
          'text',
          text.replace(
            /Quantity: \d+/,
            'Quantity: ' + (quantity.validity.valid && quantity.value ? quantity.value : '1'),
          ),
        );
      link.href = url.href;
    });
  };
  if (quantity.value !== '1') updateQuantity();
  quantity.addEventListener('input', updateQuantity);

  document.querySelectorAll('.whatsapp-cta').forEach((link) =>
    link.addEventListener('click', (e) => {
      if (!quantity.reportValidity()) e.preventDefault();
      else updateQuantity();
    }),
  );
}
async function refresh() {
  if (document.querySelector('[data-product][data-live]')) return;
  const grid = document.querySelector<HTMLElement>('.shop-grid');
  if (grid) {
    const apply = browse(grid);
    const loading = grid.querySelector<HTMLElement>('#loading-index')!;
    const timer = setTimeout(() => {
      loading.hidden = false;
    }, 400);
    try {
      apply(await loadCards());
    } catch {
      loading.textContent = 'Live filters unavailable. Browse the designs below or reload to retry.';
      loading.hidden = false;
    } finally {
      clearTimeout(timer);
    }
    return;
  }
  const id = document.querySelector<HTMLElement>('[data-product]')?.dataset.product || '';
  const response = await fetch('/api/shop/catalogue?item=' + encodeURIComponent(id));
  if (!response.ok) return;
  const { products } = (await response.json()) as { products: Product[]; revision: number };

  details(products);
}
// The static catalogue and enquiries stay usable when storage is offline.
void refresh().catch(() => console.warn('Live shop unavailable. Showing the original collection.'));
