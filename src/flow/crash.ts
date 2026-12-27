import gsap from 'gsap';

/** A rectangle drawn on the canvas when the crash began. */
export interface Block { x: number; y: number; width: number; height: number; angle: number; color: string }

const GRAVITY = 620;
const LENGTH = 2;

/**
 * Blows the section apart, then rewinds it to the moment before.
 * Every position is a function of one clock, so running it backwards restores everything exactly.
 */
export function crash(options: {
  canvas: HTMLCanvasElement;
  blocks: Block[];
  elements: HTMLElement[];
  onRestore: () => void;
  onDone: () => void;
}): void {
  const { canvas, blocks, elements } = options;
  const box = canvas.getBoundingClientRect();
  const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const startScroll = scrollY;

  const launch = (x: number, y: number) => {
    const angle = Math.atan2(y - center.y, x - center.x) + (Math.random() - 0.5) * 0.9;
    const speed = (0.12 + Math.random() * 0.5) * Math.max(innerWidth, 640);
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 170, spin: (Math.random() - 0.5) * 9 };
  };
  // Every block breaks into four
  const chips = blocks.flatMap(({ x, y, width, height, ...rest }) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => (
    { ...rest, x: x + (i * width) / 4, y: y + (j * height) / 4, width: width / 2 + 0.5, height: height / 2 + 0.5 })));
  const flying = chips.map((block) => ({ ...block, x: block.x + box.left, y: block.y + box.top, ...launch(block.x + box.left, block.y + box.top) }));
  const moving = elements.map((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { element, ...launch(left + width / 2, top + height / 2) };
  });

  const overlay = document.createElement('canvas');
  overlay.className = 'debris';
  overlay.setAttribute('aria-hidden', 'true');
  const ratio = Math.min(devicePixelRatio, 1.5);
  overlay.width = innerWidth * ratio;
  overlay.height = innerHeight * ratio;
  document.body.append(overlay);
  const draw = overlay.getContext('2d')!;
  canvas.style.visibility = 'hidden';
  const note = document.createElement('p');
  note.className = 'crash-note';
  note.setAttribute('aria-hidden', 'true');
  note.textContent = 'Cluster down';
  document.body.append(note);

  const clock = { time: 0 };
  let previous = 0;
  const paint = () => {
    const { time } = clock;
    const step = time - previous;
    previous = time;
    draw.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw.clearRect(0, 0, innerWidth, innerHeight);
    const shift = startScroll - scrollY;
    // Motion blur: each block is drawn along the path it covered since the last frame
    const samples = 5;
    for (let i = samples - 1; i >= 0; i--) {
      const at = Math.max(0, time - (step * 1.6 * i) / samples);
      draw.globalAlpha = i === 0 ? 1 : 0.32 * (1 - i / samples);
      for (const block of flying) {
        const cos = Math.cos(block.angle + block.spin * at);
        const sin = Math.sin(block.angle + block.spin * at);
        const x = block.x + block.vx * at;
        const y = block.y + block.vy * at + (GRAVITY * at * at) / 2 + shift;
        draw.setTransform(ratio * cos, ratio * sin, -ratio * sin, ratio * cos, ratio * x, ratio * y);
        draw.fillStyle = block.color;
        draw.fillRect(-block.width / 2, -block.height / 2, block.width, block.height);
      }
    }
    draw.globalAlpha = 1;
    for (const { element, vx, vy, spin } of moving) {
      element.style.transform = `translate(${vx * time}px, ${vy * time + (GRAVITY * time * time) / 2}px) rotate(${spin * time * 0.35}rad)`;
    }
  };

  gsap.timeline({
    onUpdate: paint,
    onComplete: () => {
      overlay.remove();
      note.remove();
      canvas.style.visibility = '';
      for (const { element } of moving) element.style.transform = '';
      options.onDone();
    },
  })
    .to(clock, { time: LENGTH, duration: 1.7, ease: 'none' })
    .fromTo(note, { autoAlpha: 0, scale: 1.6 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'power3.out' }, 0.5)
    .call(() => { note.textContent = 'Restoring last checkpoint'; options.onRestore(); }, undefined, 2)
    .to(clock, { time: 0, duration: 1.7, ease: 'power2.inOut' }, 2.6)
    .to(note, { autoAlpha: 0, duration: 0.3 }, 3.5);
}
