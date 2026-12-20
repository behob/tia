import { galleryItems, galleryUrl, type Photo } from './details';
const search = document.querySelector<HTMLInputElement>('#find');
if (search) {
  const filter = document.querySelector('#category');
  if (!(filter instanceof HTMLSelectElement)) throw Error('Missing category filter');
  const apply = () => {
    let count = 0;
    for (const card of document.querySelectorAll<HTMLElement>('[data-categories]')) {
      card.hidden = !!(
        (filter.value && !card.dataset.categories!.split('|').includes(filter.value)) ||
        !card.textContent?.toLowerCase().includes(search.value.toLowerCase().trim())
      );
      if (!card.hidden) count++;
    }
    document.querySelector('#count')!.textContent = String(count);
    document.querySelector<HTMLElement>('#empty')!.hidden = !!count;
  };
  search.oninput = filter.onchange = apply;
  apply();
}
async function compress(file: File, small = false) {
  if (file.size > 12000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('Choose a JPEG, PNG or WebP up to 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    for (const size of small ? [640, 480, 320] : [1600, 1200, 900]) {
      const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
      if (blob?.type === 'image/webp' && blob.size <= (small ? 160000 : 800000)) return blob;
    }
    throw Error('Try a smaller image.');
  } finally {
    bitmap.close();
  }
}
async function post(data: FormData) {
  const response = await fetch('/admin/studio-api', {
    method: 'POST',
    headers: { 'x-studio-admin': '1' },
    body: data,
    redirect: 'error',
  });
  const body = (await response.json()) as { error?: string; path?: string; id?: string };
  if (!response.ok) throw Error(body.error || 'Could not publish. Check your connection and try again.');
  return body;
}
function edit(form: HTMLFormElement) {
  const find = <T = HTMLElement>(selector: string, root: Pick<Document, 'querySelector'> = document) =>
    root.querySelector(selector) as T;
  const notice = find('footer span');
  function message(text: string, error = false) {
    notice.textContent = text;
    notice.toggleAttribute('data-error', error);
  }
  let dirty = false,
    busy = false;
  function changed() {
    dirty = true;
    message('Unsaved changes');
  }
  window.addEventListener('beforeunload', (event) => {
    if (dirty) event.preventDefault();
  });
  form.oninput = changed;
  const client = find<HTMLInputElement>('[name=client]', form);
  if (client) {
    const permission = find<HTMLInputElement>('[name=clientPermission]', form);
    const updatePermission = () => {
      const changedName = !!client.value.trim() && client.value.trim() !== client.defaultValue.trim();
      find('#permission').hidden = !changedName;
      permission.checked = false;
      permission.required = changedName;
    };
    client.addEventListener('input', updatePermission);
    updatePermission();
  }
  form.addEventListener(
    'invalid',
    (e) => {
      let box = (e.target as HTMLElement).closest('details');
      while (box) {
        box.open = true;
        box = box.parentElement?.closest('details') ?? null;
      }
      message('Check the highlighted fields.', true);
    },
    true,
  );
  for (const a of document.querySelectorAll<HTMLAnchorElement>('aside nav a'))
    a.onclick = () => {
      find<HTMLDetailsElement>(a.hash).open = true;
    };
  function showFile(img: HTMLImageElement, file: File, isCurrent: () => boolean) {
    void compress(file)
      .then((blob) => {
        if (!isCurrent()) return;
        if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
        img.src = URL.createObjectURL(blob);
      })
      .catch(() => {
        if (isCurrent()) message('Could not preview the image.', true);
      });
  }
  function valid(file: File) {
    if (!file.size || file.size > 12000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      message('Choose a JPEG, PNG or WebP up to 12 MB.', true);
      return false;
    }
    return true;
  }
  const previous = find('#recover');
  if (previous)
    previous.onclick = () => {
      if (
        !confirm(
          'Load the previous text into this form? Unsaved text will be replaced. Client names, links and photos stay unchanged.',
        )
      )
        return;
      for (const [key, value] of Object.entries(JSON.parse(previous.dataset.text!) as Record<string, string>)) {
        const field = form.elements.namedItem(key);
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.value = value;
      }
      changed();
    };
  const picker = find<HTMLDialogElement>('#picker');
  let pick: (id: string) => void;
  if (picker) {
    find('#cancel-picker').onclick = () => picker.close();
    const search = find<HTMLInputElement>('input', picker);
    const buttons = picker.querySelectorAll<HTMLButtonElement>('[data-file]');
    search.oninput = () => {
      for (const b of buttons) b.hidden = !b.textContent?.toLowerCase().includes(search.value.toLowerCase());
    };
    for (const b of buttons)
      b.onclick = () => {
        pick(b.dataset.file!);
        picker.close();
      };
  }
  for (const box of form.querySelectorAll('.image')) {
    const img = find<HTMLImageElement>('img', box);
    const input = find<HTMLInputElement>('[type=file]', box);
    const restore = find<HTMLInputElement>('[type=checkbox]', box);
    const reuse = find<HTMLInputElement>('[type=hidden]', box);
    if (reuse)
      find('[data-pick]', box).onclick = () => {
        pick = (id) => {
          input.value = '';
          reuse.value = id;
          if (restore) restore.checked = false;
          img.src = '/admin/studio-photo?asset=' + id;
          changed();
        };
        picker.showModal();
      };
    if (restore)
      restore.onchange = () => {
        if (reuse) reuse.value = '';
        input.value = '';
        img.src = restore.checked ? img.dataset.original! : img.dataset.current!;
      };
    input.onchange = () => {
      const file = input.files?.[0];
      if (reuse) reuse.value = '';
      if (restore) restore.checked = false;
      if (!file || !valid(file)) {
        input.value = '';
        img.src = img.dataset.current!;
        return;
      }
      showFile(img, file, () => input.files?.[0] === file);
    };
  }
  const gallery = find('#gallery');
  const rows = find('#photos');
  const files = new WeakMap<HTMLElement, File>();
  const list = () => Array.from(rows.querySelectorAll<HTMLElement>('.photo'));
  const max = Number(gallery?.dataset.max);
  function update() {
    const items = list();
    find('#capacity').textContent = items.length + ' of ' + max;
    items.forEach((row, i) => {
      find<HTMLButtonElement>('[data-move="-1"]', row).disabled = i === 0;
      find<HTMLButtonElement>('[data-move="1"]', row).disabled = i === items.length - 1;
    });
  }
  function append(photo?: Photo, file?: File) {
    const row = find<HTMLTemplateElement>('#photo').content.firstElementChild!.cloneNode(true) as HTMLElement;
    const image = find<HTMLImageElement>('img', row);
    const role = find<HTMLSelectElement>('select', row);
    if (photo) {
      row.dataset.id = photo.id;
      image.src = galleryUrl(photo.id, true).replace('/api/studio-image?', '/admin/studio-photo?');
      find<HTMLInputElement>('.alt', row).value = photo.alt;
      find<HTMLInputElement>('.caption', row).value = photo.caption;
      if (role) role.value = photo.role;
    }
    const replace = (f: File) => {
      files.set(row, f);
      showFile(image, f, () => files.get(row) === f && row.isConnected);
      changed();
    };
    if (file) replace(file);
    const input = find<HTMLInputElement>('[type=file]', row);
    input.onchange = () => {
      const f = input.files?.[0];
      if (f && valid(f)) replace(f);
      input.value = '';
    };
    find('[data-remove]', row).onclick = () => {
      if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src);
      row.remove();
      changed();
      update();
    };
    for (const btn of row.querySelectorAll<HTMLButtonElement>('[data-move]'))
      btn.onclick = () => {
        const earlier = btn.dataset.move === '-1';
        if (earlier) rows.insertBefore(row, row.previousElementSibling);
        else rows.insertBefore(row, row.nextElementSibling?.nextSibling || null);
        changed();
        update();
        (btn.disabled ? find<HTMLButtonElement>('[data-move]:enabled', row) : btn)?.focus();
      };
    rows.appendChild(row);
  }
  if (gallery) {
    for (const p of galleryItems(gallery.dataset.photos!)) append(p);
    update();
    const input = find<HTMLInputElement>('#files');
    const add = (selection: FileList) => {
      if (busy) return;
      const batch = Array.from(selection);
      if (batch.length + list().length > max) return message('Use up to ' + max + ' gallery photos.', true);
      if (batch.every(valid)) for (const f of batch) append(undefined, f);
      update();
    };
    input.onchange = () => {
      if (input.files) add(input.files);
      input.value = '';
    };
    const drop = find('#drop');
    gallery.ondragover = (e) => {
      e.preventDefault();
      drop.classList.add('over');
    };
    gallery.ondragleave = () => drop.classList.remove('over');
    gallery.ondrop = (e) => {
      e.preventDefault();
      drop.classList.remove('over');
      if (e.dataTransfer) add(e.dataTransfer.files);
    };
  }
  const review = find<HTMLDialogElement>('dialog');
  find('#close').onclick = () => review.close();
  find('#preview').onclick = () => {
    const out = find('#review');
    out.replaceChildren();
    for (const el of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLImageElement>(
      '[data-label],img,[name=related]:checked,.alt,.caption,select',
    )) {
      if (el instanceof HTMLImageElement) {
        out.appendChild(el.cloneNode());
        continue;
      }
      if (!el.value.trim() || el.name.startsWith('seo')) continue;
      const h = document.createElement('h3'),
        p = document.createElement('p');
      h.textContent = el.dataset.label || el.parentElement?.firstChild?.textContent || '';
      p.textContent = el.name === 'related' ? el.parentElement?.textContent || el.value : el.value;
      out.appendChild(h);
      out.appendChild(p);
    }
    review.showModal();
    review.scrollTop = 0;
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(form);
    if (data.getAll('related').length > 6) return message('Select up to six related pages.', true);
    const photos = gallery
      ? list().map((row) => ({
          id: row.dataset.id || '',
          alt: find<HTMLInputElement>('.alt', row).value,
          caption: find<HTMLInputElement>('.caption', row).value,
          role: find<HTMLSelectElement>('select', row)?.value || '',
        }))
      : [];
    const roles = photos.map((p) => p.role).filter(Boolean);
    if (roles.length && (roles.length !== 2 || new Set(roles).size !== 2))
      return message('Select one Before and one After photo.', true);
    if (
      !confirm(
        data.has('state')
          ? 'Save ' +
              data.get('path') +
              ' as ' +
              data.get('state') +
              '? Draft and archived pages are removed from the public site.'
          : 'Publish changes to ' + data.get('path') + ' now? This replaces the live content and any removed photos.',
      )
    )
      return;
    busy = true;
    const controls = form.querySelectorAll<HTMLFieldSetElement | HTMLButtonElement>('fieldset,footer button');
    controls.forEach((el) => (el.disabled = true));
    message('Preparing images…');
    try {
      for (const [key, value] of [...data.entries()]) {
        if (value instanceof File) {
          if (value.size) data.set(key, await compress(value), value.name);
          else data.delete(key);
        }
      }
      if (gallery) {
        const items = list();
        for (const [i, row] of items.entries()) {
          const file = files.get(row);
          if (!file) continue;
          message('Uploading photo ' + (i + 1) + ' of ' + items.length + '…');
          const payload = new FormData();
          payload.set('action', 'upload');
          for (const key of ['path', 'revision']) payload.set(key, String(data.get(key)));
          payload.set('photo', await compress(file), file.name);
          payload.set('thumbnail', await compress(file, true), 'thumbnail.webp');
          const { id } = await post(payload);
          if (!id) throw Error('Photo upload failed. Please retry.');
          photos[i].id = row.dataset.id = id;
          files.delete(row);
        }
        data.set('gallery', JSON.stringify(photos));
      }
      message('Publishing…');
      await post(data);
      dirty = false;
      location.replace('?page=' + encodeURIComponent(String(data.get('path'))) + '&saved=1');
    } catch (error) {
      message(error instanceof Error ? error.message : 'Could not publish. Try again.', true);
      busy = false;
      controls.forEach((el) => (el.disabled = false));
    }
  };
}
const form = document.querySelector<HTMLFormElement>('#editor');
if (form) edit(form);

const create = document.querySelector<HTMLFormElement>('#create');
if (create) {
  const title = create.querySelector<HTMLInputElement>('[name=title]')!,
    slug = create.querySelector<HTMLInputElement>('[name=slug]')!;
  let edited = false;
  slug.oninput = () => {
    edited = !!slug.value;
  };
  title.oninput = () => {
    if (!edited)
      slug.value = title.value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 90)
        .replace(/^-|-$/g, '');
  };
  create.onsubmit = async (e) => {
    e.preventDefault();
    const btn = create.querySelector('button')!;
    btn.disabled = true;
    try {
      const result = await post(new FormData(create));
      location.assign('?page=' + encodeURIComponent(result.path!));
    } catch (error) {
      create.querySelector('[role=status]')!.textContent = String(error);
      btn.disabled = false;
    }
  };
}
