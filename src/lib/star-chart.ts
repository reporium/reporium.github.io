import type { Observation } from './catalog';

type Frame = { left: number; right: number; top: number; bottom: number };
type ChartPoint = Observation & { x: number; y: number };

export function plotStars(observations: readonly Observation[], frame: Frame) {
  const first = observations[0];
  const last = observations.at(-1);
  if (!first || !last) return null;

  const from = Date.parse(first.at);
  const to = Date.parse(last.at);
  if (from >= to) return null;

  const counts = observations.map(({ stars }) => stars);
  const low = Math.min(...counts);
  const high = Math.max(...counts);
  const flat = low === high;
  const middle = (frame.top + frame.bottom) / 2;
  const points: ChartPoint[] = observations.map((observation) => ({
    ...observation,
    x: frame.left + (Date.parse(observation.at) - from) / (to - from) * (frame.right - frame.left),
    y: flat ? middle : frame.bottom - (observation.stars - low) / (high - low) * (frame.bottom - frame.top),
  }));
  const line = points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return { points, line, low, high, flat, middle };
}
