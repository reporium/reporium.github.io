import assert from 'node:assert/strict';
import test from 'node:test';
import { folderRelationships } from '../src/lib/file-graph-layout.ts';

const link = (source, target, kind = 'import') => ({ source, target, kind, line: 3 });

test('folder view rolls up actual references and preserves direction and internal counts', () => {
  const edges = [
    link('packages/app/src/main.ts', 'packages/model/index.ts'),
    link('packages/app/src/session.ts', 'packages/model/types.ts'),
    link('packages/model/index.ts', 'packages/app/src/session.ts', 'reexport'),
    link('packages/app/src/main.ts', 'packages/app/src/session.ts'),
    link('README.md', 'packages/app/src/main.ts', 'link'),
  ];
  const { folders, links } = folderRelationships(edges);
  assert.deepEqual(folders.map(folder => [folder.path, folder.files.length, folder.internal.length]), [
    ['', 1, 0], ['packages/app', 2, 1], ['packages/model', 2, 0],
  ]);
  assert.deepEqual(links.map(({ source, target, references }) => [source, target, references.length]), [
    ['packages/app', 'packages/model', 2], ['packages/model', 'packages/app', 1], ['', 'packages/app', 1],
  ]);
  assert.deepEqual(links[0].references, edges.slice(0, 2));
  assert.deepEqual(links[1].references, [edges[2]]);
  assert.deepEqual(folders[1].internal, [edges[3]]);
});

test('nested layouts find folders below a shared source prefix', () => {
  const repository = folderRelationships([
    link('src/core/index.ts', 'src/core/logic/run.ts'),
    link('src/core/logic/run.ts', 'src/core/data/index.ts'),
  ]);
  assert.deepEqual(repository.folders.map(folder => folder.path), ['src/core/data', 'src/core', 'src/core/logic']);
  assert.equal(repository.links.length, 2);
  assert.equal(folderRelationships([link('src/a.ts', 'src/b.ts')]).links.length, 0);
});
