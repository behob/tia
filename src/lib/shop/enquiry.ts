import { loadCards } from './cards';
import { priceLabel, productRef, type ShopCard } from './catalogue';
import { budget, chatLink, lineFils, selectionText } from './quotes';

interface Selection {
  origin: string;
  ids: string[];
  amounts: number[];
  text: string;
  summary?: string;
  issue?: string;
}

// Only structured project details may resume in this tab. Keep notes and
// consultation requests in the current document, even if storage is available.
export function enquiry(form: HTMLFormElement) {
  const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const message = form.querySelector('textarea')!;
  const panel = form.querySelector<HTMLDetailsElement>('[data-brief]');
  const fields = panel ? [...panel.querySelectorAll('input'), ...panel.querySelectorAll('select')] : [];
  const appointment = input('appointment');
  const consultation = appointment.closest('details')!;
  const section = form.querySelector<HTMLElement>('[data-selection]')!;
  const rows = form.querySelector<HTMLElement>('[data-lines]')!;
  const draftStatus = form.querySelector<HTMLElement>('[data-draft-status]')!;
  const estimate = form.querySelector<HTMLElement>('[data-estimate]')!;
  const summary = form.closest('dialog')?.querySelector<HTMLElement>('.quote-context');
  const chat = form.querySelector<HTMLAnchorElement>('.chat-option a,.chat-fallback')!;
  const shortcut = form.id === 'enquiry' ? document.querySelector<HTMLAnchorElement>('#contact-chat') : null;
  const drafts = new Map<string, { brief: Record<string, string>; time: string; note?: string }>();
  const labels: Record<string, string> = {
    project: 'Project',
    dimensions: 'Dimensions or area',
    area: 'Location',
    budget: 'Budget (AED)',
    timeline: 'Timeline',
    reply: 'Reply via',
  };
  let key = '';
  const repair = section.querySelector<HTMLElement>('[data-repair]')!;
  const submit = form.querySelector<HTMLFieldSetElement>('[data-send]')!;
  const title = form.querySelector<HTMLLabelElement>('label[for="' + message.id + '"]')!;
  let blocked = false;
  function lock(value: boolean) {
    blocked = value;
    submit.disabled = value;
    repair.hidden = true;
    for (const link of [chat, shortcut])
      if (link) {
        link.hidden = value;
        if (value) link.removeAttribute('href');
      }
  }
  form.addEventListener(
    'submit',
    (event) => {
      if (blocked) {
        event.preventDefault();
        event.stopImmediatePropagation();
        estimate.focus();
      }
    },
    true,
  );
  let chatText = '';
  let current: Selection | undefined;
  let cards: ShopCard[] = [];
  const controls: HTMLSelectElement[] = [];

  function refresh() {
    const details = fields.filter((f) => f.value.trim()).map((f) => labels[f.name] + ': ' + f.value.trim());
    const caption = panel?.querySelector<HTMLElement>('[data-brief-summary]');
    if (caption) caption.textContent = details.length ? ' · ' + details.join(' · ') + ' · Edit' : '';
    consultation.querySelector<HTMLElement>('[data-time-summary]')!.textContent = appointment.value
      ? ' · ' + appointment.value.replace('T', ' ') + ' Dubai · Edit'
      : '';
    // The quick quote guide reads the active fields when opened. Never copy
    // a visitor's edited message or appointment into an outbound URL.
    if (blocked) return;
    chat.href = chatLink([chatText, ...(summary ? [] : details)].filter(Boolean).join('\n'));
    chat.dataset.design = current?.ids[0] || '';
    if (shortcut) {
      shortcut.href = chat.href;
      shortcut.dataset.design = chat.dataset.design;
    }
  }

  function save() {
    if (!key) return;
    const brief = Object.fromEntries(fields.filter((f) => f.value).map((f) => [f.name, f.value]));
    drafts.set(key, { brief, time: appointment.value, note: message.value });
    if (key.startsWith('invalid:')) return;
    try {
      if (Object.keys(brief).length) sessionStorage.setItem(key, JSON.stringify(brief));
      else sessionStorage.removeItem(key);
    } catch {
      /* The page draft still works. */
    }
  }

  function switchDraft(next: string, repairing: boolean, initialNote: string) {
    const incoming = fields.map((field) => field.value);
    const time = appointment.value;
    save();
    key = next;
    const draft = drafts.get(key);
    let brief = draft?.brief;
    try {
      brief ??= JSON.parse(sessionStorage.getItem(key) || '{}');
    } catch {
      /* Storage is optional. */
    }
    const conflict =
      fields.some((field, i) => brief?.[field.name] && brief[field.name] !== incoming[i]) ||
      (draft?.time && draft.time !== time) ||
      (draft?.note && draft.note !== message.value);
    if (
      repairing &&
      (!conflict ||
        window.confirm(
          'Replace the saved details, notes and appointment for the remaining designs? Cancel to use the saved draft.',
        ))
    ) {
      save();
      return;
    }
    message.value = draft?.note ?? initialNote;
    for (const field of fields) {
      const value = brief?.[field.name];
      field.value = typeof value === 'string' ? value.slice(0, 80) : '';
    }
    appointment.value = draft?.time || '';
    if (panel) panel.open = fields.some((f) => f.value);
    consultation.open = !!appointment.value;
  }

  function updateSelection(edit = false, repairing = false) {
    if (!current) return;
    const { ids, amounts, origin, text } = current;
    const counts = new Map(ids.map((id, i) => [id, amounts[i]]));
    const total = cards.length ? budget(cards, counts) : '';
    const next = (current.issue ? 'invalid:' : 'tia-brief-v2:') + JSON.stringify([form.id, origin, ids, amounts]);
    const changed = next !== key;
    if (changed) switchDraft(next, repairing, ids.length ? '' : text);
    message.required = !ids.length;
    title.textContent = ids.length ? 'Notes (optional)' : 'Message *';
    input('designs').value = ids.join(',');
    input('quantities').value = amounts.join(',');
    const lines = ids.map((id, i) => productRef(id) + ' × ' + amounts[i]);
    const details = cards.length ? selectionText(cards, counts) : lines.join('\n');
    if (summary)
      summary.textContent = total
        ? ids.length + (ids.length === 1 ? ' design · ' : ' designs · ') + total
        : current.summary || lines.join(', ');
    chatText = summary
      ? details
      : [
          ids.length
            ? 'Hello TIA Interior, please quote ' + lines.join(', ')
            : 'Hello TIA Interior, I would like to discuss my project.',
          ids.length ? total : text,
          input('studio').value && location.origin + input('studio').value,
        ]
          .filter(Boolean)
          .join('\n');
    estimate.textContent = total || (ids.length ? 'The studio will confirm pricing.' : '');
    if (!blocked || !edit)
      controls.forEach((el, i) => {
        const card = cards[i];
        const fils = card && lineFils(card, counts);
        el.previousElementSibling!.textContent = card
          ? card.name + ' · ' + priceLabel(fils === null ? null : fils / 100)
          : productRef(ids[i]);
      });
    refresh();
    return changed;
  }

  appointment.min = new Date(Date.now() + 14460000).toISOString().slice(0, 16);
  appointment.oninvalid = () => {
    consultation.open = true;
  };
  form.addEventListener('input', (event) => {
    if (controls.includes(event.target as HTMLSelectElement)) {
      current!.amounts = controls.map((el) => Number(el.value));
      if (!summary && !current!.issue) {
        const url = new URL(location.href);
        url.searchParams.set(url.searchParams.has('designs') ? 'qty' : 'quantity', current!.amounts.join(','));
        history.replaceState(history.state, '', url);
      }
      const warning = estimate.textContent;
      if (updateSelection(true)) {
        draftStatus.textContent =
          message.value || appointment.value || fields.some((field) => field.value)
            ? 'Restored project details for these quantities. Review them before sending.'
            : 'New draft for these quantities. Switch back to recover your previous details on this page.';
      }
      if (blocked) estimate.textContent = warning;
    } else if (event.target === appointment || panel?.contains(event.target as Node)) {
      save();
      refresh();
    }
  });
  panel?.querySelector('[data-clear]')?.addEventListener('click', () => {
    for (const field of fields) field.value = '';
    panel.dispatchEvent(new Event('input', { bubbles: true }));
  });
  form.querySelector('[data-clear-time]')!.addEventListener('click', () => {
    appointment.value = '';
    appointment.dispatchEvent(new Event('input', { bubbles: true }));
  });
  form.addEventListener('reset', () => {
    drafts.delete(key);
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* No storage. */
    }
    key = '';
    current = undefined;
    input('designs').value = '';
    input('quantities').value = '';
    lock(false);
    message.required = true;
    title.textContent = 'Message *';
    if (summary) summary.textContent = '';
    section.hidden = true;
    draftStatus.textContent = '';
    rows.replaceChildren();
    if (panel) panel.open = false;
    consultation.open = false;
    chatText = 'Hello TIA Interior';
    queueMicrotask(refresh);
  });

  return function prepare(selection: Selection, editing = false, repairing = false) {
    draftStatus.textContent = '';
    lock(!!selection.ids.length || !!selection.issue);
    current = selection;
    cards = [];
    controls.length = 0;
    section.hidden = !blocked;
    rows.replaceChildren();
    selection.ids.forEach((id, i) => {
      const label = document.createElement('label');
      const control = document.createElement('select');
      control.setAttribute('aria-label', 'Quantity for ' + productRef(id));
      for (let n = 1; n <= 100; n++) control.add(new Option(String(n), String(n)));
      control.value = String(selection.amounts[i]);
      label.replaceChildren(document.createElement('span'), control);
      rows.appendChild(label);
      controls.push(control);
    });
    if (updateSelection(editing, repairing) && (summary || repairing)) form.dispatchEvent(new Event('input'));
    if (!blocked) return;
    function revise(keep: number[]) {
      const ids = keep.map((i) => selection.ids[i]);
      const amounts = keep.map((i) => selection.amounts[i]);
      if (!summary) {
        const url = new URL(location.href);
        for (const name of ['designs', 'ref', 'quantity', 'qty', 'topic', 'source']) url.searchParams.delete(name);
        if (ids.length) {
          url.searchParams.set('designs', ids.join(','));
          url.searchParams.set('qty', amounts.join(','));
          if (selection.origin.startsWith('contact-board-')) url.searchParams.set('source', selection.origin.slice(14));
        }
        history.replaceState(history.state, '', url);
      }
      prepare(
        { origin: ids.length ? selection.origin : location.pathname + input('studio').value, ids, amounts, text: '' },
        true,
        !!ids.length,
      );
      message.focus();
    }
    function problem(reason: string, keep?: number[]) {
      estimate.textContent = reason;
      repair.hidden = false;
      const retry = repair.querySelector<HTMLButtonElement>('[data-retry]')!;
      const remove = repair.querySelector<HTMLButtonElement>('[data-remove]')!;
      retry.hidden = !!keep;
      retry.onclick = () => {
        prepare(selection, true);
        estimate.focus();
      };
      remove.hidden = !keep?.length;
      remove.textContent = selection.issue
        ? 'Keep ' + keep?.length + ' valid lines only'
        : 'Remove unavailable designs';
      remove.onclick = () => revise(keep || []);
      repair.querySelector<HTMLButtonElement>('[data-start]')!.onclick = () => {
        revise([]);
        if (summary) location.assign('/contact/#enquiry');
      };
    }
    if (selection.issue) {
      problem(
        'Invalid selection. ' + selection.issue,
        selection.ids.map((_, i) => i),
      );
      return;
    }
    estimate.textContent = 'Checking selected designs…';
    void loadCards()
      .then(({ products }) => {
        if (current !== selection) return;
        const selected = selection.ids.map((id) => products.find((p) => p.id === id));
        if (selected.some((p) => !p)) {
          const keep: number[] = [];
          selected.forEach((card, i) => {
            if (card) keep.push(i);
            else controls[i].previousElementSibling!.textContent = productRef(selection.ids[i]) + ' · Unavailable';
          });
          problem('A design is unavailable. Review the selection before sending.', keep);
          return;
        }
        cards = selected as ShopCard[];
        lock(false);
        updateSelection();
      })
      .catch(() => {
        if (current === selection) problem('Could not check availability. Retry to confirm your designs.');
      });
  };
}
