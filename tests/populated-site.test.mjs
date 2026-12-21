import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { messages } from '../src/lib/i18n.ts';
import { fileGraphMessages } from '../src/lib/file-graph-messages.ts';

const exec = promisify(execFile);
const project = import.meta.dirname + '/..';

test('an external catalog builds both languages and packages GitHub dotfile repositories', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'reporium-site-'));
  try {
    const app = join(directory, 'site');
    await mkdir(app);
    for (const file of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
      await cp(join(project, file), join(app, file), { recursive: true });
    }
    await symlink(join(project, 'node_modules'), join(app, 'node_modules'), 'dir');
    const markup = '<strong>Example tool</strong>';
    const graphCommit = 'b'.repeat(40);
    const fileGraph = {
      sourceCommit: graphCommit, filesScanned: 5, partial: true,
      edges: [
        { source: 'src/app.ts', target: 'src/parse.ts', kind: 'import', line: 7 },
        { source: 'src/parse.ts', target: 'src/app.ts', kind: 'reexport', line: 12 },
        { source: 'src/app.ts', target: 'src/module.ts', kind: 'module', line: 31 },
        { source: 'src/module.ts', target: 'src/parse.ts', kind: 'include', line: 3 },
        { source: 'src/app.ts', target: 'src/theme.ts', kind: 'import', line: 32 },
        { source: 'docs/guide.md', target: '.github/workflows/ci.yml', kind: 'link', line: 13 },
        { source: 'tsconfig.json', target: 'src/app.ts', kind: 'config', line: 3 },
      ],
      skills: [{
        name: 'formatter', path: '.agents/skills/formatter/SKILL.md', description: 'Formats source before a review.',
        summary: { ko: '검토하기 전에 소스 파일을 정리합니다.', en: 'Formats source files for review.' },
      }, {
        name: 'indexer', path: '.agents/skills/indexer/SKILL.md', description: 'Builds an index of project documentation.',
        summary: { ko: '프로젝트 문서를 검색할 수 있도록 색인을 만듭니다.', en: 'Indexes project documentation for search.' },
      }, {
        name: 'validator', path: '.agents/skills/validator/SKILL.md', description: 'Checks whether settings match the schema.',
      }],
      fileRoles: [{
        path: 'src/parse.ts', role: { ko: '입력의 구문을 읽어 토큰으로 분리합니다.', en: 'Splits structured input into tokens.' },
      }],
    };
    const repository = {
      id: 'fixture-one',
      owner: 'example',
      name: '.github',
      description: { ko: '예시 도구', en: `This repository is ${markup}` },
      language: 'TypeScript',
      license: 'MIT',
      topics: ['tools'],
      stars: 12,
      forks: 2,
      observedAt: '2026-12-09T00:00:00Z',
      history: [
        { at: '2026-11-08T00:00:00Z', stars: 40, forks: 6 },
        { at: '2026-12-08T00:00:00Z', stars: 15, forks: 4 },
      ],
      analysis: {
        summary: {
          ko: '이 프로젝트는 검증용 분석입니다. 추가 세부 내용입니다.',
          en: 'This project is <strong>Example analysis</strong>',
        },
        sourceCommit: 'a'.repeat(40),
        features: { ko: '문서를 만듭니다.', en: '<strong>Generates documentation.</strong>' },
        architecture: { ko: '프로젝트는 정적 생성 구조입니다.', en: 'Statically generated.' },
        limitations: { ko: '호환성은 미확인입니다.', en: 'Compatibility remains unverified.' },
        evidence: ['README.md', 'packages/example/package.json', 'packages/example/src/index.ts'],
        fileRoles: [
          { path: 'README.md', role: { ko: '프로젝트 사용법을 설명합니다.', en: 'Explains how to use the project.' } },
          { path: 'packages/example/package.json', role: { ko: '패키지 의존성을 선언합니다.', en: 'Lists the package dependencies.' } },
          { path: 'packages/example/src/index.ts', role: { ko: '진입점에서 함수를 내보냅니다.', en: 'Exports the <public> functions.' } },
        ],
      },
    };
    const payload = {
      schemaVersion: 1,
      generatedAt: '2026-12-09T00:30:00Z',
      ranking: { formulaVersion: 1, windowHours: 24, baselineToleranceHours: 2, eligible: 3, observed: 1 },
      repositories: [
        {
          ...repository, fileGraph,
          licenseReview: {
            sourceCommit: graphCommit, path: 'LICENSE', commercial: 'conditions',
            clauses: [{ start: 8, end: 10, text: { ko: '복제본에 저작권 고지를 포함해야 합니다.', en: 'Include the copyright notice in redistributed copies.' } }],
          },
        },
        {
          ...repository,
          id: 'fixture-two',
          name: 'brief-overview',
          topics: ['agent-skills'],
          stars: 2,
          history: [],
          analysis: null,
          fileGraph: { ...fileGraph, filesScanned: 0, edges: [], skills: [], fileRoles: [] },
          overview: {
            summary: { ko: '이 저장소는 간단한 저장소 소개입니다.', en: 'This repository is <strong>Short overview</strong>' },
            observedAt: '2026-12-09T00:00:00Z',
          },
        },
        {
          ...repository,
          id: 'fixture-three',
          name: 'metadata-only',
          stars: 1,
          history: [],
          analysis: null,
        },
      ],
    };
    const exportPath = join(directory, 'export.json');
    const build = (path) => exec(join(project, 'node_modules/.bin/astro'), ['build'], {
      cwd: app,
      env: { ...process.env, REPORIUM_CATALOG_PATH: path },
    });
    await writeFile(exportPath, JSON.stringify(payload));
    await build(exportPath);
    await exec(process.execPath, [join(project, 'scripts/verify-site.mjs')], { cwd: app });

    const koDetail = await readFile(join(app, 'dist/repositories/example/~.github/index.html'), 'utf8');
    const enDetail = await readFile(join(app, 'dist/en/repositories/example/~.github/index.html'), 'utf8');
    const enBrief = await readFile(join(app, 'dist/en/repositories/example/brief-overview/index.html'), 'utf8');
    const koBrief = await readFile(join(app, 'dist/repositories/example/brief-overview/index.html'), 'utf8');
    const enMetadata = await readFile(join(app, 'dist/en/repositories/example/metadata-only/index.html'), 'utf8');
    const enIndex = await readFile(join(app, 'dist/en/repositories/index.html'), 'utf8');
    const koIndex = await readFile(join(app, 'dist/repositories/index.html'), 'utf8');
    assert.match(koDetail, /id="analysis-heading" tabindex="-1">저장소 소개<\/h2>/);
    assert.match(enDetail, /id="analysis-heading" tabindex="-1">Repository overview<\/h2>/);
    assert.match(koDetail, /id="skills-heading" tabindex="-1"[^>]*>에이전트 스킬<\/h2>/);
    assert.match(enDetail, /id="skills-heading" tabindex="-1"[^>]*>Agent skills<\/h2>/);
    assert.match(koDetail, /<div[^>]*data-license-panel[^>]*>[\s\S]*?상업적 사용[\s\S]*?조건을 지키면 가능/);
    assert.match(enDetail, /<div[^>]*data-license-panel[^>]*>[\s\S]*?Commercial use[\s\S]*?Permitted under the terms/);
    for (const page of [koDetail, enDetail, enIndex, koIndex]) {
      const targets = Array.from(page.matchAll(/<button[^>]*popovertarget="([^"]+)" data-license-disclosure="true"/g), (match) => match[1]);
      const panels = Array.from(page.matchAll(/<div[^>]*id="([^"]+)" popover="auto" role="dialog" aria-labelledby="([^"]+)" data-license-panel/g));
      const closeButtons = Array.from(page.matchAll(/<button[^>]*popovertarget="([^"]+)" popovertargetaction="hide" aria-label="[^"]+" data-license-close/g), (match) => match[1]);
      assert.ok(targets.length);
      assert.deepEqual(targets, panels.map((match) => match[1]));
      assert.deepEqual(targets, closeButtons);
      for (const [, , titleId] of panels) assert.ok(page.includes(`id="${titleId}"`));
      assert.equal(new Set(targets).size, targets.length);
    }
    assert.ok(enDetail.includes(`href="https://github.com/example/.github/blob/${graphCommit}/LICENSE#L8-L10"`));
    assert.match(enDetail, /class="graph-neighbor-role"[^>]*>Splits structured input into tokens\.<\/p>/);
    assert.match(koDetail, /class="graph-neighbor-role"[^>]*>입력의 구문을 읽어 토큰으로 분리합니다\.<\/p>/);
    assert.match(enIndex, /data-license-tip[^>]*>[\s\S]*?Include the copyright notice in redistributed copies\./);
    assert.match(koIndex, /data-license-tip[^>]*>[\s\S]*?복제본에 저작권 고지를 포함해야 합니다\./);
    assert.doesNotMatch(enIndex + koIndex, /data-compare=|data-comparison(?:[ >]|="")/);
    assert.doesNotMatch(enMetadata, /skills-heading/);
    assert.match(enBrief, /id="skills-heading"/);
    assert.ok(koBrief.includes(messages.ko.agentSkillsPending));
    assert.match(enIndex, /href="\/en\/repositories\/example\/~\.github\/#skills-heading"/);
    assert.match(koIndex, /class="skill-preview"[^>]*>검토하기 전에 소스 파일을 정리합니다\.<\/dd>/);
    assert.match(enIndex, /class="skill-preview"[^>]*>Formats source files for review\.<\/dd>/);
    assert.match(koIndex, /class="skill-preview"[^>]*>프로젝트 문서를 검색할 수 있도록 색인을 만듭니다\.<\/dd>/);
    assert.match(enIndex, /class="skill-preview"[^>]*>Indexes project documentation for search\.<\/dd>/);
    for (const page of [koIndex, enIndex]) {
      assert.match(page, /class="skill-preview"[^>]*>Checks whether settings match the schema\.<\/dd>/);
      assert.equal((page.match(/class="skill-preview"/g) ?? []).length, fileGraph.skills.length);
    }
    assert.match(koDetail, /<p class="analysis-lead">검증용 분석입니다\.<\/p>/);
    assert.match(koDetail, /<meta name="description" content="검증용 분석입니다\."/);
    assert.match(koDetail, /<p>정적 생성 구조입니다\.<\/p>/);
    assert.match(enDetail, /<p class="analysis-lead">&lt;strong&gt;Example analysis&lt;\/strong&gt;<\/p>/);
    assert.doesNotMatch(enDetail, /Example tool|><strong>Example analysis<\/strong>/);
    assert.match(koBrief, /<p class="analysis-lead">간단한 저장소 소개입니다\.<\/p>/);
    assert.match(enBrief, /&lt;strong&gt;Short overview&lt;\/strong&gt;/);
    assert.doesNotMatch(enBrief, /><strong>Short overview<\/strong>|Example tool|\/blob\//);
    assert.match(enBrief, /href="https:\/\/github\.com\/example\/brief-overview"[^>]*target="_blank"[^>]*>Based on the GitHub repository description/);
    assert.match(enMetadata, /<p class="analysis-lead">&lt;strong&gt;Example tool&lt;\/strong&gt;<\/p>/);
    assert.doesNotMatch(enMetadata, /><strong>Example tool<\/strong>|Based on the GitHub repository description/);
    assert.match(enDetail, /&lt;strong&gt;Generates documentation\.&lt;\/strong&gt;/);
    assert.doesNotMatch(enDetail, /<strong>Generates documentation\.<\/strong>/);
    assert.ok(enDetail.includes(`href="https://github.com/example/.github/commit/${'a'.repeat(40)}"`));
    assert.doesNotMatch(koDetail, /분석에 사용한 파일|analysis-files-heading|source-tree/);
    assert.doesNotMatch(enDetail, /Files used in this analysis|analysis-files-heading|source-tree/);
    for (const [detail, locale] of [[koDetail, 'ko'], [enDetail, 'en']]) {
      assert.match(detail, locale === 'ko' ? /검토하기 전에 소스 파일을 정리합니다\./ : /Formats source files for review\./);
      assert.match(detail, locale === 'ko' ? /프로젝트 문서를 검색할 수 있도록 색인을 만듭니다\./ : /Indexes project documentation for search\./);
      assert.ok(detail.includes(messages[locale].agentSkillOriginal));
      assert.ok(detail.includes(`href="https://github.com/example/.github/blob/${graphCommit}/.agents/skills/formatter/SKILL.md"`));
      assert.ok(detail.includes(`id="new-tab-description" hidden>${messages[locale].opensInNewTab}</span>`));
      const sourceLinks = [...detail.matchAll(/<a\b[^>]*href="https:\/\/github\.com\/example\/\.github(?:\/[^"]*)?"[^>]*>/g)];
      assert.ok(sourceLinks.length > 1);
      for (const [link] of sourceLinks) {
        assert.match(link, /target="_blank"/);
        assert.match(link, /rel="noopener noreferrer"/);
        assert.match(link, /aria-describedby="new-tab-description"/);
      }
      assert.doesNotMatch(detail, /<a\b[^>]*target="_blank"[^>]*href="#|<a\b[^>]*href="#[^"]+"[^>]*target="_blank"/);
      assert.ok(detail.includes(messages[locale].fileGraph));
      assert.ok(detail.indexOf('id="analysis-heading"') < detail.indexOf('id="file-graph-heading"'));
      assert.ok(detail.indexOf('id="file-graph-heading"') < detail.indexOf('id="history-heading"'));
      assert.match(detail, /id="file-graph-heading" tabindex="-1"/);
      assert.match(detail, /id="history-heading" tabindex="-1"/);
      assert.ok(detail.includes(messages[locale].graphPartial));
      assert.ok(detail.includes(messages[locale].graphReexport));
      assert.ok(detail.includes(messages[locale].graphLink));
      assert.ok(detail.includes(messages[locale].graphConfig));
      assert.match(detail, /data-panel="f\d+" data-panel-scope="file" data-selected/);
      assert.match(detail, /\bdata-file-network(?:\s|="")/);
      assert.match(detail, /data-network-mode="all"/);
      assert.match(detail, /href="\/file-graph-notices\.txt"/);
      assert.match(detail, /data-scope="folder" data-inspect="g\d+"/);
      assert.match(detail, /data-scope="file" data-inspect="f\d+"/);
      assert.match(detail, /class="graph-direction-arrow" aria-hidden="true"/);
      assert.match(detail, /data-kind-filter/);
      assert.ok(detail.includes(fileGraphMessages[locale].folderContents));
      assert.ok(detail.includes(messages[locale].graphAllEdges.replace('{count}', '7')));
      assert.ok(detail.includes('data-option="f0"'));
      assert.ok(detail.includes(fileGraphMessages[locale].fileSearch));
      const evidence = detail.match(/<details class="graph-evidence">[\s\S]*?<\/details>/)?.[0];
      assert.ok(evidence);
      assert.equal((evidence.match(/class="relation-line"/g) ?? []).length, fileGraph.edges.length);
      const paths = [...new Set(fileGraph.edges.flatMap(edge => [edge.source, edge.target]))].sort();
      for (const [index, path] of paths.entries()) {
        const card = detail.match(new RegExp(`<article class="file-panel" id="graph-file-f${index}"[^>]*>[\\s\\S]*?<\\/article>`))?.[0];
        assert.ok(card?.includes(`<code>${path}</code>`));
        assert.ok(card.includes(`href="https://github.com/example/.github/blob/${graphCommit}/${path}"`));
        assert.ok(detail.includes(`href="#graph-file-f${index}"`));
        assert.ok(card.indexOf('data-direction="incoming"') < card.indexOf('class="graph-selection"'));
        assert.ok(card.indexOf('class="graph-selection"') < card.indexOf('data-direction="outgoing"'));
        for (const direction of ['incoming', 'outgoing']) {
          const group = card.match(new RegExp(`<section class="relation-group" data-direction="${direction}">[\\s\\S]*?<\\/section>`))?.[0];
          assert.ok(group?.includes(fileGraphMessages[locale][direction]));
          const expected = fileGraph.edges.filter(edge => (direction === 'incoming' ? edge.target : edge.source) === path);
          assert.equal((group.match(/class="relation-line"/g) ?? []).length, expected.length);
          for (const edge of expected) {
            const neighbor = direction === 'incoming' ? edge.source : edge.target;
            assert.ok(group.includes(`href="#graph-file-f${paths.indexOf(neighbor)}"`));
            assert.ok(group.includes(`href="https://github.com/example/.github/blob/${graphCommit}/${edge.source}#L${edge.line}"`));
          }
        }
      }
      for (const edge of fileGraph.edges) {
        assert.ok(detail.includes(`href="https://github.com/example/.github/blob/${graphCommit}/${edge.source}#L${edge.line}"`));
        assert.ok(detail.includes(`href="https://github.com/example/.github/blob/${graphCommit}/${edge.target}"`));
      }
    }
    assert.ok(koBrief.includes(messages.ko.graphUnscanned));
    assert.ok(enBrief.includes(messages.en.graphUnscanned));
    assert.match(enMetadata, /A file map is being prepared\./);
    assert.doesNotMatch(enDetail, /Exports the <public>/);
    assert.doesNotMatch(enBrief, /id="analysis-files-heading"/);
    assert.doesNotMatch(enMetadata, /id="analysis-files-heading"/);
    for (const [detail, locale] of [[koDetail, 'ko'], [enDetail, 'en']]) {
      assert.ok(detail.includes(messages[locale].history));
      assert.ok(detail.includes(messages[locale].historyDays.replace('{count}', '2').replace('{days}', '2')));
      assert.match(detail, /data-metric="stars"/);
      assert.match(detail, /data-metric="forks"/);
      assert.match(detail, /<svg[^>]+class="history-chart"/);
      assert.equal(detail.match(/class="history-chart-line"/g)?.length, 2);
      assert.match(detail, /data-direction="down"[^>]*>-2<\/strong>/);
      assert.doesNotMatch(detail, /2026-11-08/);
    }
    assert.ok(enBrief.includes(messages.en.historyComparisonUnavailable));
    assert.match(enDetail, /<dd>-3<\/dd>/);
    const catalogLink = enIndex.match(/<a class="repository-link" href="\/en\/repositories\/example\/~\.github\/"[^>]*>/)?.[0];
    assert.ok(catalogLink);
    assert.doesNotMatch(catalogLink, /target=|new-tab-description/);
    assert.doesNotMatch(enIndex, /repository-connection-preview|#file-graph-heading/);
    assert.match(enIndex, /&lt;strong&gt;Short overview&lt;\/strong&gt;/);
    assert.match(enIndex, /<polyline class="sparkline-line"/);
    assert.ok(!enIndex.includes(exportPath));
    assert.match(enIndex, /<select name="insight" disabled>/);
    assert.match(enIndex, /<select name="minStars" disabled>/);
    const attributes = (html, id) => html.match(new RegExp(`<article[^>]*\\bdata-repository="${id}"[^>]*>`))?.[0] ?? '';
    assert.match(attributes(enIndex, 'fixture-one'), /data-analysis="true"/);
    assert.match(attributes(enIndex, 'fixture-one'), /data-connections="true"/);
    assert.doesNotMatch(attributes(enIndex, 'fixture-two'), /data-analysis=|data-connections=/);
    assert.doesNotMatch(attributes(enIndex, 'fixture-three'), /data-connections=/);

    for (const [route, locale, heading] of [
      ['', 'ko', '저장소'],
      ['en/', 'en', 'Repositories'],
    ]) {
      const home = await readFile(join(app, `dist/${route}repositories/index.html`), 'utf8');
      const reports = await readFile(join(app, `dist/${route}analysis/index.html`), 'utf8');
      assert.match(home, new RegExp(`<h1[^>]*>${heading}</h1>`));
      assert.match(home, /data-repository="fixture-one"/);
      assert.doesNotMatch(home, /class="analysis-showcase"|로컬 AI 분석|Local AI analysis/);
      assert.ok(reports.includes(messages[locale].analysisDirectoryTitle));
      for (const name of ['~.github', 'brief-overview']) {
        const href = `/${route}repositories/example/${name}/#analysis-heading`;
        const link = [...reports.matchAll(/<a\b[^>]*class="analysis-title-link"[^>]*>/g)]
          .find(([anchor]) => anchor.includes(`href="${href}"`));
        assert.ok(link);
        assert.doesNotMatch(link[0], /target=|new-tab-description/);
      }
      assert.match(reports, /data-analysis-search/);
      assert.match(reports, /data-analysis-card data-search=/);
      assert.ok(reports.includes(locale === 'ko' ? '검증용 분석' : '&lt;strong&gt;Example analysis&lt;/strong&gt;'));
      assert.ok(reports.includes(locale === 'ko' ? '간단한 저장소 소개' : '&lt;strong&gt;Short overview&lt;/strong&gt;'));
      assert.doesNotMatch(reports, /<strong>Example analysis<\/strong>|metadata-only/);
      assert.ok(reports.includes(`href="/${locale === 'ko' ? 'en/' : ''}analysis/"`));
      assert.doesNotMatch(home, /class="[^"]*\bhero\b/);
      assert.ok(!home.includes(payload.generatedAt));
      assert.doesNotMatch(home, /href="[^"]*methodology\//);
      assert.match(home, /id="ranking-coverage" hidden>[^<]*1 \/ 3<\/span>/);
      assert.match(home, /<select name="topic" disabled>.*<option value="tools">tools<\/option>/s);
      assert.match(home, /aria-controls="catalog-list" data-load-more hidden/);
      await assert.rejects(readFile(join(app, `dist/${route}methodology/index.html`)), { code: 'ENOENT' });
    }

    const nextCommit = 'c'.repeat(40);
    const completedGraph = {
      sourceCommit: nextCommit, filesScanned: 1, partial: true,
      edges: [{ source: 'main.py', target: 'parser.py', line: 9, kind: 'import' }],
    };
    await writeFile(exportPath, JSON.stringify({
      ...payload,
      ranking: { ...payload.ranking, observed: 0 },
      repositories: [
        { ...repository, history: [], fileGraph: { ...fileGraph, partial: false, edges: [], fileRoles: [] },
          analysis: { ...repository.analysis, fileRoles: undefined } },
        { ...payload.repositories[1], fileGraph: { ...completedGraph, edges: [] } },
        { ...payload.repositories[2], fileGraph: completedGraph },
      ],
    }));
    await build(exportPath);
    for (const [route, locale] of [['', 'ko'], ['en/', 'en']]) {
      const directory = join(app, 'dist', route, 'repositories');
      const detail = await readFile(join(directory, 'example/metadata-only/index.html'), 'utf8');
      const emptyDetail = await readFile(join(directory, 'example/brief-overview/index.html'), 'utf8');
      const catalog = await readFile(join(directory, 'index.html'), 'utf8');
      assert.ok(detail.includes(messages[locale].fileGraph));
      assert.ok(detail.includes(`href="https://github.com/example/metadata-only/blob/${nextCommit}/main.py#L9"`));
      assert.ok(catalog.includes(`class="repository-link" href="/${route}repositories/example/metadata-only/"`));
      assert.doesNotMatch(catalog, /repository-connection-preview|#file-graph-heading/);
      assert.match(attributes(catalog, 'fixture-three'), /data-connections="true"/);
      assert.doesNotMatch(attributes(catalog, 'fixture-three'), /data-analysis=/);
      assert.ok(emptyDetail.includes(messages[locale].graphEmpty));
      assert.ok(!emptyDetail.includes(messages[locale].graphUnscanned));
      assert.doesNotMatch(attributes(catalog, 'fixture-two'), /data-connections=/);
    }
    const legacyDetail = await readFile(join(app, 'dist/en/repositories/example/~.github/index.html'), 'utf8');
    assert.doesNotMatch(legacyDetail, /analysis-files-heading|source-tree/);
    assert.ok(legacyDetail.includes(messages.en.graphEmpty));
    assert.ok(!legacyDetail.includes(messages.en.graphPartial));
    assert.doesNotMatch(legacyDetail, /class="file-role"/);
    const unmeasuredHome = await readFile(join(app, 'dist/en/repositories/index.html'), 'utf8');
    assert.match(unmeasuredHome, /data-sort="stars"/);
    assert.doesNotMatch(unmeasuredHome, /<option value="growth"/);
    assert.doesNotMatch(unmeasuredHome, /class="metric-growth"/);
    assert.doesNotMatch(unmeasuredHome, /id="ranking-coverage"/);
    assert.doesNotMatch(unmeasuredHome, /<polyline class="sparkline-line"/);
    assert.match(unmeasuredHome, /class="trend-unavailable"/);

    const emptyCatalog = {
      ...payload,
      generatedAt: null,
      ranking: { ...payload.ranking, eligible: 0, observed: 0 },
      repositories: [],
    };
    await writeFile(exportPath, JSON.stringify(emptyCatalog));
    await build(exportPath);
    const emptyHome = await readFile(join(app, 'dist/en/repositories/index.html'), 'utf8');
    assert.doesNotMatch(emptyHome, /id="catalog-filters"/);
    assert.match(emptyHome, /No repositories have been collected yet/);
    for (const [route, locale] of [['', 'ko'], ['en/', 'en']]) {
      const emptyReports = await readFile(join(app, `dist/${route}analysis/index.html`), 'utf8');
      assert.ok(emptyReports.includes(messages[locale].analysisDirectoryEmpty));
      assert.match(emptyReports, /class="empty-state"/);
      assert.doesNotMatch(emptyReports, /class="analysis-card"/);
      assert.ok(emptyReports.includes(`href="/${route}repositories/"`));
    }

    const link = join(directory, 'export-link.json');
    await symlink(exportPath, link);
    await assert.rejects(build(link), /Unable to open the catalog export/);
    await writeFile(exportPath, 'invalid-json-body');
    await assert.rejects(build(exportPath), (error) => {
      assert.match(error.stderr, /The catalog export is not valid UTF-8 JSON/);
      assert.ok(!error.stderr.includes('invalid-json-body'));
      return true;
    });
    await truncate(exportPath, 32 * 1024 * 1024 + 1);
    await assert.rejects(build(exportPath), /The catalog export must be a regular file/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
