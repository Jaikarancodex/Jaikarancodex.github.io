import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { setupPortrait } from './portrait';
import type { Backdrop } from './scene/backdrop';

const all = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll<T>(selector)];

/** Every scroll-driven animation. Skipped entirely for visitors who prefer reduced motion. */
export function setupMotion(backdrop: Backdrop, letters: HTMLElement[]): void {
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('motion');

  const lenis = new Lenis({ anchors: true, lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
    if (backdrop.visible) backdrop.render?.(time);
  });
  gsap.ticker.lagSmoothing(0);

  const { state } = backdrop;
  intro(letters);
  hero(state);
  fillText();
  pipeline(state);
  panels();
  marquee(lenis);
  contact();
  // Text can reflow when the web font arrives, which moves every trigger point
  document.fonts.ready.then(() => ScrollTrigger.refresh());

  // The canvas is hidden behind solid panels from here on, so stop drawing it
  ScrollTrigger.create({
    trigger: '.flow',
    start: 'top top',
    end: 'max',
    onToggle: ({ isActive }) => { backdrop.visible = !isActive; },
  });
}

function intro(letters: HTMLElement[]): void {
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from(letters, { yPercent: 110, duration: 1.3, stagger: 0.05 }, 0.1)
    .fromTo('.portrait', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5 }, 0.3)
    .from('.portrait img', { scale: 1.5, duration: 1.9 }, 0.3)
    .from('.hero-copy > *', { y: 40, autoAlpha: 0, duration: 1.1, stagger: 0.1 }, 0.7);
}

function hero(state: { alpha: number }): void {
  const scroll = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.name', { yPercent: -35, ease: 'none', scrollTrigger: scroll });
  const dissolve = setupPortrait(document.querySelector('.portrait')!);
  ScrollTrigger.create({ trigger: '.hero', start: '15% top', end: '95% top', onUpdate: ({ progress }) => dissolve(progress) });
  gsap.to('.portrait', { yPercent: 18, ease: 'none', scrollTrigger: scroll });
  gsap.fromTo(state, { alpha: 0.85 }, { alpha: 0.3, ease: 'none', scrollTrigger: scroll });
}

function fillText(): void {
  all('[data-fill]').forEach((paragraph) => {
    const words = (paragraph.textContent ?? '').trim().split(/\s+/);
    paragraph.innerHTML = words.map((word) => `<span>${word}</span>`).join(' ');
    gsap.fromTo(paragraph.children, { opacity: 0.14 }, {
      opacity: 1,
      stagger: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: paragraph, start: 'top 82%', end: 'bottom 48%', scrub: true },
    });
  });
}

function pipeline(state: { shape: number; noise: number; alpha: number }): void {
  const enter = { trigger: '.pipeline', start: 'top bottom', end: 'top top', scrub: true };
  gsap.fromTo(state, { shape: 0, noise: 0.3 }, { shape: 1, noise: 0.2, ease: 'none', immediateRender: false, scrollTrigger: enter });
  gsap.fromTo(state, { alpha: 0.3 }, { alpha: 1, ease: 'none', immediateRender: false, scrollTrigger: { ...enter } });

  const stages = all('.stage');
  const timeline = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: { trigger: '.pipeline', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });
  timeline.fromTo('.rail i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: stages.length }, 0);

  stages.forEach((stage, i) => {
    const heading = stage.querySelector('h3')!;
    heading.innerHTML = `<span>${heading.textContent}</span>`;
    const title = heading.firstElementChild!;
    const skills = all('li', stage);
    if (i > 0) {
      const at = i - 0.22;
      timeline
        .fromTo(state, { shape: i, noise: 0.2 - (i - 1) * 0.04 }, { shape: i + 1, noise: Math.max(0, 0.2 - i * 0.04), duration: 0.5, ease: 'none', immediateRender: false }, i - 0.35)
        .fromTo(title, { yPercent: 110 }, { yPercent: 0, duration: 0.3 }, at)
        .fromTo(skills, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.25, stagger: 0.04 }, at + 0.05);
    }
    if (i < stages.length - 1) {
      timeline
        .to(title, { yPercent: -110, duration: 0.25 }, i + 0.6)
        .to(skills, { yPercent: -110, autoAlpha: 0, duration: 0.2, stagger: 0.03 }, i + 0.58);
    }
  });
}

function panels(): void {
  const list = all('.panel');
  list.forEach((panel, i) => {
    const parts = all<SVGElement>('[data-part]', panel);
    const lines = all<SVGElement>('[data-line]', panel);
    const scroll = { trigger: panel, start: 'top 75%', end: 'top top', scrub: 0.5 };

    if (panel.querySelector('[data-art="layers"]')) {
      gsap.from(parts, { y: (n: number) => (n - 2.5) * 62, ease: 'power2.out', scrollTrigger: scroll });
    } else {
      gsap.from(parts, { scale: 0, transformOrigin: '50% 50%', ease: 'power2.out', stagger: { amount: 0.6, from: 'random' }, scrollTrigger: scroll });
    }
    if (lines.length) {
      gsap.fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', stagger: 0.01, scrollTrigger: scroll });
    }
    gsap.from([panel.querySelector('h2'), panel.querySelector('p')], { y: 90, ease: 'power2.out', stagger: 0.1, scrollTrigger: scroll });

    // Each panel sinks back as the next one slides over it
    const next = list[i + 1];
    if (next) {
      gsap.to(panel, { scale: 0.92, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
    }
  });
}

function marquee(lenis: Lenis): void {
  const list = document.querySelector<HTMLElement>('.marquee')!;
  const originals = [...list.children];
  for (let copy = 0; copy < 2; copy++) {
    originals.forEach((item) => {
      const clone = item.cloneNode(true) as HTMLElement;
      clone.setAttribute('aria-hidden', 'true');
      list.append(clone);
    });
  }
  let offset = 0;
  let onScreen = false;
  ScrollTrigger.create({ trigger: '.mindset', onToggle: ({ isActive }) => { onScreen = isActive; } });
  gsap.ticker.add((_time, delta) => {
    if (!onScreen) return;
    offset = (offset + delta * 0.09 + Math.abs(lenis.velocity) * 0.5) % (list.scrollWidth / 3);
    list.style.transform = `translate3d(${-offset}px,0,0) skewX(${gsap.utils.clamp(-10, 10, -lenis.velocity * 0.18)}deg)`;
  });
}

function contact(): void {
  gsap.fromTo('.shout', { fontStretch: '62%', yPercent: 30 }, {
    fontStretch: '112%', yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.contact-section', start: 'top 90%', end: 'top 15%', scrub: 0.4 },
  });
}
