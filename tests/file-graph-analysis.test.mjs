import assert from 'node:assert/strict';
import { test } from 'node:test';
import { graphFileRoles } from '../src/lib/file-graph-analysis.ts';

const graph = { sourceCommit: 'a'.repeat(40), filesScanned: 2, partial: false,
  edges: [{ source: 'src/main.ts', target: 'src/config.ts', kind: 'import', line: 1 }] };
const role = { ko: '프로그램을 시작합니다.', en: 'Starts the program.' };
const analysis = { sourceCommit: graph.sourceCommit, summary: role,
  fileRoles: [{ path: 'src/main.ts', role }, { path: 'README.md', role }] };

test('file descriptions are tied to the same immutable commit as the diagram', () => {
  assert.deepEqual([...graphFileRoles(graph, analysis)], [['src/main.ts', role]]);
  assert.equal(graphFileRoles(graph, { ...analysis, sourceCommit: 'b'.repeat(40) }).size, 0);
  assert.equal(graphFileRoles(graph, null).size, 0);
  assert.equal(graphFileRoles(graph, { ...analysis, fileRoles: undefined }).size, 0);
});
