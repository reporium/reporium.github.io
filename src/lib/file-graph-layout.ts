import type { FileRelation } from './catalog';

export interface GraphFolder {
  id: string;
  path: string;
  files: string[];
  internal: FileRelation[];
}

export interface FolderRelation {
  source: string;
  target: string;
  references: FileRelation[];
}

function parents(path: string): string[] {
  const parts = path.split('/');
  return parts.slice(0, -1);
}

const workspaceRoots = new Set(['apps', 'cmd', 'crates', 'libs', 'modules', 'packages', 'plugins', 'services']);

export function folderRelationships(edges: FileRelation[]) {
  const paths = [...new Set(edges.flatMap(({ source, target }) => [source, target]))].sort();
  const directories = paths.map(parents);
  const shared = [...(directories[0] ?? [])];
  for (const directory of directories) {
    while (shared.some((segment, index) => directory[index] !== segment)) shared.pop();
  }
  const folderPath = (path: string) => {
    const directory = parents(path);
    const depth = shared.length === 0 && workspaceRoots.has(directory[0]) ? 2 : shared.length + 1;
    return directory.slice(0, depth).join('/');
  };
  const grouped = Map.groupBy(paths, folderPath);
  const folders: GraphFolder[] = [...grouped.entries()].map(([path, files], index) => ({
    id: `g${index}`, path, files, internal: [],
  }));
  const folderByFile = new Map(folders.flatMap(folder => folder.files.map(path => [path, folder] as const)));
  const between = new Map<string, FolderRelation>();
  for (const edge of edges) {
    const source = folderByFile.get(edge.source)!;
    const target = folderByFile.get(edge.target)!;
    if (source === target) {
      source.internal.push(edge);
      continue;
    }
    const key = `${source.id}/${target.id}`;
    const existing = between.get(key);
    if (existing) existing.references.push(edge);
    else between.set(key, { source: source.path, target: target.path, references: [edge] });
  }
  return { folders, links: [...between.values()] };
}
