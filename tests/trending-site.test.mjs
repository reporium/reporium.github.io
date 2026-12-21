import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { parse } from 'parse5';

const exec = promisify(execFile);
const project = import.meta.dirname + '/..';

test('period pages publish the upstream order and bilingual repository introductions', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'reporium-trending-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const app = join(directory, 'site');
  await mkdir(app);
  for (const file of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    await cp(join(project, file), join(app, file), { recursive: true });
  }
  await symlink(join(project, 'node_modules'), join(app, 'node_modules'), 'dir');

  const observedAt = '2026-12-10T03:00:00Z';
  const previousSampleObservedAt = '2026-12-10T02:45:00Z';
  const makeRepository = (id, stars, overview) => ({
    id, owner: 'example', name: id, description: { ko: '업스트림 설명', en: 'Upstream description' },
    stars, forks: 2, language: 'TypeScript', license: 'MIT', topics: [], observedAt, history: [], analysis: null,
    overview: { observedAt, summary: overview },
  });
  const first = makeRepository('first', 500, { ko: '첫 저장소의 짧은 소개입니다.', en: 'The first project overview.' });
  first.topics = ['codex'];
  const second = makeRepository('second', 100, { ko: '두 번째 저장소의 짧은 소개입니다.', en: 'The second project overview.' });
  second.topics = ['blue-team'];
  const third = makeRepository('third', 300, { ko: '세 번째 저장소의 짧은 소개입니다.', en: 'The third project overview.' });
  first.managedFork = { id: '123456', name: 'renamed-fork' };
  first.analysis = {
    sourceCommit: 'a'.repeat(40),
    summary: {
      ko: '첫 저장소의 자세한 소개입니다. 여러 작업 공간을 지원합니다.',
      en: 'The first detailed introduction. It supports multiple workspaces.',
    },
    features: { ko: '캐시에서 소스 파일을 검색합니다.', en: 'Searches cached source files.' },
    architecture: { ko: '별도 작업자가 검색 색인을 만듭니다.', en: 'A separate worker builds the search index.' },
  };
  first.fileGraph = {
    sourceCommit: first.analysis.sourceCommit,
    filesScanned: 4,
    partial: true,
    edges: [
      { source: 'docs/README.md', target: 'docs/setup.md', kind: 'link', line: 5 },
      { source: 'src/query.ts', target: 'workers/index.ts', kind: 'import', line: 8 },
    ],
  };
  const snapshot = (entries, previousObservedAt, sourceCount = entries.length) => ({
    observedAt,
    comparisonBasis: 'calendar',
    previousObservedAt,
    previousSampleObservedAt,
    sourceCount,
    incomplete: sourceCount > entries.length,
    entries: entries.map(([id, position, stars = null, previousPosition, previousSamplePosition, owner, name]) => ({
      id, position, stars, previousPosition, previousSamplePosition, owner, name,
    })),
  });
  const exportPath = join(directory, 'export.json');
  await writeFile(exportPath, JSON.stringify({
    schemaVersion: 1,
    generatedAt: '2026-12-10T03:10:00Z',
    ranking: { formulaVersion: 1, windowHours: 24, baselineToleranceHours: 2, eligible: 3, observed: 0 },
    repositories: [first, second, third],
    trending: {
      daily: {
        ...snapshot([['second', 1, 18]], '2026-12-09T14:45:00Z', 5),
        incomplete: false,
        entries: [
          { id: 'second', position: 1, stars: 18, previousPosition: 3, previousSamplePosition: 1 },
          { id: '1234', owner: 'source', name: 'recently-ranked', position: 2, stars: 7, previousPosition: null, previousSamplePosition: 4 },
          { id: 'first', position: 3, previousPosition: 2, previousSamplePosition: null },
          { id: 'third', position: 4, previousPosition: 4, previousSamplePosition: 5 },
          { id: '1235', owner: 'source', name: 'unknown-baseline', position: 5, previousSamplePosition: 2 },
        ],
      },
      weekly: snapshot([
        ['third', 1, null, 3, null],
        ['second', 2, null, 2, 4],
        ['1234', 3, null, null, 3, 'source', 'recently-ranked'],
        ['1235', 4, null, undefined, 2, 'source', 'unknown-baseline'],
      ], '2026-12-06T14:45:00Z'),
      monthly: snapshot([
        ['first', 4, 0, 2, 7],
        ['third', 5, null, 5, null],
        ['1234', 6, null, null, 6, 'source', 'recently-ranked'],
        ['1235', 7, null, undefined, 8, 'source', 'unknown-baseline'],
      ], '2026-11-30T14:45:00Z', 7),
    },
  }));
  await exec(join(project, 'node_modules/.bin/astro'), ['build'], {
    cwd: app,
    env: { ...process.env, REPORIUM_CATALOG_PATH: exportPath },
  });

  const page = (route) => readFile(join(app, 'dist', route, 'index.html'), 'utf8');
  const ids = (html) => [...html.matchAll(/data-repository="([^"]+)"/g)].map(([, id]) => id);
  for (const prefix of ['', 'en/']) {
    const daily = await page(prefix);
    const weekly = await page(`${prefix}weekly`);
    const monthly = await page(`${prefix}monthly`);
    const all = await page(`${prefix}repositories`);
    const periodLabels = prefix ? ['Today', 'Weekly', 'Monthly'] : ['오늘', '주간', '월간'];
    for (const [i, html] of [daily, weekly, monthly].entries()) {
      const heading = `${prefix ? 'GitHub Trending' : '인기 저장소'} · ${periodLabels[i]}`;
      const elements = [parse(html)];
      let catalog;
      while (elements.length && !catalog) {
        const node = elements.pop();
        if (node.attrs?.some(({ name }) => name === 'data-catalog')) catalog = node;
        else elements.push(...(node.childNodes ?? []));
      }
      assert.ok(catalog);
      const liveContent = [catalog];
      while (liveContent.length) {
        const node = liveContent.pop();
        assert.notEqual(node.tagName, 'script', 'live ranking markup must be free of scripts');
        liveContent.push(...(node.childNodes ?? []), ...(node.content?.childNodes ?? []));
      }
      assert.equal(html.match(/<h1\b[^>]*>/g)?.length, 1);
      assert.ok(html.includes(`id="catalog-heading">${prefix ? 'GitHub Trending' : '인기 저장소'}</h1>`));
      assert.ok(html.includes(`<title>${heading} · reporium</title>`));
      const periodNav = html.match(/<nav class="trending-periods"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert.ok(periodNav);
      assert.deepEqual([...periodNav.matchAll(/>([^<>]+)<\/a>/g)].map(match => match[1]), periodLabels);
      const scene = html.match(/<section class="sky-map"([^>]*)>([\s\S]*?)<\/section>/);
      assert.ok(scene, 'ranking pages render the map in their static HTML');
      const [, attributes, sceneMarkup] = scene;
      assert.match(attributes, /\bdata-sky-map\b/);
      assert.doesNotMatch(attributes, /\bhidden\b/);
      assert.doesNotMatch(sceneMarkup, /<(?:details|summary|button)\b|\baria-expanded=/);
      assert.match(sceneMarkup, /<h2 class="sky-caption" id="repository-map-title">[^<]+<\/h2>/);
      const emptyLabel = prefix ? 'No repositories to show' : '표시할 저장소가 없습니다';
      assert.ok(sceneMarkup.includes(`<p class="sky-map-empty" data-sky-map-empty>${emptyLabel}</p>`));
      const atlas = sceneMarkup.match(/<svg\b[^>]*\bdata-sky-atlas\b[^>]*>[\s\S]*?<\/svg>/)?.[0];
      assert.ok(atlas, 'the astronomical scene is visible even before JavaScript runs');
      assert.match(atlas, /aria-hidden="true"/);
      assert.match(atlas, /focusable="false"/);
      assert.match(atlas, /data-sky-orbit-tracks/);
      assert.match(atlas, /data-sky-constellation/);
      assert.match(atlas, /data-sky-star/);
      const backOrbit = atlas.indexOf('data-sky-orbit-back');
      const globe = atlas.indexOf('data-sky-globe');
      const frontOrbit = atlas.indexOf('data-sky-orbit-front');
      assert.ok(backOrbit !== -1 && backOrbit < globe && globe < frontOrbit,
        'the static map renders the globe between the back and front orbit paths');
      const chart = sceneMarkup.match(/<nav class="sky-chart"[^>]*>[\s\S]*?<\/nav>/)?.[0];
      assert.ok(chart);
      assert.match(chart, /aria-labelledby="repository-map-title"/);
      assert.doesNotMatch(chart, /data-sky-atlas/);
    }
    assert.doesNotMatch(all, /<h1\b[^>]*visually-hidden/);
    assert.deepEqual(ids(daily), ['second', '1234', 'first', 'third', '1235']);
    assert.deepEqual(ids(weekly), ['third', 'second', '1234', '1235']);
    assert.deepEqual(ids(monthly), ['first', 'third', '1234', '1235']);
    assert.deepEqual(ids(all), ['first', 'third', 'second']);
    const map = daily.match(/<nav class="sky-chart"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(map);
    assert.doesNotMatch(map, /class="sky-trace"|data-count=|<line\b/);
    const links = [...map.matchAll(/<a\b(?=[^>]*\bdata-sky-point\b)[^>]*>[\s\S]*?<\/a>/g)].map(([link]) => link);
    const expected = [['example', 'second'], ['source', 'recently-ranked'], ['example', 'first'], ['example', 'third']];
    assert.equal(links.length, expected.length);
    for (const [index, [owner, name]] of expected.entries()) {
      const link = links[index];
      const label = `#${index + 1} · ${owner}/${name}`;
      assert.ok(link.includes(`title="${label}"`));
      assert.ok(link.includes(`aria-label="${label}"`));
      assert.ok(link.includes(`href="/${prefix}repositories/${owner}/${name}/"`));
      assert.match(link, new RegExp(`data-sky-rank[^>]*>#${index + 1}<`));
      assert.match(link, new RegExp(`data-sky-owner[^>]*>${owner}<`));
      assert.match(link, new RegExp(`data-sky-name[^>]*>${name}<`));
      const pin = link.match(/<span\b(?=[^>]*\bdata-sky-pin\b)[^>]*>/)?.[0];
      assert.ok(pin, 'every projected pin belongs to its named repository link');
      assert.match(pin, /aria-hidden="true"/);
      assert.match(pin, /--pin-x:[^;]+;\s*--pin-y:[^;]+;\s*--pin-scale:/);
      assert.equal(link.includes('data-sky-leader'), index === 0);
      assert.doesNotMatch(link, /target=|new-tab-description/);
    }
    const monthlyMap = monthly.match(/<nav class="sky-chart"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(monthlyMap);
    assert.ok(monthlyMap.includes('aria-label="#4 · example/first"'));
    assert.match(monthlyMap, /data-sky-rank[^>]*>#4</);
    assert.doesNotMatch(monthlyMap, /data-sky-leader/);
    assert.doesNotMatch(all, /data-sky-map|data-sky-chart/);
    for (const html of [daily, weekly, monthly, all]) {
      assert.doesNotMatch(html, /href="[^"]*#analysis-heading"|class="row-introduction"|소개 보기|Read overview/);
      assert.match(html, /<input name="q" type="search" enterkeyhint="search"/);
      assert.doesNotMatch(html, /compare-heading|data-jump-to-comparison|data-compare=/);
      assert.match(html, /type="radio" name="category" value="ai"/);
      assert.match(html, /type="radio" name="subcategory" value="red-team"/);
      assert.match(html, /data-parent-category="security" hidden/);
      const nav = html.match(/<nav class="site-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
      assert.ok(nav);
      assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(match => match[1]), [
        `/${prefix}`, `/${prefix}repositories/`, `/${prefix}archive/`,
      ]);
      assert.match(html, /data-applied-filters[^>]*hidden/);
      assert.deepEqual(
        Array.from(html.matchAll(/data-remove-filter="([^"]+)"/g), match => match[1]),
        ['q', 'category', 'subcategory', 'language', 'license', 'topic', 'minStars', 'insight', 'forked'],
      );
    }
    assert.match(daily, /data-subject-count="codex">1</);
    assert.match(weekly, /data-subject-count="codex">0</);
    assert.match(daily, /data-subjects="[^"]*blue-team[^"]*"/);
    assert.match(daily, /data-subject-count="blue-team">1</);
    assert.match(monthly, /data-subject-count="blue-team">0</);
    assert.ok(daily.includes(`href="/${prefix}repositories/" data-catalog-destination`));
    for (const [html, route] of [[daily, ''], [weekly, 'weekly/'], [monthly, 'monthly/']]) {
      assert.ok(html.includes(`href="/${prefix}${route}" aria-current="page" data-trending-period`));
      assert.match(html, /datetime="2026-12-10T03:00:00Z"/);
      assert.match(html, /data-sort="trending"/);
      assert.doesNotMatch(html, /로컬 AI 분석|Local AI analysis/);
      const shortcuts = html.match(/<nav class="sky-chart"[^>]*>[\s\S]*?<\/nav>/)?.[0];
      assert.ok(shortcuts);
      assert.doesNotMatch(shortcuts, /sky-point-gain|data-sky-gain|data-stars-label|★|>\s*[+−-]\d/);
    }
    assert.match(daily, /class="trending-position".*?#<\/span>3<\/span>/s);
    const purpose = prefix ? 'The first detailed introduction.' : '첫 저장소의 자세한 소개입니다.';
    for (const summary of [purpose, prefix ? second.overview.summary.en : second.overview.summary.ko]) {
      assert.ok(daily.includes(`class="repository-description">${summary}</p>`));
    }
    for (const listing of [monthly, all]) {
      assert.ok(listing.includes(`class="repository-description">${purpose}</p>`));
    }
    for (const listing of [daily, weekly, monthly, all]) {
      assert.doesNotMatch(listing, /repository-connection-preview|파일 연결 예시|Example connection/);
      for (const [link] of listing.matchAll(/<a\b[^>]*href="\/[^"]*"[^>]*>/g)) {
        assert.doesNotMatch(link, /target="_blank"|new-tab-description/);
      }
    }
    assert.doesNotMatch(daily, /class="sky-coverage"/);
    assert.doesNotMatch(daily, /trending-change-recent/);
    const regular = daily.match(/<article[^>]+data-repository="first"[\s\S]*?<\/article>/)?.[0];
    assert.ok(regular);
    assert.match(regular, /<dl class="repository-highlights">/);
    assert.ok(regular.includes(`<dd>${prefix ? first.analysis.features.en : first.analysis.features.ko}</dd>`));
    assert.ok(regular.includes(`<dd>${prefix ? first.analysis.architecture.en : first.analysis.architecture.ko}</dd>`));
    assert.match(regular, /data-search="[^"]*Searches cached source files[^"]*workers\/index\.ts/);
    assert.match(regular, /data-connections="true"/);
    assert.match(regular, /class="trending-change" data-direction="down"[^>]*><span aria-hidden="true">↓1<\/span>/);
    assert.ok(regular.includes(prefix ? 'Compared with yesterday’s ranking' : '어제 순위 대비'));
    assert.ok(regular.includes(`class="repository-link" href="/${prefix}repositories/example/first/"`));
    assert.match(regular, /href="https:\/\/github\.com\/example\/first"[^>]*target="_blank"/);
    const overviewOnly = daily.match(/<article[^>]+data-repository="second"[\s\S]*?<\/article>/)?.[0];
    assert.ok(overviewOnly);
    assert.doesNotMatch(overviewOnly, /class="repository-highlights"/);
    assert.match(overviewOnly, /class="trending-change" data-direction="up"[^>]*><span aria-hidden="true">↑2<\/span>/);
    const trendingOnly = daily.match(/<article[^>]+data-repository="1234"[\s\S]*?<\/article>/)?.[0];
    assert.ok(trendingOnly?.includes(prefix ? 'A repository overview is being prepared.' : '저장소 소개를 준비 중입니다.'));
    assert.ok(trendingOnly?.includes('href="https://github.com/source/recently-ranked"'));
    assert.ok(trendingOnly?.includes(`class="repository-link" href="/${prefix}repositories/source/recently-ranked/"`));
    assert.match(trendingOnly, /class="trending-change" data-direction="new"[^>]*><span aria-hidden="true">NEW<\/span>/);
    assert.match(trendingOnly, /<dd>\+7<\/dd>/);
    assert.doesNotMatch(trendingOnly, /data-(compare|stars|observed)|<template>/);
    const unchanged = daily.match(/<article[^>]+data-repository="third"[\s\S]*?<\/article>/)?.[0];
    assert.ok(unchanged);
    assert.match(unchanged, /class="trending-change" data-direction="unchanged"[^>]*><span aria-hidden="true">-<\/span>/);
    assert.ok(unchanged.includes(prefix
      ? '<span class="visually-hidden">Compared with yesterday’s ranking · Rank unchanged</span>'
      : '<span class="visually-hidden">어제 순위 대비 · 순위 유지</span>'));
    const missingBaseline = daily.match(/<article[^>]+data-repository="1235"[\s\S]*?<\/article>/)?.[0];
    assert.ok(missingBaseline);
    assert.doesNotMatch(missingBaseline, /trending-change/);
    const pending = await page(`${prefix}repositories/source/recently-ranked`);
    assert.match(pending, /id="analysis-heading"/);
    assert.match(pending, /id="file-graph-heading"/);
    assert.match(pending, /href="https:\/\/github.com\/source\/recently-ranked"[^>]*target="_blank"/);
    assert.ok(pending.includes(prefix ? 'A file map is being prepared.' : '파일 연결도를 준비 중입니다.'));
    const forkRoute = 'href="https://github.com/reporium/renamed-fork"';
    assert.ok(daily.includes(forkRoute));
    const detail = await page(`${prefix}repositories/example/first`);
    assert.ok(detail.includes(prefix ? 'The first detailed introduction.' : '첫 저장소의 자세한 소개입니다.'));
    const sections = detail.match(/<nav class="detail-sections"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(sections?.includes('href="#analysis-heading"') && sections.includes('href="#history-heading"'));
    assert.ok(sections.includes('href="#file-graph-heading"'));
    assert.ok(detail.includes(forkRoute));
    assert.ok(detail.includes(`href="/${prefix}repositories/?category=ai"`));
    assert.ok(detail.includes(`href="/${prefix}repositories/?category=ai&amp;subcategory=codex"`));
    assert.ok(!weekly.includes(forkRoute));
    assert.ok(!(await page(`${prefix}repositories/example/second`)).includes(forkRoute));
    assert.ok(daily.includes(prefix ? 'Stars today' : '오늘 얻은 별'));
    assert.ok(daily.includes('<dd>+18</dd>'));
    assert.ok(!weekly.includes('class="period-stars"'));
    for (const [html, scope, expectedBadges] of [
      [weekly, prefix ? 'Compared with last week’s ranking' : '지난주 순위 대비', [
        ['third', 'up', '↑2'],
        ['second', 'unchanged', '-'],
        ['1234', 'new', 'NEW'],
      ]],
      [monthly, prefix ? 'Compared with last month’s ranking' : '지난달 순위 대비', [
        ['first', 'down', '↓2'],
        ['third', 'unchanged', '-'],
        ['1234', 'new', 'NEW'],
      ]],
    ]) {
      const badges = [];
      for (const [row, id] of html.matchAll(/<article[^>]+data-repository="([^"]+)"[\s\S]*?<\/article>/g)) {
        for (const [, direction, glyph] of row.matchAll(/class="trending-change" data-direction="([^"]+)"[^>]*><span aria-hidden="true">([^<]+)<\/span>/g)) {
          badges.push([id, direction, glyph]);
          assert.ok(row.includes(`<span class="visually-hidden">${scope} · `));
          if (direction === 'unchanged') {
            assert.ok(row.includes(`${scope} · ${prefix ? 'Rank unchanged' : '순위 유지'}</span>`));
          }
        }
      }
      assert.deepEqual(badges, expectedBadges);
      assert.doesNotMatch(html, /trending-change-recent|Compared with the last observation|직전 관측 대비/);
    }
    assert.doesNotMatch(all, /class="trending-change(?: |")/);
    assert.doesNotMatch(all, /class="trending-periods"/);
  }
});
