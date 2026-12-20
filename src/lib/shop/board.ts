import { chatLink, selectionText } from './quotes';
import { loadCards } from './cards';
import { productUrl, thumbnail, type ShopCard } from './catalogue';
const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const dialog = find<HTMLDialogElement>('design-board');
const key = 'tia-designs-v1';
const parse = (s: string) => [...new Set(s.split(',').filter((v) => /^[a-z0-9-]{1,80}$/.test(v)))].slice(0, 12);
const recentKey = 'tia-recent-v1';
let recent: string[] = [];
let browsingRecent = false;
const recentButton = find('open-recent');
const quick = find('quick-board');
const toggle = find<HTMLButtonElement>('toggle-board');
let saved: string[] = [];
try {
  saved = parse(localStorage.getItem(key) || '');
  recent = parse(localStorage.getItem(recentKey) || '');
  const current = document.querySelector<HTMLElement>('[data-product]')?.dataset.product;
  if (current) {
    recent = parse([current, ...recent].join(','));
    localStorage.setItem(recentKey, recent.join(','));
  }
} catch {
  find('board-status').textContent = 'Changes last for this page only.';
}
let shared: string[] = [];
let cards: ShopCard[] | undefined;
const result = find('board-result');
const chat = find<HTMLAnchorElement>('board-chat');
const quote = find<HTMLButtonElement>('board-quote');
function selectionMessage() {
  return selectionText(selection().map((id) => cards!.find((card) => card.id === id)!));
}
quote.onclick = () => {
  const refs = selection().join(',');
  const text = selectionMessage();
  dialog.close();
  window.dispatchEvent(new CustomEvent('tia:quote', { detail: { refs, text } }));
};
const contact = find<HTMLAnchorElement>('board-contact');
const copy = find<HTMLButtonElement>('copy-board');
const link = find<HTMLInputElement>('board-url');
const items = find('board-items');
function sync() {
  recentButton.hidden = !recent.length;
  if (quick) quick.hidden = !saved.length;
  find('saved-total').textContent = String(saved.length);
  document.querySelectorAll<HTMLElement>('.shop-item[data-shop-id]').forEach((card) => {
    const photo = card.querySelector('.shop-thumb');
    if (!photo) return;
    const button = photo.querySelector<HTMLButtonElement>('[data-save]') || document.createElement('button');
    button.type = 'button';
    button.dataset.save = card.dataset.shopId;
    button.setAttribute('aria-label', 'Save ' + card.querySelector('.title')?.textContent?.trim());
    if (!button.isConnected) photo.appendChild(button);
  });
  document.querySelectorAll<HTMLButtonElement>('button[data-save]').forEach((button) => {
    const on = saved.includes(button.dataset.save!);
    button.setAttribute('aria-pressed', String(on));
    button.textContent = button.closest('.shop-thumb') ? (on ? '♥' : '♡') : on ? 'Saved ✓' : 'Save design';
  });
}
function persist() {
  try {
    localStorage.setItem(key, saved.join(','));
  } catch {
    find('board-status').textContent = 'Changes last for this page only.';
  }
  sync();
}
const selection = () => Array.from(items.querySelectorAll<HTMLInputElement>('input:checked'), (el) => el.value);
function update() {
  const ids = selection();
  chat.hidden = quote.hidden = !ids.length;
  if (ids.length) {
    chat.href = chatLink(selectionMessage());
    chat.dataset.design = ids[0];
  }
  contact.hidden = copy.disabled = !ids.length;
  contact.href = '/contact/?designs=' + ids.join(',') + '#enquiry';
  link.hidden = true;
  link.value = location.origin + '/shop/#board=' + ids.join(',');
  find('import-board').hidden = !shared.length || !ids.length;
  const count = items.querySelectorAll('input').length;
  toggle.hidden = count < 2;
  toggle.textContent = ids.length === count ? 'Deselect all' : 'Select all';
  result.textContent = count ? ids.length + ' of ' + count + ' selected' : '';
}
function render(checked?: string[]) {
  items.replaceChildren();
  const ids = shared.length ? shared : saved;
  find('board-title').textContent = browsingRecent
    ? 'Recently viewed'
    : shared.length
      ? 'Shared mood board'
      : 'My mood board';
  find('board-note').textContent = shared.length
    ? 'Choose the designs you want to save, share or enquire about.'
    : 'Save up to 12 designs on this device. Choose designs to share or enquire about together.';
  find('clear-recent').hidden = !browsingRecent;
  for (const id of ids) {
    const row = document.createElement('article');
    const p = cards?.find((item) => item.id === id);
    if (p) {
      const anchor = document.createElement('a');
      anchor.href = productUrl(id);
      const img = new Image(160, 148);
      img.alt = p.alt || p.name;
      img.src = thumbnail(p.images[0]);
      anchor.appendChild(img);
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !checked || checked.includes(id);
      box.value = id;
      label.appendChild(box);
      label.appendChild(document.createTextNode(' ' + p.name));
      row.appendChild(anchor);
      row.appendChild(label);
    } else row.textContent = 'Design unavailable';
    if (!shared.length) {
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.onclick = () => {
        const checked = selection();
        saved = saved.filter((v) => v !== id);
        persist();
        render(checked);
        find('close-board').focus();
      };
      row.appendChild(remove);
    }
    items.appendChild(row);
  }
  update();
  if (!ids.length) result.textContent = 'Use the heart on a design to save it here.';
}
async function openBoard(ids: string[] = [], historyMode = false) {
  browsingRecent = historyMode;
  find('clear-recent').hidden = true;
  shared = ids;
  dialog.showModal();
  items.replaceChildren();
  update();
  result.textContent = 'Loading designs…';
  try {
    if ((saved.length || shared.length) && !cards) {
      cards = (await loadCards()).products;
    }
    render();
  } catch {
    result.textContent = 'Unable to load designs. Close and try again.';
  }
}
items.onchange = update;
toggle.onclick = () => {
  const boxes = items.querySelectorAll<HTMLInputElement>('input');
  const all = selection().length === boxes.length;
  boxes.forEach((box) => (box.checked = !all));
  update();
};
if (quick) quick.onclick = () => openBoard();
recentButton.onclick = () => openBoard(recent, true);
find('clear-recent').onclick = () => {
  try {
    localStorage.removeItem(recentKey);
  } catch {
    result.textContent = 'Unable to clear browser history.';
    return;
  }
  recent = [];
  window.dispatchEvent(new Event('tia:history-cleared'));
  sync();
  dialog.close();
  find('open-board').focus();
};
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  try {
    saved = parse(localStorage.getItem(key) || '');
    recent = parse(localStorage.getItem(recentKey) || '');
    sync();
    if (dialog.open) {
      if (browsingRecent) shared = recent;
      if (browsingRecent && !recent.length) dialog.close();
      else render(selection());
    }
  } catch {
    /* Keep in-memory changes. */
  }
});
find('open-board').onclick = () => openBoard();
find('close-board').onclick = () => dialog.close();
find('import-board').onclick = () => {
  const next = [...new Set([...saved, ...selection()])];
  if (next.length > 12) {
    result.textContent = 'Select fewer designs. Your board has ' + (12 - saved.length) + ' spaces left.';
    return;
  }
  for (const id of next) if (!saved.includes(id)) window.dispatchEvent(new CustomEvent('tia:save', { detail: id }));
  saved = next;
  persist();
  shared = [];
  browsingRecent = false;
  render();
  result.textContent = 'Saved to your board.';
};
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    result.textContent = 'Link copied.';
  } catch {
    link.hidden = false;
    link.select();
    result.textContent = 'Copy the selected link.';
  }
};
document.addEventListener('click', (event) => {
  const id = (event.target as Element).closest<HTMLButtonElement>('button[data-save]')?.dataset.save;
  if (!id) return;
  if (saved.includes(id)) saved = saved.filter((v) => v !== id);
  else if (saved.length >= 12) {
    void openBoard().then(() => (result.textContent = 'Your board is full. Remove a design to save another.'));
    return;
  } else {
    saved.push(id);
    window.dispatchEvent(new CustomEvent('tia:save', { detail: id }));
  }
  persist();
});
find('open-board').parentElement!.classList.add('ready');
sync();
const grid = document.querySelector('.shop-grid');
if (grid)
  new MutationObserver((changes) => {
    if (
      changes.some(
        (c) =>
          c.type === 'attributes' ||
          Array.from(c.addedNodes).some((n) => n instanceof Element && n.querySelector('[data-shop-id]')),
      )
    )
      sync();
  }).observe(grid, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-shop-id'] });
function incoming() {
  if (location.hash.startsWith('#board=')) {
    const ids = parse(location.hash.slice(7));
    if (ids.length) void openBoard(ids);
  }
}
incoming();
window.addEventListener('hashchange', incoming);
