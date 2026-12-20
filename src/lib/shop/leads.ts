document.querySelectorAll<HTMLFormElement>('#leads form[data-reference], #new-chat-lead').forEach((form) => {
  const create = form.id === 'new-chat-lead';
  const recover = form.hasAttribute('data-recover');
  const reference = create ? crypto.randomUUID() : form.dataset.reference;
  form.onsubmit = async (event) => {
    event.preventDefault();
    const output = form.querySelector('output')!;
    const button = form.querySelector('button')!;
    if (button.disabled) return;
    if (recover && !confirm(`Matched ${reference} in the inbox? Restore this form without resending email?`)) return;
    button.disabled = true;
    output.value = 'Saving…';
    try {
      const response = await fetch('/admin/api?lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-shop-admin': '1' },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          create,
          recover,
          reference,
          revision: Number(form.dataset.revision),
        }),
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        if (create || recover) {
          location.assign('/admin/?reference=' + reference + '#leads');
          return;
        }
        location.hash = 'leads';
        location.reload();
        return;
      }
      output.value =
        response.status === 409
          ? 'Updated elsewhere. Reload before editing.'
          : recover
            ? 'Unable to recover. Check your sign-in and try again.'
            : 'Unable to save. Check the design reference, amount, date and sign-in.';
    } catch {
      output.value = 'Unable to save. Check your connection.';
    }
    button.disabled = false;
  };
});
