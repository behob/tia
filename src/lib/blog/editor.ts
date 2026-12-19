import { thumbnail } from '../shop/catalogue';
import { compress } from '../compress';
import type { Article } from './store';
type Entry = { slug: string; revision: number; data: Article };
const form = document.querySelector('form')!;
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '') => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const notice = document.querySelector('#notice')!;
const create = document.querySelector<HTMLButtonElement>('#new')!;
const search = document.querySelector<HTMLInputElement>('#search')!;
const sections = document.querySelector('#sections')!;
const covers = document.querySelector('#covers')!;
const gallery = document.querySelector('#gallery')!;
const slots = ['image', 'detailImage', 'wideImage', 'sidebarImage'] as const;
let entries: Entry[] = [],
  current: Entry | undefined,
  dirty = false,
  busy = false;
const today = () => new Date().toISOString().slice(0, 10);
async function request<T>(body?: Blob | string): Promise<T> {
  const response = await fetch(
    '/admin/blog-api',
    body
      ? {
          method: 'POST',
          headers: {
            'x-blog-admin': '1',
            'Content-Type': typeof body === 'string' ? 'application/json' : 'image/webp',
          },
          body,
        }
      : undefined,
  );
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Sign in again through Cloudflare Access.');
  const result = (await response.json()) as T & { error: string };
  if (!response.ok) throw Error(result.error);
  return result;
}
async function run(fn: () => Promise<void>) {
  if (busy) return;
  busy = true;
  form.inert = true;
  create.disabled = true;
  try {
    await fn();
  } catch (e) {
    notice.textContent = e instanceof Error ? e.message : 'Unable to save.';
  } finally {
    busy = false;
    form.inert = false;
    create.disabled = false;
  }
}
function action(label: string, fn: () => void) {
  const button = node('button', label);
  button.type = 'button';
  button.onclick = fn;
  return button;
}
function list() {
  const root = document.querySelector('#articles')!;
  root.replaceChildren();
  for (const item of entries) {
    const p = item.data;
    if (![p.title, p.category, p.author].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())) continue;
    const button = action(p.title, () => openEditor(item));
    button.appendChild(
      node('small', (p.status === 'draft' ? 'Draft' : p.date > today() ? 'Scheduled' : 'Published') + ' · ' + p.date),
    );
    button.setAttribute('aria-current', String(current === item));
    root.appendChild(button);
  }
  if (!root.childElementCount) root.textContent = 'No matching articles.';
}
function section(title = '', text = '') {
  const box = node('fieldset');
  const heading = node('input'),
    body = node('textarea');
  heading.value = title;
  body.value = text;
  body.rows = 5;
  heading.required = body.required = true;
  const label = node('label', 'Section heading'),
    copy = node('label', 'Paragraph');
  label.appendChild(heading);
  copy.appendChild(body);
  box.replaceChildren(
    label,
    copy,
    action('Remove section', () => {
      box.remove();
      dirty = true;
    }),
  );
  sections.appendChild(box);
}
function slot(label: string, src = '', parent = covers) {
  const box = node('div'),
    title = node('label', label),
    file = node('input'),
    img = node('img');
  file.type = 'file';
  file.accept = 'image/jpeg,image/png,image/webp';
  img.alt = '';
  const remove = action('Remove', () => {
    if (parent === gallery) box.remove();
    else show('');
    dirty = true;
  });
  function show(value: string) {
    box.dataset.src = value;
    img.hidden = !value;
    remove.hidden = parent === covers && !value;
    if (value) img.src = '/admin/blog-api?image=' + value.split('/').pop();
    else img.removeAttribute('src');
  }
  file.onchange = () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    void run(async () => {
      notice.textContent = 'Uploading image…';
      const result = await request<{ src: string }>(await compress(chosen));
      show(result.src);
      file.value = '';
      dirty = true;
      notice.textContent = 'Uploaded. Save the article to apply the change.';
    });
  };
  title.appendChild(file);
  box.replaceChildren(title, img, remove);
  parent.appendChild(box);
  show(src);
}
function openEditor(item?: Entry) {
  if (busy || (dirty && !confirm('Discard unsaved article changes?'))) return;
  current = item;
  const p = item?.data;
  form.hidden = false;
  form.reset();
  document.querySelector('#heading')!.textContent = item ? 'Edit article' : 'New article';
  const visit = document.querySelector<HTMLAnchorElement>('#visit')!;
  visit.hidden = !p || p.status !== 'published' || p.date > today();
  visit.href = '/blog/' + (item?.slug ?? '') + '/';
  field('slug').value = item?.slug ?? '';
  field('slug').readOnly = !!item;
  for (const key of ['title', 'author', 'category', 'excerpt', 'intro'] as const) field(key).value = p?.[key] ?? '';
  field('date').value = p?.date ?? today();
  field('author').value = p?.author ?? 'TIA Interior';
  field('status').value = p?.status ?? 'draft';
  recommendations.value = p?.recommendations ?? 'auto';
  picked.value = (p?.picks || []).join(', ');
  updatePicks();
  field('tags').value = p?.tags.join(', ') ?? '';
  field('quote').value = p?.quote?.text ?? '';
  field('credit').value = p?.quote?.author ?? '';
  field('endTitle').value = p?.conclusion?.title ?? '';
  field('endText').value = p?.conclusion?.text ?? '';
  sections.replaceChildren();
  covers.replaceChildren();
  gallery.replaceChildren();
  p?.sections.forEach((s) => section(s.title, s.text));
  slots.forEach((key, i) => slot(['Cover', 'Article image', 'Wide card', 'Sidebar thumbnail'][i], p?.[key]));
  p?.gallery.forEach((src) => slot('Gallery image', src, gallery));
  dirty = false;
  list();
  notice.textContent = item ? 'Editing /blog/' + item.slug + '/' : 'New articles start as drafts.';
  form.scrollIntoView({ block: 'start' });
}
form.oninput = () => {
  dirty = true;
};
field('title').onchange = () => {
  if (!field('slug').value)
    field('slug').value = field('title')
      .value.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 140)
      .replace(/^-|-$/g, '');
};
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault();
  }
});
document.querySelector<HTMLButtonElement>('#add')!.onclick = () => {
  section();
  dirty = true;
};
document.querySelector<HTMLButtonElement>('#add-photo')!.onclick = () => slot('Gallery image', '', gallery);
search.oninput = list;
create.onclick = () => openEditor();
form.onsubmit = (e) => {
  e.preventDefault();
  const value = (key: string) => field(key).value.trim();
  const photos = (parent: Element) =>
    [...parent.querySelectorAll<HTMLElement>('[data-src]')].map((el) => el.dataset.src || undefined);
  const images = photos(covers);
  const data = {
    ...current?.data,
    recommendations: recommendations.value,
    picks: recommendations.value === 'manual' ? selectedIds() : [],
    order: current?.data.order ?? 0,
    ...Object.fromEntries(
      ['title', 'author', 'category', 'date', 'status', 'excerpt', 'intro'].map((k) => [k, value(k)]),
    ),
    ...Object.fromEntries(slots.map((key, i) => [key, images[i]])),
    tags: [
      ...new Set(
        value('tags')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ],
    quote: value('quote') || value('credit') ? { text: value('quote'), author: value('credit') } : undefined,
    conclusion:
      value('endTitle') || value('endText') ? { title: value('endTitle'), text: value('endText') } : undefined,
    sections: [...sections.querySelectorAll('fieldset')].map((el) => ({
      title: el.querySelector('input')!.value.trim(),
      text: el.querySelector('textarea')!.value.trim(),
    })),
    gallery: photos(gallery).filter(Boolean),
  };
  if (!images[0]) {
    notice.textContent = 'Choose a cover image before saving.';
    return;
  }
  if (data.gallery.length && !data.sections.length) {
    notice.textContent = 'Add a section before including a gallery.';
    return;
  }
  void run(async () => {
    notice.textContent = 'Saving…';
    const item = await request<Entry>(JSON.stringify({ slug: value('slug'), revision: current?.revision ?? 0, data }));
    entries = [item, ...entries.filter((x) => x.slug !== item.slug)];
    current = item;
    dirty = false;
    field('slug').readOnly = true;
    list();
    document.querySelector('#heading')!.textContent = 'Edit article';
    const visit = document.querySelector<HTMLAnchorElement>('#visit')!;
    visit.href = '/blog/' + item.slug + '/';
    visit.hidden = item.data.status === 'draft' || item.data.date > today();
    notice.textContent =
      item.data.status === 'draft'
        ? 'Draft saved.'
        : visit.hidden
          ? 'Scheduled for ' + item.data.date + ' UTC.'
          : 'Article published.';
  });
};
request<Entry[]>()
  .then((items) => {
    entries = items;
    create.disabled = false;
    list();
    notice.textContent = items.length + ' articles. Select an article to edit or create a new one.';
  })
  .catch((e) => {
    notice.textContent = e.message;
  });
const recommendations = field('recommendations');
const picked = field('picks');
const preview = document.querySelector<HTMLElement>('#design-preview')!;
let choices: { id: string; name: string; category: string; group?: string; images: string[] }[] = [];
async function showPicks() {
  const manual = recommendations.value === 'manual';
  picked.disabled = field('picker').disabled = !manual;
  preview.replaceChildren();
  if (!manual) return;
  if (!choices.length) {
    const response = await fetch('/api/shop/catalogue?cards=1');
    if (!response.ok) throw Error('Could not load published designs.');
    choices = ((await response.json()) as { products: typeof choices }).products;
    const list = document.querySelector('#design-options')!;
    list.replaceChildren(...choices.map((p) => new Option(p.name, p.id)));
  }
  preview.replaceChildren();
  for (const id of selectedIds()) {
    const product = choices.find((p) => p.id === id);
    if (!product) {
      preview.appendChild(node('p', 'Unavailable: ' + id));
      continue;
    }
    const image = node('img');
    image.width = 60;
    image.height = 60;
    image.alt = product.name;
    image.src = thumbnail(product.images[0]);
    preview.appendChild(image);
    preview.appendChild(node('span', product.name));
  }
}
function selectedIds() {
  return [
    ...new Set(
      picked.value
        .split(',')
        .map((s) => s.trim().replace(/^TIA-/, ''))
        .filter(Boolean),
    ),
  ];
}
const updatePicks = () =>
  void showPicks().catch(() => {
    preview.textContent = 'Preview unavailable.';
  });
picked.onchange = recommendations.onchange = updatePicks;
field('picker').onchange = () => {
  const id = field('picker').value;
  if (choices.some((p) => p.id === id) && selectedIds().length < 4) {
    picked.value = [...new Set([...selectedIds(), id])].join(', ');
    field('picker').value = '';
    dirty = true;
    updatePicks();
  }
};
