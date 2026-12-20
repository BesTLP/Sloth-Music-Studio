import React, { useEffect, useMemo, useRef, useState } from 'react';
import { assetUrl } from '../assets/assetUrl';
import {
  getBookCoverArtworkSvg,
  getDesignAntiqueCoverImage,
  getDesignExactFullBookImage,
  getDesignExactSpineAsset,
  getSpineOrnamentSvg,
} from '../assets/bookArtwork';
import type { Composer, EraMeta } from '../data/types';
import { useMotion } from './MotionContext';
import { warmBookCoverTexture } from './bookPaperWebGL';

interface BookshelfMotionStageProps {
  composers: Composer[];
  activeIndex: number;
  expandedBookId: string | null;
  onSelectIndex: (idx: number) => void;
  onExpandBook: (idx: number, composer: Composer) => void;
  onOpenComposer: (composer: Composer, fromSpine?: boolean) => void;
  isWireframe?: boolean;
}

const SPINE_WIDTH = 63;
const EXPANDED_WIDTH = 374;
const EXPANDED_HEIGHT = 538;
const FALLBACK_SPINE_HEIGHTS = [518, 523, 522, 520, 520, 513, 528, 526, 519];

/**
 * M02 (Spine hover lift ~10px + composer full-name tooltip),
 * M03 (Fixed chronological left-to-right order; clicking any standing spine smoothly collapses
 *      the previous book back into its spine and expands the clicked book IN PLACE over 460ms
 *      at 60fps — mounting heavy cover artwork ONLY on the active/collapsing book to prevent Blink
 *      compositor stalls — without ever reordering books or jumping straight to Reader),
 * M04 (Second click on the already-expanded hardcover lifts the physical book off the shelf,
 *      glides it to center, and swings open its real cover into the score pages).
 */
export const BookshelfMotionStage: React.FC<BookshelfMotionStageProps> = ({
  composers,
  activeIndex,
  expandedBookId,
  onSelectIndex,
  onExpandBook,
  onOpenComposer,
  isWireframe = false,
}) => {
  const { scaledMs, recordMotion, bookTransition } = useMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [collapsingId, setCollapsingId] = useState<string | null>(null);
  const prevExpandedIdRef = useRef<string | null>(expandedBookId);
  const dragStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const wheelCooldownRef = useRef(0);

  // Full-library continuous chronological ribbon (NEVER reorder, NEVER drop off-screen books!).
  // Strict rule: books remain standing upright as spines unless the user explicitly clicks a spine!
  // Viewport snaps to whole book strides (13 whole upright spines = 843px; 1 expanded + 8 spines = 894px)
  // so no book spine is ever half-sliced at the left/right edges while settled, yet books glide smoothly on GPU!
  const hasExpandedBook = Boolean(expandedBookId && composers.some((c) => c.id === expandedBookId));

  const { trackOffsetX, hasMoreLeft, hasMoreRight, clipWidthPx, visibleStartIdx, visibleEndIdx } = useMemo(() => {
    const stride = SPINE_WIDTH + 2; // 65px
    if (hasExpandedBook) {
      const visibleCount = 9; // 4 spines + 1 expanded (374px) + 4 spines = 894px exact
      const maxStart = Math.max(0, composers.length - visibleCount);
      const startIdx = Math.max(0, Math.min(maxStart, activeIndex - 4));
      return {
        trackOffsetX: startIdx * stride,
        hasMoreLeft: startIdx > 0,
        hasMoreRight: startIdx < maxStart,
        clipWidthPx: 894,
        visibleStartIdx: startIdx,
        visibleEndIdx: Math.min(composers.length - 1, startIdx + visibleCount - 1),
      };
    }
    const visibleSpines = 13; // 13 * 63 + 12 * 2 = 843px exact whole spines (zero half-sliced slivers!)
    const maxStart = Math.max(0, composers.length - visibleSpines);
    const startIdx = Math.max(0, Math.min(maxStart, activeIndex - 6));
    return {
      trackOffsetX: startIdx * stride,
      hasMoreLeft: startIdx > 0,
      hasMoreRight: startIdx < maxStart,
      clipWidthPx: 843,
      visibleStartIdx: startIdx,
      visibleEndIdx: Math.min(composers.length - 1, startIdx + visibleSpines - 1),
    };
  }, [composers.length, activeIndex, hasExpandedBook]);

  // Keep ONLY the just-previous expanded book's cover mounted during its 480ms collapse so at most 2 covers exist in DOM!
  useEffect(() => {
    const prevId = prevExpandedIdRef.current;
    if (prevId && prevId !== expandedBookId) {
      setCollapsingId(prevId);
      const timer = window.setTimeout(() => {
        setCollapsingId((curr) => (curr === prevId ? null : curr));
      }, Math.max(120, scaledMs(500)));
      prevExpandedIdRef.current = expandedBookId;
      return () => window.clearTimeout(timer);
    }
    prevExpandedIdRef.current = expandedBookId;
    return undefined;
  }, [expandedBookId, scaledMs]);

  // Warm browser image cache for all antique covers once after mount so 1st expand is instant!
  useEffect(() => {
    if (isWireframe || typeof Image === 'undefined') return;
    composers.forEach((c) => {
      const src = c.appearance.coverImageUrl || getDesignExactFullBookImage(c) || getDesignAntiqueCoverImage(c);
      if (src) {
        const pre = new Image();
        pre.src = src;
      }
    });
  }, [composers, isWireframe]);

  // Pre-warm WebGL cover composite texture for the currently expanded book so Click #2 has 0ms decode delay!
  useEffect(() => {
    if (isWireframe) return;
    const active = composers[activeIndex];
    if (!active) return;
    const fullBookImg = getDesignExactFullBookImage(active);
    const coverImg = fullBookImg || active.appearance.coverImageUrl || getDesignAntiqueCoverImage(active);
    if (!coverImg) return;
    const nameParts = active.originalName.trim().split(/\s+/);
    const surname = nameParts.pop() || active.sortSurname;
    const givenNames = nameParts.join(' ');
    warmBookCoverTexture({
      cacheKey: `${active.id}:${coverImg}:${surname}`,
      coverImgUrl: coverImg,
      coverColor: active.appearance.coverColor,
      isFullBookImg: Boolean(fullBookImg),
      givenNames,
      surname,
      hideOverlayText: Boolean(fullBookImg || active.appearance.hideOverlayText),
    });
  }, [composers, activeIndex, isWireframe]);

  const handleWheel = (e: React.WheelEvent) => {
    if (composers.length <= 1 || bookTransition.active) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 10) return;
    const now = performance.now();
    if (now - wheelCooldownRef.current < 180) return;
    wheelCooldownRef.current = now;
    const nextIdx =
      delta > 0
        ? Math.min(composers.length - 1, activeIndex + 1)
        : Math.max(0, activeIndex - 1);
    if (nextIdx !== activeIndex) {
      recordMotion(
        'M03',
        `Shelf wheel carousel glide → ${composers[nextIdx].sortSurname}`,
        scaledMs(480),
        'shelf.bookStage',
      );
      onSelectIndex(nextIdx);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartXRef.current = e.clientX;
    didDragRef.current = false;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 42 && composers.length > 1) {
      didDragRef.current = true;
      const nextIdx =
        dx < 0
          ? Math.min(composers.length - 1, activeIndex + 1)
          : Math.max(0, activeIndex - 1);
      if (nextIdx !== activeIndex) {
        recordMotion(
          'M03',
          `Shelf drag expand in-place → ${composers[nextIdx].sortSurname}`,
          scaledMs(460),
          'shelf.bookStage',
        );
        onSelectIndex(nextIdx);
      }
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    }
  };

  // 2-step click workflow (spine-click-only expansion):
  // Step 1: ONLY clicking a standing spine expands that book horizontally IN PLACE on the shelf.
  // Step 2: Clicking the already-expanded front cover directly plays the smooth WebGL real-paper opening into Page 2!
  const handleBookClick = (composer: Composer, globalIdx: number, isExpanded: boolean) => {
    if (didDragRef.current || bookTransition.active) return;
    if (!isExpanded) {
      setHoveredId(null);
      onExpandBook(globalIdx, composer);
      return;
    }
    setHoveredId(null);
    onOpenComposer(composer, false);
  };

  const expandMs = scaledMs(480);
  const hoverMs = scaledMs(200);

  if (composers.length === 0) {
    return <div className="sloth-empty-shelf">当前暂无已发布可阅读作品集</div>;
  }

  return (
    <div
      className={`sloth-bookshelf-stage sloth-bookshelf-viewport ${hasMoreLeft ? 'has-more-left' : ''} ${
        hasMoreRight ? 'has-more-right' : ''
      }`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      role="region"
      aria-label="Composer Bookshelf"
      style={
        {
          width: `${clipWidthPx}px`,
          marginLeft: 'auto',
          marginRight: 'auto',
          '--sloth-shelf-dur': `${expandMs}ms`,
          '--sloth-hover-dur': `${hoverMs}ms`,
        } as React.CSSProperties
      }
    >
      <div
        className="sloth-bookshelf-track"
        data-track-offset={trackOffsetX}
        style={{
          justifyContent: composers.length < 9 ? 'center' : 'flex-start',
          transform: `translate3d(${-trackOffsetX}px, 0, 0)`,
        }}
      >
        {composers.map((composer, globalIdx) => {
          const isExpanded = Boolean(expandedBookId && composer.id === expandedBookId);
          const isFocused = globalIdx === activeIndex;
          const isCollapsing = collapsingId === composer.id;
          const shouldRenderCover = isExpanded || isCollapsing;
          const isHovered = hoveredId === composer.id && !bookTransition.active;
          const isBeingLifted = bookTransition.active && bookTransition.composerId === composer.id;

          const exactBookImg = !isWireframe && shouldRenderCover ? getDesignExactFullBookImage(composer) : null;
          const antiqueCoverImg = !isWireframe && shouldRenderCover ? getDesignAntiqueCoverImage(composer) : null;
          const exactSpine = !isWireframe ? getDesignExactSpineAsset(composer) : null;
          const coverSrc = shouldRenderCover
            ? composer.appearance.coverImageUrl || antiqueCoverImg || getBookCoverArtworkSvg(composer)
            : '';

          const spineH = exactSpine
            ? exactSpine.heightPx
            : FALLBACK_SPINE_HEIGHTS[globalIdx % FALLBACK_SPINE_HEIGHTS.length];

          const nameParts = composer.originalName.split(' ');
        const surname = nameParts.pop() || composer.sortSurname;
        const givenNames = nameParts.join(' ');

        return (
          <button
            key={composer.id}
            type="button"
            data-book-id={composer.id}
            data-book-index={globalIdx}
            data-book-role={isExpanded ? 'front-cover' : 'spine'}
            className={`sloth-shelf-book ${isExpanded ? 'is-expanded' : 'is-spine'} ${isBeingLifted ? 'is-lifted' : ''}`}
            onClick={() => handleBookClick(composer, globalIdx, isExpanded)}
            onMouseEnter={() => {
              if (bookTransition.active) return;
              setHoveredId(composer.id);
              recordMotion(
                'M02',
                isExpanded
                  ? `Hover expanded book (${composer.sortSurname})`
                  : `Spine hover lift (${composer.sortSurname})`,
                hoverMs,
                'shelf.bookStage',
              );
            }}
            onMouseLeave={() => setHoveredId((curr) => (curr === composer.id ? null : curr))}
            style={{
              width: isExpanded ? EXPANDED_WIDTH : SPINE_WIDTH,
              height: isExpanded ? EXPANDED_HEIGHT : spineH,
              transform: isBeingLifted
                ? 'translateY(0)'
                : isHovered
                  ? isExpanded
                    ? 'translateY(-7px)'
                    : 'translateY(-11px)'
                  : isFocused && !isExpanded
                    ? 'translateY(-6px)'
                    : 'translateY(0)',
              zIndex: isExpanded ? 16 : isHovered ? 14 : isFocused ? 10 : 6,
            }}
            aria-label={
              isExpanded
                ? `再次点击打开 ${composer.originalName} (${composer.chineseName}) 作品集`
                : `展开 ${composer.originalName} (${composer.chineseName}) 封面`
            }
          >
            {/* Hover floating tooltip (edge-clamped inside shelf viewport so leftmost/rightmost names NEVER clip!) */}
            {isHovered && (
              <div
                className="sloth-spine-tooltip"
                style={
                  !isExpanded && globalIdx <= visibleStartIdx + 1
                    ? { left: 2, right: 'auto', transform: 'none' }
                    : !isExpanded && globalIdx >= visibleEndIdx - 1
                      ? { left: 'auto', right: 2, transform: 'none' }
                      : undefined
                }
              >
                {isExpanded ? '再次点击打开书页 ↗' : `${composer.originalName} · ${composer.chineseName}`}
              </div>
            )}

            {/* Inner clipping shell that smoothly widens/narrows from 63px <-> 374px at 60fps */}
            <div className="sloth-shelf-book-clip">
              {/* FACE 1: Standing Weathered Leather Spine */}
              <div
                className="sloth-book-face-spine"
                style={{
                  width: SPINE_WIDTH,
                  height: '100%',
                  opacity: isExpanded ? 0 : 1,
                  transition: `opacity ${scaledMs(200)}ms ease`,
                  border: isWireframe ? '1.5px solid #64748B' : 'none',
                  borderRadius: exactSpine ? 0 : '7px 7px 2px 2px',
                  padding: exactSpine ? 0 : '18px 4px 20px',
                  overflow: 'hidden',
                  background: isWireframe
                    ? '#E2E8F0'
                    : exactSpine
                      ? 'transparent'
                      : composer.appearance.spineColor,
                  boxShadow: isWireframe || exactSpine
                    ? 'none'
                    : 'inset 3px 0 8px rgba(18, 10, 4, 0.42), inset -4px 0 9px rgba(14, 8, 3, 0.52), 2px 8px 16px rgba(26, 17, 10, 0.34)',
                }}
              >
                {exactSpine ? (
                  <img
                    src={exactSpine.src}
                    alt={`${composer.sortSurname} spine`}
                    draggable={false}
                    style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }}
                  />
                ) : (
                  <>
                    {/* Authentic photographic matte distressed leather texture & worn headcap/tailcap */}
                    {!isWireframe && (
                      <img
                        src={assetUrl('assets/design/spine-leather-blank.png')}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'fill',
                          mixBlendMode: 'multiply',
                          opacity: 0.94,
                          pointerEvents: 'none',
                          zIndex: 1,
                        }}
                      />
                    )}
                    {!isWireframe ? (
                      <svg viewBox="0 0 48 40" width="38" height="32" aria-hidden="true" style={{ position: 'relative', zIndex: 2, opacity: 0.9 }}>
                        <g
                          dangerouslySetInnerHTML={{
                            __html: getSpineOrnamentSvg(composer.appearance.spineOrnament, '#DFBC74'),
                          }}
                        />
                      </svg>
                    ) : (
                      <span style={{ fontSize: 10, color: '#475569' }}>#{globalIdx + 1}</span>
                    )}
                    <span
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        writingMode: 'vertical-rl',
                        fontFamily: "Georgia, 'Cormorant Garamond', serif",
                        fontSize: composer.sortSurname.length > 8 ? 22 : 25,
                        letterSpacing: '0.05em',
                        color: isWireframe ? '#0F172A' : '#E2C383',
                        textShadow: isWireframe ? 'none' : '0 1px 3px rgba(12,7,3,0.68)',
                      }}
                    >
                      {composer.sortSurname}
                    </span>
                    {!isWireframe ? (
                      <svg viewBox="0 0 48 40" width="26" height="22" aria-hidden="true" style={{ position: 'relative', zIndex: 2, opacity: 0.9 }}>
                        <g
                          dangerouslySetInnerHTML={{
                            __html: getSpineOrnamentSvg('lyre', '#DFBC74'),
                          }}
                        />
                      </svg>
                    ) : (
                      <span style={{ fontSize: 10, color: '#475569' }}>{composer.birthYear}</span>
                    )}
                    {!isWireframe && (
                      <img
                        src={assetUrl('assets/design/book-patina-overlay.png')}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          mixBlendMode: 'soft-light',
                          opacity: 0.48,
                          pointerEvents: 'none',
                          borderRadius: 'inherit',
                          zIndex: 3,
                        }}
                      />
                    )}
                  </>
                )}
              </div>

              {/* FACE 2: Expanded Antique Hardcover (mounted ONLY on active or currently-collapsing book for instant 60fps!) */}
              {shouldRenderCover && (
                <div
                  className="sloth-book-face-cover"
                  style={{
                    width: EXPANDED_WIDTH,
                    height: EXPANDED_HEIGHT,
                    opacity: isExpanded ? 1 : 0,
                    transition: `opacity ${scaledMs(220)}ms ease`,
                  }}
                >
                  {exactBookImg ? (
                    <img
                      src={exactBookImg}
                      alt={`${composer.originalName} hardcover`}
                      draggable={false}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'fill',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <>
                      <div
                        style={{
                          width: 34,
                          height: '100%',
                          position: 'relative',
                          overflow: 'hidden',
                          background: isWireframe ? '#CBD5E1' : composer.appearance.spineColor,
                          borderRadius: '6px 0 0 3px',
                          boxShadow: isWireframe
                            ? 'none'
                            : 'inset -5px 0 10px rgba(0,0,0,0.48), inset 2px 0 4px rgba(255,235,200,0.16)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: exactSpine ? 0 : '18px 0 16px',
                          color: isWireframe ? '#1E293B' : composer.appearance.accentColor,
                        }}
                      >
                        {exactSpine ? (
                          <img
                            src={exactSpine.src}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block', filter: 'brightness(0.92)' }}
                          />
                        ) : (
                          <>
                            {!isWireframe && (
                              <img
                                src={assetUrl('assets/design/spine-leather-blank.png')}
                                alt=""
                                aria-hidden="true"
                                draggable={false}
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'fill',
                                  mixBlendMode: 'multiply',
                                  opacity: 0.94,
                                  pointerEvents: 'none',
                                  zIndex: 1,
                                }}
                              />
                            )}
                            <span style={{ position: 'relative', zIndex: 2, fontSize: 10, opacity: 0.78 }}>✦</span>
                            <span
                              style={{
                                position: 'relative',
                                zIndex: 2,
                                writingMode: 'vertical-rl',
                                fontFamily: "Georgia, 'Cormorant Garamond', serif",
                                fontSize: composer.sortSurname.length > 8 ? 19 : 22,
                                letterSpacing: '0.06em',
                                color: isWireframe ? '#0F172A' : '#E2C383',
                                textShadow: isWireframe ? 'none' : '0 1px 3px rgba(12,7,3,0.65)',
                              }}
                            >
                              {composer.sortSurname}
                            </span>
                            <svg
                              viewBox="0 0 48 40"
                              width="18"
                              height="15"
                              aria-hidden="true"
                              style={{ position: 'relative', zIndex: 2, opacity: 0.88 }}
                            >
                              <g
                                dangerouslySetInnerHTML={{
                                  __html: getSpineOrnamentSvg('lyre', isWireframe ? '#1E293B' : '#DFBC74'),
                                }}
                              />
                            </svg>
                            {!isWireframe && (
                              <img
                                src={assetUrl('assets/design/book-patina-overlay.png')}
                                alt=""
                                aria-hidden="true"
                                draggable={false}
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  mixBlendMode: 'soft-light',
                                  opacity: 0.44,
                                  pointerEvents: 'none',
                                  zIndex: 3,
                                }}
                              />
                            )}
                          </>
                        )}
                      </div>

                      <div
                        style={{
                          flex: 1,
                          height: '100%',
                          position: 'relative',
                          borderRadius: '0 6px 6px 0',
                          overflow: 'hidden',
                          background: isWireframe ? '#E2E8F0' : composer.appearance.coverColor,
                          boxShadow: isWireframe
                            ? '0 0 0 1.5px #475569'
                            : '10px 14px 28px rgba(34, 22, 12, 0.36), inset 8px 0 16px rgba(0,0,0,0.38)',
                        }}
                      >
                        {!isWireframe && (
                          <img
                            src={coverSrc}
                            alt={`${composer.originalName} cover`}
                            draggable={false}
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                        {!isWireframe && (
                          <img
                            src={assetUrl('assets/design/book-patina-overlay.png')}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'fill',
                              mixBlendMode: 'overlay',
                              opacity: antiqueCoverImg ? 0.34 : 0.88,
                              pointerEvents: 'none',
                              zIndex: 1,
                            }}
                          />
                        )}
                        {!composer.appearance.hideOverlayText && (
                          <div style={{ position: 'relative', zIndex: 2, padding: '26px 26px 24px 30px' }}>
                            {givenNames && (
                              <div
                                style={{
                                  fontFamily: "Georgia, 'Cormorant Garamond', serif",
                                  fontSize: 13.5,
                                  letterSpacing: '0.16em',
                                  textTransform: 'uppercase',
                                  color: isWireframe ? '#334155' : '#E7C888',
                                  textShadow: isWireframe ? 'none' : '0 1px 4px rgba(10,8,6,0.65)',
                                  marginBottom: 4,
                                }}
                              >
                                {givenNames}
                              </div>
                            )}
                            <div
                              style={{
                                fontFamily: "Georgia, 'Cormorant Garamond', serif",
                                fontSize: 56,
                                lineHeight: 0.98,
                                fontWeight: 400,
                                color: isWireframe ? '#0F172A' : '#F2E8D8',
                                textShadow: isWireframe ? 'none' : '0 2px 10px rgba(10,8,6,0.58)',
                              }}
                            >
                              {surname}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </button>
        );
      })}
      </div>
    </div>
  );
};

interface InteractiveTimelineProps {
  eraMeta: EraMeta;
  composers: Composer[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  isWireframe?: boolean;
}

export const InteractiveTimeline: React.FC<InteractiveTimelineProps> = ({
  eraMeta,
  composers,
  activeIndex,
  onSelectIndex,
  isWireframe = false,
}) => {
  const { scaledMs, recordMotion } = useMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const activeComposer = composers[activeIndex];
  const span = Math.max(1, eraMeta.endYear - eraMeta.startYear);

  const composerPositions = useMemo(() => {
    const yearCounts = new Map<number, number>();
    return composers.map((c, idx) => {
      const seen = yearCounts.get(c.birthYear) ?? 0;
      yearCounts.set(c.birthYear, seen + 1);
      const basePct = ((c.birthYear - eraMeta.startYear) / span) * 100;
      const clamped = Math.max(2, Math.min(98, basePct + seen * 0.9));
      return { composer: c, index: idx, pct: clamped };
    });
  }, [composers, eraMeta.startYear, span]);

  const activePct = composerPositions[activeIndex]?.pct ?? 50;

  const pickNearestByClientX = (clientX: number) => {
    if (!trackRef.current || composerPositions.length === 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    let bestIdx = 0;
    let bestDist = Infinity;
    for (const item of composerPositions) {
      const d = Math.abs(item.pct - pct);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = item.index;
      }
    }
    if (bestIdx !== activeIndex) {
      onSelectIndex(bestIdx);
      recordMotion('M05', `Timeline drag → ${composers[bestIdx].sortSurname} (${composers[bestIdx].birthYear})`, scaledMs(220), 'shelf.timeline');
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Composer Era Timeline"
      aria-valuemin={eraMeta.startYear}
      aria-valuemax={eraMeta.endYear}
      aria-valuenow={activeComposer?.birthYear ?? eraMeta.startYear}
      onPointerDown={(e) => {
        setDragging(true);
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        pickNearestByClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging) pickNearestByClientX(e.clientX);
      }}
      onPointerUp={() => setDragging(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          onSelectIndex(Math.min(composers.length - 1, activeIndex + 1));
        } else if (e.key === 'ArrowLeft') {
          onSelectIndex(Math.max(0, activeIndex - 1));
        }
      }}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        cursor: dragging ? 'grabbing' : 'pointer',
        userSelect: 'none',
        paddingTop: 15,
      }}
    >
      <div
        style={{
          position: 'relative',
          height: 1.2,
          background: isWireframe ? '#64748B' : '#7E6A58',
          width: '100%',
        }}
      >
        {Array.from({ length: 49 }).map((_, idx) => (
          <span
            key={idx}
            style={{
              position: 'absolute',
              left: `${(idx / 48) * 100}%`,
              top: idx === 0 || idx === 48 ? -8 : -2.5,
              width: idx === 0 || idx === 48 ? 1.5 : 1,
              height: idx === 0 || idx === 48 ? 17 : 5,
              background: isWireframe ? '#64748B' : '#6A5849',
              opacity: idx === 0 || idx === 48 ? 0.9 : 0.35,
            }}
          />
        ))}

        {eraMeta.ticks.map((year) => {
          const left = ((year - eraMeta.startYear) / span) * 100;
          return (
            <span
              key={`tick-${year}`}
              style={{
                position: 'absolute',
                left: `${left}%`,
                top: -8,
                width: 1.4,
                height: 17,
                background: isWireframe ? '#475569' : '#5E4D40',
              }}
            />
          );
        })}

        {composerPositions.map(({ composer, index, pct }) => (
          <button
            key={composer.id}
            type="button"
            title={`${composer.originalName} (${composer.birthYear})`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectIndex(index);
              recordMotion('M05', `Timeline pin click → ${composer.sortSurname}`, scaledMs(240), 'shelf.timeline');
            }}
            className="sloth-timeline-pin"
            style={{ left: `${pct}%` }}
          />
        ))}

        <div
          style={{
            position: 'absolute',
            left: `${activePct}%`,
            top: -11,
            width: 22,
            height: 22,
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            border: `1.8px solid ${isWireframe ? '#1E293B' : '#263E74'}`,
            background: '#FBF0E4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: `left ${scaledMs(320)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: isWireframe ? '#1E293B' : '#1E3A6D',
            }}
          />
        </div>
      </div>

      <div style={{ position: 'relative', marginTop: 12, height: 20, fontFamily: 'Georgia, serif', fontSize: 14 }}>
        {eraMeta.ticks.map((year) => {
          const left = ((year - eraMeta.startYear) / span) * 100;
          const tooCloseToActive = activeComposer && Math.abs(left - activePct) < 6;
          return (
            <span
              key={year}
              style={{
                position: 'absolute',
                left: `${left}%`,
                transform: left === 0 ? 'none' : left === 100 ? 'translateX(-100%)' : 'translateX(-50%)',
                color: '#342B24',
                opacity: tooCloseToActive ? 0 : 0.9,
              }}
            >
              {year}
            </span>
          );
        })}
        {activeComposer && (
          <span
            style={{
              position: 'absolute',
              left: `${activePct}%`,
              transform: 'translateX(-50%)',
              fontWeight: 400,
              color: isWireframe ? '#0F172A' : '#261F1A',
              transition: `left ${scaledMs(320)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
          >
            {activeComposer.birthYear}
          </span>
        )}
      </div>
    </div>
  );
};
