import gsap from 'gsap';

const REST = 92;

/** Splits the name into letters that fill the screen width and stretch toward the pointer. */
export function setupName(heading: HTMLElement, animate: boolean): HTMLElement[] {
  const text = heading.textContent ?? '';
  heading.setAttribute('aria-label', text);
  heading.innerHTML = `<span aria-hidden="true">${[...text].map((l) => `<b><i>${l}</i></b>`).join('')}</span>`;
  const row = heading.firstElementChild as HTMLElement;
  const letters = [...heading.querySelectorAll<HTMLElement>('b')];

  const fit = () => {
    const size = parseFloat(getComputedStyle(heading).fontSize);
    const style = getComputedStyle(heading);
    const room = heading.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    heading.style.fontSize = `${(size * room) / row.getBoundingClientRect().width}px`;
  };
  document.fonts.load('800 100px "Archivo Variable"').then(fit, fit);
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    fit();
  });

  if (animate && matchMedia('(hover: hover)').matches) {
    const axes = letters.map((letter) => {
      const axis = { wdth: REST };
      return gsap.quickTo(axis, 'wdth', {
        duration: 0.7,
        ease: 'power3.out',
        onUpdate: () => { letter.style.fontStretch = `${axis.wdth}%`; },
      });
    });
    const hero = heading.closest('section')!;
    hero.addEventListener('pointermove', (event) => {
      const pull = letters.map((letter) => {
        const box = letter.getBoundingClientRect();
        return Math.exp(-(((event.clientX - box.left - box.width / 2) / (innerWidth * 0.16)) ** 2));
      });
      // Keep the average constant so the word never outgrows the screen
      const mean = pull.reduce((a, b) => a + b, 0) / pull.length;
      pull.forEach((value, i) => axes[i](REST + (value - mean) * 44));
    });
    hero.addEventListener('pointerleave', () => axes.forEach((to) => to(REST)));
  }
  return letters.map((letter) => letter.firstElementChild as HTMLElement);
}
