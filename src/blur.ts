const SVG = 'http://www.w3.org/2000/svg';
let count = 0;

/** Directional motion blur for page elements. CSS blur() only smears evenly, so this uses an SVG filter. */
export function motionBlur(element: HTMLElement): (x: number, y: number) => void {
  // Large filters are slow on phones
  if (!matchMedia('(hover: hover)').matches) return () => {};
  const id = `motion-blur-${count++}`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0';
  svg.innerHTML = `<filter id="${id}" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0 0"/></filter>`;
  document.body.append(svg);
  const blur = svg.querySelector('feGaussianBlur')!;
  let on = false;
  return (x, y) => {
    const needed = x > 0.6 || y > 0.6;
    if (needed) blur.setAttribute('stdDeviation', `${x.toFixed(1)} ${y.toFixed(1)}`);
    if (needed !== on) element.style.filter = needed ? `url(#${id})` : '';
    on = needed;
  };
}
