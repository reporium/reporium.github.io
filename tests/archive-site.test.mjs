import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parse } from 'parse5';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const project = import.meta.dirname + '/..';

test('the Pages workflow passes packaged data paths only to the Astro build', async () => {
  const workflow = await readFile(join(project, '.github/workflows/pages.yml'), 'utf8');
  const steps = workflow.split('\n      - ');
  for (const [key, path] of Object.entries({
    REPORIUM_CATALOG_PATH: 'data/catalog.json',
    REPORIUM_ARCHIVE_DIR: 'data/archive',
  })) {
    const uses = steps.filter((step) => step.includes(key));
    assert.equal(uses.length, 1);
    const lines = uses[0].split('\n');
    assert.ok(lines.includes('        run: npm run build'));
    assert.ok(lines.includes('          ' + key + ': ${{ github.workspace }}/' + path));
  }
});

test('the Pages workflow publishes only an approved push or manual run at the main tip', async () => {
  const workflow = await readFile(join(project, '.github/workflows/pages.yml'), 'utf8');
  assert.ok(workflow.includes('\n  push:\n    branches: [main]\n'));
  assert.ok(workflow.includes('\n  pull_request:\n    branches: [main]\n'));
  assert.ok(workflow.includes('\n  workflow_dispatch:\n'));
  const upload = workflow.match(/\n {8}id: upload\n {8}if: >-\n([\s\S]+?)\n {8}uses:/u);
  const deploy = workflow.match(/\n {2}deploy:\n {4}needs: build\n {4}if: >-\n([\s\S]+?)\n {4}runs-on:/u);
  assert.ok(upload);
  assert.ok(deploy);
  const publishingConditions = [
    "(github.event_name == 'push' || github.event_name == 'workflow_dispatch')",
    "github.repository == 'reporium/reporium.github.io'",
    "github.ref == 'refs/heads/main'",
    "vars.REPORIUM_WRITES_ENABLED == 'true'",
    "vars.REPORIUM_PAGES_PUBLISH_ENABLED == 'true'",
  ];
  assert.deepEqual(upload[1].trim().split(/\s+&&\s+/u), publishingConditions);
  assert.deepEqual(deploy[1].trim().split(/\s+&&\s+/u), [
    "needs.build.outputs.pages-artifact != ''",
    ...publishingConditions,
  ]);
  assert.match(workflow, /main_ref=\$\(git ls-remote --exit-code https:\/\/github\.com\/reporium\/reporium\.github\.io\.git refs\/heads\/main\)/u);
  const currentTipGuard = 'if [[ "$main_sha" != "$GITHUB_SHA" ]]; then';
  assert.ok(workflow.includes(currentTipGuard));
  assert.ok(workflow.indexOf(currentTipGuard) < workflow.indexOf('uses: actions/deploy-pages@'));
});

test('published versions preserve old descriptions and source graphs when the current catalog changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'reporium-archive-'));
  try {
    const app = join(directory, 'site');
    await mkdir(app);
    for (const file of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
      await cp(join(project, file), join(app, file), { recursive: true });
    }
    await symlink(join(project, 'node_modules'), join(app, 'node_modules'), 'dir');
    const archive = join(app, 'data/archive');
    await mkdir(join(archive, 'objects'), { recursive: true });
    await mkdir(join(archive, 'releases'));
    const old = {
      id: '123', owner: 'example', name: 'preserved', language: 'TypeScript', license: 'MIT', topics: [],
      stars: 10, forks: 1, observedAt: '2026-12-09T00:00:00.000Z', history: [{ at: '2026-12-08T23:00:00.000Z', stars: 5 }],
      managedFork: { id: '1000', name: 'previous-fork-name' },
      description: { ko: '처음 공개된 소개', en: '<script>old published description</script>' }, analysis: null,
      fileGraph: { sourceCommit: 'a'.repeat(40), filesScanned: 1, partial: true, edges: [
        { source: 'src/main.ts', target: 'src/render.ts', kind: 'import', line: 2 },
      ] },
    };
    const ranking = { windowHours: 1, baselineToleranceHours: 0.1, eligible: 1, observed: 1 };
    // Use the catalog's actual formula metadata contract.
    const fallback = JSON.parse(await readFile(join(project, 'src/data/catalog.json'), 'utf8'));
    const oldCatalog = {
      ...fallback, generatedAt: '2026-12-09T00:01:00.000Z', ranking: { ...fallback.ranking, ...ranking }, repositories: [old],
      trending: { daily: { observedAt: old.observedAt, entries: [
        { id: '987', position: 1, owner: 'source', name: 'ranked-only', stars: 12 },
        { id: old.id, position: 2, stars: 10 },
      ] } },
    };
    const object = JSON.stringify(old) + '\n';
    const version = createHash('sha256').update(object).digest('hex');
    const release = createHash('sha256').update(JSON.stringify(oldCatalog) + '\n').digest('hex');
    await writeFile(join(archive, 'objects', version + '.json'), object);
    await writeFile(join(archive, 'releases', release + '.json'), JSON.stringify({ ...oldCatalog, repositories: [version] }));
    await writeFile(join(archive, 'index.json'), JSON.stringify({
      schemaVersion: 1,
      releases: [{ id: release, releaseId: 'scheduled-20261209T000000Z', generatedAt: oldCatalog.generatedAt, count: 1 }],
      repositories: [{ id: '123', owner: 'example', name: 'preserved', versions: [{ hash: version, publishedAt: oldCatalog.generatedAt }] }],
    }));
    const catalogPath = join(app, 'data/catalog.json');
    const current = {
      ...old, id: '456', name: 'current',
      description: { ko: '현재 카탈로그의 저장소입니다.', en: 'A repository in the current catalog.' },
    };
    delete current.managedFork;
    const managedForks = [
      { id: '1000', name: 'preserved-fork', upstreamId: '123' },
      { id: '1001', name: 'standalone-copy', upstreamId: '789' },
    ];
    const currentCatalog = JSON.stringify({ ...oldCatalog, generatedAt: '2026-12-10T00:00:00.000Z', repositories: [current], trending: undefined, managedForks });
    await writeFile(catalogPath, currentCatalog);
    const env = { ...process.env, REPORIUM_CATALOG_PATH: catalogPath, REPORIUM_ARCHIVE_DIR: archive };
    const build = () => exec(process.execPath, [join(project, 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: app, env, timeout: 60_000 });
    await build();
    await exec(process.execPath, [join(project, 'scripts/verify-site.mjs')], { cwd: app, env, timeout: 60_000 });
    for (const locale of ['', 'en/']) {
      const path = join(app, 'dist', locale);
      const live = await readFile(join(path, 'repositories/example/current/index.html'), 'utf8');
      assert.ok(live.includes(current.description[locale === 'en/' ? 'en' : 'ko']));
      const detail = await readFile(join(path, 'archive/repositories/123', version, 'index.html'), 'utf8');
      const retained = await readFile(join(path, 'repositories/example/preserved/index.html'), 'utf8');
      const releasePage = await readFile(join(path, 'archive/releases', release, 'index.html'), 'utf8');
      assert.ok(live.includes(`class="section-meta detail-back" href="/${locale}repositories/">`));
      assert.ok(detail.includes(`class="section-meta detail-back" href="/${locale}archive/#saved-repositories">`));
      assert.ok(retained.includes(`class="section-meta detail-back" href="/${locale}archive/#saved-repositories">`));
      assert.ok(releasePage.includes(`class="section-meta archive-back" href="/${locale}archive/#saved-releases">`));
      assert.match(detail, /src\/main\.ts/);
      assert.ok(detail.includes(`/blob/${'a'.repeat(40)}/src/main.ts#L2`));
      assert.match(retained, /file-graph-heading/);
      assert.match(retained, /class="saved-notice"/);
      assert.ok(retained.includes('+5'));
      assert.doesNotMatch(retained, /data-current-repository/);
      assert.doesNotMatch(detail, /data-current-repository/);
      const directory = await readFile(join(path, 'archive/index.html'), 'utf8');
      assert.match(directory, /data-archive-search/);
      assert.match(directory, /<a href="#managed-forks">/);
      assert.match(directory, /id="saved-repositories" tabindex="-1"/);
      assert.match(directory, /data-search="example\/preserved typescript mit /);
      assert.ok(directory.indexOf('id="managed-forks"') < directory.indexOf('id="saved-repositories"'));
      assert.match(directory, /class="archive-fork-link" href="https:\/\/github\.com\/reporium\/preserved-fork"[^>]*target="_blank" rel="noopener noreferrer"/);
      assert.match(directory, /class="archive-fork-link" href="https:\/\/github\.com\/reporium\/standalone-copy"[^>]*target="_blank" rel="noopener noreferrer"/);
      assert.ok(directory.includes(`class="archive-fork-record" href="/${locale}archive/repositories/123/${version}/"`));
      assert.match(directory, /class="archive-fork-summary">/);
      const forkList = directory.slice(directory.indexOf('class="archive-fork-list"'), directory.indexOf('id="saved-repositories"'));
      assert.match(forkList, locale === 'en/' ? /old published description/ : /처음 공개된 소개/);
      assert.match(forkList, /class="archive-fork-meta"><span class="repo-language">TypeScript<\/span><div class="license-tip"[^>]*><button[^>]*popovertarget="license-fork-[^"]+"[^>]*>MIT/);
      assert.match(directory, /id="license-saved-123" popover="auto" role="dialog"[^>]*data-license-panel/);
      assert.doesNotMatch(directory, /previous-fork-name/);
      if (locale === 'en/') {
        assert.match(directory, />1 repository<\/p>/);
        assert.match(releasePage, / · 1 repository<\/p>/);
      }
      assert.ok(releasePage.includes(`/archive/releases/${release}/repositories/123/`));
      assert.ok(releasePage.includes('href="https://github.com/source/ranked-only"'));
      assert.match(releasePage, /<li value="1">[^<]*<a[^>]*>source\/ranked-only<\/a><span>\+12 ★<\/span>/);
      const contextual = await readFile(join(path, 'archive/releases', release, 'repositories/123/index.html'), 'utf8');
      assert.ok(contextual.includes(`class="section-meta detail-back" href="/${locale}archive/releases/${release}/">`));
      assert.ok(contextual.includes('+5'));
      assert.ok(contextual.includes('metric-growth'));
      const nodes = [live, detail, retained, directory, releasePage, contextual].map((html) => parse(html));
      while (nodes.length) {
        const node = nodes.pop();
        assert.ok(node.tagName !== 'script' || !node.childNodes?.some((child) => child.value?.includes('old published description')));
        if (node.tagName === 'a') {
          const attributes = new Map(node.attrs.map(({ name, value }) => [name, value]));
          const href = attributes.get('href');
          if (href?.startsWith('https://github.com/')) {
            assert.equal(attributes.get('target'), '_blank', href);
            assert.equal(attributes.get('rel'), 'noopener noreferrer', href);
          } else {
            assert.equal(attributes.has('target'), false, href);
            assert.notEqual(attributes.get('aria-describedby'), 'new-tab-description', href);
          }
        }
        nodes.push(...(node.childNodes ?? []));
      }
    }
    const download = JSON.parse(await readFile(join(app, 'dist/archive/data', release + '.json'), 'utf8'));
    assert.equal(download.repositories[0].stars, 10);
    assert.equal(download.repositories[0].fileGraph.edges[0].target, 'src/render.ts');
    const restored = {
      ...current,
      id: old.id,
      name: old.name,
      description: { ko: '다시 수집한 저장소 소개', en: 'Recently collected repository introduction.' },
    };
    await writeFile(catalogPath, JSON.stringify({ ...JSON.parse(currentCatalog), repositories: [restored] }));
    await build();
    const restoredDirectory = await readFile(join(app, 'dist/archive/index.html'), 'utf8');
    const restoredForks = restoredDirectory.slice(restoredDirectory.indexOf('class="archive-fork-list"'), restoredDirectory.indexOf('id="saved-repositories"'));
    assert.match(restoredForks, /다시 수집한 저장소 소개/);
    assert.match(restoredForks, /class="archive-fork-record" href="\/repositories\/example\/preserved\/" aria-label="[^"]+">현재 저장소 보기<\/a>/);
    const restoredSaved = await readFile(join(app, 'dist/archive/repositories/123', version, 'index.html'), 'utf8');
    assert.match(restoredSaved, /<a data-current-repository href="\/repositories\/example\/preserved\/">/);
    assert.match(restoredDirectory.slice(restoredDirectory.indexOf('id="saved-repositories"')), /처음 공개된 소개/);
    await writeFile(catalogPath, currentCatalog);
    // A validly shaped replacement cannot reuse the old content-addressed URL.
    await writeFile(join(archive, 'objects', version + '.json'), JSON.stringify({ ...old, stars: 100 }));
    await assert.rejects(build(), /checksum mismatch/);
    await rm(join(archive, 'objects'), { recursive: true });
    await assert.rejects(build(), /ENOENT/);
    await rm(join(archive, 'releases'), { recursive: true });
    await writeFile(join(archive, 'index.json'), JSON.stringify({ schemaVersion: 1, repositories: [], releases: [] }));
    await build();
    const noHistory = await readFile(join(app, 'dist/archive/index.html'), 'utf8');
    assert.match(noHistory, /https:\/\/github\.com\/reporium\/standalone-copy/);
    for (const invalid of [
      [{ ...managedForks[0], name: 'reporium.github.io' }],
      [{ ...managedForks[0], name: '../private' }],
      [{ ...managedForks[0], upstreamId: '1000' }],
      [managedForks[0], { ...managedForks[1], name: 'Preserved-Fork' }],
      [{ ...managedForks[0], privateField: true }],
    ]) {
      await writeFile(catalogPath, JSON.stringify({ ...JSON.parse(currentCatalog), managedForks: invalid }));
      await assert.rejects(build(), /managedForks/);
    }
    await writeFile(catalogPath, currentCatalog);
    await rm(join(archive, 'index.json'));
    await assert.rejects(build(), /ENOENT/);
    await writeFile(join(archive, 'index.json'), JSON.stringify({ schemaVersion: 1, repositories: [], releases: [] }));
    await rm(catalogPath);
    await assert.rejects(build(), /Unable to open the catalog export/);
    await writeFile(catalogPath, '{}');
    await assert.rejects(build(), /catalog/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
