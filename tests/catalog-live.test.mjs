import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchRankingUpdate, watchRanking } from '../src/lib/catalog-live.ts';

const previous = 'a'.repeat(64);
const latest = 'b'.repeat(64);
const other = 'c'.repeat(64);
const ranking = { period: 'weekly', revision: previous, url: new URL('https://example.test/en/weekly/?q=token#compare-heading') };
const html = '<section data-catalog data-view="weekly">Updated ranking</section>';
const marker = (weekly) => Response.json({ schemaVersion: 1, observations: {
  daily: other, weekly, monthly: other,
} });
const page = () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

test('a changed weekly revision fetches only its own route without the viewer search', async () => {
  const requested = [];
  const signal = new AbortController().signal;
  const update = await fetchRankingUpdate(ranking, signal, async (url, options) => {
    requested.push(url.href);
    assert.equal(options.signal, signal);
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-cache');
    return requested.length === 1 ? marker(latest) : page();
  });
  assert.deepEqual(requested, ['https://example.test/observations.json', 'https://example.test/en/weekly/']);
  assert.deepEqual(update, { revision: latest, html });
});

test('missing, oversized and unchanged weekly revisions never download the ranking page', async () => {
  for (const response of [
    marker(previous),
    marker('invalid'),
    new Response('x'.repeat(2_000), { headers: { 'Content-Type': 'application/json' } }),
    new Response('{}', { status: 404 }),
  ]) {
    let requested = 0;
    const update = await fetchRankingUpdate(ranking, new AbortController().signal, async () => {
      requested++;
      return response;
    });
    assert.equal(update, undefined);
    assert.equal(requested, 1);
  }
});

test('an unusual pathname cannot redirect a ranking check to another origin', async () => {
  const requested = [];
  const view = { ...ranking, url: new URL('https://example.test//elsewhere.test/weekly/?q=token') };
  await fetchRankingUpdate(view, new AbortController().signal, async (url, options) => {
    requested.push(url.href);
    assert.equal(options.mode, 'same-origin');
    return requested.length === 1 ? marker(latest) : page();
  });
  assert.deepEqual(requested, ['https://example.test/observations.json', 'https://example.test//elsewhere.test/weekly/']);
});

test('a changed revision without an available HTML route leaves the current ranking intact', async () => {
  for (const response of [new Response('{}'), new Response(null, { status: 503 })]) {
    let requested = 0;
    const update = await fetchRankingUpdate(ranking, new AbortController().signal, async () => {
      return ++requested === 1 ? marker(latest) : response;
    });
    assert.equal(update, undefined);
    assert.equal(requested, 2);
  }
});

test('polls visible pages, cancels work on hide, and checks when the viewer returns', async (t) => {
  let hidden = false;
  let nextId = 0;
  const visible = new EventTarget();
  const timers = new Map();
  Object.defineProperty(visible, 'hidden', { get: () => hidden });
  const window = new EventTarget();
  Object.assign(window, {
    setTimeout: (callback, delay) => {
      timers.set(++nextId, { callback, delay });
      return nextId;
    },
    clearTimeout: id => timers.delete(id),
  });
  t.mock.method(globalThis, 'fetch', async () => marker(previous));
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  globalThis.window = window;
  globalThis.document = visible;
  try {
    watchRanking(() => ranking, () => assert.fail('An unchanged revision should not be applied.'));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(globalThis.fetch.mock.callCount(), 1);
    assert.deepEqual([...timers.values()].map(({ delay }) => delay), [15_000]);

    hidden = true;
    visible.dispatchEvent(new Event('visibilitychange'));
    assert.equal(timers.size, 0);
    assert.equal(globalThis.fetch.mock.callCount(), 1);

    hidden = false;
    visible.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(globalThis.fetch.mock.callCount(), 2);
    assert.deepEqual([...timers.values()].map(({ delay }) => delay), [15_000]);
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(timers.size, 0);
  } finally {
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
  }
});
