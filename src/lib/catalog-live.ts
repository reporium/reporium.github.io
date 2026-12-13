const rankingPeriods = ['daily', 'weekly', 'monthly'] as const;
const revisionPattern = /^[a-f0-9]{64}$/u;
const observationPath = '/observations.json';
const updateInterval = 15_000;
const requestTimeout = 8_000;
const markerLimit = 1_024;
const pageLimit = 2_000_000;

type RankingPeriod = typeof rankingPeriods[number];

interface RankingView {
  period: RankingPeriod;
  revision: string;
  url: URL;
}

interface RankingUpdate {
  revision: string;
  html: string;
}

export function isRankingPeriod(value: string | undefined): value is RankingPeriod {
  return rankingPeriods.some(period => period === value);
}

export function isRankingRevision(value: unknown): value is string {
  return typeof value === 'string' && revisionPattern.test(value);
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function revisionForPeriod(value: unknown, period: RankingPeriod): string | undefined {
  if (!record(value) || value.schemaVersion !== 1 || !record(value.observations)) return;
  const observations = value.observations;
  if (!rankingPeriods.every(key => Object.hasOwn(observations, key) && isRankingRevision(observations[key]))) return;
  const revision = observations[period];
  return isRankingRevision(revision) ? revision : undefined;
}

async function boundedText(response: Response, media: string, limit: number): Promise<string | undefined> {
  const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || contentType !== media || !response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let total = 0;
  let text = '';
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      total += chunk.value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export async function fetchRankingUpdate(
  view: RankingView,
  signal: AbortSignal,
  request: typeof fetch = fetch,
): Promise<RankingUpdate | undefined> {
  const options: RequestInit = { cache: 'no-cache', credentials: 'same-origin', mode: 'same-origin', redirect: 'error', signal };
  const marker = await request(new URL(observationPath, view.url), options);
  const metadata = await boundedText(marker, 'application/json', markerLimit);
  if (metadata === undefined) return;
  const revision = revisionForPeriod(JSON.parse(metadata) as unknown, view.period);
  if (revision === undefined || revision === view.revision) return;

  // Filters stay local to the current document. The cached public route is shared.
  const route = new URL(view.url);
  route.search = '';
  route.hash = '';
  const page = await request(route, options);
  const html = await boundedText(page, 'text/html', pageLimit);
  return html === undefined ? undefined : { revision, html };
}

export function watchRanking(readView: () => RankingView | undefined, apply: (update: RankingUpdate) => void): void {
  let active = true;
  let timer: number | undefined;
  let pending: AbortController | undefined;

  const pause = () => {
    window.clearTimeout(timer);
    pending?.abort();
    pending = undefined;
  };

  const check = async () => {
    if (!active || document.hidden || pending) return;
    window.clearTimeout(timer);
    const view = readView();
    if (!view) return;
    const request = new AbortController();
    pending = request;
    const timeout = window.setTimeout(() => request.abort(), requestTimeout);
    try {
      const result = await fetchRankingUpdate(view, request.signal);
      if (result && !document.hidden && !request.signal.aborted) apply(result);
    } catch {
      // A disconnected tab or a partly published build keeps the last ranking.
    } finally {
      window.clearTimeout(timeout);
      if (request === pending) {
        pending = undefined;
        if (active && !document.hidden) timer = window.setTimeout(() => void check(), updateInterval);
      }
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else void check();
  });
  window.addEventListener('pagehide', () => { active = false; pause(); });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      active = true;
      void check();
    }
  });

  void check();
}
