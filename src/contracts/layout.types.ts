export type PageLayoutId =
  | 'chrome-header'
  | 'shelf'
  | 'reader-catalog'
  | 'reader-analysis'
  | 'work-article'
  | 'ppt'
  | 'terms'
  | 'stories'
  | 'about'
  | 'purchases';

export type SlotId =
  // Chrome Header
  | 'nav.brand'
  | 'nav.scoreAnalysis'
  | 'nav.ppt'
  | 'nav.terms'
  | 'nav.stories'
  | 'nav.purchasesBtn'
  | 'nav.searchBtn'
  | 'nav.langToggle'
  // Shelf Home
  | 'shelf.treeShadow'
  | 'shelf.subBrand'
  | 'shelf.composerDropdown'
  | 'shelf.periodDropdown'
  | 'shelf.prevBookBtn'
  | 'shelf.counter'
  | 'shelf.nextBookBtn'
  | 'shelf.composerOriginalName'
  | 'shelf.composerZhMeta'
  | 'shelf.openCollectionBtn'
  | 'shelf.bookStage'
  | 'shelf.woodenShelf'
  | 'shelf.periodLabel'
  | 'shelf.timeline'
  // Reader (shared left + catalog right)
  | 'reader.backToShelfBtn'
  | 'reader.scoreStage'
  | 'reader.zoomControls'
  | 'reader.pageControls'
  | 'reader.composerHeader'
  | 'reader.genreCatalog'
  // Reader Analysis right
  | 'reader.backToCatalogBtn'
  | 'reader.workHeading'
  | 'reader.analysisScroll'
  | 'reader.fullArticleBtn'
  | 'reader.downloadScoreBtn'
  // Work Full Article Page
  | 'article.backBtn'
  | 'article.header'
  | 'article.contentBody'
  | 'article.purchaseSidebar'
  // Music History PPT Page
  | 'ppt.header'
  | 'ppt.filters'
  | 'ppt.indexList'
  | 'ppt.slideStack'
  | 'ppt.metaPurchase'
  // Terms Page
  | 'terms.header'
  | 'terms.categoryNav'
  | 'terms.termDetail'
  // Stories Page
  | 'stories.header'
  | 'stories.listSidebar'
  | 'stories.readerColumn'
  // About Page
  | 'about.header'
  | 'about.bioColumn'
  | 'about.consultCard'
  // Purchases Page
  | 'purchases.header'
  | 'purchases.lookupBox'
  | 'purchases.ordersList';

export type LayerKind = 'widget' | 'button' | 'text' | 'image' | 'shape';

export interface LayerFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  mobileOrder?: number;
  mobileHidden?: boolean;
}

export interface LayerStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  fontStyle?: 'normal' | 'italic';
  letterSpacing?: string;
  lineHeight?: number;
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  backgroundColor?: string;
  border?: string;
  borderRadius?: number;
  boxShadow?: string;
  padding?: string;
  opacity?: number;
  hoverColor?: string;
  hoverBg?: string;
  customCss?: string;
}

export interface BilingualText {
  zh?: string;
  en?: string;
  src?: string;
  alt?: string;
}

export interface PageLayer {
  id: string;
  name: string;
  kind: LayerKind;
  slot?: SlotId;
  locked?: boolean;
  visible: boolean;
  frame: LayerFrame;
  style: LayerStyle;
  content?: BilingualText;
}

export interface PageLayoutDocument {
  schemaVersion: '1.0';
  pageId: PageLayoutId;
  title: {
    zh: string;
    en: string;
  };
  canvas: {
    width: 1440;
    height: number;
    background: string;
  };
  updatedAt: string;
  layers: PageLayer[];
}

export interface DesignTokens {
  schemaVersion: '1.0';
  updatedAt: string;
  colors: {
    paperWarm: string;
    paperMuted: string;
    shelfWallStart: string;
    shelfWallEnd: string;
    inkBlue: string;
    inkAccent: string;
    selectionBg: string;
    brickRed: string;
    bodyText: string;
    mutedText: string;
    hairline: string;
    goldAccent: string;
  };
  typography: {
    serifZh: string;
    serifEn: string;
    bodySizePx: number;
    navSizePx: number;
    genreDeltaPx: number;
  };
  spacing: {
    pagePaddingPx: number;
    panelGapPx: number;
  };
}

export interface SlotContractSpec {
  slot: SlotId;
  pageId: PageLayoutId;
  required: boolean;
  labelZh: string;
  labelEn: string;
  motionIds: string[];
  description: string;
}

export interface LayoutHealthReport {
  pageId: PageLayoutId;
  valid: boolean;
  totalRequiredSlots: number;
  boundRequiredSlots: number;
  missingSlots: SlotId[];
  hiddenRequiredSlots: SlotId[];
  healedSlots: SlotId[];
  warnings: string[];
}
