import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogFileSearchPaths, catalogHighlights, catalogSummary, normalizeDescriptionOpening } from '../src/lib/catalog-summary.ts';

const purpose = { ko: '파일 간 의존성을 보여줍니다.', en: 'Displays dependencies between files.' };
const introduction = {
  ko: `${purpose.ko} 편집기에서 탐색할 수 있습니다.`,
  en: `${purpose.en} Browse them from the editor.`,
};
const analysis = { ko: `${introduction.ko} 설치 정보입니다.`, en: `${introduction.en} Installation details follow.` };

test('catalogs show one sentence from the first available description source', () => {
  const repository = { overview: { summary: purpose }, analysis: { summary: analysis } };
  assert.equal(catalogSummary(repository, 'ko'), purpose.ko);
  assert.equal(catalogSummary(repository, 'en'), purpose.en);
  assert.equal(catalogSummary({ overview: { summary: introduction }, description: purpose }, 'ko'), purpose.ko);
  assert.equal(catalogSummary({ overview: { summary: introduction }, description: purpose }, 'en'), purpose.en);
  assert.equal(catalogSummary({ analysis: { summary: { ko: ' ' } }, overview: { summary: purpose } }, 'ko'), purpose.ko);
});

test('fallback snippets preserve technical names and make truncation explicit', () => {
  const description = { ko: 'Python 3.13 파일을 읽습니다. 추가 설명입니다.', en: 'Parses Node.js source files. Extra details follow.' };
  assert.equal(catalogSummary({ description }, 'en'), 'Parses Node.js source files.');
  assert.equal(catalogSummary({ description }, 'ko'), 'Python 3.13 파일을 읽습니다.');
  assert.equal(catalogSummary({ description: { ko: 'C++에서 추론을 실행합니다. llama.cpp는 ggml을 사용합니다.' } }, 'ko'), 'C++에서 추론을 실행합니다.');
  const snippet = catalogSummary({ analysis: { summary: { en: 'An editor ' + 'with tools '.repeat(100) } } }, 'en');
  assert.ok(snippet.length <= 230 && snippet.endsWith('…') && !snippet.includes(' …'));
  const koreanSnippet = catalogSummary({ description: { ko: '편집기에서 ' + '여러 파일의 연결을 '.repeat(20) } }, 'ko');
  assert.ok(koreanSnippet.length <= 150 && koreanSnippet.endsWith('…') && !koreanSnippet.includes(' …'));
  assert.equal(catalogSummary({ analysis: { summary: { en: `${purpose.en} ${'A long explanation '.repeat(40)}` } } }, 'en'), purpose.en);
  assert.equal(catalogSummary({}, 'ko'), undefined);
});

test('description openings retain the purpose, identifier casing and the rest of the copy', () => {
  const korean = '이 프로젝트는 iOS에서 로그를 수집합니다. SQLite에 저장합니다.';
  const english = 'This repository contains npm tools. It collects logs into SQLite.';
  assert.equal(normalizeDescriptionOpening(korean, 'ko'), 'iOS에서 로그를 수집합니다. SQLite에 저장합니다.');
  assert.equal(normalizeDescriptionOpening(english, 'en'), 'Contains npm tools. It collects logs into SQLite.');
  assert.equal(normalizeDescriptionOpening('이 저장소는 Node.js 도구를 제공합니다.', 'ko'), 'Node.js 도구를 제공합니다.');
  assert.equal(normalizeDescriptionOpening('프로젝트는 Python 3.13에서 실행됩니다.', 'ko'), 'Python 3.13에서 실행됩니다.');
  assert.equal(normalizeDescriptionOpening('This project is an iOS client.', 'en'), 'An iOS client.');
  assert.equal(normalizeDescriptionOpening('This project is llama.cpp.', 'en'), 'llama.cpp.');
  assert.equal(normalizeDescriptionOpening('This open-source project uses an adapter.', 'en'), 'This open-source project uses an adapter.');
  assert.equal(normalizeDescriptionOpening('이 프로젝트는', 'ko'), '이 프로젝트는');
  assert.equal(catalogSummary({ analysis: { summary: { ko: korean } } }, 'ko'), 'iOS에서 로그를 수집합니다.');
  assert.equal(catalogSummary({ overview: { summary: { en: english } } }, 'en'), 'Contains npm tools.');
});

test('highlights select short, distinct excerpts from published analysis', () => {
  const architecture = { ko: '로컬에 연결을 기록합니다.', en: 'Records connections locally.' };
  const analysis = {
    features: { ko: `이 프로젝트는 ${purpose.ko}`, en: 'This project displays dependencies between files!' },
    architecture: { ko: `${architecture.ko} 추가 설명입니다.`, en: `${architecture.en} More details follow.` },
  };
  assert.deepEqual(catalogHighlights(analysis, 'ko', purpose.ko), [{ field: 'architecture', text: architecture.ko }]);
  assert.deepEqual(catalogHighlights(analysis, 'en', purpose.en), [{ field: 'architecture', text: architecture.en }]);
  assert.deepEqual(catalogHighlights(analysis, 'ko', `${purpose.ko} ${architecture.ko}`), []);
  assert.deepEqual(catalogHighlights(analysis, 'en', `${purpose.en} ${architecture.en}`), []);
  assert.deepEqual(catalogHighlights({ features: architecture, architecture }, 'en'), [{ field: 'features', text: architecture.en }]);
  assert.deepEqual(catalogHighlights(null, 'en'), []);
});

test('numbered and bulleted analysis shows the first item rather than a list marker', () => {
  const features = {
    ko: '1. 로컬 샌드박스에서 실행합니다.\n2. SQLite에 데이터를 보관합니다.',
    en: '• Runs in a local process\n  using sandboxed storage\n• Indexes results in SQLite.',
  };
  assert.deepEqual(catalogHighlights({ features }, 'ko'), [{ field: 'features', text: '로컬 샌드박스에서 실행합니다.' }]);
  assert.deepEqual(catalogHighlights({ features }, 'en'), [{ field: 'features', text: 'Runs in a local process using sandboxed storage' }]);
});

test('catalog file path search uses complete paths from a confirmed connection', () => {
  const reference = { source: 'docs/README.md', target: 'docs/setup.md', kind: 'link', line: 1 };
  const imported = { source: 'core/index.ts', target: 'features/index.ts', kind: 'import', line: 19 };
  assert.deepEqual(catalogFileSearchPaths({ edges: [reference, imported] }), [imported.source, imported.target]);
  assert.deepEqual(catalogFileSearchPaths({ edges: [reference] }), [reference.source, reference.target]);
  assert.deepEqual(catalogFileSearchPaths({ edges: [] }), []);
  assert.deepEqual(catalogFileSearchPaths(undefined), []);
});
