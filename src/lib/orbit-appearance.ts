const palettes = ['lavender', 'aqua', 'copper', 'indigo'] as const;
const size = 180;
const center = size / 2;
const focalLength = 320;
const turn = 2 * Math.PI;
let previousPalette: (typeof palettes)[number] | undefined;

interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
}

function camera(roll: number) {
  const cosine = Math.cos(roll);
  const sine = Math.sin(roll);
  return (x: number, y: number, depth: number): ProjectedPoint => {
    const scale = focalLength / (focalLength - depth);
    return {
      x: center + (x * cosine - y * sine) * scale,
      y: center + (x * sine + y * cosine) * scale,
      scale,
    };
  };
}

function orbit(radius: number, pitch: number, project: ReturnType<typeof camera>) {
  return (angle: number) => {
    const height = radius * Math.sin(angle);
    return project(radius * Math.cos(angle), height * Math.cos(pitch), height * Math.sin(pitch));
  };
}

function path(points: ProjectedPoint[]): string {
  return points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

function arc(point: ReturnType<typeof orbit>, start: number): string {
  const segments = 32;
  return path(Array.from({ length: segments + 1 }, (_, index) => point(start + Math.PI * index / segments)));
}

function scene(random: () => number) {
  const between = (min: number, max: number) => min + random() * (max - min);
  const roll = between(-1.1, 1.1);
  const project = camera(roll);
  const outer = orbit(72, between(0.54, 0.74), project);
  const inner = orbit(63, between(1.03, 1.23), camera(roll + between(-0.47, 0.47)));
  const phase = between(0, turn);
  const trail = Array.from({ length: 5 }, (_, index) => {
    const angle = phase + index * 0.26;
    const radius = between(57, 71);
    return project(radius * Math.cos(angle), radius * Math.sin(angle), between(-30, 30));
  });
  const stars = Array.from({ length: 28 }, (_, index) => {
    const angle = between(0, turn);
    const radius = Math.sqrt(random()) * 63;
    const point = trail[index] ?? project(radius * Math.cos(angle), radius * Math.sin(angle), between(-72, 72));
    return {
      ...point,
      radius: (index < trail.length ? 1.35 : between(0.55, 1.25)) * point.scale,
      opacity: index < trail.length ? 0.76 : point.scale * 0.42,
    };
  });
  return {
    // Positive depth draws over the globe. The opposite half is painted behind its surface.
    tracks: [outer, inner].map(point => ({ back: arc(point, Math.PI), front: arc(point, 0) })),
    pins: Array.from({ length: 4 }, (_, index) => outer(phase + index * turn / 4)),
    constellation: path(trail),
    stars,
    globeTilt: `rotate(${(roll * 180 / Math.PI).toFixed(1)} ${center} ${center})`,
    lightX: `${Math.round(between(12, 45))}%`,
    lightY: `${Math.round(between(18, 74))}%`,
  };
}

// A repeatable projection keeps the statically generated map visible before scripts load.
export const staticOrbit = (() => {
  let state = 32719;
  return scene(() => {
    state = state * 48271 % 2147483647;
    return state / 2147483647;
  });
})();

export function orbitPinStyle({ x, y, scale }: ProjectedPoint): string {
  return `--pin-x:${(x / size).toFixed(4)};--pin-y:${((y - center) / size).toFixed(4)};--pin-scale:${scale.toFixed(3)}`;
}

export function varyOrbitScene(root: ParentNode): void {
  const map = root.querySelector<HTMLElement>('[data-sky-map]');
  const atlas = map?.querySelector<SVGSVGElement>('[data-sky-atlas]');
  if (!map || !atlas) return;

  const choices = palettes.filter(palette => palette !== previousPalette);
  const palette = choices[Math.floor(Math.random() * choices.length)];
  previousPalette = palette;
  const frame = scene(Math.random);
  map.dataset.skyPalette = palette;
  map.style.setProperty('--sky-light-x', frame.lightX);
  map.style.setProperty('--sky-light-y', frame.lightY);

  for (const side of ['back', 'front'] as const) {
    atlas.querySelectorAll(`[data-sky-orbit-${side}]`).forEach((element, index) => {
      element.setAttribute('d', frame.tracks[index][side]);
    });
  }
  atlas.querySelector('[data-sky-globe-grid]')?.setAttribute('transform', frame.globeTilt);
  atlas.querySelector('[data-sky-constellation]')?.setAttribute('d', frame.constellation);
  atlas.querySelectorAll('[data-sky-star]').forEach((element, index) => {
    const star = frame.stars[index];
    element.setAttribute('cx', star.x.toFixed(1));
    element.setAttribute('cy', star.y.toFixed(1));
    element.setAttribute('r', star.radius.toFixed(2));
    element.setAttribute('opacity', star.opacity.toFixed(2));
  });
  map.querySelectorAll<HTMLElement>('[data-sky-pin]').forEach((pin, index) => {
    pin.style.cssText = orbitPinStyle(frame.pins[index]);
  });
}
