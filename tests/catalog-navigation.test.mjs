import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogDestination, catalogHistoryKey, restoreCatalogView } from '../src/lib/catalog-navigation.ts';

test('restores an expanded catalog view while ignoring old comparison state', () => {
  const state = {
    [catalogHistoryKey]: { visibleLimit: 40, filtersExpanded: true, compared: ['4', '99', '2', '4', '1', '3'] },
  };
  assert.deepEqual(restoreCatalogView(state, 120), {
    visibleLimit: 40,
    filtersExpanded: true,
  });
  assert.equal(restoreCatalogView(state, 18).visibleLimit, 20);
});

test('defaults to the first page for entries with missing or invalid state', () => {
  const expected = { visibleLimit: 20, filtersExpanded: false };
  assert.deepEqual(restoreCatalogView(null, 120), expected);
  assert.deepEqual(restoreCatalogView({ [catalogHistoryKey]: { visibleLimit: Infinity, compared: [1] } }, 120), expected);
});

test('carries catalog filters between routes while preserving destination parameters and anchors', () => {
  const target = 'https://example.test/en/weekly/?mode=compact&topic=previous#catalog-list';
  const updated = catalogDestination(target, new URLSearchParams({ q: '이미지', forked: '1', source: 'ignore' }));
  assert.equal(updated.pathname, '/en/weekly/');
  assert.equal(updated.hash, '#catalog-list');
  assert.deepEqual(Object.fromEntries(updated.searchParams), { mode: 'compact', q: '이미지', forked: '1' });
});
