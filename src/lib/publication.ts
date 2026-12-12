import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import fallback from '../data/catalog.json';
import { parseCatalog } from './catalog';

const maximumBytes = 32 * 1024 * 1024;

function readExport(path: string): unknown {
  if (!isAbsolute(path)) {
    throw new Error('REPORIUM_CATALOG_PATH must be an absolute path.');
  }

  let file: number;
  try {
    file = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch {
    throw new Error('Unable to open the catalog export.');
  }

  try {
    const metadata = fstatSync(file);
    if (!metadata.isFile() || metadata.size === 0 || metadata.size > maximumBytes) {
      throw new Error('The catalog export must be a regular file between 1 byte and 32 MiB.');
    }

    // Read at most the inspected size plus one byte to detect concurrent writes.
    const buffer = Buffer.alloc(metadata.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const read = readSync(file, buffer, offset, buffer.length - offset, null);
      if (read === 0) break;
      offset += read;
    }
    if (offset !== metadata.size) {
      throw new Error('The catalog export changed while it was being read.');
    }
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset)));
    } catch {
      throw new Error('The catalog export is not valid UTF-8 JSON.');
    }
  } finally {
    closeSync(file);
  }
}

const exportPath = process.env.REPORIUM_CATALOG_PATH;
export const catalog = parseCatalog(exportPath === undefined ? fallback : readExport(exportPath));
