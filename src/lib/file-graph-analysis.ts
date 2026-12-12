import type { FileGraph, LocalizedText, RepositoryAnalysis } from './catalog';

export function graphFileRoles(graph: FileGraph, analysis?: RepositoryAnalysis | null): Map<string, LocalizedText> {
  if (!analysis || analysis.sourceCommit !== graph.sourceCommit) return new Map();
  const paths = new Set(graph.edges.flatMap(edge => [edge.source, edge.target]));
  return new Map(analysis.fileRoles?.filter(file => paths.has(file.path)).map(file => [file.path, file.role]));
}
