import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../assets/assetUrl';
import {
  getBookCoverArtworkSvg,
  getDesignAntiqueCoverImage,
  getDesignExactFullBookImage,
  getDesignExactSpineAsset,
} from '../assets/bookArtwork';
import { LayerRenderer, useStudioCanvasMode, type SlotRenderMap } from '../components/LayerRenderer';
import { useData } from '../data/dataStore';
import { ALL_ERAS_META, ERA_METAS, PERIOD_FILTER_METAS } from '../data/seedData';
import type { Composer, EraFilterId } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { BookshelfMotionStage, InteractiveTimeline } from '../motion/BookshelfMotionStage';
import { useMotion } from '../motion/MotionContext';
import { TreeShadowCanvas } from '../motion/TreeShadowCanvas';
import { useRouter } from '../router/RouterContext';

export const ShelfPage: React.FC<{
  isTransitionUnderlay?: boolean;
  frozenComposerId?: string | null;
  frozenExpandedBookId?: string | null;
}> = ({ isTransitionUnderlay = false, frozenComposerId = null, frozenExpandedBookId = null }) => {
  const { data } = useData();
  const { session, updateSession, navigate } = useRouter();
  const { lang, t } = useI18n();
  const { bookTransition, triggerBookOpenTransition, recordMotion, scaledMs } = useMotion();
  const isInStudioCanvas = useStudioCanvasMode();

  const [composerMenuOpen, setComposerMenuOpen] = useState(false);
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  // Strict user rule: NO book lays flat / expands unless the user explicitly clicks a standing spine!
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const effectiveExpandedBookId = isTransitionUnderlay ? frozenExpandedBookId : expandedBookId;

  // Keep all published composer volumes standing on the antique library shelf (sorted chronologically),
  // while tracking live published work counts per composer so empty volumes show a clean curation state on open.
  const workCountByComposer = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of data.works) {
      if (w.published) counts.set(w.composerId, (counts.get(w.composerId) ?? 0) + 1);
    }
    return counts;
  }, [data.works]);

  const readableComposers = useMemo(
    () => data.composers.filter((c) => c.published),
    [data.composers],
  );

  // Full-library continuous chronological ribbon (birthYear ascending) — ALL books always live on the shelf,
  // with visual viewport clipping showing ~9 books at once like a smooth physical carousel!
  const allShelfComposers = useMemo(
    () => [...readableComposers].sort((a, b) => a.birthYear - b.birthYear),
    [readableComposers],
  );

  const effectiveComposerId = frozenComposerId ?? session.composerId;
  const activeIndex = useMemo(() => {
    const idx = allShelfComposers.findIndex((c) => c.id === effectiveComposerId);
    return idx >= 0 ? idx : 0;
  }, [allShelfComposers, effectiveComposerId]);

  const activeComposer = allShelfComposers[activeIndex] ?? readableComposers[0];
  const activeDropdownEraMeta = PERIOD_FILTER_METAS.find((e) => e.id === session.era) ?? PERIOD_FILTER_METAS[0];
  const activeComposerEraMeta =
    ERA_METAS.find((e) => e.id === activeComposer?.era) ?? ERA_METAS[0];

  // A-Z surname sorted index for "作曲家" dropdown (PRD Sec 06 & 09)
  const azComposers = useMemo(
    () => [...readableComposers].sort((a, b) => a.sortSurname.localeCompare(b.sortSurname)),
    [readableComposers],
  );

  // Non-spine navigation (arrows, wheel, drag, timeline, era dropdown) glides & focuses WITHOUT expanding any book!
  const selectIndex = (nextIdx: number) => {
    const target = allShelfComposers[nextIdx];
    if (!target) return;
    setExpandedBookId(null);
    const nextEra = session.era !== 'all' && target.era !== session.era ? 'all' : session.era;
    updateSession({ composerId: target.id, era: nextEra });
  };

  // ONLY direct click on a standing book spine expands that book horizontally in-place!
  const expandBookAtIndex = (nextIdx: number, composer: Composer) => {
    setExpandedBookId(composer.id);
    const nextEra = session.era !== 'all' && composer.era !== session.era ? 'all' : session.era;
    updateSession({ composerId: composer.id, era: nextEra });
    recordMotion(
      'M03',
      `Spine click expand in-place → ${composer.sortSurname} (#${nextIdx + 1})`,
      scaledMs(480),
      'shelf.bookStage',
    );
  };

  const stepBook = (delta: number) => {
    if (allShelfComposers.length <= 1) return;
    const nextIdx = (activeIndex + delta + allShelfComposers.length) % allShelfComposers.length;
    recordMotion(
      'M03',
      `Carousel glide in-place → ${allShelfComposers[nextIdx].sortSurname}`,
      scaledMs(480),
      delta < 0 ? 'shelf.prevBookBtn' : 'shelf.nextBookBtn',
    );
    selectIndex(nextIdx);
  };

  const openCollection = (composer: Composer, fromSpine = false) => {
    const firstWork = data.works
      .filter((w) => w.composerId === composer.id && w.published)
      .sort((a, b) => a.genrePinyin.localeCompare(b.genrePinyin) || a.orderInGenre - b.orderInGenre)[0];

    const nameParts = composer.originalName.split(' ');
    const surname = nameParts.pop() || composer.sortSurname;
    const givenNames = nameParts.join(' ');

    const exactBookImg = getDesignExactFullBookImage(composer);
    const antiqueCoverImg = getDesignAntiqueCoverImage(composer);
    const exactSpine = getDesignExactSpineAsset(composer);
    const coverImgUrl = composer.appearance.coverImageUrl || antiqueCoverImg || getBookCoverArtworkSvg(composer);

    updateSession({
      era: session.era === 'all' ? 'all' : composer.era,
      composerId: composer.id,
      workId: firstWork?.id ?? '',
      scorePageIndex: 0,
      expandedGenrePinyin: firstWork?.genrePinyin ?? null,
      catalogScrollTop: 0,
    });

    triggerBookOpenTransition(
      {
        composerId: composer.id,
        composerName: composer.originalName,
        givenNames,
        surname,
        chineseName: composer.chineseName,
        lifespan: `${composer.birthYear}–${composer.deathYear}`,
        coverColor: composer.appearance.coverColor,
        spineColor: composer.appearance.spineColor,
        accentColor: composer.appearance.accentColor,
        fullBookImgUrl: exactBookImg,
        coverImgUrl,
        spineImgUrl: exactSpine?.src ?? null,
        hideOverlayText: composer.appearance.hideOverlayText,
        fromSpine,
      },
      () => {
        navigate({
          name: 'reader-catalog',
          composerId: composer.id,
          workId: firstWork?.id,
        });
      },
    );
  };

  // Keyboard support: ArrowLeft / ArrowRight browse books, Enter opens collection (Design Doc Sec 02)
  useEffect(() => {
    if (isTransitionUnderlay || isInStudioCanvas) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (session.searchOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (composerMenuOpen || periodMenuOpen) {
          e.preventDefault();
          setComposerMenuOpen(false);
          setPeriodMenuOpen(false);
        } else if (expandedBookId) {
          e.preventDefault();
          setExpandedBookId(null);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBook(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBook(-1);
      } else if (e.key === 'Enter' && activeComposer) {
        e.preventDefault();
        openCollection(activeComposer);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSelectEra = (era: EraFilterId) => {
    // Keep ALL books standing upright on the continuous carousel; selecting an era smoothly glides without expanding!
    setExpandedBookId(null);
    if (era === 'all') {
      updateSession({ era: 'all' });
    } else {
      const eraMatches = allShelfComposers.filter((c) => c.era === era);
      const target =
        era === 'baroque'
          ? eraMatches.find((c) => c.id === 'monteverdi') ?? eraMatches[0]
          : eraMatches[0];
      updateSession({ era, composerId: target?.id ?? session.composerId });
    }
    setPeriodMenuOpen(false);
    recordMotion('M05', `Era glide → ${era}`, scaledMs(480), 'shelf.periodDropdown');
  };

  const pad2 = (n: number) => String(n).padStart(2, '0');

  const slots: SlotRenderMap = {
    'shelf.treeShadow': () => <TreeShadowCanvas active />,
    'shelf.subBrand': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
        {label}
      </div>
    ),
    'shelf.composerDropdown': ({ inlineStyle }) => (
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <button
          type="button"
          onClick={() => {
            setComposerMenuOpen((v) => !v);
            setPeriodMenuOpen(false);
          }}
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 6,
          }}
        >
          <span>{t('作曲家', 'Composers')}</span>
          <span style={{ fontSize: 12 }}>∨</span>
        </button>
        {composerMenuOpen && (
          <div className="sloth-dropdown-menu" style={{ right: 0, width: 290, maxHeight: 360, overflowY: 'auto' }}>
            <div className="sloth-dropdown-heading">{t('按姓氏 A–Z 检索', 'A–Z Composer Index')}</div>
            {azComposers.map((c) => {
              const count = workCountByComposer.get(c.id) ?? 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  className="sloth-dropdown-item"
                  onClick={() => {
                    setComposerMenuOpen(false);
                    openCollection(c);
                  }}
                >
                  <div>
                    <div style={{ fontFamily: 'Georgia, serif', fontWeight: 500 }}>{c.originalName}</div>
                    <div style={{ fontSize: 12, color: '#6B645E' }}>
                      {c.chineseName} · {c.birthYear}–{c.deathYear}
                    </div>
                  </div>
                  <span style={{ fontSize: 12, color: count > 0 ? '#8B261D' : '#A39990', fontWeight: count > 0 ? 600 : 400 }}>
                    {count > 0 ? count : t('待录', 'Soon')}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    ),
    'shelf.periodDropdown': ({ inlineStyle }) => (
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <button
          type="button"
          data-testid="period-dropdown-btn"
          onClick={() => {
            setPeriodMenuOpen((v) => !v);
            setComposerMenuOpen(false);
          }}
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 6,
            whiteSpace: 'nowrap',
          }}
        >
          <span>/ {lang === 'zh' ? activeDropdownEraMeta.zh : activeDropdownEraMeta.en}</span>
          <span style={{ fontSize: 12 }}>∨</span>
        </button>
        {periodMenuOpen && (
          <div
            className="sloth-dropdown-menu sloth-period-dropdown"
            style={{ right: 0, minWidth: 326, width: 'max-content' }}
          >
            {PERIOD_FILTER_METAS.map((era, idx) => (
              <React.Fragment key={era.id}>
                <button
                  type="button"
                  data-period-option={era.id}
                  className={`sloth-dropdown-item sloth-period-option ${era.id === session.era ? 'is-selected' : ''}`}
                  onClick={() => handleSelectEra(era.id)}
                >
                  <span className="sloth-period-option-zh">{era.zh}</span>
                  <span className="sloth-period-option-en">{era.en}</span>
                </button>
                {idx === 0 && <div className="sloth-dropdown-divider" />}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    ),
    'shelf.prevBookBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="shelf-prev-btn"
        aria-label={t('上一册', 'Previous Book')}
        onClick={() => stepBook(-1)}
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          border: inlineStyle.border || 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label || '←'}
      </button>
    ),
    'shelf.counter': ({ inlineStyle }) => (
      <div
        data-testid="shelf-counter"
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <span>{pad2(activeIndex + 1)}</span>
        <span style={{ display: 'inline-block', width: 42, height: 1.5, background: 'currentColor', opacity: 0.7 }} />
        <span>{pad2(allShelfComposers.length)}</span>
      </div>
    ),
    'shelf.nextBookBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="shelf-next-btn"
        aria-label={t('下一册', 'Next Book')}
        onClick={() => stepBook(1)}
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          border: inlineStyle.border || 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {label || '→'}
      </button>
    ),
    'shelf.composerOriginalName': ({ inlineStyle }) => {
      const parts = (activeComposer?.originalName ?? '').split(' ');
      const last = parts.length > 1 ? parts.pop() : '';
      const firstLine = parts.join(' ');
      return (
        <div
          key={activeComposer?.id}
          data-testid="shelf-composer-name"
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            animation: `slothSoftFadeIn ${scaledMs(260)}ms ease-out`,
          }}
        >
          {last ? (
            <>
              <span>{firstLine} </span>
              <span>{last}</span>
            </>
          ) : (
            <span>{activeComposer?.originalName}</span>
          )}
        </div>
      );
    },
    'shelf.composerZhMeta': ({ inlineStyle }) => (
      <div
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <span>{activeComposer?.chineseName}</span>
        <span style={{ fontFamily: 'Georgia, serif' }}>
          {activeComposer ? `${activeComposer.birthYear}–${activeComposer.deathYear}` : ''}
        </span>
      </div>
    ),
    'shelf.openCollectionBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="open-collection-btn"
        onClick={() => activeComposer && openCollection(activeComposer)}
        className="sloth-underline-action"
        style={{
          ...inlineStyle,
          width: 'auto',
          height: '100%',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: 8,
        }}
      >
        <span>{label}</span>
      </button>
    ),
    'shelf.bookStage': ({ isWireframe }) => (
      <BookshelfMotionStage
        composers={allShelfComposers}
        activeIndex={activeIndex}
        expandedBookId={effectiveExpandedBookId}
        onSelectIndex={selectIndex}
        onExpandBook={expandBookAtIndex}
        onOpenComposer={openCollection}
        isWireframe={isWireframe}
      />
    ),
    'shelf.woodenShelf': ({ isWireframe }) =>
      isWireframe ? (
        <div style={{ width: '100%', height: '100%', borderTop: '2px dashed #475569' }} />
      ) : (
        <img
          src={assetUrl('assets/design/shelf-wood-plank.png')}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block', pointerEvents: 'none' }}
        />
      ),
    'shelf.periodLabel': ({ inlineStyle }) => {
      const isLongEn = activeComposerEraMeta.en.length > 14;
      return (
        <div
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: isLongEn ? 6 : 10,
            whiteSpace: 'nowrap',
            fontSize: isLongEn ? 14 : inlineStyle.fontSize,
            letterSpacing: isLongEn ? '0.03em' : inlineStyle.letterSpacing,
          }}
        >
          <span>{activeComposerEraMeta.zh}</span>
          <span style={{ opacity: 0.45 }}>/</span>
          <span
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: isLongEn ? 11.5 : 15,
              letterSpacing: isLongEn ? '0.04em' : '0.12em',
            }}
          >
            {activeComposerEraMeta.en}
          </span>
        </div>
      );
    },
    'shelf.timeline': ({ isWireframe }) => (
      <InteractiveTimeline
        eraMeta={ALL_ERAS_META}
        composers={allShelfComposers}
        activeIndex={activeIndex}
        onSelectIndex={selectIndex}
        isWireframe={isWireframe}
      />
    ),
  };

  return (
    <main className="sloth-page-shell sloth-shelf-stage-wrap" style={{ position: 'relative' }}>
      <LayerRenderer pageId="shelf" slots={slots} />
    </main>
  );
};
