import fs from 'node:fs';
import path from 'node:path';

const layoutsDir = path.resolve(process.cwd(), 'public', 'layouts');
const requiredByPage = {
  'chrome-header': [
    'nav.brand',
    'nav.scoreAnalysis',
    'nav.ppt',
    'nav.terms',
    'nav.stories',
    'nav.searchBtn',
    'nav.langToggle',
  ],
  shelf: [
    'shelf.treeShadow',
    'shelf.composerDropdown',
    'shelf.periodDropdown',
    'shelf.prevBookBtn',
    'shelf.nextBookBtn',
    'shelf.composerOriginalName',
    'shelf.composerZhMeta',
    'shelf.openCollectionBtn',
    'shelf.bookStage',
    'shelf.timeline',
  ],
  'reader-catalog': [
    'reader.backToShelfBtn',
    'reader.scoreStage',
    'reader.zoomControls',
    'reader.pageControls',
    'reader.composerHeader',
    'reader.genreCatalog',
  ],
  'reader-analysis': [
    'reader.backToShelfBtn',
    'reader.scoreStage',
    'reader.zoomControls',
    'reader.pageControls',
    'reader.backToCatalogBtn',
    'reader.workHeading',
    'reader.analysisScroll',
    'reader.fullArticleBtn',
    'reader.downloadScoreBtn',
  ],
  'work-article': ['article.backBtn', 'article.header', 'article.contentBody', 'article.purchaseSidebar'],
  ppt: ['ppt.filters', 'ppt.indexList', 'ppt.slideStack', 'ppt.metaPurchase'],
  terms: ['terms.categoryNav', 'terms.termDetail'],
  stories: ['stories.listSidebar', 'stories.readerColumn'],
  about: ['about.bioColumn', 'about.consultCard'],
  purchases: ['purchases.lookupBox', 'purchases.ordersList'],
};

let failed = false;

const tokensPath = path.join(layoutsDir, 'tokens.json');
if (!fs.existsSync(tokensPath)) {
  console.error('Missing tokens.json');
  failed = true;
} else {
  const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
  if (tokens.schemaVersion !== '1.0' || !tokens.colors || !tokens.typography) {
    console.error('Invalid tokens.json schema');
    failed = true;
  }
}

for (const [pageId, slots] of Object.entries(requiredByPage)) {
  const filePath = path.join(layoutsDir, `${pageId}.layout.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing layout file: ${filePath}`);
    failed = true;
    continue;
  }
  const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (doc.schemaVersion !== '1.0' || doc.pageId !== pageId || !Array.isArray(doc.layers)) {
    console.error(`Invalid header/layers in ${pageId}.layout.json`);
    failed = true;
    continue;
  }
  const presentSlots = new Set(doc.layers.map((l) => l.slot).filter(Boolean));
  for (const slot of slots) {
    if (!presentSlots.has(slot)) {
      console.error(`[${pageId}] Missing required Dev 2 contract slot: ${slot}`);
      failed = true;
    }
  }
  for (const layer of doc.layers) {
    const f = layer.frame;
    if (!f || typeof f.x !== 'number' || typeof f.y !== 'number' || f.w < 12 || f.h < 12) {
      console.error(`[${pageId}] Layer "${layer.id}" has invalid frame geometry`);
      failed = true;
    }
  }
}

if (failed) {
  process.exit(1);
}
console.log(`All ${Object.keys(requiredByPage).length} layout files + tokens.json passed contract validation.`);
