import type { FileRelationKind } from './catalog';

export type NetworkFolder = { id: string; label: string };
export type NetworkFile = { id: string; path: string; parent: string };
export type NetworkReference = { source: string; target: string; kind: FileRelationKind };
export type FileNetwork = {
  folders: NetworkFolder[];
  files: NetworkFile[];
  references: NetworkReference[];
};

export function networkView(network: FileNetwork, selected: string, kind: string, overview: boolean) {
  const focus = new Set(network.files.filter(file => file.id === selected || file.parent === selected)
    .map(file => file.id));
  const visible = new Set(focus);
  const incoming = new Set<string>();
  const outgoing = new Set<string>();
  const edges = new Map<string, { source: string; target: string; count: number; direction: string }>();

  for (const reference of network.references) {
    if (kind && kind !== reference.kind) continue;
    const { source, target } = reference;
    const sourceFocused = focus.has(source);
    const targetFocused = focus.has(target);
    if (!overview && !sourceFocused && !targetFocused) continue;
    visible.add(source);
    visible.add(target);
    let direction = '';
    if (targetFocused && !sourceFocused) {
      incoming.add(source);
      direction = 'incoming';
    } else if (sourceFocused && !targetFocused) {
      outgoing.add(target);
      direction = 'outgoing';
    } else if (sourceFocused && targetFocused) {
      direction = 'internal';
    }
    const key = `${source}:${target}`;
    const edge = edges.get(key);
    if (edge) edge.count += 1;
    else edges.set(key, { source, target, count: 1, direction });
  }

  const files = network.files.filter(file => overview || visible.has(file.id));
  const parents = new Set(files.map(file => file.parent));
  return {
    files,
    folders: network.folders.filter(folder => parents.has(folder.id)),
    edges: [...edges.values()],
    focus,
    incoming,
    outgoing,
  };
}
