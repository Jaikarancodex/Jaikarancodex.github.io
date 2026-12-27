/** Shows the email link and form, and opens the visitor's email app on submit. */
export function setupContact(): void {
  const form = document.querySelector<HTMLFormElement>('form[data-mailto]')!;
  const address = form.dataset.mailto?.trim();
  if (!address) return;

  const item = document.querySelector<HTMLElement>('[data-email]')!;
  const link = item.querySelector('a')!;
  link.href = `mailto:${address}`;
  link.textContent = address;
  item.hidden = false;
  form.hidden = false;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    const subject = field('subject') || `Portfolio message from ${field('name')}`;
    const body = `${field('message')}\n\n${field('name')}\n${field('email')}`;
    location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
