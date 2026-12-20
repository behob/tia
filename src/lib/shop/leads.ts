document.querySelectorAll<HTMLFormElement>('#leads form[data-reference]').forEach((form) => {
  form.onsubmit = async (event) => {
    event.preventDefault();
    const output = form.querySelector('output')!;
    const button = form.querySelector('button')!;
    button.disabled = true;
    output.value = 'Saving…';
    try {
      const response = await fetch('/admin/api?lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-shop-admin': '1' },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          reference: form.dataset.reference,
          revision: Number(form.dataset.revision),
        }),
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        location.hash = 'leads';
        location.reload();
        return;
      }
      output.value =
        response.status === 409
          ? 'Updated elsewhere. Reload before editing.'
          : 'Unable to save. Check the date and sign-in.';
    } catch {
      output.value = 'Unable to save. Check your connection.';
    }
    button.disabled = false;
  };
});
