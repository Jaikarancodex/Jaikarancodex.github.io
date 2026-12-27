const WIDTH = 1400;
const HEIGHT = 300;

/** Picks random points inside a word. x runs from -1 to 1, and y uses the same unit. */
export function sampleWord(word: string, count: number): [number, number][] {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const draw = canvas.getContext('2d', { willReadFrequently: true })!;
  const font = (size: number) => `800 ${size}px "Archivo Variable", sans-serif`;
  draw.font = font(100);
  draw.font = font((100 * WIDTH * 0.98) / draw.measureText(word).width);
  draw.textAlign = 'center';
  const { actualBoundingBoxAscent: ascent } = draw.measureText(word);
  draw.fillText(word, WIDTH / 2, (HEIGHT + ascent) / 2);

  const { data } = draw.getImageData(0, 0, WIDTH, HEIGHT);
  const inside: number[] = [];
  for (let i = 0; i < WIDTH * HEIGHT; i++) if (data[i * 4 + 3] > 128) inside.push(i);
  return Array.from({ length: count }, () => {
    const i = inside[Math.floor(Math.random() * inside.length)];
    return [(i % WIDTH) / (WIDTH / 2) - 1, (HEIGHT / 2 - Math.floor(i / WIDTH)) / (WIDTH / 2)];
  });
}
