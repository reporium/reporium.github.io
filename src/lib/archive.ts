import { createHash } from 'node:crypto';
import { constants, closeSync, fstatSync, lstatSync, openSync, readSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { parseCatalog, parseRepository, type Catalog, type Repository, type Ranking } from './catalog';
import type { Locale } from './i18n';

type Version = { hash: string; publishedAt: string; repository: Repository };
export type SavedRepository = { id: string; owner: string; name: string; versions: Version[] };
export type SavedRelease = { id: string; releaseId: string; generatedAt: string; count: number; catalog: Catalog };
type Archive = { repositories: SavedRepository[]; releases: SavedRelease[] };
const digest = /^[a-f0-9]{64}$/;
const identifier = /^[1-9][0-9]{0,18}$/;
const maximumBytes = 32 * 1024 * 1024;
const savedRankings = new Map<string, Ranking>();

function record(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid archive object.');
  return input as Record<string, unknown>;
}

function list(input: unknown, maximum: number): unknown[] {
  if (!Array.isArray(input) || input.length > maximum) throw new Error('Invalid archive list.');
  return input;
}

function time(input: unknown): string {
  if (typeof input !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(input) || !Number.isFinite(Date.parse(input))) {
    throw new Error('Invalid archive timestamp.');
  }
  return input;
}

function hash(input: unknown): string {
  if (typeof input !== 'string' || !digest.test(input)) throw new Error('Invalid archive digest.');
  return input;
}

function read(root: string, relative: string): Buffer {
  const descriptor = openSync(join(root, relative), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const metadata = fstatSync(descriptor);
    if (!metadata.isFile() || metadata.size < 1 || metadata.size > maximumBytes) throw new Error('Invalid archive file.');
    const buffer = Buffer.alloc(metadata.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const read = readSync(descriptor, buffer, offset, buffer.length - offset, null);
      if (read === 0) break;
      offset += read;
    }
    if (offset !== metadata.size) throw new Error('Archive changed while reading.');
    return buffer.subarray(0, offset);
  } finally {
    closeSync(descriptor);
  }
}

function json(bytes: Buffer): unknown {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

function load(): Archive {
  const root = process.env.REPORIUM_ARCHIVE_DIR;
  if (root === undefined) return { repositories: [], releases: [] };
  if (!isAbsolute(root)) throw new Error('REPORIUM_ARCHIVE_DIR must be absolute.');
  if (!lstatSync(root).isDirectory()) throw new Error('Archive root must be a regular directory.');
  // Git omits empty directories. Referenced files are still required by boundedRead below.
  for (const name of ['objects', 'releases']) {
    const directory = lstatSync(join(root, name), { throwIfNoEntry: false });
    if (directory && !directory.isDirectory()) throw new Error('Archive directories must be regular directories.');
  }
  let bytesRead = 0;
  function boundedRead(relative: string) {
    const bytes = read(root!, relative);
    bytesRead += bytes.length;
    if (bytesRead > maximumBytes) throw new Error('Public archive exceeds the build input budget.');
    return bytes;
  }
  const index = record(json(boundedRead('index.json')));
  if (index.schemaVersion !== 1) throw new Error('Unsupported archive schema.');
  const objects = new Map<string, { raw: unknown; repository: Repository }>();
  function object(version: string) {
    const existing = objects.get(version);
    if (existing) return existing;
    const bytes = boundedRead(`objects/${version}.json`);
    if (createHash('sha256').update(bytes).digest('hex') !== version) throw new Error('Archive object checksum mismatch.');
    const raw = json(bytes);
    const entry = { raw, repository: parseRepository(raw) };
    objects.set(version, entry);
    return entry;
  }
  const seen = new Set<string>();
  const repositories = list(index.repositories, 10_000).map((value): SavedRepository => {
    const entry = record(value);
    if (typeof entry.id !== 'string' || !identifier.test(entry.id) || seen.has(entry.id)) throw new Error('Invalid archived repository identity.');
    seen.add(entry.id);
    const versionsSeen = new Set<string>();
    const versions = list(entry.versions, 10_000).map((value): Version => {
      const version = record(value);
      const key = hash(version.hash);
      const publishedAt = time(version.publishedAt);
      const repository = object(key).repository;
      if (versionsSeen.has(key) || repository.id !== entry.id || Date.parse(repository.observedAt) > Date.parse(publishedAt)) {
        throw new Error('Inconsistent archived repository version.');
      }
      versionsSeen.add(key);
      return { hash: key, publishedAt, repository };
    });
    const latest = versions[0]?.repository;
    if (!latest || latest.owner !== entry.owner || latest.name !== entry.name) throw new Error('Invalid archive repository name.');
    return { id: entry.id, owner: latest.owner, name: latest.name, versions };
  });
  const releasesSeen = new Set<string>();
  const releases = list(index.releases, 100).map((value): SavedRelease => {
    const entry = record(value);
    const id = hash(entry.id);
    if (releasesSeen.has(id) || typeof entry.releaseId !== 'string' || !/^scheduled-\d{8}T\d{6}Z(?:-g\d{19})?$/.test(entry.releaseId)) throw new Error('Invalid archived release identity.');
    releasesSeen.add(id);
    const manifest = record(json(boundedRead(`releases/${id}.json`)));
    const versions = list(manifest.repositories, 10_000).map(hash);
    const rows = versions.map((version) => {
      const row = object(version);
      if (!repositories.some((entry) => entry.id === row.repository.id && entry.versions.some((v) => v.hash === version))) throw new Error('A release references a missing repository version.');
      return row.raw;
    });
    const catalog = parseCatalog({ ...manifest, repositories: rows });
    if (catalog.generatedAt !== time(entry.generatedAt) || rows.length !== entry.count) throw new Error('Inconsistent archive release.');
    for (const version of versions) if (!savedRankings.has(version)) savedRankings.set(version, catalog.ranking);
    return { id, releaseId: entry.releaseId, generatedAt: catalog.generatedAt, count: rows.length, catalog };
  });
  return { repositories, releases };
}

export const archive = load();

export function archivePath(locale: Locale, id: string, version: string) {
  return `${locale === 'en' ? '/en' : ''}/archive/repositories/${id}/${version}/`;
}

export function savedVersionProps(version: Version) {
  return { repository: version.repository, archivedAt: version.publishedAt, ranking: savedRankings.get(version.hash) ?? null };
}

export function archivedRepositoryPaths() {
  return archive.repositories.flatMap((entry) => entry.versions.map((version) => ({
    params: { id: entry.id, version: version.hash },
    props: {
      ...savedVersionProps(version), archiveHash: version.hash,
    },
  })));
}

export function releaseRepositoryPaths() {
  return archive.releases.flatMap((release) => release.catalog.repositories.map((repository) => ({
    params: { release: release.id, id: repository.id },
    props: { repository, archivedAt: release.generatedAt, archiveRelease: release.id, ranking: release.catalog.ranking },
  })));
}
