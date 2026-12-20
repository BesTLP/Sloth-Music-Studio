import { describe, expect, it } from 'vitest';
import { getVisibleScorePayload, hasArticleEntitlement, hasPptEntitlement } from '../src/data/accessGuard';
import { SEED_DATA } from '../src/data/seedData';

describe('PRD Access Guard & Independent Entitlements', () => {
  it('enforces Custom Preview with non-contiguous pages [2, 4] and hides restricted pages & download handle', () => {
    const baseWork = SEED_DATA.works.find((w) => w.id === 'monteverdi-lamento-della-ninfa')!;
    const customPreviewWork = {
      ...baseWork,
      score: {
        ...baseWork.score!,
        accessMode: 'custom_preview' as const,
        previewPages: [2, 4],
      },
    };
    const guestPayload = getVisibleScorePayload(customPreviewWork, 'guest', []);

    expect(guestPayload.mode).toBe('custom_preview');
    expect(guestPayload.totalPages).toBe(6);
    expect(guestPayload.visiblePages.map((p) => p.pageNumber)).toEqual([2, 4]);
    expect(guestPayload.isNonContiguousPreview).toBe(true);
    expect(guestPayload.canDownloadFullScore).toBe(false);
    expect(guestPayload.downloadHandle).toBeNull();
  });

  it('unlocks all 6 pages for paid Article Buyer without unlocking independent Teaching PPTs', () => {
    const baseWork = SEED_DATA.works.find((w) => w.id === 'monteverdi-lamento-della-ninfa')!;
    const gatedWork = {
      ...baseWork,
      score: {
        ...baseWork.score!,
        accessMode: 'custom_preview' as const,
        previewPages: [1, 2],
      },
    };
    const ppt = SEED_DATA.pptDecks.find((d) => d.id === 'ppt-mh-1900')!;

    const paidArticleOrder = [
      {
        orderId: 'ORD-TEST-1',
        email: 'student@test.com',
        productId: gatedWork.article.productId,
        productKind: 'article' as const,
        titleZh: '仙女的哀歌完整分析文章',
        titleEn: 'Lamento della ninfa Full Article',
        price: 12,
        currency: 'USD' as const,
        status: 'paid' as const,
        createdAt: new Date().toISOString(),
        version: '1.0',
        fileLanguage: 'bilingual' as const,
        includedItemsZh: [],
        includedItemsEn: [],
      },
    ];

    expect(hasArticleEntitlement(gatedWork, 'guest', paidArticleOrder)).toBe(true);
    const unlockedScore = getVisibleScorePayload(gatedWork, 'guest', paidArticleOrder);
    expect(unlockedScore.mode).toBe('unlocked_full');
    expect(unlockedScore.visiblePages.length).toBe(6);
    expect(unlockedScore.canDownloadFullScore).toBe(true);

    // PRD Sec 03: Buying article NEVER unlocks PPT!
    expect(hasPptEntitlement(ppt, 'guest', paidArticleOrder)).toBe(false);
  });

  it('allows Free Access 6-page Monteverdi score download while keeping companion Article paid', () => {
    const lamento = SEED_DATA.works.find((w) => w.id === 'monteverdi-lamento-della-ninfa')!;
    const payload = getVisibleScorePayload(lamento, 'guest', []);

    expect(payload.mode).toBe('free_all');
    expect(payload.visiblePages.length).toBe(6);
    expect(payload.canDownloadFullScore).toBe(true);
    expect(hasArticleEntitlement(lamento, 'guest', [])).toBe(false);
  });

  it('unlocks standalone Teaching PPT exclusively via matching PPT order', () => {
    const deck = SEED_DATA.pptDecks.find((d) => d.id === 'ppt-mh-1900')!;
    const paidPptOrder = [
      {
        orderId: 'ORD-PPT-1',
        email: 'teacher@test.com',
        productId: deck.productId,
        productKind: 'ppt' as const,
        titleZh: '1900 年前后的西方音乐史',
        titleEn: 'Music History around 1900',
        price: 24,
        currency: 'USD' as const,
        status: 'paid' as const,
        createdAt: new Date().toISOString(),
        version: '1.1',
        fileLanguage: 'bilingual' as const,
        includedItemsZh: [],
        includedItemsEn: [],
      },
    ];
    expect(hasPptEntitlement(deck, 'guest', [])).toBe(false);
    expect(hasPptEntitlement(deck, 'guest', paidPptOrder)).toBe(true);
  });
});
