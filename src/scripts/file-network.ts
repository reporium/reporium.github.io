import cytoscape, { type ElementDefinition, type Position, type StylesheetJson } from 'cytoscape';
import type { ElkNode } from 'elkjs';
import { networkView, type FileNetwork } from '../lib/file-network';

export function enableNetwork(board: HTMLElement, choose: (id: string) => void) {
  const frame = board.querySelector<HTMLElement>('[data-file-network]')!;
  const viewport = frame.querySelector<HTMLElement>('[data-network-viewport]')!;
  const modes = [...frame.querySelectorAll<HTMLButtonElement>('[data-network-mode]')];
  const network = JSON.parse(frame.dataset.network!) as FileNetwork;
  const worker = new Worker(new URL('./file-network-layout.ts', import.meta.url), { type: 'module' });
  frame.hidden = false;
  const cy = cytoscape({
    container: viewport, elements: [], layout: { name: 'preset' },
    boxSelectionEnabled: false, autoungrabify: true, autounselectify: true,
    minZoom: 0.08, maxZoom: 3,
  });
  let overview = false;
  let selected = '';
  let kind = '';
  let revision = 0;
  let compact = viewport.clientWidth < 560;
  const nodeSize = () => compact ? { width: 108, height: 48 } : { width: 146, height: 38 };
  let view: ReturnType<typeof networkView>;
  let pending: ElkNode | null = null;
  let layoutRunning = false;
  let failed = false;

  function applyStyle() {
    const css = getComputedStyle(viewport);
    const color = (token: string) => css.getPropertyValue(token).trim();
    const incoming = color('--graph-incoming');
    const outgoing = color('--graph-outgoing');
    const accent = color('--accent');
    const { width, height } = nodeSize();
    const rules: StylesheetJson = [
      { selector: 'node:childless', style: {
        'label': 'data(label)', 'shape': 'round-rectangle', 'width': width, 'height': height,
        'text-valign': 'center', 'text-halign': 'center', 'font-size': compact ? 15 : 12, 'font-family': 'monospace',
        'text-wrap': 'ellipsis', 'text-max-width': compact ? '98px' : '132px', 'color': color('--text'),
        'background-color': color('--surface-raised'), 'border-color': color('--control-line'),
        'border-width': 1.5,
      } },
      { selector: ':parent', style: {
        'label': 'data(label)', 'shape': 'round-rectangle', 'text-valign': 'top', 'text-halign': 'center',
        'text-margin-y': -5, 'font-size': compact ? 14 : 11, 'color': color('--text-muted'), 'font-family': 'monospace',
        'text-wrap': 'ellipsis', 'text-max-width': '175px', 'padding': '16px',
        'background-color': color('--surface-subtle'), 'border-color': color('--control-line'),
        'border-width': 1,
      } },
      { selector: 'edge', style: {
        'curve-style': 'bezier', 'target-arrow-shape': 'triangle', 'arrow-scale': 1.1,
        'line-color': color('--control-line'), 'target-arrow-color': color('--control-line'),
        'width': 1.5,
      } },
      { selector: 'node.incoming', style: { 'border-color': incoming, 'border-width': 2 } },
      { selector: 'node.outgoing', style: { 'border-color': outgoing, 'border-width': 2 } },
      { selector: 'node.focus', style: {
        'border-color': accent, 'border-width': 3, 'background-color': color('--accent-subtle'),
      } },
      { selector: 'edge.incoming', style: {
        'line-color': incoming, 'target-arrow-color': incoming, 'width': 2.6,
      } },
      { selector: 'edge.outgoing', style: {
        'line-color': outgoing, 'target-arrow-color': outgoing, 'width': 2.6,
      } },
      { selector: 'edge.internal', style: {
        'line-color': accent, 'target-arrow-color': accent, 'width': 2.6,
      } },
    ];
    cy.style(rules);
  }

  function fit() {
    cy.fit(undefined, compact ? 21 : 35);
    if (cy.zoom() > 1.35) {
      cy.zoom(1.35);
      cy.center();
    }
  }

  function distribute() {
    if (!pending || layoutRunning) return;
    layoutRunning = true;
    worker.postMessage({ revision, graph: pending });
    pending = null;
  }

  function layout() {
    if (!selected || failed) return;
    view = networkView(network, selected, kind, overview);
    pending = {
      id: 'repository',
      layoutOptions: {
        'elk.algorithm': 'layered', 'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
        'elk.direction': compact ? 'DOWN' : 'RIGHT',
        'elk.spacing.nodeNode': compact ? '18' : '36',
        'elk.layered.spacing.nodeNodeBetweenLayers': compact ? '50' : '68',
      },
      children: view.folders.map(folder => ({
        id: folder.id,
        layoutOptions: { 'elk.padding': '[top=25,left=16,bottom=16,right=16]' },
        children: view.files.filter(file => file.parent === folder.id).map(file => ({
          id: file.id, ...nodeSize(),
        })),
      })),
      edges: view.edges.map((edge, index) => ({
        id: `reference-${index}`, sources: [edge.source], targets: [edge.target],
      })),
    };
    revision += 1;
    frame.setAttribute('aria-busy', 'true');
    distribute();
  }

  function hideNetwork() {
    failed = true;
    frame.hidden = true;
    worker.terminate();
    resize.disconnect();
    theme.disconnect();
    cy.destroy();
  }

  worker.addEventListener('message', (event: MessageEvent<{ revision: number; result: ElkNode | null }>) => {
    layoutRunning = false;
    if (event.data.revision !== revision) {
      distribute();
      return;
    }
    const { result } = event.data;
    if (!result) {
      hideNetwork();
      return;
    }
    const positions = new Map<string, Position>();
    const { width, height } = nodeSize();
    for (const folder of result.children ?? []) {
      for (const node of folder.children ?? []) {
        positions.set(node.id, {
          x: (folder.x ?? 0) + (node.x ?? 0) + width / 2,
          y: (folder.y ?? 0) + (node.y ?? 0) + height / 2,
        });
      }
    }
    const elements: ElementDefinition[] = [
      ...view.folders.map(folder => ({ data: folder, classes: folder.id === selected ? 'focus' : '' })),
      ...view.files.map(file => ({
        data: { ...file, label: file.path.split('/').at(-1) },
        position: positions.get(file.id),
        classes: [view.incoming.has(file.id) ? 'incoming' : '', view.outgoing.has(file.id) ? 'outgoing' : '',
          file.id === selected ? 'focus' : ''].filter(Boolean),
      })),
      ...view.edges.map((edge, index) => ({ data: { ...edge, id: `reference-${index}` }, classes: edge.direction })),
    ];
    cy.batch(() => {
      cy.elements().remove();
      cy.add(elements);
    });
    fit();
    frame.dataset.layout = 'elk';
    frame.setAttribute('aria-busy', 'false');
  });
  worker.addEventListener('error', hideNetwork, { once: true });
  cy.on('tap', 'node', event => choose(event.target.id() as string));
  frame.querySelector('[data-network-fit]')!.addEventListener('click', fit);
  for (const button of modes) {
    button.addEventListener('click', () => {
      overview = button.dataset.networkMode === 'all';
      for (const mode of modes) mode.setAttribute('aria-pressed', String(mode === button));
      layout();
    });
  }
  const resize = new ResizeObserver(() => {
    const nowCompact = viewport.clientWidth < 560;
    cy.resize();
    if (compact !== nowCompact) {
      compact = nowCompact;
      applyStyle();
      layout();
    }
  });
  resize.observe(viewport);
  const theme = new MutationObserver(applyStyle);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  applyStyle();

  return (id: string, referenceKind: string) => {
    if (id === selected && referenceKind === kind) return;
    selected = id;
    kind = referenceKind;
    layout();
  };
}
