import { createHash } from 'node:crypto';
import { trendingPeriods, type TrendingPeriod } from './catalog';
import { catalog } from './publication';

export const observationVersions = Object.fromEntries(
  trendingPeriods.map((period) => [
    period,
    createHash('sha256').update(JSON.stringify(catalog.trending?.[period] ?? null)).digest('hex'),
  ]),
) as Record<TrendingPeriod, string>;
