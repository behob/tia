import { priceLabel, productUrl, thumbnail, type ShopCard } from './catalogue';

export function discovery(grid: HTMLElement, field: HTMLInputElement, params: URLSearchParams, refresh: () => void) {
  const menu = grid.querySelector<HTMLElement>('#suggestions')!;
  const form = field.form!;
  const low = grid.querySelector<HTMLInputElement>('#min-aed')!,
    high = grid.querySelector<HTMLInputElement>('#max-aed')!;
  const warning = grid.querySelector<HTMLElement>('#price-warning')!;
  const related = grid.querySelector<HTMLElement>('#alternatives')!;
  const key = 'tia-search-v1';
  let recent: string[] = [];
  function readHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(list)) recent = list.filter((x) => typeof x === 'string' && x.length <= 90).slice(0, 5);
    } catch {
      /* private mode */
    }
  }
  readHistory();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) readHistory();
  });
  function remember(term: string) {
    recent = term ? [term, ...recent.filter((x) => x !== term)].slice(0, 5) : [];
    try {
      localStorage.setItem(key, JSON.stringify(recent));
    } catch {
      /* memory only */
    }
  }
  for (const [name, input] of [
    ['min', low],
    ['max', high],
  ] as const) {
    const initial = params.get(name) || '';
    if (/^\d{1,10}(\.\d{1,2})?$/.test(initial)) input.value = initial;
    input.oninput = refresh;
  }
  let filtered: ShopCard[] = [];
  function option(p: ShopCard) {
    const row = document.createElement('a');
    row.href = productUrl(p.id);
    const img = new Image(44, 52);
    img.src = thumbnail(p.images[0]);
    img.alt = '';
    const detail = document.createElement('small');
    detail.textContent = priceLabel(p.price, p.estimate);
    row.replaceChildren(img, p.name, detail);
    return row;
  }
  function hide() {
    menu.hidden = true;
  }
  function show() {
    menu.replaceChildren();
    const term = field.value.trim();
    if (term) {
      for (const p of filtered.slice(0, 4)) {
        const row = option(p);
        row.onclick = () => remember(term);
        menu.appendChild(row);
      }
    } else if (recent.length) {
      const caption = document.createElement('strong');
      caption.textContent = 'Recent searches';
      menu.appendChild(caption);
      for (const text of [...recent, '']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text || 'Clear recent searches';
        button.onclick = () => {
          if (!text) remember('');
          field.value = text;
          field.focus();
          refresh();
          hide();
        };
        menu.appendChild(button);
      }
    }
    menu.hidden = !menu.childElementCount;
  }
  field.addEventListener('focus', show);
  field.addEventListener('click', show);
  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget as Node)) hide();
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault();
      field.focus();
      hide();
    }
    if (event.key === 'ArrowDown' && event.target === field) {
      show();
      menu.querySelector<HTMLElement>('a,button')?.focus();
    }
  });
  form.addEventListener('submit', () => {
    if (field.value.trim()) remember(field.value.trim());
    hide();
  });
  return {
    low,
    high,
    bounds() {
      const min = low.valueAsNumber,
        max = high.valueAsNumber;
      const invalid = !low.validity.valid || !high.validity.valid || min > max;
      warning.textContent = invalid ? 'Enter a valid range with the minimum first.' : '';
      const active = !!(low.value || high.value || invalid);
      return {
        active,
        accept: (p: ShopCard) =>
          !active ||
          (!invalid && p.price !== null && (!low.value || p.price >= min) && (!high.value || p.price <= max)),
      };
    },
    update(matches: ShopCard[], others: ShopCard[], constrained: boolean) {
      filtered = matches;
      related.replaceChildren();
      if (!matches.length && others.length && !warning.textContent) {
        const caption = document.createElement('strong');
        caption.textContent =
          low.value || high.value
            ? 'Alternatives within your budget'
            : constrained
              ? 'Other designs matching your filters'
              : 'Other designs to explore';
        related.replaceChildren(caption, ...others.slice(0, 3).map(option));
      }
      if (document.activeElement === field) show();
      else hide();
    },
    hide,
    save() {
      if (field.value.trim()) remember(field.value.trim());
    },
  };
}
