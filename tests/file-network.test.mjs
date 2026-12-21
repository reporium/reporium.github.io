import assert from 'node:assert/strict';
import test from 'node:test';
import { networkView } from '../src/lib/file-network.ts';

const network = {
  folders: [{ id: 'g0', label: 'src' }, { id: 'g1', label: 'tools' }, { id: 'g2', label: 'examples' }],
  files: [
    { id: 'f0', path: 'src/entry.ts', parent: 'g0' },
    { id: 'f1', path: 'src/parse.ts', parent: 'g0' },
    { id: 'f2', path: 'tools/check.ts', parent: 'g1' },
    { id: 'f3', path: 'examples/basic.ts', parent: 'g2' },
  ],
  references: [
    { source: 'f2', target: 'f0', kind: 'import' },
    { source: 'f0', target: 'f1', kind: 'import' },
    { source: 'f0', target: 'f1', kind: 'reexport' },
    { source: 'f1', target: 'f0', kind: 'import' },
    { source: 'f3', target: 'f2', kind: 'link' },
  ],
};

test('groups the selected file and its immediate neighbors without reversing references', () => {
  const view = networkView(network, 'f0', '', false);
  assert.deepEqual(view.files.map(file => file.id), ['f0', 'f1', 'f2']);
  assert.deepEqual(view.folders.map(folder => folder.id), ['g0', 'g1']);
  assert.deepEqual([...view.incoming].sort(), ['f1', 'f2']);
  assert.deepEqual([...view.outgoing], ['f1']);
  assert.deepEqual(view.edges, [
    { source: 'f2', target: 'f0', count: 1, direction: 'incoming' },
    { source: 'f0', target: 'f1', count: 2, direction: 'outgoing' },
    { source: 'f1', target: 'f0', count: 1, direction: 'incoming' },
  ]);
});

test('filters individual references and retains the selection when none match', () => {
  const view = networkView(network, 'f0', 'reexport', false);
  assert.deepEqual(view.edges, [{ source: 'f0', target: 'f1', count: 1, direction: 'outgoing' }]);
  const empty = networkView(network, 'f0', 'config', false);
  assert.deepEqual(empty.files.map(file => file.id), ['f0']);
  assert.deepEqual(empty.edges, []);
});

test('focuses a folder across its boundary and can show all folders and edges', () => {
  const folder = networkView(network, 'g0', '', false);
  assert.deepEqual([...folder.focus], ['f0', 'f1']);
  assert.equal(folder.edges.filter(edge => edge.direction === 'internal').length, 2);
  const overview = networkView(network, 'f0', '', true);
  assert.equal(overview.files.length, 4);
  assert.equal(overview.folders.length, 3);
  assert.equal(overview.edges.find(edge => edge.source === 'f3')?.direction, '');
});
