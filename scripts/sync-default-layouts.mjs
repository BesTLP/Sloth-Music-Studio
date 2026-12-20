import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.cwd(), 'public', 'layouts');
const allIds = [
  'chrome-header',
  'shelf',
  'reader-catalog',
  'reader-analysis',
  'work-article',
  'ppt',
  'terms',
  'stories',
  'about',
  'purchases',
];

const tokens = JSON.parse(fs.readFileSync(path.join(dir, 'tokens.json'), 'utf8'));
const map = {};
for (const id of allIds) {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, `${id}.layout.json`), 'utf8'));
  delete doc.$schema;
  map[id] = doc;
}

const ts = [
  "import type { DesignTokens, PageLayoutDocument, PageLayoutId } from './layout.types';",
  '',
  `export const DEFAULT_DESIGN_TOKENS: DesignTokens = ${JSON.stringify(tokens, null, 2)};`,
  '',
  `export const DEFAULT_LAYOUTS: Record<PageLayoutId, PageLayoutDocument> = ${JSON.stringify(map, null, 2)};`,
  '',
].join('\n');

fs.writeFileSync(path.resolve(process.cwd(), 'src', 'contracts', 'defaultLayouts.ts'), ts, 'utf8');
console.log(`Synced all ${allIds.length} layout JSONs + tokens.json into src/contracts/defaultLayouts.ts`);
