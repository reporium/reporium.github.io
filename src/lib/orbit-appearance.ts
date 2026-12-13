const palettes = ['lavender', 'aqua', 'copper', 'indigo'] as const;
const center = 90;
let previousPalette: (typeof palettes)[number] | undefined;

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function polarPoint(angle: number, radius: number): [number, number] {
  return [Math.round(center + radius * Math.cos(angle)), Math.round(center + radius * Math.sin(angle))];
}

export function varyOrbitScene(root: ParentNode): void {
  const map = root.querySelector<HTMLElement>('[data-sky-map]');
  const atlas = map?.querySelector<SVGSVGElement>('[data-sky-atlas]');
  if (!map || !atlas) return;

  const choices = palettes.filter(palette => palette !== previousPalette);
  const palette = choices[Math.floor(between(0, choices.length))];
  previousPalette = palette;
  map.dataset.skyPalette = palette;
  map.style.setProperty('--sky-light-x', `${Math.round(between(10, 42))}%`);
  map.style.setProperty('--sky-light-y', `${Math.round(between(20, 80))}%`);

  const orbits = atlas.querySelector('[data-sky-orbits]');
  const phase = between(0, Math.PI * 2);
  const inclination = Math.round(phase * 180 / Math.PI);
  const height = Math.round(between(25, 55));
  orbits?.setAttribute('transform', `rotate(${inclination} ${center} ${center})`);
  orbits?.querySelectorAll('ellipse').forEach((ellipse, index) => {
    ellipse.setAttribute('ry', String(height - index * 14));
  });

  // Only the background stars move. Repository pins retain their rank slots.
  const trail = Array.from({ length: 5 }, (_, index) => polarPoint(phase + index * 0.28, between(44, 76)));
  const path = trail.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  atlas.querySelector('[data-sky-constellation]')?.setAttribute('d', path);
  atlas.querySelectorAll('[data-sky-star]').forEach((star, index) => {
    const connected = index < trail.length;
    const [x, y] = trail[index] ?? polarPoint(between(0, Math.PI * 2), Math.sqrt(Math.random()) * 79);
    star.setAttribute('cx', String(x));
    star.setAttribute('cy', String(y));
    star.setAttribute('r', connected ? '1.6' : between(0.6, 1.5).toFixed(1));
    star.setAttribute('opacity', connected ? '0.8' : between(0.35, 0.72).toFixed(2));
  });

  const [flareX, flareY] = polarPoint(phase + Math.PI + between(-0.4, 0.4), between(47, 69));
  atlas.querySelector('[data-sky-flare]')?.setAttribute('transform', `translate(${flareX} ${flareY})`);
}
