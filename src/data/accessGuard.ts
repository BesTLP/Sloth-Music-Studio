import DOMPurify from 'dompurify';
import type { OrderRecord, PptDeck, ScorePageItem, ViewerRole, Work } from './types';

export interface VisibleScorePayload {
  mode: 'free_all' | 'custom_preview' | 'unlocked_full' | 'no_score';
  totalPages: number;
  visiblePages: ScorePageItem[];
  canDownloadFullScore: boolean;
  isNonContiguousPreview: boolean;
  downloadHandle: string | null;
}

export function hasArticleEntitlement(
  work: Work,
  viewerRole: ViewerRole,
  orders: OrderRecord[],
): boolean {
  if (viewerRole === 'article_buyer') return true;
  return orders.some(
    (o) => o.productId === work.article.productId && o.status === 'paid',
  );
}

export function hasPptEntitlement(
  deck: PptDeck,
  viewerRole: ViewerRole,
  orders: OrderRecord[],
): boolean {
  if (viewerRole === 'ppt_buyer') return true;
  return orders.some(
    (o) => o.productId === deck.productId && o.status === 'paid',
  );
}

/**
 * PRD Section 05 Access Protection:
 * Public views ONLY receive permitted pages. Unpurchased visitors NEVER receive
 * restricted page items or the restricted full-PDF download handle.
 */
export function getVisibleScorePayload(
  work: Work,
  viewerRole: ViewerRole,
  orders: OrderRecord[],
): VisibleScorePayload {
  if (!work.score || work.score.pages.length === 0) {
    return {
      mode: 'no_score',
      totalPages: 0,
      visiblePages: [],
      canDownloadFullScore: false,
      isNonContiguousPreview: false,
      downloadHandle: null,
    };
  }

  const score = work.score;
  const articleUnlocked =
    work.article.includesAnnotatedScore && hasArticleEntitlement(work, viewerRole, orders);

  if (score.accessMode === 'free_all') {
    return {
      mode: 'free_all',
      totalPages: score.totalPages,
      visiblePages: score.pages.map((p) => ({ ...p })),
      canDownloadFullScore: true,
      isNonContiguousPreview: false,
      downloadHandle: `free-score://${work.id}/v${score.version}`,
    };
  }

  if (articleUnlocked) {
    return {
      mode: 'unlocked_full',
      totalPages: score.totalPages,
      visiblePages: score.pages.map((p) => ({ ...p })),
      canDownloadFullScore: true,
      isNonContiguousPreview: false,
      downloadHandle: `signed-score://${score.restrictedDownloadToken}?v=${score.version}`,
    };
  }

  // Custom Preview mode for unpurchased visitor: strictly filter to permitted pages in original order
  const allowedSet = new Set(score.previewPages);
  const filtered = score.pages
    .filter((p) => allowedSet.has(p.pageNumber))
    .sort((a, b) => a.pageNumber - b.pageNumber)
    .map((p) => ({ ...p }));

  const isNonContiguous = filtered.some((p, idx) =>
    idx === 0 ? p.pageNumber !== 1 : p.pageNumber !== filtered[idx - 1].pageNumber + 1,
  );

  return {
    mode: 'custom_preview',
    totalPages: score.totalPages,
    visiblePages: filtered,
    canDownloadFullScore: false,
    isNonContiguousPreview: isNonContiguous,
    downloadHandle: null,
  };
}

/**
 * PRD Section 13 HTML Source Editor Security:
 * Retain allowed formatting tags while stripping all scripts, iframes,
 * inline event handlers, and javascript: URIs.
 */
export function sanitizeAuthorHtml(rawHtml: string): string {
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h2',
      'h3',
      'h4',
      'p',
      'br',
      'strong',
      'em',
      'b',
      'i',
      'u',
      'blockquote',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'span',
      'a',
      'figure',
      'figcaption',
      'hr',
    ],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class'],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
  });
}
