import '@fontsource-variable/archivo/wdth.css';
import { drawArt } from './art';
import { setupContact } from './contact';
import { setupFlow } from './flow';
import { setupMotion } from './motion';
import { setupName } from './name';
import { backdrop } from './scene/backdrop';

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;

drawArt();
setupContact();
setupFlow(document.querySelector('.flow')!, motion);
document.querySelector('[data-year]')!.textContent = String(new Date().getFullYear());

const letters = setupName(document.querySelector('.name')!, motion);

if (motion) setupMotion(backdrop, letters);

// The 3D code is large, so it loads after the page is readable
import('./scene/field').then(({ createField }) => {
  createField(document.querySelector('.field')!, backdrop);
  if (motion) return;
  // Reduced motion: a still backdrop, redrawn only when the window changes size
  const drawStill = () => backdrop.render?.(0);
  backdrop.state.alpha = 0.3;
  drawStill();
  addEventListener('resize', drawStill);
});

// Match the navigation color to the section beneath it, and tuck it away while scrolling down
const nav = document.querySelector<HTMLElement>('.nav')!;
const toned = [...document.querySelectorAll<HTMLElement>('[data-tone]')];
let lastY = scrollY;
const updateNav = () => {
  if (Math.abs(scrollY - lastY) > 4) {
    nav.classList.toggle('away', scrollY > lastY && scrollY > 80);
    lastY = scrollY;
  }
  const current = toned.filter((section) => section.getBoundingClientRect().top <= 36).pop();
  nav.dataset.on = current?.dataset.tone ?? 'bone';
};
addEventListener('scroll', updateNav, { passive: true });
updateNav();
