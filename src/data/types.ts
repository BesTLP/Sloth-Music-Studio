export type Language = 'zh' | 'en';
export type FileLanguage = 'zh' | 'en' | 'bilingual';
export type EraId = 'baroque' | 'classical' | 'romantic' | 'impressionist';
export type EraFilterId = 'all' | EraId;
export type ViewerRole = 'guest' | 'article_buyer' | 'ppt_buyer';

export interface LocalizedText {
  zh?: string;
  en?: string;
}

export interface BookAppearance {
  coverColor: string;
  spineColor: string;
  accentColor: string;
  coverImageUrl?: string;
  hideOverlayText?: boolean;
  spineOrnament: 'sunburst' | 'columns' | 'arch' | 'waves' | 'cross' | 'deco' | 'fan' | 'fleur' | 'lyre';
  coverMotif: 'organ' | 'waves' | 'bird' | 'lyre' | 'keyboard' | 'violin' | 'moon' | 'manuscript';
}

export interface Composer {
  id: string;
  originalName: string;
  chineseName: string;
  sortSurname: string;
  birthYear: number;
  deathYear: number;
  era: EraId;
  avatarUrl?: string;
  avatarFocusX?: number; // 0..100
  avatarFocusY?: number; // 0..100
  appearance: BookAppearance;
  published: boolean;
}

export interface FormRow {
  section: string;
  measures: string;
  keyArea?: string;
  listeningCue?: LocalizedText;
}

export interface LyricLine {
  original: string;
  zh: string;
  en: string;
}

export type AnalysisBlock =
  | {
      id: string;
      type: 'heading_text';
      headingZh: string;
      headingEn: string;
      paragraphsZh: string[];
      paragraphsEn?: string[];
      htmlOverride?: string;
      linkedTermIds?: string[];
    }
  | {
      id: string;
      type: 'lyrics';
      headingZh: string;
      headingEn: string;
      originalLang: string;
      stanzas: Array<{
        id: string;
        lines: LyricLine[];
        commentaryZh?: string[];
        commentaryEn?: string[];
      }>;
    }
  | {
      id: string;
      type: 'excerpt';
      captionZh: string;
      captionEn: string;
      sourcePage: number;
      svgKey: string;
    }
  | {
      id: string;
      type: 'quote';
      quoteZh: string;
      quoteEn?: string;
      source: string;
    }
  | {
      id: string;
      type: 'references';
      items: string[];
    };

export interface ScorePageItem {
  pageNumber: number; // 1-based original page number
  svgKey: string;
  caption?: string;
}

export interface ScoreAsset {
  accessMode: 'free_all' | 'custom_preview';
  previewPages: number[]; // original 1-based page numbers permitted when custom_preview
  totalPages: number;
  fileLanguage: FileLanguage;
  editionSource: string;
  pages: ScorePageItem[];
  restrictedDownloadToken: string;
  version: string;
}

export interface ArticleProduct {
  productId: string;
  price: number;
  currency: 'USD' | 'CNY';
  fileFormat: 'PDF' | 'DOCX';
  fileLanguage: FileLanguage;
  usageNoteZh: string;
  usageNoteEn: string;
  includesAnnotatedScore: boolean;
  previewParagraphsZh: string[];
  previewParagraphsEn?: string[];
  fullOnlySummaryZh: string;
  fullOnlySummaryEn: string;
  version: string;
}

export interface Work {
  id: string;
  composerId: string;
  originalTitle: string;
  chineseTitle: string;
  subtitle?: string;
  catalogueNumber: string;
  genreZh: string;
  genreEn: string;
  genrePinyin: string; // used for PRD Chinese pinyin initial sorting
  orderInGenre: number;
  isArtSong?: boolean;
  analysisTopics: string[];
  fileLanguage: FileLanguage;
  published: boolean;
  hasAnalysis: boolean;
  readingPrompt?: LocalizedText;
  background?: LocalizedText;
  formIntro?: LocalizedText;
  formTableEnabled: boolean; // PRD Section 03: default OFF
  formRows: FormRow[];
  blocks: AnalysisBlock[];
  score: ScoreAsset | null;
  article: ArticleProduct;
  linkedPptIds: string[];
  linkedTermIds: string[];
  sourceNote: string;
}

export interface PptChapter {
  id: string;
  titleZh: string;
  titleEn: string;
  slideNumbers: number[];
  exampleLabels?: string[];
}

export interface PptSlideItem {
  slideNumber: number;
  title: string;
  subtitle: string;
  svgKey: string;
  exampleTag?: string;
}

export interface PptDeck {
  id: string;
  productId: string;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  objectivesZh: string[];
  objectivesEn: string[];
  deckType: 'single_work' | 'thematic';
  category: 'history' | 'theory' | 'analysis';
  level: 'high_school' | 'undergraduate' | 'advanced';
  fileLanguage: FileLanguage;
  eras: EraId[];
  composerIds: string[];
  linkedWorkIds: string[];
  unlinkedWorkNames: string[]; // PRD Sec 08: plain text works without site articles
  linkedTermIds: string[];
  totalSlides: number;
  previewSlides: number[];
  fileFormat: 'PPTX' | 'PPTX + PDF';
  editable: boolean;
  classroomScopeZh: string;
  classroomScopeEn: string;
  price: number;
  currency: 'USD' | 'CNY';
  chapters: PptChapter[];
  slides: PptSlideItem[];
  version: string;
  published: boolean;
}

export type TermCategory = 'form' | 'harmony' | 'counterpoint' | 'rhythm' | 'texture' | 'modern';

export interface TermEntry {
  id: string;
  category: TermCategory;
  nameZh: string;
  nameEn: string;
  aliases: string[];
  definitionZh: string;
  definitionEn?: string;
  inquiryPromptZh: string;
  inquiryPromptEn?: string;
  linkedWorkIds: string[];
  comparisonNoteZh: string;
  comparisonNoteEn?: string;
}

export interface ComicPanel {
  id: string;
  order: number;
  svgKey: string;
  captionZh: string;
  captionEn?: string;
}

export interface StoryEntry {
  id: string;
  kind: 'short_essay' | 'comic' | 'visual_arts';
  titleZh: string;
  titleEn?: string;
  subtitleZh: string;
  subtitleEn?: string;
  paragraphsZh: string[];
  paragraphsEn?: string[];
  comicPanels?: ComicPanel[];
  figures: string[];
  linkedWorkIds: string[];
  sourceNote: string;
  publishedAt: string;
}

export type OrderStatus = 'pending_confirmation' | 'paid' | 'link_expired';

export interface OrderRecord {
  orderId: string;
  email: string;
  productId: string;
  productKind: 'article' | 'ppt';
  titleZh: string;
  titleEn: string;
  price: number;
  currency: 'USD' | 'CNY';
  status: OrderStatus;
  createdAt: string;
  version: string;
  fileLanguage: FileLanguage;
  includedItemsZh: string[];
  includedItemsEn: string[];
}

export interface EraMeta {
  id: EraFilterId;
  zh: string;
  en: string;
  startYear: number;
  endYear: number;
  ticks: number[];
}

export interface AppDataSnapshot {
  version: string;
  composers: Composer[];
  works: Work[];
  pptDecks: PptDeck[];
  terms: TermEntry[];
  stories: StoryEntry[];
  orders: OrderRecord[];
}
