import { parseSelection } from './selection';
import { compareDesigns, UnavailableDesign } from './compare';
import { budget, boardLink, quantity, chatLink, selectionText } from './quotes';
import { loadCards, loadHistory, checkQuoteCards } from './cards';
import { priceLabel, productUrl, thumbnail, type ShopCard } from './catalogue';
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
let pageOnly = false;
try {
  saved = parse(localStorage.getItem(key) || '');
  recent = parse(localStorage.getItem(recentKey) || '');
  const current = document.querySelector<HTMLElement>('[data-product]')?.dataset.product;
  if (current) {
    recent = parse([current, ...recent].join(','));
    localStorage.setItem(recentKey, recent.join(','));
  }
} catch {
  pageOnly = true;
  find('board-status').textContent = 'Changes last for this page only.';
}
let shared: string[] = [];
let cards: ShopCard[] | undefined;
let boardIndex: ShopCard[] | undefined;
const result = find('board-result');
const retry = find<HTMLButtonElement>('board-retry');
const chat = find<HTMLAnchorElement>('board-chat');
const quote = find<HTMLButtonElement>('board-quote');
// Only design IDs, checked states and quantities belong in tab storage.
const selectionKey = 'tia-board-selection-v1';
const personal = new Map<string, number>();
const excluded = new Set<string>();
let quantities = personal;
function restoreSelection() {
  try {
    const state = new URLSearchParams(sessionStorage.getItem(selectionKey) || '');
    excluded.clear();
    personal.clear();
    for (const id of saved) {
      if (state.has('skip', id)) excluded.add(id);
      personal.set(id, quantity(state.get('qty-' + id) ?? ''));
    }
  } catch {
    // Keep the current page's choices when storage is unavailable.
  }
}
function rememberSelection() {
  const state = new URLSearchParams();
  for (const id of saved) {
    if (excluded.has(id)) state.append('skip', id);
    if (personal.has(id)) state.set('qty-' + id, String(personal.get(id)));
  }
  try {
    sessionStorage.setItem(selectionKey, state.toString());
  } catch {
    // The in-memory selection remains usable.
  }
}
restoreSelection();
const compare = find<HTMLButtonElement>('compare-board');
const panel = find('comparison');
let controller: AbortController | undefined;
function selectedCards() {
  return selection().map((id) => cards!.find((card) => card.id === id)!);
}
function selectionMessage() {
  return selectionText(selectedCards(), quantities);
}
const comparisonQuote = find<HTMLButtonElement>('comparison-quote');
function requestQuote(this: HTMLButtonElement) {
  if (this.hidden || this.disabled) return;
  const refs = selection().join(',');
  const text = selectionMessage();
  // Stack the quote above the board. Native dialog dismissal restores
  // focus without rebuilding the comparison or changing its selection.
  this.focus({ preventScroll: true });
  window.dispatchEvent(
    new CustomEvent('tia:quote', {
      detail: {
        refs,
        text,
        estimate: budget(selectedCards(), quantities),
        amounts: selection().map((id) => quantities.get(id) || 1),
        origin: browsingRecent ? 'recent' : shared.length ? 'shared' : 'personal',
      },
    }),
  );
}
for (const button of [quote, comparisonQuote]) button.addEventListener('click', requestQuote);
const contact = find<HTMLAnchorElement>('board-contact');
const copy = find<HTMLButtonElement>('copy-board');
const link = find<HTMLInputElement>('board-url');
const repair = find('board-repair');
const keepLines = find<HTMLButtonElement>('keep-lines');
const viewPersonal = find('view-personal');
find('cancel-lines').onclick = () => dialog.close();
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
    button.setAttribute('aria-label', 'Save design: ' + card.querySelector('.title')?.textContent?.trim());
    if (!button.isConnected) photo.appendChild(button);
  });
  document.querySelectorAll<HTMLButtonElement>('button[data-save]').forEach((button) => {
    const on = saved.includes(button.dataset.save!);
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Remove from mood board' : 'Save design to mood board';
    button.textContent = button.closest('.shop-thumb') ? (on ? '♥' : '♡') : on ? 'Saved ✓' : 'Save design';
  });
}
// Only membership is shared. Preserve this tab's quantities and exclusions.
function refreshSaved() {
  if (pageOnly) return;
  try {
    const current = parse(localStorage.getItem(key) || '');
    if (current.join() === saved.join()) return;
    for (const id of saved)
      if (!current.includes(id)) {
        excluded.delete(id);
        personal.delete(id);
      }
    for (const id of current) if (!saved.includes(id)) personal.set(id, 1);
    saved = current;
    rememberSelection();
    sync();
    if (dialog.open && !shared.length && repair.hidden && retry.hidden && !browsingRecent) {
      if (cards) render();
      else if (saved.length) void openBoard();
    }
  } catch {
    pageOnly = true;
    find('board-status').textContent = 'Changes last for this page only.';
  }
}
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) refreshSaved();
  if (event.key === recentKey || event.key === null) refreshRecent();
});
function editBoard(change: () => void) {
  const apply = () => {
    refreshSaved();
    change();
  };
  if (!navigator.locks || pageOnly) return apply();
  void navigator.locks.request(key, apply).catch(() => {
    find('board-status').textContent = 'Could not update saved designs. Please try again.';
  });
}
function persist() {
  let stored = true;
  rememberSelection();
  try {
    if (pageOnly) throw new Error();
    localStorage.setItem(key, saved.join(','));
  } catch {
    pageOnly = true;
    stored = false;
    find('board-status').textContent = 'Changes last for this page only.';
  }
  sync();
  return stored;
}
const selection = () => Array.from(items.querySelectorAll<HTMLInputElement>('input:checked'), (el) => el.value);
let comparisonIds = '';
let refreshTotals: (() => void) | undefined;
const uncertain = new Set<string>();
const recheck = find<HTMLButtonElement>('retry-comparison');
const comparisonStatus = find('comparison-status');
let checking = false;
function updatePrices() {
  for (const row of items.querySelectorAll<HTMLElement>('article')) {
    const card = cards?.find((p) => p.id === row.dataset.id);
    const label = row.querySelector('.line-price');
    if (card && label) label.textContent = priceLabel(card.price, card.estimate);
  }
}
function comparisonFailure(error: unknown) {
  checking = false;
  comparisonStatus.textContent =
    error instanceof UnavailableDesign
      ? error.message + ' is unavailable. Deselect it to continue.'
      : 'Could not confirm prices. Recheck availability before sharing.';
  panel.replaceChildren();
  update();
}
recheck.onclick = async () => {
  if (!panel.hidden) {
    comparisonIds = '';
    update();
    panel.focus();
    return;
  }
  const chosen = selectedCards();
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  checking = true;
  comparisonStatus.textContent = 'Checking availability…';
  update();
  try {
    const current = await checkQuoteCards(chosen.map((p) => p.id));
    if (signal.aborted) return;
    const missing = current.findIndex((p) => !p);
    if (missing >= 0) throw new UnavailableDesign(chosen[missing].name);
    current.forEach((p, i) => {
      Object.assign(chosen[i], p);
      uncertain.delete(chosen[i].id);
    });
    checking = false;
    comparisonStatus.textContent = 'Availability updated. Review the estimate.';
    updatePrices();
    update();
  } catch (error) {
    if (!signal.aborted) comparisonFailure(error);
  }
};
function update() {
  const ids = repair.hidden ? selection() : [];

  compare.hidden = ids.length < 2 || ids.length > 3;
  if (compare.hidden) panel.hidden = true;
  quote.textContent = ids.length === 1 ? 'Get a quote' : 'Get a joint quote';
  compare.setAttribute('aria-expanded', String(!panel.hidden));
  compare.textContent = panel.hidden ? 'Compare designs' : 'Hide comparison';
  find('compare-hint').hidden = compare.hidden || !panel.hidden;
  copy.textContent = panel.hidden ? 'Copy link' : 'Copy comparison link';
  const nextIds = panel.hidden ? '' : ids.join(',');
  const changed = nextIds !== comparisonIds;
  if (changed) {
    controller?.abort();
    if (checking) comparisonStatus.textContent = '';
    checking = false;
    comparisonIds = nextIds;
    refreshTotals = undefined;
  } else refreshTotals?.();
  if (!panel.hidden && changed) {
    controller = new AbortController();
    const { signal } = controller;
    checking = true;
    comparisonStatus.textContent = 'Checking prices…';
    ids.forEach((id) => uncertain.add(id));
    void compareDesigns(panel, selectedCards(), quantities, signal)
      .then((data) => {
        if (signal.aborted || !data) return;
        ids.forEach((id) => uncertain.delete(id));
        checking = false;
        comparisonStatus.textContent = data.notice;
        refreshTotals = data.refresh;
        updatePrices();
        update();
      })
      .catch((error) => {
        if (!signal.aborted) comparisonFailure(error);
      });
  }
  const blocked = ids.some((id) => uncertain.has(id));
  if (!blocked && !recheck.hidden) comparisonStatus.textContent = '';
  recheck.hidden = !blocked || checking;
  if (blocked && !checking && !comparisonStatus.textContent)
    comparisonStatus.textContent = 'Recheck availability before sharing.';
  const ready = ids.length > 0 && !blocked;
  comparisonQuote.hidden = panel.hidden || !ready;
  find('board-budget').textContent = ready ? budget(selectedCards(), quantities) : '';
  chat.hidden = quote.hidden = !ready;
  if (ready) {
    chat.href = chatLink(selectionMessage());
    chat.dataset.design = ids[0];
  } else chat.removeAttribute('href');
  contact.hidden = copy.disabled = !ready;
  contact.href =
    '/contact/?designs=' +
    ids.join(',') +
    '&qty=' +
    ids.map((id) => quantities.get(id) || 1).join(',') +
    '&source=' +
    (browsingRecent ? 'recent' : shared.length ? 'shared' : 'personal') +
    '#enquiry';
  if (!ready) contact.removeAttribute('href');
  link.hidden = true;
  link.value = ready ? boardLink(ids, quantities, !panel.hidden) : '';
  find('import-board').hidden = !shared.length || !ready;
  const count = items.querySelectorAll('input').length;
  toggle.hidden = !repair.hidden || count < 2;
  toggle.textContent = ids.length === count ? 'Deselect all' : 'Select all';
  find('board-count').textContent = count ? ids.length + ' of ' + count + ' selected' : '';
  result.textContent = !repair.hidden
    ? ''
    : ids.length > 3
      ? 'Select two or three to compare'
      : !ids.length
        ? 'Select a design to enquire'
        : '';
}
function render(checked?: string[]) {
  const active = document.activeElement;
  const focused = active?.closest('article');
  const index = focused ? Array.from(items.children).indexOf(focused) : -1;
  const scroll = dialog.scrollTop;
  const ids = shared.length || !repair.hidden ? shared : saved;
  find('board-title').textContent = !repair.hidden
    ? 'Review shared designs'
    : browsingRecent
      ? 'Recently viewed'
      : shared.length
        ? 'Shared mood board'
        : 'My mood board';
  find('board-note').textContent = !repair.hidden
    ? ''
    : shared.length
      ? 'Choose the designs you want to save, share or enquire about.'
      : 'Save up to 12 designs. Estimates are subject to studio confirmation.';
  find('clear-recent').hidden = !browsingRecent;
  const previous = new Map(Array.from(items.children, (el) => [(el as HTMLElement).dataset.id, el]));
  for (const [id, row] of previous) if (!id || !ids.includes(id)) row.remove();
  for (const id of ids) {
    const existing = previous.get(id);
    if (existing && !shared.length) {
      const box = existing.querySelector('input');
      if (box) box.checked = !excluded.has(id);
      const amount = existing.querySelector('select');
      if (amount) amount.value = String(quantities.get(id) || 1);
      continue;
    }
    existing?.remove();
    const row = document.createElement('article');
    row.dataset.id = id;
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
      box.checked = shared.length ? (checked?.includes(id) ?? true) : !excluded.has(id);
      box.value = id;
      label.appendChild(box);
      label.appendChild(document.createTextNode(' ' + p.name));
      row.appendChild(anchor);
      row.appendChild(label);
      const price = document.createElement('span');
      price.className = 'line-price';
      price.textContent = priceLabel(p.price, p.estimate);
      const amount = document.createElement('select');
      amount.setAttribute('aria-label', 'Quantity for ' + p.name);
      for (let n = 1; n <= 100; n++) amount.add(new Option(String(n), String(n)));
      amount.value = String(quantities.get(id) || 1);
      amount.onchange = () => {
        quantities.set(id, quantity(amount.value));
      };
      const qty = document.createElement('label');
      qty.className = 'line-qty';
      qty.replaceChildren('Qty', amount);
      row.appendChild(price);
      row.appendChild(qty);
    } else row.textContent = 'Design unavailable';
    if (!shared.length && repair.hidden) {
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.onclick = () => queueChange(id, 0);
      row.appendChild(remove);
    }
    items.appendChild(row);
  }
  update();
  if (index >= 0 && !active?.isConnected && dialog.open && !find<HTMLDialogElement>('quick-quote').open) {
    const next = items.children[Math.min(index, items.children.length - 1)];
    const target =
      next?.querySelector<HTMLElement>(active!.tagName) ??
      next?.querySelector<HTMLElement>('button') ??
      find('close-board');
    target.focus({ preventScroll: true });
    dialog.scrollTop = scroll;
    target.scrollIntoView({ block: 'nearest' });
  }
  if (!ids.length && repair.hidden) result.textContent = 'Use the heart on a design to save it here.';
}
function removeSaved(id: string) {
  saved = saved.filter((v) => v !== id);
  excluded.delete(id);
  personal.delete(id);
}
let opening = 0;
async function openBoard(
  ids: string[] = [],
  historyMode = false,
  comparison = false,
  amounts: number[] = [],
  issue = '',
  checked?: string[],
) {
  controller?.abort();
  checking = false;
  comparisonStatus.textContent = '';
  const request = ++opening;
  const retrying = document.activeElement === retry;
  retry.hidden = true;
  retry.onclick = null;
  repair.hidden = true;
  viewPersonal.hidden = true;
  keepLines.onclick = null;
  panel.hidden = true;
  browsingRecent = historyMode;
  find('clear-recent').hidden = true;
  shared = ids;
  quantities = ids.length ? new Map(ids.map((id, i) => [id, amounts[i] ?? 1])) : personal;
  dialog.showModal();
  if (retrying) find('close-board').focus();
  dialog.scrollTop = 0;
  items.replaceChildren();
  update();
  result.textContent = 'Loading designs…';
  try {
    if (saved.length || shared.length) {
      if (historyMode) {
        const products = await loadHistory(ids);
        if (request !== opening || !dialog.open) return;
        cards = products.map((p) => ({ ...p }));
      } else {
        boardIndex ??= (await loadCards()).products.map((p) => ({ ...p }));
        if (request !== opening || !dialog.open) return;
        cards = boardIndex;
      }
    } else cards = boardIndex;
    if (request !== opening || !dialog.open) return;
    if (!historyMode && (ids.length || issue)) {
      const valid = ids.filter((id) => cards?.some((p) => p.id === id));
      const missing = ids.filter((id) => !valid.includes(id));
      if (issue || missing.length) {
        repair.hidden = false;
        repair.querySelector('p')!.textContent = [
          issue,
          ...missing.map((id) => 'TIA-' + id + ' is unavailable.'),
          valid.length ? 'Only the checked designs below will be kept.' : 'Request a new link or cancel.',
        ].join(' ');
        keepLines.hidden = !valid.length;
        keepLines.onclick = () => {
          const keep = selection();
          if (!keep.length) {
            result.textContent = 'Choose a design to keep.';
            return;
          }
          const compareKept = comparison && keep.length >= 2;
          const hash = new URLSearchParams(location.hash.slice(1));
          for (const name of ['board', 'compare', 'qty', 'quantity']) hash.delete(name);
          hash.set(compareKept ? 'compare' : 'board', keep.join(','));
          hash.set('qty', keep.map((id) => quantities.get(id)!).join(','));
          const url = new URL(location.href);
          url.hash = hash.toString();
          history.replaceState(history.state, '', url);
          incomingHash = url.hash;
          void openBoard(
            keep,
            false,
            compareKept,
            keep.map((id) => quantities.get(id)!),
          );
          find('close-board').focus();
        };
      }
    }
    render(checked);
    if (comparison && !compare.hidden) compare.click();
  } catch {
    if (request !== opening || !dialog.open) return;
    result.textContent = 'Unable to check designs. Check your connection and try again.';
    retry.hidden = false;
    retry.onclick = () => void openBoard(ids, historyMode, comparison, amounts, issue, checked);
    retry.focus();
  }
}
compare.onclick = () => {
  panel.hidden = !panel.hidden;
  update();
  if (!panel.hidden) {
    panel.scrollLeft = 0;
    panel.focus();
    panel.scrollIntoView({ block: 'nearest' });
  }
};
panel.addEventListener('keydown', (event) => {
  if (event.target !== panel || event.altKey || event.ctrlKey || event.metaKey) return;
  const column = panel.querySelector('th')?.getBoundingClientRect().width;
  if (!column || panel.scrollWidth <= panel.clientWidth) return;
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  panel.scrollBy({ left: event.key === 'ArrowRight' ? column : -column });
});
let incomingHash = '';
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  controller?.abort();
  opening++;
  if (incomingHash && location.hash === incomingHash) {
    const url = new URL(location.href);
    const params = new URLSearchParams(incomingHash.slice(1));
    for (const key of ['board', 'compare', 'qty', 'quantity']) params.delete(key);
    url.hash = params.toString();
    history.replaceState(history.state, '', url);
  }
  incomingHash = '';
});
function changeSelection() {
  if (!shared.length && repair.hidden) {
    for (const box of items.querySelectorAll<HTMLInputElement>('input')) {
      if (box.checked) excluded.delete(box.value);
      else excluded.add(box.value);
    }
    rememberSelection();
  }
  update();
}
items.onchange = changeSelection;
toggle.onclick = () => {
  const boxes = items.querySelectorAll<HTMLInputElement>('input');
  const all = selection().length === boxes.length;
  boxes.forEach((box) => (box.checked = !all));
  changeSelection();
};
if (quick) quick.onclick = () => openBoard();
function refreshRecent() {
  let latest: string[];
  try {
    latest = parse(localStorage.getItem(recentKey) || '');
  } catch {
    return;
  }
  if (latest.join() === recent.join()) return;
  recent = latest;
  sync();
  if (dialog.open && browsingRecent) {
    if (!recent.length) {
      opening++;
      dialog.close();
      if (!find<HTMLDialogElement>('quick-quote').open) find('open-board').focus();
    } else if (!find<HTMLDialogElement>('quick-quote').open) {
      const picked = selection();
      const prior = quantities;
      const selected = recent.filter((id) => !prior.has(id) || picked.includes(id));
      void openBoard(
        recent,
        true,
        !panel.hidden,
        recent.map((id) => prior.get(id) ?? 1),
        '',
        selected,
      );
    }
  }
}
recentButton.onclick = () => {
  refreshRecent();
  if (recent.length) void openBoard(recent, true);
};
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
    if (pageOnly) return;
    saved = parse(localStorage.getItem(key) || '');
    refreshRecent();
    restoreSelection();
    sync();
    if (dialog.open && browsingRecent) return;
    if (dialog.open && !panel.hidden) comparisonIds = '';
    if (dialog.open && !cards && !shared.length && saved.length && retry.hidden) void openBoard();
    else if (dialog.open && cards && retry.hidden) render(selection());
  } catch {
    /* Keep in-memory changes. */
  }
});
find('open-board').onclick = () => openBoard();
find('close-board').onclick = () => dialog.close();
viewPersonal.onclick = () => {
  void openBoard();
  find('close-board').focus();
};
find('import-board').onclick = () => {
  const request = opening;
  editBoard(() => {
    if (
      request !== opening ||
      !dialog.open ||
      find('import-board').hidden ||
      !shared.length ||
      !selection().length ||
      !repair.hidden
    )
      return;
    const conflicts = selectedCards()
      .filter((p) => saved.includes(p.id) && (excluded.has(p.id) || personal.get(p.id) !== quantities.get(p.id)))
      .map(
        (p) =>
          p.name +
          ' — this request ' +
          quantities.get(p.id) +
          ', saved ' +
          (personal.get(p.id) ?? 1) +
          (excluded.has(p.id) ? ' (unselected)' : '') +
          '.',
      );
    const next = [...new Set([...saved, ...selection()])];
    if (next.length > 12) {
      const remaining = 12 - saved.length;
      result.textContent = remaining
        ? 'Select fewer designs. Your board has ' + remaining + (remaining === 1 ? ' space left.' : ' spaces left.')
        : 'Your board is full. Remove a saved design before importing another.';
      return;
    }
    for (const id of next)
      if (!saved.includes(id)) {
        personal.set(id, quantities.get(id) || 1);
        window.dispatchEvent(new CustomEvent('tia:save', { detail: id }));
      }
    saved = next;
    const persisted = persist();
    viewPersonal.hidden = false;
    result.textContent = [
      persisted ? 'Saved to your board.' : 'Saved for this page only.',
      'Your current request is unchanged.',
      ...conflicts,
    ].join(' ');
    result.tabIndex = -1;
    result.focus();
  });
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
// A navigation can cancel a pending Web Lock. Journal the intent before
// yielding so the next shop document in this tab can finish it.
const pendingKey = 'tia-board-pending-v1';
const pending = new URLSearchParams();
function rememberPending() {
  try {
    if (pending.size) sessionStorage.setItem(pendingKey, pending.toString());
    else sessionStorage.removeItem(pendingKey);
  } catch {
    /* Continue in memory. */
  }
}
function queueChange(id: string, count: number) {
  pending.set(id, String(count));
  rememberPending();
  editBoard(() => {
    if (pending.get(id) !== String(count)) return;
    const full = count > 0 && !saved.includes(id) && saved.length >= 12;
    if (!count) removeSaved(id);
    else if (!full && !saved.includes(id)) {
      personal.set(id, count);
      saved.push(id);
      find('board-status').textContent = 'Saved to your board · Qty ' + count;
      window.dispatchEvent(new CustomEvent('tia:save', { detail: id }));
    }
    persist();
    pending.delete(id);
    rememberPending();
    if (full) {
      const message = 'Your board is full. Remove a design to save another.';
      find('board-status').textContent = message;
      if (!dialog.open)
        void openBoard().then(() => {
          if (!shared.length) result.textContent = message;
        });
    } else if (dialog.open && !shared.length && repair.hidden && retry.hidden) {
      if (cards) render();
      else if (saved.length) void openBoard();
    }
  });
}
function resumePending() {
  try {
    const changes = new URLSearchParams(sessionStorage.getItem(pendingKey) || '');
    for (const [id, value] of changes)
      if (/^[a-z0-9-]{1,80}$/.test(id) && /^(?:0|[1-9]\d?|100)$/.test(value)) queueChange(id, Number(value));
  } catch {
    /* No tab storage. */
  }
}
window.addEventListener('pagehide', () => {
  for (const id of [...pending.keys()]) pending.delete(id);
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) resumePending();
});
document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-save]');
  const id = button?.dataset.save;
  if (!id) return;
  const removing = saved.includes(id);
  const amount = button.closest('.board-tools')
    ? document.querySelector<HTMLInputElement>('#item-enquiry [name=quantity]')
    : null;
  if (!removing && amount && !amount.reportValidity()) return;
  queueChange(id, removing ? 0 : quantity(amount?.value));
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
  const hash = new URLSearchParams(location.hash.slice(1));
  const comparison = hash.has('compare');
  if (location.hash === '#my-board') {
    void openBoard();
    return;
  }
  if (comparison || hash.has('board')) {
    const { ids, amounts, issue } = parseSelection(hash, comparison ? 'compare' : 'board');
    incomingHash = location.hash;
    void openBoard(ids, false, comparison, amounts, issue);
  } else if (incomingHash && dialog.open) {
    dialog.close();
  }
}
incoming();
resumePending();
window.addEventListener('hashchange', incoming);
