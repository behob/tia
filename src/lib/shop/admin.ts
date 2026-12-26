import './leads';
import { compressPair } from '../compress';
import { thumbnail, uploadId, priceLabel, productUrl, type Product, type Catalogue } from './catalogue';

const get = <T = HTMLElement>(selector: string) => document.querySelector(selector) as T;
function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}
function add(parent: Node, ...nodes: Node[]) {
  for (const child of nodes) parent.appendChild(child);
}
function icon(name: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#icon-' + name);
  svg.setAttribute('aria-hidden', 'true');
  add(svg, use);
  return svg;
}
function button(label: string, fn: () => void, symbol = '') {
  const el = node('button', symbol ? '' : label, symbol ? 'icon' : '');
  el.type = 'button';
  el.onclick = fn;
  if (symbol) {
    el.title = label;
    el.setAttribute('aria-label', label);
    add(el, icon(symbol));
  }
  return el;
}
function photo(src: string, alt = '', thumb = false) {
  const img = node('img');
  img.alt = alt;
  img.loading = 'lazy';
  const id = uploadId(src);
  // Grid/list contexts use the generated thumbnail when one exists; the
  // endpoint falls back to the full upload for older images.
  img.src = id ? '/admin/api?image=' + id + (thumb ? '&thumb' : '') : thumbnail(src);
  return img;
}
const results = get('#results'),
  deletion = get<HTMLDialogElement>('#deletion'),
  editor = get<HTMLDialogElement>('#editor'),
  category = get<HTMLDialogElement>('#category'),
  library = get<HTMLDialogElement>('#library');
const filter = get<HTMLSelectElement>('#filter'),
  state = get<HTMLSelectElement>('#state'),
  search = get<HTMLInputElement>('.search input'),
  files = get<HTMLInputElement>('#files');
const form = get<HTMLFormElement>('#product');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const categoryInput = get<HTMLInputElement>('#category input');
const titles: Record<string, string> = {
  overview: 'Overview',
  products: 'Products',
  categories: 'Categories',
  media: 'Media library',
};
interface PageData extends Catalogue {
  total: number;
  published: number;
  matches: number;
  images: number;
  summaries: Record<string, { total: number; published: number; cover: string | null }>;
  usage: Record<string, string[]>;
}
let data: PageData;
let sequence = 0;
function fetchPage(view: string, offset = 0) {
  const params = new URLSearchParams({
    view,
    offset: String(offset),
    category: filter.value,
    status: state.value,
    q: search.value,
  });
  return request<PageData>(undefined, '?' + params);
}
async function load(append = false): Promise<void> {
  const id = ++sequence;
  const offset = append ? (page === 'media' ? data.media.length : data.products.length) : 0;
  const next = await fetchPage(page, offset);
  if (id !== sequence) return;
  if (append) {
    if (next.revision !== data.revision || next.images !== data.images) return load();
    next.products.unshift(...data.products);
    next.media.unshift(...data.media);
    Object.assign(next.usage, data.usage);
  }
  data = next;
  draw();
}
function refresh(append = false) {
  void load(append).catch((error: Error) => notify(error.message));
}
let page = 'overview',
  previous = '',
  editing = '',
  selected: string[] = [],
  busy = false,
  dirty = false;
let timer = 0;
function notify(message: string) {
  const toast = get('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (toast.hidden = true), 3500);
}
async function request<T = Catalogue>(
  body?: Blob | string,
  query = '',
  extra: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(
    '/admin/api' + query,
    body
      ? {
          method: 'POST',
          body,
          headers: {
            'X-Shop-Admin': '1',
            'Content-Type': typeof body === 'string' ? 'application/json' : 'image/webp',
            ...extra,
          },
        }
      : {},
  );
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('Session expired. Sign in again.');
  const json = await res.json();
  if (!res.ok) throw Error((json as { error?: string }).error || 'Could not save changes.');
  return json as T;
}
async function run(task: () => Promise<void>) {
  if (busy) return;
  busy = true;
  get('#error').hidden = true;
  document.querySelectorAll('.message').forEach((el) => el.remove());
  document.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    if (!b.disabled) {
      b.disabled = true;
      b.dataset.busy = '1';
    }
  });
  try {
    await task();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not complete this action.';
    const active = [deletion, category, library, editor, get<HTMLDialogElement>('#landing')].find((d) => d.open);
    if (active) {
      const alert = node('div', message, 'message');
      alert.setAttribute('role', 'alert');
      active.querySelector('.actions')!.insertAdjacentElement('beforebegin', alert);
    } else {
      get('#error').textContent = message;
      get('#error').hidden = false;
    }
  } finally {
    busy = false;
    document.querySelectorAll<HTMLButtonElement>('button[data-busy]').forEach((b) => {
      b.disabled = false;
      delete b.dataset.busy;
    });
  }
}
async function save(change: unknown) {
  await request(JSON.stringify({ revision: data.revision, change }), '?compact=1');
  await load();
}
function options(select: HTMLSelectElement, first: string, value: string) {
  select.replaceChildren(new Option(first, ''), ...data.categories.map((c) => new Option(c, c)));
  select.value = data.categories.includes(value) ? value : '';
}
function confirmDelete(
  target: { kind: 'draft'; id: string; name: string; src?: string } | { kind: 'image'; id: string; src: string },
) {
  sequence++;
  const { id, src } = target;
  const draft = target.kind === 'draft';
  const preview = get('#delete-preview');
  preview.hidden = !src;
  preview.replaceChildren();
  if (src) preview.appendChild(photo(src, draft ? '' : 'Upload ' + id.slice(0, 8)));
  get('#delete-title').textContent = draft ? 'Delete draft?' : 'Delete unused image?';
  get('#delete-warning').textContent = draft
    ? `Permanently delete “${target.name}”? Its images will stay in the media library. This cannot be undone.`
    : 'This permanently removes the upload from your media library. This cannot be undone.';
  const confirm = get<HTMLButtonElement>('#confirm-delete');
  confirm.textContent = draft ? 'Delete draft' : 'Delete image';
  confirm.onclick = async () => {
    await run(async () => {
      await save(draft ? { action: 'discard', id } : { action: 'deleteImage', id, confirmed: true });
      deletion.close();
      if (draft) {
        dirty = false;
        editor.close();
      }
      notify(draft ? 'Draft deleted' : 'Image deleted');
    });
    if (!deletion.open) get('#create').focus();
  };
  deletion.showModal();
}
function draw() {
  const { categories, media } = data;
  const published = data.published;
  const stats = get('#stats');
  stats.replaceChildren();
  for (const [label, value, symbol, target, status] of [
    ['Total products', data.total, 'products', 'products', ''],
    ['Published', published, 'check', 'products', 'published'],
    ['Drafts', data.total - published, 'draft', 'products', 'draft'],
    ['Categories', categories.length, 'categories', 'categories', ''],
  ] as const) {
    const btn = button(label, () => {
      navigate(target);
      state.value = status;
      refresh();
    });
    add(btn, icon(symbol), node('span', String(value), 'value'));
    add(stats, btn);
  }
  options(filter, 'All categories', filter.value);
  get('#create').querySelector('span')!.textContent =
    page === 'categories' ? 'Add category' : page === 'media' ? 'Upload images' : 'Add product';
  get('.tools h2').textContent =
    page === 'categories'
      ? 'All categories'
      : page === 'media'
        ? 'All images'
        : page === 'overview'
          ? 'Product catalogue'
          : 'All products';
  get('h1').textContent = page === 'overview' ? 'Shop overview' : titles[page];
  get('#crumb').textContent = titles[page];
  updateNavigation();
  filter.hidden = state.hidden = page === 'categories' || page === 'media';
  get('.search').hidden = page === 'media';
  search.placeholder = page === 'categories' ? 'Search categories' : 'Search products';
  search.setAttribute('aria-label', search.placeholder);
  get('#more').hidden = page !== 'overview';
  if (page === 'media') {
    const grid = node('div', '', 'gallery');
    const more = button('Show more images', () => refresh(true));
    for (const src of media) {
      const names = data.usage[src] ?? [];
      const btn = button('', () => openEditor(undefined, src));
      btn.title = 'Create product with this image';
      add(btn, photo(src, '', true), node('span', names.join(', ') || 'Available · Add product'));
      const tile = node('div', '', 'media-tile');
      add(tile, btn);
      const id = uploadId(src);
      if (id && !names.length) {
        const remove = button('Delete image', () => confirmDelete({ kind: 'image', src, id }));
        remove.className = 'delete-upload';
        remove.setAttribute('aria-label', 'Delete image ' + id.slice(0, 8));
        add(tile, remove);
      }
      add(grid, tile);
    }
    more.hidden = media.length >= data.images;
    results.replaceChildren(grid, more);
    get('#count').textContent = data.images + ' images';
  } else list();
}
function list() {
  if (!data || page === 'media') return;
  const cats = page === 'categories',
    query = search.value.trim().toLowerCase();
  const table = node('table'),
    head = table.createTHead().insertRow(),
    body = table.createTBody();
  for (const text of cats
    ? ['Category', 'Products', 'Published', 'Actions']
    : ['Product', 'Category', 'Price', 'Status', 'Actions'])
    add(head, node('th', text));
  const matches = data.products;
  if (cats) {
    for (const name of data.categories.filter((c) => c.toLowerCase().includes(query))) {
      const items = data.summaries[name],
        row = body.insertRow();
      const btn = button(name, () => {
        navigate('products');
        filter.value = name;
        refresh();
      });
      btn.className = 'item';
      const image = items.cover;
      btn.insertBefore(image ? photo(image, '', true) : icon('categories'), btn.firstChild);
      add(row.insertCell(), btn);
      row.insertCell().textContent = items.total + ' products';
      row.insertCell().textContent = items.published + ' published';
      const actions = row.insertCell();
      add(
        actions,
        button('SEO', () => void run(() => editLanding(name))),
        button('Rename ' + name, () => openCategory(name), 'edit'),
      );
      if (!items.total)
        add(
          actions,
          button(
            'Delete ' + name,
            () => {
              if (confirm('Delete ' + name + '?')) void run(() => save({ action: 'removeCategory', name }));
            },
            'close',
          ),
        );
    }
  } else
    for (const p of matches) {
      const row = body.insertRow(),
        btn = button('', () => openEditor(p));
      btn.className = 'item';
      const title = node('span', p.name);
      add(title, node('span', 'TIA-' + p.id));
      add(btn, p.images.length ? photo(p.images[0], '', true) : node('span', '', 'empty-image'), title);
      add(row.insertCell(), btn);
      row.insertCell().textContent = p.category;
      row.insertCell().textContent = priceLabel(p.price, p.estimate);
      add(row.insertCell(), node('span', p.status === 'draft' ? 'Draft' : 'Published', 'pill ' + p.status));
      const actions = row.insertCell();
      if (p.status === 'published') {
        const view = node('a', '', 'icon');
        view.href = productUrl(p.id);
        view.target = '_blank';
        view.rel = 'noopener';
        view.title = 'View ' + p.name + ' in shop';
        view.setAttribute('aria-label', view.title);
        add(view, icon('arrow'));
        add(actions, view);
      }
      add(
        actions,
        button('Edit ' + p.name, () => openEditor(p), 'edit'),
      );
    }
  const count = body.rows.length;
  get('#count').textContent = cats ? count + ' categories' : 'Showing ' + count + ' of ' + data.matches + ' products';
  results.replaceChildren(count ? table : node('div', 'No matches. Try a different search or filter.', 'empty'));
  if (page === 'products' && data.matches > matches.length)
    results.appendChild(button('Show more products', () => refresh(true)));
}
function openCategory(name = '') {
  previous = name;
  const preview = get('#category-preview');
  preview.textContent = '';
  if (name)
    void request<import('./landings').Landing[]>(undefined, '?landings')
      .then((rows) => {
        if (previous === name)
          preview.textContent =
            'Permanent link ' + (rows.find((r) => r.category === name && !r.collection)?.path || '');
      })
      .catch(() => {
        preview.textContent = 'Link preview unavailable.';
      });
  sequence++;
  categoryInput.value = name;
  get('#category-title').textContent = name ? 'Rename category' : 'Add category';
  category.showModal();
  categoryInput.focus();
}
get<HTMLFormElement>('#category form').onsubmit = (e) => {
  e.preventDefault();
  void run(async () => {
    const name = categoryInput.value.trim();
    await save({ action: 'category', name, previous: previous || undefined });
    if (editor.open) {
      options(get('#product select[name=category]'), 'Select category', name);
      dirty = true;
    }
    category.close();
    if (!editor.open) notify('Category saved');
  });
};
function thumbnails() {
  const chosen = get('#chosen');
  chosen.replaceChildren();
  selected.forEach((src, i) => {
    const box = node('div');
    add(
      box,
      photo(src, 'Product image ' + (i + 1), true),
      i
        ? button('Set cover', () => {
            selected.unshift(...selected.splice(i, 1));
            dirty = true;
            thumbnails();
          })
        : node('strong', 'Cover'),
      button(
        'Remove image ' + (i + 1),
        () => {
          selected.splice(i, 1);
          dirty = true;
          thumbnails();
        },
        'close',
      ),
    );
    add(chosen, box);
  });
}
function openEditor(p?: Product, src?: string) {
  form.reset();
  sequence++;
  editing = p?.id || '';
  selected = p ? [...p.images] : src ? [src] : [];
  dirty = !!src;
  get('#editor-title').textContent = p ? 'Edit product' : 'Add product';
  options(get('#product select[name=category]'), 'Select category', p?.category || filter.value);
  if (p)
    for (const key of [
      'name',
      'price',
      'description',
      'alt',
      'material',
      'dimensions',
      'finish',
      'status',
      'scope',
      'group',
    ] as const)
      field(key).value = String(p[key] ?? '');
  field('estimate').value = String(p?.estimate ?? false);
  field('status').disabled = /^\d+$/.test(editing);
  get('#discard').hidden = p?.status !== 'draft';
  thumbnails();
  editor.showModal();
  get('#product .scroll').scrollTop = 0;
  field('name').focus();
}
form.oninput = () => (dirty = true);
form.onsubmit = (e) => {
  e.preventDefault();
  void run(async () => {
    const product = {
      ...Object.fromEntries(new FormData(form)),
      id: editing,
      estimate: field('estimate').value === 'true',
      status: field('status').value,
      price: field('price').value ? Number(field('price').value) : null,
      images: selected,
    };
    await save({ action: 'product', product });
    dirty = false;
    editor.close();
    notify(product.status === 'published' ? 'Published to the shop' : 'Draft saved');
  });
};
get('#discard').onclick = () => {
  const draft = data.products.find((p) => p.id === editing && p.status === 'draft');
  if (draft) confirmDelete({ kind: 'draft', id: draft.id, name: draft.name, src: draft.images[0] });
};
get('#pick').onclick = () => {
  const grid = get('#options');
  grid.replaceChildren();
  let offset = 0;
  const more = button('Show more images', () => void run(appendOptions));
  async function appendOptions() {
    const next = await fetchPage('media', offset);
    more.remove();
    next.media.forEach((src, i) => {
      const btn = button('', () => {
        if (selected.includes(src)) selected.splice(selected.indexOf(src), 1);
        else if (selected.length < 6) selected.push(src);
        else {
          get('#library-title').textContent = 'Six images selected. Remove one to add another.';
          return;
        }
        dirty = true;
        btn.setAttribute('aria-pressed', String(selected.includes(src)));
        thumbnails();
        get('#library-title').textContent = 'Select images';
      });
      btn.setAttribute('aria-pressed', String(selected.includes(src)));
      add(btn, photo(src, 'Image ' + (offset + i + 1), true));
      add(grid, btn);
    });
    offset += 60;
    if (offset < next.images) add(grid, more);
  }
  void run(appendOptions);
  get('#library-title').textContent = 'Select images';
  library.showModal();
};
files.onchange = () =>
  void run(async () => {
    const incoming = Array.from(files.files ?? []);
    files.value = '';
    if (incoming.length + (editor.open ? selected.length : 0) > 6) throw Error('Choose up to six images.');
    let thumbSkipped = false;
    for (const file of incoming) {
      const { full, thumb } = await compressPair(file);
      const { src } = await request<{ src: string }>(full);
      // The thumbnail is best-effort: the full upload is authoritative and
      // card serving falls back to it when no thumbnail was stored.
      const id = uploadId(src);
      if (thumb && id) {
        try {
          await request(thumb, '', { 'X-Shop-Thumb': id });
        } catch {
          thumbSkipped = true;
        }
      } else thumbSkipped = true;
      if (editor.open) {
        selected.push(src);
        dirty = true;
        thumbnails();
      } else await load();
    }
    if (!editor.open) notify(thumbSkipped ? 'Images uploaded; a thumbnail could not be saved' : 'Images uploaded');
    else if (thumbSkipped) notify('Image uploaded; its thumbnail could not be saved');
  });
get('#upload').onclick = () => files.click();
get('#inline-category').onclick = () => openCategory();
get('#create').onclick = () => {
  if (data) {
    if (page === 'categories') openCategory();
    else if (page === 'media') files.click();
    else openEditor();
  }
};
get('#more').onclick = () => {
  location.hash = 'products';
};
for (const dialog of [editor, library, category, deletion, get<HTMLDialogElement>('#landing')]) {
  dialog.oncancel = (e) => {
    if (busy || (dialog === editor && dirty && !confirm('Discard unsaved product changes?'))) e.preventDefault();
  };
  dialog.onclose = () => {
    dialog.querySelector('.message')?.remove();
    if (dialog === editor) dirty = false;
  };
  dialog.querySelectorAll<HTMLButtonElement>('.dismiss').forEach((btn) => (btn.onclick = () => dialog.requestClose()));
}
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
  }
};
function menu(show: boolean) {
  get('aside').classList.toggle('open', show);
  get('#shade').hidden = !show;
  get('#show-nav').setAttribute('aria-expanded', String(show));
  get('main').inert = get('header').inert = show;
  if (show) get('#hide-nav').focus();
  else get('#show-nav').focus();
}
matchMedia('(min-width: 951px)').addEventListener('change', (event) => {
  if (event.matches && !get('#shade').hidden) menu(false);
});
get('#show-nav').onclick = () => menu(true);
get('#hide-nav').onclick = get('#shade').onclick = () => menu(false);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !get('#shade').hidden) menu(false);
});
function updateNavigation() {
  const target = reportTarget();
  const active = ['#lead-filters', '#accepted-forms'].includes(target) ? '#leads' : target || '#' + page;
  document.querySelectorAll('nav a').forEach((a) => {
    if (a.getAttribute('href') === active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
function reportTarget() {
  return ['#sales', '#leads', '#conversions', '#enquiry-reconciliation', '#lead-filters', '#accepted-forms'].includes(
    location.hash,
  )
    ? location.hash
    : '';
}
function focusReport() {
  const target = reportTarget();
  if (!target) return;
  const section = document.getElementById(target.slice(1));
  if (!section) return;
  if (section instanceof HTMLDetailsElement) {
    section.open = true;
    section.querySelector('summary')?.focus({ preventScroll: true });
  } else {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
  section.scrollIntoView({ block: 'start' });
}
get('nav').onclick = () => {
  if (!get('#shade').hidden) menu(false);
};
document.addEventListener('click', (event) => {
  const link = event.target instanceof Element && event.target.closest('a');
  if (
    link &&
    link.getAttribute('href') === location.hash &&
    reportTarget() &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    focusReport();
  }
});
function navigate(key: string) {
  history.pushState(null, '', '#' + key);
  route();
}
function route() {
  const key = location.hash.slice(1);
  if (reportTarget() && page === 'overview' && data) {
    updateNavigation();
    focusReport();
    return;
  }
  page = Object.hasOwn(titles, key) ? key : 'overview';
  filter.value = state.value = search.value = '';
  if (data) refresh();
  focusReport();
}
window.onhashchange = route;
// The catalogue above these links finishes rendering after fragment navigation.
function alignReport() {
  const section = document.getElementById(reportTarget().slice(1));
  if (!section || (section instanceof HTMLDetailsElement && !section.open)) return;
  if (
    document.activeElement === document.body ||
    document.activeElement === section ||
    document.activeElement === section.querySelector('summary')
  )
    focusReport();
}
window.addEventListener('load', alignReport);
search.oninput = filter.onchange = state.onchange = () => refresh();
void run(async () => {
  route();
  await load();
  alignReport();
});
async function editLanding(categoryName: string) {
  const rows = (await request<import('./landings').Landing[]>(undefined, '?landings')).filter(
    (r) => r.category === categoryName,
  );
  if (!rows.length) throw Error('Reload the catalogue.');
  const dialog = get<HTMLDialogElement>('#landing'),
    list = get<HTMLSelectElement>('#landing-select'),
    group = get<HTMLInputElement>('#collection-name'),
    title = get<HTMLInputElement>('#seo-title'),
    description = get<HTMLTextAreaElement>('#seo-description'),
    link = get<HTMLAnchorElement>('#landing-url');
  list.replaceChildren(...rows.map((r, i) => new Option(r.collection || categoryName, String(i))));
  function preview() {
    const row = rows[Number(list.value)];
    group.value = row.collection;
    group.required = !!row.collection;
    get('#collection-label').hidden = !row.collection;
    title.value = row.title;
    description.value = row.description;
    link.href = link.textContent = row.path;
  }
  list.onchange = preview;
  preview();
  dialog.querySelector('form')!.onsubmit = (e) => {
    e.preventDefault();
    const row = rows[Number(list.value)];
    void run(async () => {
      await save({
        action: 'landing',
        category: categoryName,
        collection: row.collection,
        name: group.value,
        title: title.value,
        description: description.value,
      });
      dialog.close();
      notify('Page saved');
    });
  };
  dialog.showModal();
}
