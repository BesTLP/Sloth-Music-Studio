import type { PageLayoutId, SlotContractSpec, SlotId } from './layout.types';

export const SLOT_REGISTRY: readonly SlotContractSpec[] = [
  // Global Header
  { slot: 'nav.brand', pageId: 'chrome-header', required: true, labelZh: '品牌标识 sloth music', labelEn: 'Brand Logo', motionIds: ['M10'], description: 'Returns to composer shelf home.' },
  { slot: 'nav.scoreAnalysis', pageId: 'chrome-header', required: true, labelZh: '导航·谱例分析', labelEn: 'Nav: Score Analysis', motionIds: ['M10'], description: 'Active underline transitions with route.' },
  { slot: 'nav.ppt', pageId: 'chrome-header', required: true, labelZh: '导航·音乐历史PPT', labelEn: 'Nav: Music History PPT', motionIds: ['M10'], description: 'Routes to Music History PPT deck page.' },
  { slot: 'nav.terms', pageId: 'chrome-header', required: true, labelZh: '导航·音乐术语', labelEn: 'Nav: Terms', motionIds: ['M10'], description: 'Routes to bilingual music terminology page.' },
  { slot: 'nav.stories', pageId: 'chrome-header', required: true, labelZh: '导航·音乐小故事', labelEn: 'Nav: Stories', motionIds: ['M10'], description: 'Routes to stories and comics page.' },
  { slot: 'nav.purchasesBtn', pageId: 'chrome-header', required: false, labelZh: '已购资料入口', labelEn: 'Purchases Shortcut', motionIds: ['M10'], description: 'Quick entry to order lookup and downloads.' },
  { slot: 'nav.searchBtn', pageId: 'chrome-header', required: true, labelZh: '全局搜索按钮', labelEn: 'Global Search Trigger', motionIds: ['M10'], description: 'Opens global composer/work/term search modal.' },
  { slot: 'nav.langToggle', pageId: 'chrome-header', required: true, labelZh: '中英切换', labelEn: 'Language Toggle (中/EN)', motionIds: ['M10'], description: 'Switches UI language while preserving page state.' },

  // Shelf Home
  { slot: 'shelf.treeShadow', pageId: 'shelf', required: true, labelZh: '微风树影动效层', labelEn: 'Breeze Tree Shadow', motionIds: ['M01'], description: 'Procedural sunlit foliage shadow with 4–10px sway.' },
  { slot: 'shelf.subBrand', pageId: 'shelf', required: false, labelZh: '副标题 THE COMPOSER LIBRARY', labelEn: 'Sub-brand Label', motionIds: [], description: 'Optional sub-brand header text.' },
  { slot: 'shelf.composerDropdown', pageId: 'shelf', required: true, labelZh: '作曲家 A–Z 索引下拉', labelEn: 'Composer A–Z Index', motionIds: ['M05'], description: 'Dropdown index sorted by surname A–Z.' },
  { slot: 'shelf.periodDropdown', pageId: 'shelf', required: true, labelZh: '音乐时期筛选下拉', labelEn: 'Era Filter Dropdown', motionIds: ['M05'], description: 'Syncs bookshelf and bottom timeline on era switch.' },
  { slot: 'shelf.prevBookBtn', pageId: 'shelf', required: true, labelZh: '上一册按钮', labelEn: 'Previous Book Button', motionIds: ['M03'], description: 'Rotates previous composer book forward (360ms).' },
  { slot: 'shelf.counter', pageId: 'shelf', required: false, labelZh: '书架序号 01 — 09', labelEn: 'Book Counter', motionIds: ['M03'], description: 'Displays active index and total books in current era.' },
  { slot: 'shelf.nextBookBtn', pageId: 'shelf', required: true, labelZh: '下一册按钮', labelEn: 'Next Book Button', motionIds: ['M03'], description: 'Rotates next composer book forward (360ms).' },
  { slot: 'shelf.composerOriginalName', pageId: 'shelf', required: true, labelZh: '作曲家原文姓名', labelEn: 'Composer Original Name', motionIds: ['M03'], description: 'Crossfades on composer change.' },
  { slot: 'shelf.composerZhMeta', pageId: 'shelf', required: true, labelZh: '作曲家中文名与生卒年', labelEn: 'Composer Chinese Name & Years', motionIds: ['M03'], description: 'Displays Chinese name and lifespan.' },
  { slot: 'shelf.openCollectionBtn', pageId: 'shelf', required: true, labelZh: '打开作品集按钮', labelEn: 'Open Collection Button', motionIds: ['M04'], description: 'Triggers 420ms 3D book-open transition to Reader.' },
  { slot: 'shelf.bookStage', pageId: 'shelf', required: true, labelZh: '3D 书架舞台（1封面+8书脊）', labelEn: '3D Bookshelf Stage', motionIds: ['M02', 'M03', 'M04'], description: 'Interactive 3D cover & 8 standing spines with hover lift & click-to-open.' },
  { slot: 'shelf.woodenShelf', pageId: 'shelf', required: false, labelZh: '实木搁板层', labelEn: 'Wooden Shelf Plank', motionIds: [], description: 'Visual plank beneath book stage.' },
  { slot: 'shelf.periodLabel', pageId: 'shelf', required: false, labelZh: '底部时期标签', labelEn: 'Bottom Era Label', motionIds: ['M05'], description: 'Displays active era in bilingual format.' },
  { slot: 'shelf.timeline', pageId: 'shelf', required: true, labelZh: '底部年代时间轴', labelEn: 'Interactive Timeline', motionIds: ['M05'], description: 'Draggable timeline synced to composer birth years.' },

  // Reader Catalog
  { slot: 'reader.backToShelfBtn', pageId: 'reader-catalog', required: true, labelZh: '返回书架按钮', labelEn: 'Back to Shelf', motionIds: ['M04', 'M10'], description: 'Returns to bookshelf preserving active composer & era.' },
  { slot: 'reader.scoreStage', pageId: 'reader-catalog', required: true, labelZh: 'A4 谱例展示舞台', labelEn: 'A4 Score Stage', motionIds: ['M06', 'M07'], description: 'Renders full A4 score with race-safe switching & zoom.' },
  { slot: 'reader.zoomControls', pageId: 'reader-catalog', required: true, labelZh: '谱页缩放与全屏控件', labelEn: 'Score Zoom Controls', motionIds: ['M07'], description: 'Zoom out, zoom in, and fullscreen buttons.' },
  { slot: 'reader.pageControls', pageId: 'reader-catalog', required: true, labelZh: '谱页翻页控件', labelEn: 'Score Pagination Controls', motionIds: ['M07'], description: 'Previous/next permitted preview page controls.' },
  { slot: 'reader.composerHeader', pageId: 'reader-catalog', required: true, labelZh: '右栏作曲家头像与信息', labelEn: 'Composer Header', motionIds: ['M08'], description: 'Displays portrait, original name, Chinese name, lifespan.' },
  { slot: 'reader.genreCatalog', pageId: 'reader-catalog', required: true, labelZh: '体裁分组曲目目录', labelEn: 'Genre Accordion Catalog', motionIds: ['M06', 'M08'], description: 'Pinyin-sorted accordion; 1 group open, 5 visible items, row click switches score, arrow opens analysis.' },

  // Reader Analysis
  { slot: 'reader.backToShelfBtn', pageId: 'reader-analysis', required: true, labelZh: '返回书架按钮', labelEn: 'Back to Shelf', motionIds: ['M04', 'M10'], description: 'Returns to bookshelf.' },
  { slot: 'reader.scoreStage', pageId: 'reader-analysis', required: true, labelZh: 'A4 谱例展示舞台', labelEn: 'A4 Score Stage', motionIds: ['M06', 'M07'], description: 'Stays locked while right analysis panel scrolls.' },
  { slot: 'reader.zoomControls', pageId: 'reader-analysis', required: true, labelZh: '谱页缩放与全屏控件', labelEn: 'Score Zoom Controls', motionIds: ['M07'], description: 'Preserves zoom across catalog/analysis toggle.' },
  { slot: 'reader.pageControls', pageId: 'reader-analysis', required: true, labelZh: '谱页翻页控件', labelEn: 'Score Pagination Controls', motionIds: ['M07'], description: 'Preserves current page across catalog/analysis toggle.' },
  { slot: 'reader.backToCatalogBtn', pageId: 'reader-analysis', required: true, labelZh: '返回作品目录按钮', labelEn: 'Back to Catalog', motionIds: ['M08'], description: 'Restores genre accordion, selected row, scroll position, and focus.' },
  { slot: 'reader.workHeading', pageId: 'reader-analysis', required: true, labelZh: '曲目标题区', labelEn: 'Work Heading', motionIds: ['M08'], description: 'Original italic title, Chinese title, composer & opus.' },
  { slot: 'reader.analysisScroll', pageId: 'reader-analysis', required: true, labelZh: '可滚动分析与歌词对译区', labelEn: 'Scrollable Analysis Body', motionIds: ['M08'], description: 'Independent scrolling panel supporting instrumental points & aligned art-song lyrics.' },
  { slot: 'reader.fullArticleBtn', pageId: 'reader-analysis', required: true, labelZh: '完整分析文章入口', labelEn: 'Full Analysis Article Link', motionIds: ['M10'], description: 'Navigates to full work article & purchase view.' },
  { slot: 'reader.downloadScoreBtn', pageId: 'reader-analysis', required: true, labelZh: '标注谱下载入口', labelEn: 'Annotated Score Download', motionIds: ['M10'], description: 'Triggers free download or unlocks custom preview purchase.' },

  // Work Article Page
  { slot: 'article.backBtn', pageId: 'work-article', required: true, labelZh: '返回读谱页', labelEn: 'Back to Reader', motionIds: ['M10'], description: 'Returns to reader restoring score page & zoom.' },
  { slot: 'article.header', pageId: 'work-article', required: true, labelZh: '文章页标题与版本元信息', labelEn: 'Article Header', motionIds: ['M10'], description: 'Work title, edition, language tags.' },
  { slot: 'article.contentBody', pageId: 'work-article', required: true, labelZh: '文章正文、可选曲式表与局部谱例', labelEn: 'Article Content Body', motionIds: ['M08'], description: 'Background, optional form table, key excerpts, preview prose, references.' },
  { slot: 'article.purchaseSidebar', pageId: 'work-article', required: true, labelZh: '文件清单、购买与关联课件栏', labelEn: 'Files, Purchase & Linked PPT', motionIds: ['M10'], description: 'Separate purchase actions for Article vs PPT and score access indicator.' },

  // PPT Page
  { slot: 'ppt.header', pageId: 'ppt', required: false, labelZh: '课件页眉说明', labelEn: 'PPT Page Header', motionIds: [], description: 'Title and overview of Music History PPT library.' },
  { slot: 'ppt.filters', pageId: 'ppt', required: true, labelZh: '课件筛选栏', labelEn: 'PPT Filters', motionIds: ['M09'], description: 'Filters by type, category, level, and language.' },
  { slot: 'ppt.indexList', pageId: 'ppt', required: true, labelZh: '左侧课程索引（40%）', labelEn: 'Course Index (40%)', motionIds: ['M09'], description: 'Selectable decks and chapter index.' },
  { slot: 'ppt.slideStack', pageId: 'ppt', required: true, labelZh: '右侧横版纸叠幻灯片舞台（60%）', labelEn: 'Horizontal Slide Stack (60%)', motionIds: ['M09'], description: 'Landscape preview deck with 2 trailing paper edges & thumbnails.' },
  { slot: 'ppt.metaPurchase', pageId: 'ppt', required: true, labelZh: '课件规格与购买面板', labelEn: 'Deck Specs & Purchase Panel', motionIds: ['M09', 'M10'], description: 'Shows language, level, page count, editability, classroom license, price.' },

  // Terms Page
  { slot: 'terms.header', pageId: 'terms', required: false, labelZh: '术语页标题', labelEn: 'Terms Header', motionIds: [], description: 'Header for bilingual music terms.' },
  { slot: 'terms.categoryNav', pageId: 'terms', required: true, labelZh: '术语分类与检索栏', labelEn: 'Term Categories & Filter', motionIds: ['M10'], description: 'Filter by form, harmony, counterpoint, rhythm, texture, modern.' },
  { slot: 'terms.termDetail', pageId: 'terms', required: true, labelZh: '词条详情与关联作品比较', labelEn: 'Term Detail & Comparisons', motionIds: ['M10'], description: 'Displays bilingual aliases, definition, open inquiry prompt, linked works.' },

  // Stories Page
  { slot: 'stories.header', pageId: 'stories', required: false, labelZh: '小故事页标题', labelEn: 'Stories Header', motionIds: [], description: 'Header for Music Stories & Comics.' },
  { slot: 'stories.listSidebar', pageId: 'stories', required: true, labelZh: '故事目录栏', labelEn: 'Stories Index', motionIds: ['M10'], description: 'Select essays, music comics, and composer-artist collaborations.' },
  { slot: 'stories.readerColumn', pageId: 'stories', required: true, labelZh: '单栏故事与漫画阅读区', labelEn: 'Single-Column Story Reader', motionIds: ['M10'], description: 'Vertical reading column with ordered comic panels & linked works.' },

  // About Page
  { slot: 'about.header', pageId: 'about', required: false, labelZh: '关于与咨询标题', labelEn: 'About Header', motionIds: [], description: 'About & Tutoring page heading.' },
  { slot: 'about.bioColumn', pageId: 'about', required: true, labelZh: '作者简介、来源说明与勘误', labelEn: 'Author Bio & Sources', motionIds: [], description: 'Author background, edition sources, and errata.' },
  { slot: 'about.consultCard', pageId: 'about', required: true, labelZh: '辅导咨询表单与指南', labelEn: 'Tutoring Consultation Card', motionIds: ['M10'], description: 'Prompts student background, goals, and timezone.' },

  // Purchases Page
  { slot: 'purchases.header', pageId: 'purchases', required: false, labelZh: '已购资料标题', labelEn: 'Purchases Header', motionIds: [], description: 'Purchases & Order Recovery heading.' },
  { slot: 'purchases.lookupBox', pageId: 'purchases', required: true, labelZh: '邮箱订单找回与视角切换', labelEn: 'Order Email Recovery', motionIds: ['M10'], description: 'Verify order email, refresh pending payment, re-issue expired download link.' },
  { slot: 'purchases.ordersList', pageId: 'purchases', required: true, labelZh: '订单与可下载文件列表', labelEn: 'Orders & Downloads List', motionIds: ['M10'], description: 'Displays purchased articles, scores, and PPT decks with version info.' },
] as const;

export const PAGE_LAYOUT_IDS: readonly PageLayoutId[] = [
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
] as const;

export function getSlotsForPage(pageId: PageLayoutId): SlotContractSpec[] {
  return SLOT_REGISTRY.filter((item) => item.pageId === pageId);
}

export function getSlotSpec(pageId: PageLayoutId, slot: SlotId): SlotContractSpec | undefined {
  return SLOT_REGISTRY.find((item) => item.pageId === pageId && item.slot === slot);
}
