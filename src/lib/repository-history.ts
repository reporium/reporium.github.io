import type { RepositoryObservation } from './catalog';

export const historyDays = 30;
const dayMs = 24 * 60 * 60 * 1000;
const seoulOffsetMs = 9 * 60 * 60 * 1000;
const seoulDay = (at: string) => Math.floor((Date.parse(at) + seoulOffsetMs) / dayMs);

type Sample = { at: string; value: number };
type DailyObservation = { day: number; stars: Sample; forks?: Sample };

export function historyDate(day: number): Date {
  return new Date(day * dayMs);
}

export function dailyHistory(observations: readonly RepositoryObservation[], asOf: string) {
  const cutoff = Date.parse(asOf);
  const latest = observations.findLast(({ at }) => Date.parse(at) <= cutoff);
  const end = seoulDay(latest?.at ?? asOf);
  const earliest = end - (historyDays - 1);
  const byDay = new Map<number, DailyObservation>();
  for (const { at, stars, forks } of observations) {
    const day = seoulDay(at);
    if (day < earliest || Date.parse(at) > cutoff) continue;
    const last = byDay.get(day);
    byDay.set(day, {
      day,
      stars: { at, value: stars },
      forks: forks === undefined ? last?.forks : { at, value: forks },
    });
  }
  const rows = [...byDay.values()];
  return { start: rows[0]?.day ?? end, end, rows };
}

export function historySeries(history: ReturnType<typeof dailyHistory>, key: 'stars' | 'forks') {
  const points = history.rows.flatMap((row) => {
    const sample = row[key];
    return sample ? [{ ...sample, day: row.day - history.start }] : [];
  });
  const values = points.map(({ value }) => value);
  const first = points[0];
  const last = points.at(-1);
  return {
    points,
    low: values.length ? Math.min(...values) : 0,
    high: values.length ? Math.max(...values) : 0,
    change: first && last && points.length > 1 ? last.value - first.value : null,
  };
}

export function historyLine(points: readonly { x: number; y: number; day: number }[]) {
  return points.map(({ x, y, day }, index) => {
    const previous = points[index - 1];
    return `${previous && day - previous.day === 1 ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}
