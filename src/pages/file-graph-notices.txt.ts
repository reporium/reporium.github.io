import cytoscapeLicense from '../../node_modules/cytoscape/LICENSE?raw';
import elkLicense from '../../node_modules/elkjs/LICENSE.md?raw';

export function GET() {
  return new Response([
    'Cytoscape.js 3.35.1 (MIT)',
    'Source: https://github.com/cytoscape/cytoscape.js/tree/d954c71a97d9104a04145a0060fbe36d85d24a78',
    cytoscapeLicense.trim(),
    'elkjs 0.12.2 (EPL-2.0)',
    'Copyright (c) 2019 TypeFox and others.',
    'Source: https://github.com/kieler/elkjs/tree/4ef2a1def157aab8a5ba6ae0807f888c982f8f7d',
    'Eclipse Layout Kernel source: https://github.com/eclipse-elk/elk',
    elkLicense.trim(),
  ].join('\n\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
