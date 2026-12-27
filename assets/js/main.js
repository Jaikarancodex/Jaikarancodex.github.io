const root = document.documentElement;
root.classList.add('js');

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// Color theme: saved choice first, otherwise the device setting
const stored = (() => { try { return localStorage.getItem('theme'); } catch { return null; } })();
root.dataset.theme = stored ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
$('.theme-btn').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage blocked */ }
});

// Mobile menu
const menu = $('#menu');
const menuButton = $('.menu-btn');
const setMenu = (open) => {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
};
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (event) => event.target.closest('a') && setMenu(false));
addEventListener('keydown', (event) => event.key === 'Escape' && setMenu(false));

// Reveal content as it scrolls into view
const reveal = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('in');
    reveal.unobserve(target);
  }
}, { threshold: 0.15 });
$$('[data-reveal]').forEach((element) => reveal.observe(element));

// Highlight the menu link for the section on screen
const spy = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    $$('#menu a').forEach((link) => {
      link.toggleAttribute('aria-current', link.hash === `#${target.id}`);
    });
  }
}, { rootMargin: '-45% 0px -50% 0px' });
$$('main section').forEach((section) => spy.observe(section));

// Rotate the focus areas
const rotator = $('[data-rotate]');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const words = rotator.dataset.rotate.split('|');
  let index = 0;
  setInterval(() => {
    rotator.classList.add('fade');
    setTimeout(() => {
      index = (index + 1) % words.length;
      rotator.textContent = words[index];
      rotator.classList.remove('fade');
    }, 300);
  }, 2500);
}

// Email link and contact form appear once data-mailto has an address
const form = $('form[data-mailto]');
const address = form.dataset.mailto.trim();
if (address) {
  const item = $('[data-email]');
  const link = item.querySelector('a');
  link.href = `mailto:${address}`;
  link.textContent = address;
  item.hidden = false;
  form.hidden = false;
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { name, email, subject, message } = Object.fromEntries(new FormData(form));
  const params = [
    ['subject', subject || `Portfolio message from ${name}`],
    ['body', `${message}\n\n${name}\n${email}`],
  ].map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
  location.href = `mailto:${address}?${params}`;
});

$('[data-year]').textContent = new Date().getFullYear();
