import { shatterHeading } from '../shatter';
import { crash, type Block } from './crash';
import { GATES, KINDS, Simulation, type Row } from './simulation';

const INK = '#10130f';
const BONE = '#ece8df';
const RED = '#ff4a36';
const KIND_COLORS = ['#b4c79a', '#93bfc4', BONE];

/** Draws the pipeline and connects its controls. `animate` is false for reduced motion. */
export function setupFlow(section: HTMLElement, animate: boolean): void {
  const canvas = section.querySelector('canvas')!;
  const draw = canvas.getContext('2d')!;
  const status = section.querySelector<HTMLElement>('[data-status]')!;
  const counters = ['received', 'passed', 'aside', 'workers'].map((key) => ({
    key: key as 'received' | 'passed' | 'aside' | 'workers',
    element: section.querySelector<HTMLElement>(`[data-count="${key}"]`)!,
  }));
  const simulation = new Simulation();
  let width = 0;
  let height = 0;
  let vertical = false;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    vertical = matchMedia('(max-width: 800px)').matches;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    draw.setTransform(ratio, 0, 0, ratio, 0, 0);
    render();
  };

  /** On phones the stream runs downward, to the right of the stage names */
  const place = (along: number, across: number): [number, number] =>
    vertical ? [width * (0.7 + across * 0.24), along * height] : [along * width, height * (0.48 + across * 0.37)];

  const line = (from: [number, number], to: [number, number]) => {
    draw.beginPath();
    draw.moveTo(...from);
    draw.lineTo(...to);
    draw.stroke();
  };

  function drawRow(row: Row, unit: number): void {
    const [x, y] = place(row.along, row.across);
    const side = unit * (1 + row.mess * (row.seed - 0.35) * 1.3);
    const sorted = row.along > GATES[1];
    draw.save();
    draw.translate(x, y);
    draw.rotate(row.mess * (row.seed * 6 + row.along * 9));
    draw.globalAlpha = row.asideFor ? Math.min(1, 5 - row.asideFor) : 1;
    draw.fillStyle = row.bad ? RED : sorted ? KIND_COLORS[row.kind] : BONE;
    const skew = 1 + row.mess * (row.seed > 0.5 ? 0.6 : -0.4);
    draw.fillRect((-side * skew) / 2, -side / 2, side * skew, side);
    draw.restore();
  }

  function drawLabel(row: Row): void {
    const [x, y] = place(row.along, row.across);
    const text = row.along < GATES[0] || row.bad ? row.text! : row.cleaned!;
    draw.font = '600 16px "Archivo Variable", sans-serif';
    const box = draw.measureText(text).width + 20;
    const left = Math.max(2, Math.min(width - box - 2, x - box / 2));
    draw.fillStyle = row.bad ? RED : BONE;
    draw.fillRect(left, y - 15, box, 30);
    draw.fillStyle = INK;
    draw.textBaseline = 'middle';
    draw.fillText(text, left + 10, y + 1);
  }

  function render(): void {
    draw.clearRect(0, 0, width, height);
    const unit = vertical ? 8 : Math.max(9, width / 125);

    draw.lineWidth = 1;
    draw.strokeStyle = 'rgb(236 232 223 / .22)';
    for (let i = 0; i < simulation.workers; i++) {
      const across = ((i + 0.5) / simulation.workers) * 1.7 - 0.85;
      line(place(GATES[0], across), place(GATES[1], across));
    }
    draw.lineWidth = 3;
    draw.strokeStyle = BONE;
    for (const gate of GATES) line(place(gate, -1), place(gate, 1));

    const thick = vertical ? width * 0.1 : height * 0.17;
    const room = 1 - GATES[2] - (vertical ? 0.05 : 0.045);
    draw.font = '700 15px "Archivo Variable", sans-serif';
    draw.textBaseline = 'middle';
    KINDS.forEach((_, kind) => {
      const [x, y] = place(GATES[2], (kind - 1) * 0.6);
      const length = Math.max(simulation.counts[kind] ? 0.03 : 0.004, simulation.bars[kind]) * room * (vertical ? height : width);
      draw.fillStyle = KIND_COLORS[kind];
      if (vertical) draw.fillRect(x - thick / 2, y + 2, thick, length);
      else draw.fillRect(x + 2, y - thick / 2, length, thick);
      draw.fillStyle = BONE;
      draw.textAlign = vertical ? 'center' : 'left';
      const count = String(simulation.counts[kind]);
      if (vertical) {
        draw.fillText(count, x, y + length + 14);
        draw.font = '600 12px "Archivo Variable", sans-serif';
        draw.fillText(KINDS[kind], x, y - 12);
        draw.font = '700 15px "Archivo Variable", sans-serif';
      } else {
        draw.fillText(count, x + length + 10, y);
        draw.fillText(KINDS[kind], x + 8, y - thick / 2 - 13);
      }
    });
    draw.textAlign = 'left';

    for (const row of simulation.rows) if (row.text === undefined) drawRow(row, unit);
    for (const row of simulation.rows) if (row.text !== undefined) drawLabel(row);
    for (const { key, element } of counters) element.textContent = String(simulation[key]);
  }

  /** Everything on the canvas as loose blocks, ready to be thrown */
  function debris(): Block[] {
    const unit = vertical ? 8 : Math.max(9, width / 125);
    const blocks: Block[] = simulation.rows.map((row) => {
      const [x, y] = place(row.along, row.across);
      const color = row.bad ? RED : row.along > GATES[1] ? KIND_COLORS[row.kind] : BONE;
      return { x, y, width: unit * 1.2, height: unit, angle: row.mess * row.seed * 6, color };
    });
    for (const gate of GATES) {
      for (let i = 0; i < 14; i++) {
        const [x, y] = place(gate, ((i + 0.5) / 14) * 2 - 1);
        const length = ((vertical ? width * 0.48 : height * 0.74) / 14) * 1.02;
        blocks.push({ x, y, width: vertical ? length : 4, height: vertical ? 4 : length, angle: 0, color: BONE });
      }
    }
    const thick = vertical ? width * 0.1 : height * 0.17;
    KINDS.forEach((_, kind) => {
      const [x, y] = place(GATES[2], (kind - 1) * 0.6);
      const length = simulation.bars[kind] * (1 - GATES[2] - 0.045) * (vertical ? height : width);
      const across = 3;
      const along = Math.ceil(length / (thick / across));
      const side = thick / across;
      for (let a = 0; a < along; a++) {
        for (let b = 0; b < across; b++) {
          const u = (a + 0.5) * side;
          const v = (b + 0.5) * side - thick / 2;
          blocks.push({ x: vertical ? x + v : x + u, y: vertical ? y + u : y + v, width: side, height: side, angle: 0, color: KIND_COLORS[kind] });
        }
      }
    });
    return blocks;
  }

  // Start with the stream already flowing
  for (let i = 0; i < 600; i++) simulation.step(1 / 30);
  resize();
  new ResizeObserver(resize).observe(canvas);
  document.fonts.ready.then(render);
  if (!animate) return;

  section.querySelectorAll<HTMLElement>('[hidden]').forEach((element) => { element.hidden = false; });
  const form = section.querySelector('form')!;
  const input = form.querySelector('input')!;
  // On phones the controls sit below the stream, so bring it back into view
  const watch = () => {
    if (vertical) canvas.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!input.value.trim()) return input.focus();
    simulation.send(input.value);
    if (vertical) input.blur();
    watch();
    status.textContent = 'Your record is on its way.';
  });
  section.querySelector('[data-burst]')!.addEventListener('click', () => {
    simulation.sendBurst();
    watch();
    status.textContent = 'A burst is coming in, so more workers join to share the load.';
  });
  section.querySelector('[data-break]')!.addEventListener('click', () => {
    simulation.breakSource();
    watch();
    status.textContent = 'The source is sending broken records. They are set aside, so the chart stays correct.';
  });
  const heading = shatterHeading(section.querySelector('h2')!, 9, 4);
  const controls = section.querySelector<HTMLElement>('.flow-controls')!;
  let down = false;
  section.querySelector('[data-crash]')!.addEventListener('click', () => {
    if (down) return;
    down = true;
    controls.inert = true;
    heading.setMoving(true);
    watch();
    status.textContent = 'The cluster is down. Everything in memory is gone.';
    crash({
      canvas,
      blocks: debris(),
      elements: [
        ...heading.shards,
        ...section.querySelectorAll<HTMLElement>('.flow-intro, .flow-steps li, .flow-counts > span, .flow-actions > *'),
      ],
      onRestore: () => { status.textContent = 'Restoring from the last checkpoint.'; },
      onDone: () => {
        down = false;
        controls.inert = false;
        heading.setMoving(false);
        status.textContent = `Recovered. ${simulation.rows.length} records were in flight and none were lost.`;
      },
    });
  });
  simulation.onVisitorRow = (row) => {
    status.textContent = row.bad
      ? `“${row.text}” had nothing usable in it, so it was set aside.`
      : `“${row.text}” came out as “${row.cleaned}” and was counted under You.`;
  };

  let last = 0;
  let frame = 0;
  const tick = (now: number) => {
    // The simulation stands still while the cluster is down
    if (!down) {
      simulation.step(Math.min(0.05, (now - last) / 1000));
      render();
    }
    last = now;
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }).observe(canvas);
}
