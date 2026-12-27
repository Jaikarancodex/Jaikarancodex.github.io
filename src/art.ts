/** Line art for the interest panels, drawn as SVG and animated on scroll. */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function bars(): string {
  return range(144).map((i) => {
    const col = i % 12;
    const row = Math.floor(i / 12);
    const size = 12 + 26 * Math.abs(Math.sin(col * 0.55 + row * 0.4) * Math.cos(row * 0.35 - col * 0.2));
    return `<rect data-part x="${col * 50 + 25 - size / 2}" y="${row * 50 + 25 - size / 2}" width="${size}" height="${size}"/>`;
  }).join('');
}

function layers(): string {
  return range(6).map((i) => {
    const y = 130 + i * 68;
    const fill = i === 2 ? 'var(--red)' : 'var(--panel)';
    return `<g data-part><path d="M300 ${y - 120} 560 ${y} 300 ${y + 120} 40 ${y}Z" style="fill:${fill}"/></g>`;
  }).reverse().join('');
}

function network(): string {
  const columns = [4, 7, 7, 3].map((n, c) => range(n).map((i) => ({ x: 50 + c * 166, y: 300 + (i - (n - 1) / 2) * 82 })));
  const lines = columns.slice(1).flatMap((column, c) =>
    column.flatMap((b) => columns[c].map((a) => `<path data-line pathLength="1" d="M${a.x} ${a.y}C${a.x + 83} ${a.y} ${b.x - 83} ${b.y} ${b.x} ${b.y}"/>`)));
  const nodes = columns.flat().map(({ x, y }, i) => `<circle data-part cx="${x}" cy="${y}" r="15" style="fill:${i % 7 === 3 ? 'var(--red)' : 'var(--ink)'}"/>`);
  return [...lines, ...nodes].join('');
}

const drawings: Record<string, () => string> = { bars, layers, network };

export function drawArt(): void {
  document.querySelectorAll<SVGElement>('[data-art]').forEach((svg) => {
    svg.innerHTML = drawings[svg.dataset.art ?? '']?.() ?? '';
  });
}
