import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSourceGraph, findCycles } from '../../../tools/source-graph.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const output = join(here, '..', 'structure.json');
const sources = JSON.parse(readFileSync(join(root, 'tools', 'architecture', 'rules.json'), 'utf8')).sources;

const files = buildSourceGraph(root, sources).map(({ id, lines, imports, packages }) => ({ id, lines, imports, packages }));
const structure = `${JSON.stringify({ sources, files, cycles: findCycles(files) }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  const committed = readFileSync(output, 'utf8').replace(/\r\n/g, '\n');
  if (committed !== structure) {
    console.error('docs/code-graph/structure.json is stale. Run: npm run graph');
    process.exit(1);
  }
  console.log(`Code graph structure is current: ${files.length} files.`);
} else {
  writeFileSync(output, structure);
  console.log(`Wrote docs/code-graph/structure.json: ${files.length} files.`);
}
