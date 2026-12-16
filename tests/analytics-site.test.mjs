import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { parse } from 'parse5';

const exec = promisify(execFile);
const project = join(import.meta.dirname, '..');
const fixtureId = 'G-TEST123456';

function nodes(root) {
  return [root, ...(root.childNodes ?? []).flatMap(nodes)];
}

function attribute(node, name) {
  return node.attrs?.find((entry) => entry.name === name)?.value;
}

test('the static site exposes bilingual analytics preferences only for a valid GA4 measurement ID', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'reporium-analytics-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const app = join(directory, 'site');
  await mkdir(app);
  for (const file of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    await cp(join(project, file), join(app, file), { recursive: true });
  }
  await symlink(join(project, 'node_modules'), join(app, 'node_modules'), 'dir');

  const env = { ...process.env };
  delete env.PUBLIC_GA_MEASUREMENT_ID;
  delete env.GITHUB_ACTIONS;
  delete env.REPORIUM_ARCHIVE_DIR;
  const readPage = async (path) =>
    nodes(parse(await readFile(join(app, 'dist', path), 'utf8')));

  const build = async (id, extraEnv = {}) => {
    const buildEnv = {
      ...env,
      ...extraEnv,
      ASTRO_TELEMETRY_DISABLED: '1',
      REPORIUM_CATALOG_PATH: join(app, 'src/data/catalog.json'),
    };
    if (id !== undefined) buildEnv.PUBLIC_GA_MEASUREMENT_ID = id;
    await exec(process.execPath, [join(project, 'node_modules/astro/bin/astro.mjs'), 'build'], {
      cwd: app, env: buildEnv, timeout: 60_000,
    });
    return Promise.all(['index.html', 'en/index.html'].map(readPage));
  };

  for (const id of [undefined, 'G-injected<markup>']) {
    for (const page of await build(id)) {
      assert.equal(page.some((node) => attribute(node, 'data-analytics-id') !== undefined), false);
      assert.equal(page.some((node) => /googletagmanager\.com/u.test(attribute(node, 'src') ?? '')), false);
    }
  }

  const siteEnvironment = {
    GITHUB_ACTIONS: 'true',
    GITHUB_REPOSITORY: 'reporium/reporium.github.io',
    GITHUB_REF: 'refs/heads/main',
  };
  for (const page of await build(undefined, { ...siteEnvironment, GITHUB_EVENT_NAME: 'pull_request' })) {
    assert.equal(page.some((node) => attribute(node, 'data-analytics-id') !== undefined), false);
  }
  for (const page of await build(undefined, { ...siteEnvironment, GITHUB_EVENT_NAME: 'push' })) {
    assert.equal(page.filter((node) => attribute(node, 'data-analytics-id') === 'G-DPWKFG02E6').length, 1);
  }

  const pages = await build(fixtureId);
  for (const [index, language] of ['ko', 'en'].entries()) {
    const page = pages[index];
    const html = page.find((node) => node.tagName === 'html');
    assert.equal(attribute(html, 'lang'), language);
    const preferences = page.filter((node) => attribute(node, 'data-analytics-id') !== undefined);
    assert.equal(preferences.length, 1);
    assert.equal(attribute(preferences[0], 'data-analytics-id'), fixtureId);
    const copy = nodes(preferences[0]).filter((node) => node.nodeName === '#text')
      .map((node) => node.value).join(' ').trim();
    if (language === 'ko') assert.match(copy, /[가-힣]/u);
    else assert.doesNotMatch(copy, /[가-힣]/u);
    assert.match(copy, /Google Analytics/u);
    assert.equal(page.some((node) => ['script', 'link'].includes(node.tagName)
      && /googletagmanager\.com/u.test(attribute(node, 'src') ?? attribute(node, 'href') ?? '')), false);

    const privacyPath = language === 'ko' ? '/privacy/' : '/en/privacy/';
    assert.ok(nodes(preferences[0]).some((node) =>
      node.tagName === 'a' && attribute(node, 'href') === privacyPath));
    const disclosure = await readPage(privacyPath.slice(1) + 'index.html');
    const canonical = disclosure.find((node) => attribute(node, 'rel') === 'canonical');
    assert.equal(attribute(canonical, 'href'), 'https://reporium.github.io' + privacyPath);
    for (const [alternateLocale, url] of [['ko', '/privacy/'], ['en', '/en/privacy/']]) {
      const alternate = disclosure.find((node) => attribute(node, 'hreflang') === alternateLocale);
      assert.equal(attribute(alternate, 'href'), 'https://reporium.github.io' + url);
    }
  }
});
