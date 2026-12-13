import { lstat, readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { parse } from 'parse5';

const dist = 'dist';
const site = new URL('https://reporium.github.io/');
const maximumBytes = 800_000_000;
const requiredLanguages = new Map([
  ['index.html', 'ko'],
  ['weekly/index.html', 'ko'],
  ['monthly/index.html', 'ko'],
  ['repositories/index.html', 'ko'],
  ['analysis/index.html', 'ko'],
  ['en/index.html', 'en'],
  ['en/weekly/index.html', 'en'],
  ['en/monthly/index.html', 'en'],
  ['en/repositories/index.html', 'en'],
  ['en/analysis/index.html', 'en'],
  ['404.html', 'ko'],
]);
const rankingPages = new Map([
  ['index.html', 'daily'],
  ['weekly/index.html', 'weekly'],
  ['monthly/index.html', 'monthly'],
  ['en/index.html', 'daily'],
  ['en/weekly/index.html', 'weekly'],
  ['en/monthly/index.html', 'monthly'],
]);
const observationPath = 'observations.json';
const revisionPattern = /^[a-f0-9]{64}$/u;
const textExtensions = new Set(['.css', '.html', '.js', '.json', '.svg', '.txt', '.xml']);
const binaryExtensions = new Set(['.avif', '.ico', '.jpeg', '.jpg', '.png', '.webp', '.woff', '.woff2']);
const credentialPatterns = [
  /\b(?:gh[pousr]_[a-z\d]{36,}|github_pat_[a-z\d_]{22,})\b/i,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:postgres(?:ql)?|redis(?:s)?|https?):\/\/[^\s/:@]+:[^\s/@]+@/i,
];

async function inventory(directory, files, parent = '') {
  if (!(await lstat(directory)).isDirectory()) {
    throw new Error('The Pages artifact must be a directory.');
  }

  for (const name of await readdir(directory)) {
    const relativePath = `${parent}${name}`;
    if (!/^[\p{L}\p{N}_~-][\p{L}\p{N}._-]*$/u.test(name) || credentialPatterns.some((pattern) => pattern.test(name))) {
      throw new Error('The Pages artifact contains an unsafe file or directory name.');
    }

    const path = join(directory, name);
    const entry = await lstat(path);
    if (entry.isDirectory()) {
      await inventory(path, files, `${relativePath}/`);
      continue;
    }

    const extension = extname(name).toLowerCase();
    if (!entry.isFile() || entry.nlink > 1 || !(textExtensions.has(extension) || binaryExtensions.has(extension))) {
      throw new Error(`Unexpected Pages artifact entry ${relativePath}.`);
    }
    files.set(relativePath, { extension, bytes: entry.size });
  }
}

function inspectHtml(source, path) {
  const links = [];
  const ids = new Set();
  const nodes = [parse(source)];
  let language;
  const rankingCatalogs = [];

  while (nodes.length > 0) {
    const node = nodes.pop();
    for (const child of node.childNodes ?? []) {
      nodes.push(child);
    }
    if (node.tagName === 'base') {
      throw new Error(`Unexpected HTML base element in ${path}.`);
    }
    if (node.content) {
      nodes.push(node.content);
    }
    if (node.tagName === 'section' && node.attrs.some(({ name }) => name === 'data-catalog')) {
      const attributes = new Map(node.attrs.map(({ name, value }) => [name, value]));
      rankingCatalogs.push({
        view: attributes.get('data-view'),
        revision: attributes.get('data-live-revision'),
      });
    }
    for (const { name, value } of node.attrs ?? []) {
      if (node.tagName === 'html' && name === 'lang') {
        language = value;
      }
      if (name === 'id') {
        ids.add(value);
      }
      if (name === 'href' || name === 'src' || name === 'poster' || name === 'action') {
        links.push(value);
      }
      if (name === 'srcset') {
        for (const candidate of value.split(',')) {
          links.push(candidate.trim().split(/\s+/, 1)[0]);
        }
      }
    }
  }

  const required = requiredLanguages.get(path);
  if ((required && language !== required) || (language !== 'ko' && language !== 'en')) {
    throw new Error(`Missing or incorrect HTML language in ${path}.`);
  }
  return { links, ids, rankingCatalogs };
}

function verifyObservationVersions(payload, documents) {
  const periods = new Set(rankingPages.values());
  const versions = payload?.observations;
  if (payload?.schemaVersion !== 1 || Object.keys(payload).length !== 2
    || !versions || Object.keys(versions).length !== periods.size
    || [...periods].some((period) => typeof versions[period] !== 'string'
      || !revisionPattern.test(versions[period]))) {
    throw new Error('Invalid public observation revisions.');
  }

  for (const [path, period] of rankingPages) {
    const catalogs = documents.get(path)?.rankingCatalogs;
    if (catalogs?.length !== 1 || catalogs[0].view !== period || catalogs[0].revision !== versions[period]) {
      throw new Error(`Mismatched public observation revision in ${path}.`);
    }
  }
}

function verifyLink(reference, source, files, documents) {
  const route = source.replace(/(^|\/)index\.html$/, '$1');
  const link = new URL(reference, new URL(route, site));
  if (link.username || link.password) {
    throw new Error(`Credential-bearing URL in ${source}.`);
  }
  if (!['https:', 'mailto:', 'tel:'].includes(link.protocol)) {
    throw new Error(`Unexpected link protocol in ${source}.`);
  }
  if (link.origin !== site.origin) {
    return;
  }

  const target = decodeURIComponent(link.pathname.slice(1));
  const index = `${target}${target && !target.endsWith('/') ? '/' : ''}index.html`;
  const path = files.has(target) ? target : index;
  if (!files.has(path)) {
    throw new Error(`Broken internal link or asset in ${source}.`);
  }

  const ids = documents.get(path)?.ids;
  if (ids && link.hash && !ids.has(decodeURIComponent(link.hash.slice(1)))) {
    throw new Error(`Broken HTML fragment in ${source}.`);
  }
}

async function verifySite() {
  const files = new Map();
  await inventory(dist, files);
  for (const path of requiredLanguages.keys()) {
    if (!files.has(path)) {
      throw new Error(`Missing required Pages artifact ${path}.`);
    }
  }
  if (!files.has(observationPath) || files.get(observationPath).bytes > 1024) {
    throw new Error('Missing or oversized public observation revisions.');
  }

  const totalBytes = Array.from(files.values()).reduce((sum, entry) => sum + entry.bytes, 0);
  if (totalBytes >= maximumBytes) {
    throw new Error('The Pages artifact must stay below 800 MB.');
  }

  const documents = new Map();
  let observationFeed;
  for (const [path, { extension }] of files) {
    if (!textExtensions.has(extension)) {
      continue;
    }
    const source = await readFile(join(dist, path), 'utf8');
    if (credentialPatterns.some((pattern) => pattern.test(source))) {
      throw new Error(`Possible credential in Pages artifact ${path}.`);
    }
    if (extension === '.json') {
      try {
        const parsed = JSON.parse(source);
        if (path === observationPath) observationFeed = parsed;
      } catch { throw new Error(`Invalid public JSON in ${path}.`); }
    }
    if (extension === '.html') {
      documents.set(path, inspectHtml(source, path));
    }
  }

  for (const [path, { links }] of documents) {
    for (const reference of links) {
      verifyLink(reference, path, files, documents);
    }
  }
  verifyObservationVersions(observationFeed, documents);

  console.log(`Verified ${documents.size} static pages and ${files.size} files (${totalBytes.toLocaleString('en-US')} bytes).`);
}

try {
  await verifySite();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Pages artifact verification failed.');
  process.exitCode = 1;
}
