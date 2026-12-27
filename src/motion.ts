import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motionBlur } from './blur';
import { Shatter, shatterHeading, smashNear } from './shatter';
import type { Backdrop } from './scene/backdrop';

const all = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll<T>(selector)];
const { random } = gsap.utils;
/** Fewer pieces on phones */
const pieces = (many: number, few: number) => (innerWidth < 800 ? few : many);

/** Share of red, broken data in each scene from SKILLS to APPLIED */
const NOISE = [0.85, 0.6, 0.35, 0.15, 0.08, 0.03, 0, 0];

/** Every scroll-driven animation. Skipped entirely for visitors who prefer reduced motion. */
export function setupMotion(backdrop: Backdrop, letters: HTMLElement[]): void {
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('motion');

  const lenis = new Lenis({ anchors: true, lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
    backdrop.state.scroll = lenis.velocity;
    if (backdrop.visible) backdrop.render?.(time);
  });
  gsap.ticker.lagSmoothing(0);

  const { state } = backdrop;
  intro(letters);
  hero(state, letters);
  fillText();
  pipeline(backdrop);
  panels();
  marquee(lenis);
  contact();
  destruction(backdrop);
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
    .from(letters, { yPercent: 125, duration: 1.3, stagger: 0.05 }, 0.1)
    .from('.hero-copy > *', { y: 40, autoAlpha: 0, duration: 1.1, stagger: 0.1 }, 0.7);
}

function hero(state: { alpha: number; swirl: number }, letters: HTMLElement[]): void {
  const scroll = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  // The name breaks up and falls away as the visitor leaves
  const name = letters.map((letter) => new Shatter(letter.parentElement!, letter, 3, pieces(4, 3)));
  gsap.to(name.flatMap(({ shards }) => shards), {
    x: () => random(-0.16, 0.16) * innerWidth,
    y: () => random(-0.25, 0.5) * innerHeight,
    rotation: () => random(-200, 200),
    scale: () => random(0.2, 0.9),
    opacity: 0,
    ease: 'power1.in',
    stagger: { amount: 0.35, from: 'random' },
    scrollTrigger: {
      ...scroll,
      start: '6% top',
      end: '88% top',
      onUpdate: ({ progress }) => name.forEach((letter) => letter.setMoving(progress > 0)),
    },
  });
  gsap.fromTo(state, { swirl: 1 }, { swirl: 0, ease: 'none', scrollTrigger: { ...scroll } });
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

function pipeline(backdrop: Backdrop): void {
  const { state } = backdrop;
  const enter = { trigger: '.pipeline', start: 'top bottom', end: 'top top', scrub: true };
  // The stages lag slightly behind the scroll, so they keep their own values. Otherwise a jump
  // to the top would let them overwrite the opening arrangement after it was restored.
  const staged = { shape: 1, noise: NOISE[0] };
  let entered = 0;
  const arrange = () => {
    state.shape = entered < 1 ? entered : staged.shape;
    state.noise = entered < 1 ? 0.3 + entered * (NOISE[0] - 0.3) : staged.noise;
  };
  ScrollTrigger.create({
    ...enter,
    onUpdate: ({ progress }) => { entered = progress; arrange(); },
    onRefresh: ({ progress }) => { entered = progress; arrange(); },
  });
  gsap.fromTo(state, { alpha: 0.3 }, { alpha: 1, ease: 'none', immediateRender: false, scrollTrigger: { ...enter } });

  const stages = all('.stage');
  const titles = stages.map((stage) => shatterHeading(stage.querySelector('h3')!, pieces(8, 5), 3));
  // Titles are whole between arriving and leaving, in pieces around that, and hidden otherwise
  const showTitles = () => titles.forEach((title, i) => {
    const at = timeline.time() - i;
    title.setMoving((i > 0 && at < 0.16) || (i < stages.length - 1 && at > 0.6));
    title.target.style.visibility = (i > 0 && at < -0.24) || (i < stages.length - 1 && at > 0.98) ? 'hidden' : 'visible';
  });
  // Shockwaves mark the moment the data is split up, and the moment every skill is in place
  let scene = 0;
  const impact = () => {
    const now = Math.round(timeline.time());
    if (now === scene) return;
    const wide = innerWidth > innerHeight;
    if (now === 2 && scene === 1) backdrop.blast?.(innerWidth * (wide ? 0.71 : 0.5), innerHeight * (wide ? 0.5 : 0.32));
    if (now === stages.length - 1 && entered === 1) backdrop.blast?.(innerWidth / 2, innerHeight * 0.42);
    scene = now;
  };
  const timeline: gsap.core.Timeline = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    onUpdate: () => { showTitles(); arrange(); impact(); },
    scrollTrigger: { trigger: '.pipeline', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });
  timeline.fromTo('.rail i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: stages.length }, 0);

  stages.forEach((stage, i) => {
    const { shards } = titles[i];
    const skills = all('li, p', stage);
    if (i > 0) {
      const at = i - 0.22;
      timeline
        .fromTo(staged, { shape: i, noise: NOISE[i - 1] }, { shape: i + 1, noise: NOISE[i], duration: 0.5, ease: 'none', immediateRender: false }, i - 0.35)
        .fromTo(shards, {
          x: (n: number) => (n % 2 ? 1 : -1) * random(0.1, 0.45) * innerWidth,
          y: () => random(-0.35, 0.1) * innerHeight,
          rotation: () => random(-120, 120),
          opacity: 0,
        }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.26, stagger: { amount: 0.1, from: 'random' }, ease: 'power3.out' }, at)
        .fromTo(skills, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.25, stagger: 0.04 }, at + 0.05);
    }
    if (i < stages.length - 1) {
      timeline
        .to(shards, {
          x: () => random(-0.2, 0.3) * innerWidth,
          y: () => random(0.15, 0.6) * innerHeight,
          rotation: () => random(-160, 160),
          opacity: 0,
          duration: 0.28,
          stagger: { amount: 0.1, from: 'random' },
          ease: 'power2.in',
        }, i + 0.6)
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

    // The drawing collapses as the panel is left behind
    gsap.to(parts, {
      x: () => random(-160, 160),
      y: () => `+=${random(250, 900)}`,
      rotation: () => random(-140, 140),
      ease: 'power2.in',
      stagger: { amount: 0.4, from: 'random' },
      scrollTrigger: { trigger: list[i + 1] ?? '.mindset', start: 'top 72%', end: 'top 5%', scrub: 0.4 },
    });
    if (lines.length) gsap.to(lines, { opacity: 0, scrollTrigger: { trigger: '.mindset', start: 'top 80%', end: 'top 50%', scrub: true } });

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
  const blur = motionBlur(document.querySelector('.mindset')!);
  let offset = 0;
  let onScreen = false;
  ScrollTrigger.create({ trigger: '.mindset', onToggle: ({ isActive }) => { onScreen = isActive; } });
  gsap.ticker.add((_time, delta) => {
    if (!onScreen) return;
    offset = (offset + delta * 0.09 + Math.abs(lenis.velocity) * 0.5) % (list.scrollWidth / 3);
    list.style.transform = `translate3d(${-offset}px,0,0) skewX(${gsap.utils.clamp(-10, 10, -lenis.velocity * 0.18)}deg)`;
    blur(Math.min(26, Math.abs(lenis.velocity) * 0.4), 0);
  });
}

function contact(): void {
  const title = shatterHeading(document.querySelector<HTMLElement>('.shout')!, pieces(10, 6), 3);
  gsap.from(title.shards, {
    x: () => random(-0.6, 0.6) * innerWidth,
    y: () => random(-0.9, -0.2) * innerHeight,
    rotation: () => random(-220, 220),
    scale: () => random(0.5, 2.2),
    ease: 'power3.out',
    stagger: { amount: 0.3, from: 'random' },
    scrollTrigger: {
      trigger: '.contact-section',
      start: 'top 85%',
      end: 'top 8%',
      scrub: 0.4,
      onRefresh: ({ progress }) => title.setMoving(progress < 1),
    },
    onUpdate() { title.setMoving(this.progress() < 1); },
  });
}

/** Pressing anywhere that is not a control breaks whatever is nearby. It always recovers. */
function destruction(backdrop: Backdrop): void {
  all('.panel h2').forEach((heading) => shatterHeading(heading, pieces(9, 6), 4));
  document.querySelector<HTMLElement>('.hint')!.hidden = false;

  const blurs = new Map<HTMLElement, (x: number, y: number) => void>();
  addEventListener('click', (event) => {
    if ((event.target as Element).closest('a, button, input, textarea, label') || getSelection()?.toString()) return;
    backdrop.blast?.(event.clientX, event.clientY);
    smashNear(event.clientX, event.clientY);

    // A short smear on impact
    const heading = (event.target as Element).closest<HTMLElement>('h1, h2, h3');
    if (!heading) return;
    const blur = blurs.get(heading) ?? motionBlur(heading);
    blurs.set(heading, blur);
    const amount = { value: 16 };
    gsap.to(amount, { value: 0, duration: 0.45, ease: 'power2.out', onUpdate: () => blur(amount.value, amount.value * 0.35) });
  });
}
