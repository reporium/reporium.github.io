import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogDestination, catalogHistoryKey, restoreCatalogView } from '../src/lib/catalog-navigation.ts';

const comparable = new Set(['1', '2', '3', '4']);

test('restores an expanded catalog view and its valid comparison selections', () => {
  const state = {
    [catalogHistoryKey]: { visibleLimit: 40, filtersExpanded: true, compared: ['4', '99', '2', '4', '1', '3'] },
  };
  assert.deepEqual(restoreCatalogView(state, 120, comparable), {
    visibleLimit: 40,
    filtersExpanded: true,
    compared: ['4', '2', '1'],
  });
  assert.equal(restoreCatalogView(state, 18, comparable).visibleLimit, 20);
});

test('defaults to the first page for entries with missing or invalid state', () => {
  const expected = { visibleLimit: 20, filtersExpanded: false, compared: [] };
  assert.deepEqual(restoreCatalogView(null, 120, comparable), expected);
  assert.deepEqual(restoreCatalogView({ [catalogHistoryKey]: { visibleLimit: Infinity, compared: [1] } }, 120, comparable), expected);
});

test('carries catalog filters between routes while preserving destination parameters and anchors', () => {
  const target = 'https://example.test/en/weekly/?mode=compact&topic=previous#compare-heading';
  const updated = catalogDestination(target, new URLSearchParams({ q: '이미지', forked: '1', source: 'ignore' }));
  assert.equal(updated.pathname, '/en/weekly/');
  assert.equal(updated.hash, '#compare-heading');
  assert.deepEqual(Object.fromEntries(updated.searchParams), { mode: 'compact', q: '이미지', forked: '1' });
});
