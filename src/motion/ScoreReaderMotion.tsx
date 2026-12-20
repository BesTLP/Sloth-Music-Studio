import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getScorePageDataUri } from '../assets/svgScores';
import type { VisibleScorePayload } from '../data/accessGuard';
import type { Composer, Work } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useMotion } from './MotionContext';
import { PaperCurlOverlay, type ScoreCurlSession } from './PaperCurlOverlay';
import { clampVal } from './wechatCurlMath';
import { preloadScoreCurlImage } from './wechatScoreCurlWebGL';

interface ScoreSheetStageProps {
  work: Work | null;
  composer: Composer | null;
  payload: VisibleScorePayload;
  pageIndex: number;
  zoom: number;
  loadingToken: number;
  onStepPage?: (delta: number) => void;
  onRetry?: () => void;
  isWireframe?: boolean;
}

/**
 * M06 (Race-safe score swap clearing previous image immediately on work switch) +
 * M07 (WeChat Read 微信读书 1-to-1 finger-locked 3D cylindrical curl from BesTLP/sloth-music-library!).
 */
export const ScoreSheetStage: React.FC<ScoreSheetStageProps> = ({
  work,
  composer,
  payload,
  pageIndex,
  zoom,
  loadingToken,
  onStepPage,
  onRetry,
  isWireframe = false,
}) => {
  const { t } = useI18n();
  const { scaledMs } = useMotion();
  const [swapping, setSwapping] = useState(false);
  const [curlSession, setCurlSession] = useState<ScoreCurlSession | null>(null);
  const [webglCurlReady, setWebglCurlReady] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sessionSeqRef = useRef(1);
  const livePointerRef = useRef<{ x: number; yRatio: number }>({ x: 0.995, yRatio: -1 });
  const skipNextExternalCurlRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    dir: 1 | -1;
    cornerYRatio: number;
    startClientX: number;
    startClientY: number;
    lastLocalX: number;
    velX: number;
    moved: boolean;
    sessionId: number;
    topImgSrc: string;
    underImgSrc: string;
  } | null>(null);
  const prevRef = useRef<{ workId: string; pageIndex: number; loadingToken: number; imgSrc: string } | null>(null);

  const safeIdx = payload.visiblePages.length > 0 ? Math.min(pageIndex, payload.visiblePages.length - 1) : 0;
  const currentPage = payload.visiblePages[safeIdx];
  const prevPage = safeIdx > 0 ? payload.visiblePages[safeIdx - 1] : null;
  const nextPage = safeIdx < payload.visiblePages.length - 1 ? payload.visiblePages[safeIdx + 1] : null;

  const imgSrc =
    work && currentPage
      ? getScorePageDataUri(currentPage.svgKey, work.originalTitle, composer?.originalName, currentPage.pageNumber)
      : '';
  const prevImgSrc =
    work && prevPage
      ? getScorePageDataUri(prevPage.svgKey, work.originalTitle, composer?.originalName, prevPage.pageNumber)
      : '';
  const nextImgSrc =
    work && nextPage
      ? getScorePageDataUri(nextPage.svgKey, work.originalTitle, composer?.originalName, nextPage.pageNumber)
      : '';

  const canGoNext = Boolean(onStepPage) && Boolean(nextImgSrc);
  const canGoPrev = Boolean(onStepPage) && Boolean(prevImgSrc);

  // Preload current + adjacent score pages into WebGL image cache so drag & click have 0ms blank flash!
  useEffect(() => {
    if (isWireframe) return;
    if (imgSrc) void preloadScoreCurlImage(imgSrc);
    if (nextImgSrc) void preloadScoreCurlImage(nextImgSrc);
    if (prevImgSrc) void preloadScoreCurlImage(prevImgSrc);
  }, [imgSrc, nextImgSrc, prevImgSrc, isWireframe]);

  // Distinguish work switch (M06 race-safe instant clear) vs external page button clicks (M07 WeChat Read curl!)
  useEffect(() => {
    const workId = work?.id ?? '';
    const prev = prevRef.current;
    if (!prev) {
      prevRef.current = { workId, pageIndex: safeIdx, loadingToken, imgSrc };
      return undefined;
    }

    const workChanged = prev.workId !== workId || prev.loadingToken !== loadingToken;
    const pageChanged = prev.pageIndex !== safeIdx;
    const outgoingSrc = prev.imgSrc;
    const dir: 1 | -1 = safeIdx >= prev.pageIndex ? 1 : -1;

    prevRef.current = { workId, pageIndex: safeIdx, loadingToken, imgSrc };

    if (workChanged) {
      dragRef.current = null;
      setCurlSession(null);
      const dur = scaledMs(100);
      if (dur === 0) return undefined;
      setSwapping(true);
      const timer = window.setTimeout(() => setSwapping(false), dur);
      return () => window.clearTimeout(timer);
    }

    if (pageChanged && !isWireframe && outgoingSrc && imgSrc) {
      if (skipNextExternalCurlRef.current) {
        skipNextExternalCurlRef.current = false;
        return undefined;
      }
      const dur = scaledMs(540);
      if (dur > 0) {
        const nextId = ++sessionSeqRef.current;
        if (dir === 1) {
          // Forward turn: peel previous page off to reveal new page underneath
          setCurlSession({
            id: nextId,
            topImgSrc: outgoingSrc,
            underImgSrc: imgSrc,
            cornerYRatio: -1,
            dragTarget: null,
            flight: {
              fromX: 0.995,
              fromYRatio: -1,
              toX: -1.0,
              toYRatio: -1,
              arcYRatio: 0.24,
              durationMs: dur,
              commitDelta: 0,
            },
          });
        } else {
          // Backward turn (WeChat Read style): unroll incoming previous page smoothly from left back over outgoing page!
          setCurlSession({
            id: nextId,
            topImgSrc: imgSrc,
            underImgSrc: outgoingSrc,
            cornerYRatio: -1,
            dragTarget: null,
            flight: {
              fromX: -0.96,
              fromYRatio: -1,
              toX: 1.0,
              toYRatio: -1,
              arcYRatio: 0.24,
              durationMs: dur,
              commitDelta: 0,
            },
          });
        }
      }
    }
    return undefined;
  }, [work?.id, safeIdx, loadingToken, imgSrc, isWireframe, scaledMs]);

  const handleFlightComplete = useCallback(
    (sessionId: number, commitDelta: -1 | 0 | 1) => {
      if (commitDelta !== 0 && onStepPage) {
        skipNextExternalCurlRef.current = true;
        onStepPage(commitDelta);
      }
      setCurlSession((curr) => (curr && curr.id === sessionId ? null : curr));
    },
    [onStepPage],
  );

  if (!work) {
    return (
      <div className="sloth-score-empty" style={{ textAlign: 'center', padding: 32 }}>
        <div style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif", fontSize: 22, color: '#2B2520', marginBottom: 8 }}>
          {composer?.originalName || 'sloth music'}
        </div>
        <div style={{ fontSize: 14, color: '#6B645E', lineHeight: 1.7 }}>
          {t('该作曲家的真实标注谱与分析正在整理上传中。', 'Annotated scores & analyses for this composer are being curated.')}
        </div>
      </div>
    );
  }

  if (payload.mode === 'no_score' || payload.visiblePages.length === 0) {
    return (
      <div className="sloth-score-empty" data-testid="no-score-notice">
        <div style={{ fontSize: 20, marginBottom: 8, fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
          {work.originalTitle}
        </div>
        <div style={{ color: '#6B645E', fontSize: 15 }}>
          {t('本曲暂未上传谱例，右侧文字分析仍可正常阅读。', 'No annotated score uploaded for this work yet; text analysis remains readable.')}
        </div>
        {onRetry && (
          <button type="button" className="sloth-subtle-btn" onClick={onRetry} style={{ marginTop: 12 }}>
            {t('刷新谱例', 'Retry')}
          </button>
        )}
      </div>
    );
  }

  const clientToPageLocal = (clientX: number, clientY: number) => {
    const rect = stageRef.current!.getBoundingClientRect();
    const x = (clientX - rect.left) / Math.max(1, rect.width);
    // yRatio: +1 at top edge, 0 at middle, -1 at bottom edge (matches conicalBookReader.ts!)
    const yRatio = clampVal(1 - 2 * ((clientY - rect.top) / Math.max(1, rect.height)), -1, 1);
    return { x, yRatio };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isWireframe || zoom > 1 || !onStepPage || !stageRef.current || curlSession?.flight) return;
    const local = clientToPageLocal(e.clientX, e.clientY);
    const isRight = local.x >= 0.5;
    const dir: 1 | -1 = isRight ? 1 : -1;
    if (dir === 1 && !canGoNext) return;
    if (dir === -1 && !canGoPrev) return;

    // Exact conicalBookReader corner snapping: top corner (+1), bottom corner (-1), or exact middle edge
    const cornerYRatio = local.yRatio > 0.28 ? 1 : local.yRatio < -0.28 ? -1 : local.yRatio;
    const topImgSrc = dir === 1 ? imgSrc : prevImgSrc;
    const underImgSrc = dir === 1 ? nextImgSrc : imgSrc;
    const nextId = ++sessionSeqRef.current;

    dragRef.current = {
      pointerId: e.pointerId,
      dir,
      cornerYRatio,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastLocalX: dir === 1 ? 0.995 : -0.96,
      velX: 0,
      moved: false,
      sessionId: nextId,
      topImgSrc,
      underImgSrc,
    };
    livePointerRef.current = {
      x: dir === 1 ? 0.995 : -0.96,
      yRatio: cornerYRatio,
    };

    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId || !stageRef.current) return;

    const dx = e.clientX - d.startClientX;
    const dy = e.clientY - d.startClientY;
    if (!d.moved && dx * dx + dy * dy > 36) {
      d.moved = true;
    }
    if (!d.moved) return;

    const local = clientToPageLocal(e.clientX, e.clientY);
    const targetX = clampVal(local.x, -1.0, 0.995);
    d.velX = (targetX - d.lastLocalX) / 0.016;
    d.lastLocalX = targetX;

    setCurlSession({
      id: d.sessionId,
      topImgSrc: d.topImgSrc,
      underImgSrc: d.underImgSrc,
      cornerYRatio: d.cornerYRatio,
      dragTarget: { x: targetX, yRatio: local.yRatio },
      flight: null,
    });
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.pointerId) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }

    const durBase = scaledMs(540);
    if (durBase === 0) {
      setCurlSession(null);
      if (!cancelled && onStepPage) onStepPage(d.dir);
      return;
    }

    // Clean quick click without drag -> launch full WeChat Read diagonal corner turn!
    if (!d.moved) {
      if (cancelled) {
        setCurlSession(null);
        return;
      }
      const fromX = d.dir === 1 ? 0.995 : -0.96;
      const toX = d.dir === 1 ? -1.0 : 1.0;
      setCurlSession({
        id: d.sessionId,
        topImgSrc: d.topImgSrc,
        underImgSrc: d.underImgSrc,
        cornerYRatio: d.cornerYRatio,
        dragTarget: null,
        flight: {
          fromX,
          fromYRatio: d.cornerYRatio,
          toX,
          toYRatio: d.cornerYRatio,
          arcYRatio: d.cornerYRatio >= 0 ? -0.24 : 0.24,
          durationMs: durBase,
          commitDelta: d.dir,
        },
      });
      return;
    }

    // Release after drag: commit if dragged >= 20% across sheet OR brisk flick, else spring back smoothly!
    const curPtr = livePointerRef.current;
    const draggedFrac = d.dir === 1 ? clampVal(1 - curPtr.x, 0, 1) : clampVal(curPtr.x + 0.35, 0, 1);
    const flickCommit = d.dir === 1 ? d.velX < -1.8 : d.velX > 1.8;
    const commit = !cancelled && (draggedFrac >= 0.22 || flickCommit);

    const toX = d.dir === 1 ? (commit ? -1.0 : 1.0) : commit ? 1.0 : -1.0;
    const rem = Math.hypot(toX - curPtr.x, d.cornerYRatio - curPtr.yRatio);
    const flightDur = scaledMs(Math.round(180 + Math.sqrt(Math.max(0.05, rem)) * 270));

    setCurlSession({
      id: d.sessionId,
      topImgSrc: d.topImgSrc,
      underImgSrc: d.underImgSrc,
      cornerYRatio: d.cornerYRatio,
      dragTarget: null,
      flight: {
        fromX: curPtr.x,
        fromYRatio: curPtr.yRatio,
        toX,
        toYRatio: d.cornerYRatio,
        arcYRatio: commit ? (d.cornerYRatio >= 0 ? -0.22 : 0.22) : 0,
        durationMs: Math.max(120, flightDur),
        commitDelta: commit ? d.dir : 0,
      },
    });
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: zoom > 1 ? 'auto' : 'visible',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isWireframe ? '#E2E8F0' : '#FFFFFF',
        borderRadius: 4,
        cursor: zoom === 1 && (canGoNext || canGoPrev) ? (curlSession?.dragTarget ? 'grabbing' : 'grab') : 'default',
        userSelect: 'none',
        touchAction: 'none',
      }}
      title={
        payload.mode === 'free_all'
          ? t('全部免费标注谱（按住拖拽或点击左右两侧仿真翻页）', 'Free Access Score (drag or click left/right to curl-flip)')
          : payload.mode === 'unlocked_full'
            ? t(`已解锁整谱 ${payload.totalPages} 页`, `Unlocked ${payload.totalPages} pp.`)
            : t(
                `自定义免费预览：${payload.visiblePages.length} / ${payload.totalPages} 页`,
                `Custom Preview: ${payload.visiblePages.length} / ${payload.totalPages} pp.`,
              )
      }
    >
      {/* Keep score sheet 100% pure like Mockups 02–04; access status shown cleanly via subtle bottom hover ribbon */}
      <div className="sloth-score-access-hover" data-testid="score-access-badge">
        {payload.mode === 'free_all'
          ? t('全部免费', 'Free Access')
          : payload.mode === 'unlocked_full'
            ? t(`已解锁整谱 ${payload.totalPages} 页`, `Unlocked ${payload.totalPages} pp.`)
            : payload.isNonContiguousPreview
              ? t(
                  `原谱第 ${currentPage.pageNumber} 页 · 预览 ${safeIdx + 1}/${payload.visiblePages.length}`,
                  `Orig. p.${currentPage.pageNumber} · Preview ${safeIdx + 1}/${payload.visiblePages.length}`,
                )
              : t(
                  `免费预览 ${payload.visiblePages.length} / ${payload.totalPages} 页`,
                  `Free Preview ${payload.visiblePages.length} / ${payload.totalPages} pp.`,
                )}
      </div>

      {swapping ? (
        <div
          data-testid="score-loading-placeholder"
          style={{
            width: '86%',
            height: '86%',
            borderRadius: 4,
            background: 'linear-gradient(110deg, #F3EDE5 20%, #FAF5EE 50%, #F3EDE5 80%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#7A7269',
            fontFamily: 'Georgia, serif',
            fontStyle: 'italic',
          }}
        >
          {work.originalTitle} · p.{currentPage.pageNumber}
        </div>
      ) : isWireframe ? (
        <div style={{ textAlign: 'center', padding: 24, color: '#334155' }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>{work.originalTitle}</div>
          <div>
            Page {currentPage.pageNumber} / Total {payload.totalPages} · Zoom {Math.round(zoom * 100)}%
          </div>
          <div style={{ fontSize: 12, marginTop: 6, color: '#64748B' }}>[M06/M07 Score Frame Isolated]</div>
        </div>
      ) : (
        <img
          src={imgSrc}
          alt={`${work.originalTitle} score page ${currentPage.pageNumber}`}
          draggable={false}
          style={{
            width: `${Math.round(100 * zoom)}%`,
            height: zoom === 1 ? '100%' : 'auto',
            objectFit: 'contain',
            display: 'block',
            opacity: curlSession && webglCurlReady ? 0 : 1,
            transition: `transform ${scaledMs(200)}ms ease`,
          }}
        />
      )}

      {/* Authentic WeChat Read (微信读书) 3D cylindrical corner-peel WebGL canvas */}
      {!isWireframe && !swapping && zoom === 1 && curlSession && (
        <PaperCurlOverlay
          session={curlSession}
          livePointerRef={livePointerRef}
          onWebGLReady={setWebglCurlReady}
          onFlightComplete={handleFlightComplete}
        />
      )}
    </div>
  );
};

export interface GenreGroup {
  pinyin: string;
  genreZh: string;
  genreEn: string;
  works: Work[];
}

interface GenreAccordionCatalogProps {
  groups: GenreGroup[];
  expandedPinyin: string | null;
  selectedWorkId: string;
  initialScrollTop: number;
  lastTriggerWorkId: string | null;
  onToggleGenre: (pinyin: string) => void;
  onSelectWork: (work: Work) => void;
  onOpenAnalysis: (work: Work, scrollTop: number) => void;
  onJumpToFeaturedWork?: () => void;
  isWireframe?: boolean;
}

/**
 * M08: Pinyin-sorted Genre Accordion (mutually exclusive: 1 group expanded at a time),
 * integer counts without leading zero, 5 visible items with inner scroll,
 * row click swaps score ONLY, trailing → opens right analysis panel & restores focus on return.
 */
export const GenreAccordionCatalog: React.FC<GenreAccordionCatalogProps> = ({
  groups,
  expandedPinyin,
  selectedWorkId,
  initialScrollTop,
  lastTriggerWorkId,
  onToggleGenre,
  onSelectWork,
  onOpenAnalysis,
  onJumpToFeaturedWork,
  isWireframe = false,
}) => {
  const { lang, t } = useI18n();
  const { scaledMs, recordMotion } = useMotion();
  const listRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const arrowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Restore scroll position & keyboard focus on return from analysis (Design Doc Sec 06)
  useEffect(() => {
    if (expandedPinyin && listRefs.current[expandedPinyin]) {
      listRefs.current[expandedPinyin]!.scrollTop = initialScrollTop;
    }
    if (lastTriggerWorkId && arrowRefs.current[lastTriggerWorkId]) {
      arrowRefs.current[lastTriggerWorkId]!.focus({ preventScroll: true });
    }
  }, [expandedPinyin, initialScrollTop, lastTriggerWorkId]);

  if (groups.length === 0) {
    return (
      <div
        style={{
          color: '#5A524B',
          padding: '22px 4px',
          borderTop: '1px solid var(--sloth-hairline, #DFD6CE)',
          lineHeight: 1.75,
        }}
      >
        <div style={{ fontSize: 16, color: '#26201C', marginBottom: 6 }}>
          {t('该作曲家暂未上传正式谱例与分析', 'No published real scores for this composer yet')}
        </div>
        <div style={{ fontSize: 14, color: '#6B645E', marginBottom: 16 }}>
          {t('之前的 AI 演示曲目已全部清空，真实谱例将陆续上传。', 'All placeholder AI demo works have been removed; curated real editions are being added.')}
        </div>
        {onJumpToFeaturedWork && (
          <button
            type="button"
            className="sloth-underline-action"
            onClick={onJumpToFeaturedWork}
            style={{ cursor: 'pointer', fontSize: 15, color: '#89271B' }}
          >
            {t('前往已上线真谱：蒙特威尔第《仙女的哀歌》 →', 'View live edition: Monteverdi · Lamento della ninfa →')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="sloth-genre-catalog" style={{ width: '100%' }}>
      {groups.map((group) => {
        const isOpen = expandedPinyin === group.pinyin;
        return (
          <div
            key={group.pinyin}
            style={{
              borderTop: '1px solid var(--sloth-hairline, #DFD6CE)',
            }}
          >
            <button
              type="button"
              data-genre-toggle={group.pinyin}
              aria-expanded={isOpen}
              onClick={() => {
                onToggleGenre(group.pinyin);
                recordMotion('M08', `Accordion toggle → ${group.genreZh}`, scaledMs(240), 'reader.genreCatalog');
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '15px 4px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  fontSize: 'var(--sloth-genre-size, 18px)',
                  color: isWireframe ? '#0F172A' : 'var(--sloth-brick-red, #89271B)',
                  letterSpacing: '0.06em',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                }}
              >
                <span>{group.genreZh}</span>
                <span style={{ opacity: 0.45, fontSize: 15 }}>/</span>
                <span style={{ fontFamily: 'Georgia, serif', fontSize: 16, letterSpacing: '0.1em' }}>
                  {group.genreEn}
                </span>
              </span>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  fontFamily: 'Georgia, serif',
                  fontSize: 18,
                  color: isOpen ? 'var(--sloth-brick-red, #89271B)' : '#2A2724',
                }}
              >
                {/* PRD Sec 13: Count without leading zero! */}
                <span>{group.works.length}</span>
                <span
                  style={{
                    display: 'inline-block',
                    color: '#262320',
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: `transform ${scaledMs(220)}ms ease`,
                    fontSize: 14,
                  }}
                >
                  ⌄
                </span>
              </span>
            </button>

            {isOpen && (
              <div
                ref={(el) => {
                  listRefs.current[group.pinyin] = el;
                }}
                data-testid={`genre-list-${group.pinyin}`}
                className="sloth-thin-scroll"
                style={{
                  /* PRD Sec 13 & Mockup 02: Exactly 5 visible items (56px * 5 = 280px), inner scroll when > 5 */
                  maxHeight: 282,
                  overflowY: 'auto',
                  paddingBottom: 6,
                  paddingRight: 8,
                }}
              >
                {group.works.map((work) => {
                  const isSelected = work.id === selectedWorkId;
                  return (
                    <div
                      key={work.id}
                      data-work-row={work.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        minHeight: 55,
                        padding: '7px 12px 7px 10px',
                        borderBottom: '1px solid #EAE0D8',
                        borderLeft: isSelected
                          ? `3.5px solid ${isWireframe ? '#0F172A' : 'var(--sloth-ink-accent, #0734C0)'}`
                          : '3.5px solid transparent',
                        backgroundColor: isSelected
                          ? isWireframe
                            ? '#CBD5E1'
                            : 'var(--sloth-selection-bg, #E4EBF9)'
                          : 'transparent',
                        transition: `background-color ${scaledMs(160)}ms ease`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (isSelected && work.hasAnalysis) {
                            const scrollTop = listRefs.current[group.pinyin]?.scrollTop ?? 0;
                            onOpenAnalysis(work, scrollTop);
                            recordMotion('M08', `Open analysis → ${work.originalTitle}`, scaledMs(220), 'reader.genreCatalog');
                          } else {
                            onSelectWork(work);
                            recordMotion('M06', `Switch score → ${work.originalTitle}`, scaledMs(180), 'reader.scoreStage');
                          }
                        }}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 14,
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          padding: 0,
                        }}
                      >
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: isSelected
                              ? isWireframe
                                ? '#0F172A'
                                : 'var(--sloth-ink-accent, #1E40AF)'
                              : 'transparent',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div
                            style={{
                              fontFamily: "Georgia, 'Cormorant Garamond', serif",
                              fontStyle: 'italic',
                              fontSize: 'var(--sloth-nav-size, 18px)',
                              color: '#191715',
                              lineHeight: 1.28,
                            }}
                          >
                            {work.originalTitle}
                          </div>
                          <div
                            style={{
                              fontSize: 'var(--sloth-nav-size, 18px)',
                              color: '#34302C',
                              lineHeight: 1.32,
                            }}
                          >
                            {lang === 'en' && !work.chineseTitle ? work.catalogueNumber : work.chineseTitle}
                          </div>
                        </div>
                      </button>

                      {/* Design Doc Sec 06: Hide trailing arrow if work has no published analysis yet */}
                      {work.hasAnalysis && (
                        <button
                          ref={(el) => {
                            arrowRefs.current[work.id] = el;
                          }}
                          type="button"
                          data-work-analysis-arrow={work.id}
                          title={t('查看分析要点', 'View analysis notes')}
                          aria-label={`${t('查看分析要点', 'View analysis notes')}: ${work.originalTitle}`}
                          onClick={() => {
                            const scrollTop = listRefs.current[group.pinyin]?.scrollTop ?? 0;
                            recordMotion('M08', `Open analysis → ${work.originalTitle}`, scaledMs(240), 'reader.analysisScroll');
                            onOpenAnalysis(work, scrollTop);
                          }}
                          className="sloth-row-arrow-btn"
                        >
                          →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
