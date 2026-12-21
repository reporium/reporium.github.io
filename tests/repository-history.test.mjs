import assert from 'node:assert/strict';
import test from 'node:test';
import { dailyHistory, historyDate, historyDays, historyLine, historySeries } from '../src/lib/repository-history.ts';

test('takes the last real reading for each of 30 Seoul calendar days', () => {
  const window = dailyHistory([
    { at: '2026-11-13T14:59:59Z', stars: 99, forks: 10 },
    { at: '2026-11-13T15:00:00Z', stars: 14 },
    { at: '2026-12-12T14:59:00Z', stars: 16, forks: 3 },
    { at: '2026-12-12T15:00:00Z', stars: 18, forks: 2 },
    { at: '2026-12-13T00:00:00Z', stars: 17 },
    { at: '2026-12-13T00:01:00Z', stars: 70, forks: 50 },
  ], '2026-12-13T00:00:00Z');
  assert.equal(window.end - window.start + 1, historyDays);
  assert.equal(historyDate(window.start).toISOString().slice(0, 10), '2026-11-14');
  const stars = historySeries(window, 'stars');
  const forks = historySeries(window, 'forks');
  assert.deepEqual(stars.points.map(({ day, value }) => [day, value]), [[0, 14], [28, 16], [29, 17]]);
  assert.equal(stars.change, 3);
  assert.deepEqual(forks.points.map(({ day, at, value }) => [day, at, value]), [
    [28, '2026-12-12T14:59:00Z', 3], [29, '2026-12-12T15:00:00Z', 2],
  ]);
  assert.equal(forks.change, -1);
});

test('leaves unobserved days disconnected and distinguishes flat values from insufficient history', () => {
  assert.equal(historyLine([
    { x: 0, y: 10, day: 0 }, { x: 2, y: 10, day: 2 }, { x: 3, y: 10, day: 3 },
  ]), 'M0.0,10.0 M2.0,10.0 L3.0,10.0');
  const window = dailyHistory([
    { at: '2026-12-12T00:00:00Z', stars: 15 },
    { at: '2026-12-13T00:00:00Z', stars: 15, forks: 2 },
  ], '2026-12-13T00:01:00Z');
  assert.equal(historySeries(window, 'stars').change, 0);
  assert.equal(historySeries(window, 'forks').change, null);
});

test('starts and ends at real observation dates for a newly tracked or stale repository', () => {
  const observations = [
    { at: '2026-12-02T15:00:00Z', stars: 9, forks: 1 },
    { at: '2026-12-05T00:00:00Z', stars: 15, forks: 3 },
  ];
  const range = dailyHistory(observations, '2026-12-21T00:00:00Z');
  assert.equal(historyDate(range.start).toISOString().slice(0, 10), '2026-12-03');
  assert.equal(historyDate(range.end).toISOString().slice(0, 10), '2026-12-05');
  assert.deepEqual(historySeries(range, 'stars').points.map(point => point.day), [0, 2]);
  const single = dailyHistory(observations, '2026-12-03T00:00:00Z');
  assert.equal(single.start, single.end);
  assert.equal(historySeries(single, 'stars').change, null);
});
