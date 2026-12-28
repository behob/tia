import { looks, chooseLooks, matchesLook, alternatives } from './facets';
import { discovery } from './discovery';
import { chatLink } from './quotes';
import { loadCards } from './cards';
import { searchMatcher, type Product, type ShopCard } from './catalogue';
import { categoryUrl } from './taxonomy';
import { details, updateCard } from './product-display';
import { isNaturalLanguageQuery, normaliseQuery } from './design-search';
import type { recoverySignals } from '../entryPages';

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
  const facets = looks.map(({ key }) => ({ key, control: select('#look-' + key) }));
  for (const { key, control } of facets) {
    control.value = params.get(key) || '';
    if (control.selectedIndex < 0) control.value = '';
    control.onchange = filter;
  }
  const selected = new Set(params.getAll('category'));
  const size = 12;
  let page = Number.parseInt(params.get('page') || '1', 10) || 1;
  let products: ShopCard[] = [];
  // AI Search ranking for sentence-like queries. Tokenised results render
  // immediately; when the ranked IDs arrive they are merged ahead of them.
  // Any failure (cap, offline, old deployment) leaves tokenised search.
  let aiIds: string[] | null = null;
  let aiKey = '';
  let aiTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingSearch: (() => void) | undefined;
  let activeSearch: AbortController | undefined;
  let backgrounded = false;
  let retryOnReturn = false;
  function flushSearch() {
    clearTimeout(aiTimer);
    const start = pendingSearch;
    pendingSearch = undefined;
    start?.();
  }
  // Timers may stop when the page is backgrounded. Start before suspension
  // and also handle a page opened in a background tab or restored from cache.
  function resumeSearch() {
    if (document.hidden && activeSearch) backgrounded = true;
    if (!document.hidden && retryOnReturn) scheduleAiSearch(true);
    flushSearch();
  }
  document.addEventListener('visibilitychange', resumeSearch);
  window.addEventListener('pageshow', resumeSearch);
  function scheduleAiSearch(retrying = false) {
    const query = field.value.trim();
    const cats = checked();
    const key = JSON.stringify([
      normaliseQuery(query),
      cats,
      search.low.value,
      search.high.value,
      sort.value,
      type.value,
      ...facets.map(({ control }) => control.value),
    ]);
    if (key === aiKey) return;
    aiKey = key;
    aiIds = null;
    clearTimeout(aiTimer);
    pendingSearch = undefined;
    activeSearch?.abort();
    activeSearch = undefined;
    retryOnReturn = false;
    if (!products.length || sort.value || !isNaturalLanguageQuery(query)) return;
    pendingSearch = async () => {
      const controller = new AbortController();
      activeSearch = controller;
      backgrounded = document.hidden;
      const { signal } = controller;
      const deadline = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch('/api/design-search', {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: query,
            ...(cats.length === 1 ? { category: cats[0] } : {}),
            ...(search.low.value ? { min: Number(search.low.value) } : {}),
            ...(search.high.value ? { max: Number(search.high.value) } : {}),
          }),
        });
        if (!response.ok || signal.aborted) return;
        const { hits } = (await response.json()) as { hits: { id: string }[] };
        if (signal.aborted || !Array.isArray(hits) || !hits.length) return;
        aiIds = hits.map((hit) => hit.id);
        render();
      } catch {
        if (activeSearch === controller) {
          aiKey = '';
          // A frozen tab may deliver the failure only after it is visible again.
          retryOnReturn = backgrounded && !retrying;
          if (retryOnReturn && !document.hidden) resumeSearch();
        }
      } finally {
        clearTimeout(deadline);
        if (activeSearch === controller) activeSearch = undefined;
      }
    };
    if (document.hidden) flushSearch();
    else aiTimer = setTimeout(flushSearch, 700);
  }
  field.value = params.get('q') || '';
  sort.value = params.get('sort') || '';
  let resultCount = 0;
  let counted = '';
  const recovery = new Set<(typeof recoverySignals)[number]>();
  function recordOnce(signal: (typeof recoverySignals)[number]) {
    if (recovery.has(signal)) return;
    recovery.add(signal);
    window.dispatchEvent(new CustomEvent('tia:shop-recovery', { detail: signal }));
  }
  function recordSearch() {
    if (!products.length || !field.value.trim()) return;
    if (counted === location.search) return;
    counted = location.search;
    window.dispatchEvent(new CustomEvent('tia:shop-search', { detail: resultCount > 0 }));
  }
  grid.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest('.collection-grid a,#suggestions a,#alternatives a')) recordSearch();
      if ((e.target as Element).closest('#alternatives a')) recordOnce('search_alternative');
    },
    true,
  );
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
    drawer.scrollTop = 0;
  };
  drawer.querySelector<HTMLButtonElement>('#mobile-reset')!.onclick = () =>
    grid.querySelector<HTMLButtonElement>('#clear-products')!.click();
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
        types(type.value);
      }),
    );
    if (type.value) chip(type.value, () => types(''));
    const lookParams = new URLSearchParams();
    for (const { key, control } of facets) if (control.value) lookParams.set(key, control.value);
    const chosen = chooseLooks(lookParams);
    for (const { key, label } of chosen)
      chip(label, () => {
        select('#look-' + key).value = '';
      });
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
    const match = searchMatcher(query);
    if (!products.length) {
      // The server-rendered default first page is already correct; leave
      // its cards, count and pager untouched until the catalogue arrives.
      // Filtered or deep-linked views keep the interim filtering below.
      if (serverRendered && !cats.length && !query && page === 1) return;
      // Deep links to design categories match none of the static legacy
      // cards; keep them visible until the catalogue arrives instead of
      // flashing an empty grid.
      const known = cats.filter((c) => original.some((el) => el.dataset.category === c));
      for (const el of original) {
        el.hidden = !(
          (!known.length || known.includes(el.dataset.category!)) &&
          match(el.dataset.name + ' ' + el.dataset.category)
        );
      }
      // The server page is only a sample. Announce the full count once loaded.
      status.textContent = '';
      return;
    }
    scheduleAiSearch();
    const candidates = products.filter(
      (p) =>
        (!range.active || range.accept(p)) &&
        (!type.value || p.group === type.value) &&
        (!cats.length || cats.includes(p.category)) &&
        matchesLook(p, chosen),
    );
    const tokenMatches = candidates.filter((p) =>
      match([p.name, p.category, p.group, 'TIA-' + p.id, p.alt, p.material, p.finish].join(' ')),
    );
    let filtered = tokenMatches;
    if (aiIds && !sort.value) {
      const byId = new Map(candidates.map((p) => [p.id, p]));
      const ranked = aiIds.map((id) => byId.get(id)).filter((p): p is ShopCard => !!p);
      const rankedIds = new Set(ranked.map((p) => p.id));
      filtered = [...ranked, ...tokenMatches.filter((p) => !rankedIds.has(p.id))];
    }
    if (sort.value === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort.value)
      filtered.sort((a, b) =>
        a.price === null
          ? Number(b.price !== null)
          : b.price === null
            ? -1
            : (a.price - b.price) * (sort.value === 'low' ? 1 : -1),
      );
    resultCount = filtered.length;
    if (resultCount && recovery.has('search_submitted_empty')) recordOnce('search_recovered');
    const constrained = chips.childElementCount > (query ? 1 : 0);
    const partials = !filtered.length && query ? alternatives(candidates, query) : [];
    search.update(filtered, partials);
    const count = filtered.length,
      pages = Math.ceil(count / size);
    const compact = !!(chips.childElementCount || sort.value || page > 1);
    grid.toggleAttribute('data-filtered', compact);
    grid.querySelector<HTMLElement>('.library-title h2')!.textContent =
      type.value || (cats.length === 1 ? cats[0] : compact ? 'Design results' : 'Design library');
    grid.querySelector<HTMLElement>('#design-count')!.textContent = compact
      ? count + (count === 1 ? ' design' : ' designs')
      : '';
    page = Math.max(1, Math.min(page, pages));
    const offset = (page - 1) * size;
    empty.hidden = count > 0;
    const removals = empty.querySelector<HTMLElement>('#remove-filter')!;
    removals.replaceChildren();
    if (!count) {
      const filters = [...chips.querySelectorAll('button')].slice(query ? 1 : 0);
      for (const chip of filters) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = chip.getAttribute('aria-label');
        button.onclick = () => chip.click();
        removals.appendChild(button);
      }
    }
    const clearQuery = empty.querySelector<HTMLButtonElement>('#drop-query')!;
    clearQuery.hidden = !query;
    clearQuery.textContent = constrained ? 'Clear search, keep filters' : 'Clear search';
    grid.querySelector<HTMLElement>('#browse-categories')!.hidden = !count && (constrained || !!partials.length);
    drawer.querySelector('button')!.textContent = 'Show results · ' + count;
    if (!keepFirst || chosen.length || range.active || query || cats.length || type.value || sort.value || page !== 1)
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
    const announcement = count
      ? (aiIds && !sort.value ? 'Best matches · ' : '') +
        (offset + 1) +
        '–' +
        Math.min(offset + size, count) +
        ' of ' +
        count +
        ' items'
      : constrained
        ? 'No matches. Try clearing filters.'
        : 'No designs match this search.';
    if (status.textContent !== announcement) status.textContent = announcement;
    pager.hidden = pages < 2;
    pager.querySelector('span')!.textContent = page + ' / ' + pages;
    prev.disabled = page === 1;
    next.disabled = page === pages;
    const url = new URL(location.href);
    for (const k of ['q', 'category', 'type', 'sort', 'page', 'min', 'max']) url.searchParams.delete(k);
    for (const { key, control } of facets) {
      if (control.value) url.searchParams.set(key, control.value);
      else url.searchParams.delete(key);
    }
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
    counted = '';
    recovery.clear();
    page = 1;
    render();
  }
  empty.querySelector<HTMLButtonElement>('#drop-query')!.onclick = () => {
    field.value = '';
    filter();
    field.focus();
  };
  field.oninput = type.onchange = sort.onchange = filter;
  field.form!.onsubmit = (e) => {
    e.preventDefault();
    page = 1;
    render();
    recordSearch();
    if (products.length && field.value.trim() && !resultCount) recordOnce('search_submitted_empty');
    flushSearch();
    search.hide();
  };
  list.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.checked) categoryView(categoryUrl(e.target.value));
    types('');
    filter();
  });
  empty.querySelector<HTMLButtonElement>('#reset-search')!.onclick = grid.querySelector<HTMLButtonElement>(
    '#clear-products',
  )!.onclick = () => {
    selected.clear();
    for (const { control } of facets) control.value = '';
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
    grid.querySelector<HTMLElement>('.looks')!.hidden = false;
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
async function refresh() {
  if (document.querySelector('[data-product][data-live]')) return;
  const grid = document.querySelector<HTMLElement>('.shop-grid');
  if (grid) {
    const apply = browse(grid);
    const loading = grid.querySelector<HTMLElement>('#loading-index')!;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry filters';
    retry.hidden = true;
    loading.insertAdjacentElement('afterend', retry);
    async function attempt(restoring: boolean) {
      retry.disabled = true;
      loading.textContent = 'Loading all designs…';
      const timer = setTimeout(() => {
        loading.hidden = false;
      }, 400);
      try {
        const index = await loadCards();
        apply(index);
        performance.mark('shop-filters-ready');
        retry.remove();
        if (restoring) {
          const status = grid!.querySelector<HTMLElement>('.top-grid-content [role=status]')!;
          status.tabIndex = -1;
          status.textContent = 'Filters restored. ' + status.textContent;
          status.focus({ preventScroll: true });
        }
      } catch {
        loading.textContent = 'Live filters unavailable. Any designs shown are a preview, not verified matches.';
        loading.hidden = false;
        retry.hidden = false;
        retry.disabled = false;
        if (restoring) retry.focus();
      } finally {
        clearTimeout(timer);
      }
    }
    retry.onclick = () => void attempt(true);
    await attempt(false);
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
