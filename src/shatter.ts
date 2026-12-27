/** Headings that can break into shards and come back together. */
export class Shatter {
  readonly shards: HTMLElement[] = [];
  private moving = false;
  private hits = 0;

  /** `whole` is the intact text inside `target`; the shards are clipped copies of it. */
  constructor(readonly target: HTMLElement, whole: HTMLElement, cols: number, rows: number) {
    whole.classList.add('whole');
    target.classList.add('shatter');
    const layer = document.createElement('span');
    layer.className = 'shards';
    layer.setAttribute('aria-hidden', 'true');

    // A grid with its inner corners nudged, so the pieces look broken rather than cut
    const corner = (col: number, row: number) => {
      const nudge = (edge: boolean) => (edge ? 0 : (Math.random() - 0.5) * 0.7);
      const x = (col + nudge(col === 0 || col === cols)) / cols;
      const y = (row + nudge(row === 0 || row === rows)) / rows;
      return [x * 104 - 2, y * 140 - 20];
    };
    const corners = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: cols + 1 }, (_, col) => corner(col, row)));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const points = [corners[row][col], corners[row][col + 1], corners[row + 1][col + 1], corners[row + 1][col]];
        const shard = document.createElement('span');
        shard.textContent = whole.textContent;
        shard.style.clipPath = `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(',')})`;
        shard.style.transformOrigin = `${((col + 0.5) / cols) * 100}% ${((row + 0.5) / rows) * 100}%`;
        layer.append(shard);
        this.shards.push(shard);
      }
    }
    target.append(layer);
    registry.push(this);
  }

  /** Scroll animations call this while they hold the pieces apart. */
  setMoving(moving: boolean): void {
    this.moving = moving;
    this.refresh();
  }

  /** Blows the pieces away from a point on screen, then rewinds them. */
  smash(x: number, y: number): void {
    if (this.hits > 1) return;
    this.hits += 1;
    this.refresh();
    const box = this.target.getBoundingClientRect();
    const animations = this.shards.map((shard) => {
      const [originX, originY] = shard.style.transformOrigin.split(' ').map(parseFloat);
      const dx = box.left + (box.width * originX) / 100 - x;
      const dy = box.top + (box.height * originY) / 100 - y;
      const distance = Math.hypot(dx, dy) + 30;
      const force = (innerWidth * 0.1 + 60) * (0.5 + Math.random()) * Math.min(1.9, 320 / distance);
      const far = `${(dx / distance) * force}px ${(dy / distance) * force - Math.random() * innerHeight * 0.22}px`;
      // The individual properties leave `transform` free for the scroll animations
      return shard.animate([
        { translate: '0 0', rotate: '0deg', easing: 'cubic-bezier(.05,.8,.3,1)' },
        { translate: far, rotate: `${(Math.random() - 0.5) * 260}deg`, offset: 0.45, easing: 'cubic-bezier(.75,0,.15,1)' },
        { translate: '0 0', rotate: '0deg' },
      ], { duration: 1500 + Math.random() * 250 }).finished;
    });
    Promise.allSettled(animations).then(() => {
      this.hits -= 1;
      this.refresh();
    });
  }

  private refresh(): void {
    this.target.classList.toggle('broken', this.moving || this.hits > 0);
  }
}

const registry: Shatter[] = [];

/** Wraps a plain heading's text and prepares its shards. */
export function shatterHeading(heading: HTMLElement, cols: number, rows: number): Shatter {
  const whole = document.createElement('span');
  whole.textContent = heading.textContent;
  heading.replaceChildren(whole);
  return new Shatter(heading, whole, cols, rows);
}

/** Smashes every heading near a point. */
export function smashNear(x: number, y: number): void {
  const reach = Math.max(160, innerWidth * 0.17);
  for (const item of registry) {
    const box = item.target.getBoundingClientRect();
    const dx = Math.max(box.left - x, 0, x - box.right);
    const dy = Math.max(box.top - y, 0, y - box.bottom);
    const shown = item.target.checkVisibility({ visibilityProperty: true });
    if (shown && box.width && Math.hypot(dx, dy) < reach) item.smash(x, y);
  }
}
