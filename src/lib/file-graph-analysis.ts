import type { FileGraph, LocalizedText, RepositoryAnalysis } from './catalog';

export function graphFileRoles(graph: FileGraph, analysis?: RepositoryAnalysis | null): Map<string, LocalizedText> {
  const paths = new Set(graph.edges.flatMap(edge => [edge.source, edge.target]));
  const historical = analysis?.sourceCommit === graph.sourceCommit ? analysis.fileRoles ?? [] : [];
  const roles = [...historical, ...graph.fileRoles ?? []].filter(file => paths.has(file.path));
  return new Map(roles.map(file => [file.path, file.role]));
}

export function graphFileKind(path: string): 'configuration' | 'documentation' | 'test' | 'source' {
  const filename = path.split('/').at(-1)?.toLowerCase() ?? '';
  if (/\.(?:md|rst|adoc|mdx)$/u.test(filename)) return 'documentation';
  if (/(?:^|\/)(?:tests?|__tests__)(?:\/|$)/iu.test(path) || /\.(?:test|spec)\.[^.]+$/u.test(filename)) return 'test';
  if (/^(?:package\.json|pyproject\.toml|go\.mod|cargo\.toml|gemfile|tsconfig(?:\.[\w-]+)?\.json)$/u.test(filename)
    || /(?:^|\.)config\.[^.]+$/u.test(filename) || /\.ya?ml$/u.test(filename)) return 'configuration';
  return 'source';
}
