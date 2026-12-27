import gsap from 'gsap';

const COLS = 20;
const ROWS = 25;

/**
 * Turns the portrait into tiles of data. It assembles from them on arrival,
 * breaks up under the pointer, and dissolves back into them on the way out.
 * Returns a setter for how far the photo has dissolved, from 0 to 1.
 */
export function setupPortrait(figure: HTMLElement): (amount: number) => void {
  const img = figure.querySelector('img')!;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 800;
  canvas.height = 1000;
  figure.append(canvas);
  const draw = canvas.getContext('2d')!;
  const size = canvas.width / COLS;

  const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({
    x: i % COLS,
    y: Math.floor(i / COLS),
    seed: Math.random(),
    raw: 1,
    color: '#1c211a',
  }));
  let dissolved = 0;
  let clock = 0;

  img.decode().then(() => {
    const sample = new OffscreenCanvas(COLS, ROWS).getContext('2d')!;
    sample.drawImage(img, 0, 0, COLS, ROWS);
    const { data } = sample.getImageData(0, 0, COLS, ROWS);
    cells.forEach((cell, i) => {
      cell.color = `rgb(${data[i * 4]} ${data[i * 4 + 1]} ${data[i * 4 + 2]})`;
    });
    gsap.ticker.add(update);
  }, () => canvas.remove());

  function update(_time: number, delta: number): void {
    clock += delta;
    draw.clearRect(0, 0, canvas.width, canvas.height);
    for (const cell of cells) {
      const waiting = clock < 500 + (ROWS - cell.y) * 26 + cell.seed * 700;
      const floor = gsap.utils.clamp(0, 1, (dissolved * 1.7 - cell.seed) * 2.5);
      const target = waiting ? 1 : floor;
      cell.raw += (target - cell.raw) * Math.min(1, delta * (target > cell.raw ? 0.012 : 0.0045));
      if (cell.raw < 0.02) continue;
      const side = size * Math.min(1, cell.raw * 1.15) + 0.5;
      draw.fillStyle = cell.color;
      draw.fillRect((cell.x + 0.5) * size - side / 2, (cell.y + 0.5) * size - side / 2, side, side);
    }
  }

  figure.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || clock < 2500) return;
    const box = figure.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * COLS;
    const py = ((event.clientY - box.top) / box.height) * ROWS;
    for (const cell of cells) {
      const distance = Math.hypot(cell.x + 0.5 - px, cell.y + 0.5 - py);
      if (distance < 2.6) cell.raw = Math.max(cell.raw, 1 - distance * 0.3);
    }
  });

  return (amount) => { dissolved = amount; };
}
