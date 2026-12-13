import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const verifier = fileURLToPath(new URL('../scripts/verify-site.mjs', import.meta.url));
const pageLanguages = {
  'index.html': 'ko',
  'weekly/index.html': 'ko',
  'monthly/index.html': 'ko',
  'repositories/index.html': 'ko',
  'analysis/index.html': 'ko',
  'en/index.html': 'en',
  'en/weekly/index.html': 'en',
  'en/monthly/index.html': 'en',
  'en/repositories/index.html': 'en',
  'en/analysis/index.html': 'en',
  '404.html': 'ko',
};
const rankingPages = {
  'index.html': 'daily',
  'weekly/index.html': 'weekly',
  'monthly/index.html': 'monthly',
  'en/index.html': 'daily',
  'en/weekly/index.html': 'weekly',
  'en/monthly/index.html': 'monthly',
};
const observations = { daily: 'a'.repeat(64), weekly: 'b'.repeat(64), monthly: 'c'.repeat(64) };

function rankingMarker(path, revision = observations[rankingPages[path]]) {
  const view = rankingPages[path];
  return view ? `<section data-catalog data-view="${view}" data-live-revision="${revision}"></section>` : '';
}

async function siteFixture(testContext) {
  const cwd = await mkdtemp(join(tmpdir(), 'reporium-pages-'));
  testContext.after(() => rm(cwd, { recursive: true, force: true }));
  const dist = join(cwd, 'dist');
  const write = async (path, contents) => {
    const target = join(dist, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents);
  };

  for (const [path, language] of Object.entries(pageLanguages)) {
    await write(path, `<!doctype html><html lang="${language}"><main id="start"></main>${rankingMarker(path)}</html>`);
  }
  await write('observations.json', JSON.stringify({ schemaVersion: 1, observations }));

  return {
    dist,
    write,
    verify: () => spawnSync(process.execPath, [verifier], { cwd, encoding: 'utf8' }),
  };
}

test('validates localized routes and internal assets at the domain root', async (t) => {
  const { verify, write } = await siteFixture(t);
  await write('index.html', `<html lang="ko"><a href="/en/#start">English</a><a href="/weekly/">이번 주</a><link rel="stylesheet" href="/_astro/main.css">${rankingMarker('index.html')}</html>`);
  await write('_astro/main.css', 'body {}');
  const result = verify();

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Verified 11 static pages and 13 files/);
});

test('requires matching published observation revisions in every ranked route', async (t) => {
  const { verify, write, dist } = await siteFixture(t);
  await write('observations.json', JSON.stringify({ schemaVersion: 1, observations: { ...observations, daily: 'invalid' } }));
  assert.match(verify().stderr, /Invalid public observation revisions/);
  await write('observations.json', JSON.stringify({ schemaVersion: 1, observations }));
  await write('en/weekly/index.html', `<html lang="en">${rankingMarker('en/weekly/index.html', observations.daily)}</html>`);
  assert.match(verify().stderr, /Mismatched public observation revision in en\/weekly\/index\.html/);
  await rm(join(dist, 'observations.json'));
  assert.match(verify().stderr, /Missing or oversized public observation revisions/);
});

test('requires both localized analysis pages', async (t) => {
  const { dist, verify } = await siteFixture(t);
  await rm(join(dist, 'en/analysis/index.html'));
  const result = verify();

  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /Missing required Pages artifact en\/analysis\/index\.html/);
});

test('rejects invalid localized pages, links, and credentials during publication', async (t) => {
  const { verify, write } = await siteFixture(t);
  const mockCredential = `ghp_${'z'.repeat(36)}`;
  const cases = [
    ['<html lang="en">', /incorrect HTML language/],
    ['<html lang="ko"><a href="/reporium/en/">English</a>', /Broken internal link/],
    ['<html lang="ko"><a href="/en/#missing">English</a>', /Broken HTML fragment/],
    ['<html lang="ko"><a href="javascript:void(0)">Invalid</a>', /Unexpected link protocol/],
    [`<html lang="ko">${mockCredential}`, /Possible credential/],
  ];

  for (const [document, diagnostic] of cases) {
    await write('index.html', document);
    const result = verify();

    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, diagnostic);
    assert.ok(!result.stderr.includes(mockCredential));
  }
});

test('rejects symlinks and oversized artifacts before packaging', async (t) => {
  const { dist, verify, write } = await siteFixture(t);
  const linkedPage = join(dist, 'linked.html');
  await symlink('index.html', linkedPage);
  const linkedResult = verify();

  assert.equal(linkedResult.status, 1);
  assert.match(linkedResult.stderr, /Unexpected Pages artifact entry linked\.html/);
  await rm(linkedPage);

  await write('oversize.png', '');
  await truncate(join(dist, 'oversize.png'), 800_000_000);
  const oversizedResult = verify();

  assert.equal(oversizedResult.status, 1);
  assert.match(oversizedResult.stderr, /below 800 MB/);
});

test('downloadable publication JSON is checked for syntax and credentials', async (t) => {
  const { verify, write } = await siteFixture(t);
  await write('archive/data/record.json', JSON.stringify({ repositories: [{ id: '123', stars: 10 }] }));
  assert.equal(verify().status, 0);
  await write('archive/data/record.json', '{broken');
  assert.match(verify().stderr, /Invalid public JSON/);
  await write('archive/data/record.json', JSON.stringify({ password: 'postgresql://test:secret@127.0.0.1/db' }));
  assert.match(verify().stderr, /Possible credential/);
});
