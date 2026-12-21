import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js';

const elk = new ELK({ algorithms: ['layered'] });

self.addEventListener('message', (event: MessageEvent<{ revision: number; graph: ElkNode }>) => {
  const { revision, graph } = event.data;
  void elk.layout(graph).then(
    result => self.postMessage({ revision, result }),
    () => self.postMessage({ revision, result: null }),
  );
});
