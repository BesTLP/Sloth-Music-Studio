import React, { useMemo, useState } from 'react';
import { getComposerPortraitDataUri } from '../assets/bookArtwork';
import { getScorePageDataUri } from '../assets/svgScores';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { getVisibleScorePayload, hasArticleEntitlement, sanitizeAuthorHtml } from '../data/accessGuard';
import { useData } from '../data/dataStore';
import type { Work } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useMotion } from '../motion/MotionContext';
import { GenreAccordionCatalog, ScoreSheetStage, type GenreGroup } from '../motion/ScoreReaderMotion';
import { useRouter } from '../router/RouterContext';

interface ReaderPageProps {
  forcedView?: 'catalog' | 'analysis';
  forcedComposerId?: string;
  forcedWorkId?: string;
  onEmbeddedViewChange?: (view: 'catalog' | 'analysis', workId?: string) => void;
}

export const ReaderPage: React.FC<ReaderPageProps> = ({
  forcedView,
  forcedComposerId,
  forcedWorkId,
  onEmbeddedViewChange,
}) => {
  const { route, navigate, session, updateSession } = useRouter();
  const { data, viewerRole, placeOrder, verifiedEmail } = useData();
  const { lang, t, pickText } = useI18n();
  const { recordMotion, scaledMs } = useMotion();

  const [loadingToken, setLoadingToken] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyerEmail, setBuyerEmail] = useState(verifiedEmail || 'student@demo.slothmusic.org');

  const isAnalysisView = forcedView ? forcedView === 'analysis' : route.name === 'reader-analysis';
  const activeComposerId = forcedComposerId || route.composerId || session.composerId || 'monteverdi';
  const composer =
    data.composers.find((c) => c.id === activeComposerId) ??
    data.composers.find((c) => c.id === 'monteverdi') ??
    data.composers[0];

  const composerWorks = useMemo(
    () =>
      data.works
        .filter((w) => w.composerId === composer.id && w.published)
        .sort((a, b) => a.genrePinyin.localeCompare(b.genrePinyin) || a.orderInGenre - b.orderInGenre),
    [data.works, composer.id],
  );

  // PRD Sec 09: Group by genre sorted by Chinese pinyin initials, hiding empty groups
  const genreGroups = useMemo<GenreGroup[]>(() => {
    const map = new Map<string, GenreGroup>();
    for (const w of composerWorks) {
      const existing = map.get(w.genrePinyin);
      if (existing) {
        existing.works.push(w);
      } else {
        map.set(w.genrePinyin, {
          pinyin: w.genrePinyin,
          genreZh: w.genreZh,
          genreEn: w.genreEn,
          works: [w],
        });
      }
    }
    return [...map.values()].sort((a, b) => a.pinyin.localeCompare(b.pinyin));
  }, [composerWorks]);

  const activeWork = useMemo<Work | null>(() => {
    const targetId = forcedWorkId || route.workId || session.workId;
    return composerWorks.find((w) => w.id === targetId) ?? composerWorks[0] ?? null;
  }, [composerWorks, forcedWorkId, route.workId, session.workId]);

  const expandedGenre = useMemo(() => {
    if (session.expandedGenrePinyin && genreGroups.some((g) => g.pinyin === session.expandedGenrePinyin)) {
      return session.expandedGenrePinyin;
    }
    return activeWork?.genrePinyin ?? genreGroups[0]?.pinyin ?? null;
  }, [activeWork?.genrePinyin, genreGroups, session.expandedGenrePinyin]);

  const scorePayload = useMemo(
    () =>
      activeWork
        ? getVisibleScorePayload(activeWork, viewerRole, data.orders)
        : { mode: 'no_score' as const, totalPages: 0, visiblePages: [], canDownloadFullScore: false, isNonContiguousPreview: false, downloadHandle: null },
    [activeWork, viewerRole, data.orders],
  );

  const safePageIdx = Math.min(session.scorePageIndex, Math.max(0, scorePayload.visiblePages.length - 1));
  const currentScorePage = scorePayload.visiblePages[safePageIdx];

  const handleSelectWork = (work: Work) => {
    setLoadingToken((n) => n + 1);
    updateSession({
      composerId: composer.id,
      workId: work.id,
      scorePageIndex: 0, // PRD Sec 10: switch work resets to first permitted page without inheriting previous work's permission!
      expandedGenrePinyin: work.genrePinyin,
    });
    setDrawerOpen(false);
    if (onEmbeddedViewChange) onEmbeddedViewChange('catalog', work.id);
    else navigate({ name: 'reader-catalog', composerId: composer.id, workId: work.id });
  };

  const handleOpenAnalysis = (work: Work, scrollTop: number) => {
    const switchedWork = work.id !== activeWork?.id;
    if (switchedWork) setLoadingToken((n) => n + 1);
    updateSession({
      composerId: composer.id,
      workId: work.id,
      scorePageIndex: switchedWork ? 0 : safePageIdx,
      expandedGenrePinyin: work.genrePinyin,
      catalogScrollTop: scrollTop,
      lastTriggerWorkId: work.id,
    });
    if (onEmbeddedViewChange) onEmbeddedViewChange('analysis', work.id);
    else navigate({ name: 'reader-analysis', composerId: composer.id, workId: work.id });
  };

  const handleStepPage = (delta: number) => {
    if (scorePayload.visiblePages.length <= 1) return;
    const next = Math.max(0, Math.min(scorePayload.visiblePages.length - 1, safePageIdx + delta));
    if (next !== safePageIdx) {
      recordMotion('M07', `Score page ${safePageIdx + 1} → ${next + 1}`, scaledMs(180), 'reader.pageControls');
      updateSession({ scorePageIndex: next });
    }
  };

  const handleZoom = (delta: number) => {
    const next = Math.round(Math.max(0.8, Math.min(1.8, session.scoreZoom + delta)) * 10) / 10;
    recordMotion('M07', `Score zoom → ${Math.round(next * 100)}%`, scaledMs(160), 'reader.zoomControls');
    updateSession({ scoreZoom: next });
  };

  const handleScoreDownload = () => {
    if (!activeWork) return;
    if (scorePayload.canDownloadFullScore && scorePayload.downloadHandle) {
      setDownloadNotice(
        t(
          `已授权下载完整标注谱：《${activeWork.chineseTitle}》（${scorePayload.totalPages} 页，句柄 ${scorePayload.downloadHandle}）`,
          `Authorized full annotated score download: ${activeWork.originalTitle} (${scorePayload.totalPages} pp., handle ${scorePayload.downloadHandle})`,
        ),
      );
      return;
    }
    setCheckoutOpen(true);
  };

  const sharedLeftSlots: SlotRenderMap = {
    'reader.backToShelfBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="back-to-shelf-btn"
        onClick={() => {
          updateSession({ era: composer.era, composerId: composer.id });
          recordMotion('M10', `Return to Shelf (${composer.sortSurname})`, scaledMs(220), 'reader.backToShelfBtn');
          navigate({ name: 'shelf' });
        }}
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          border: 'none',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: 0,
        }}
      >
        {label}
      </button>
    ),
    'reader.scoreStage': ({ inlineStyle, isWireframe }) => (
      <div
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          overflow: session.scoreZoom > 1 ? 'hidden' : 'visible',
        }}
      >
        <ScoreSheetStage
          work={activeWork}
          composer={composer}
          payload={scorePayload}
          pageIndex={safePageIdx}
          zoom={session.scoreZoom}
          loadingToken={loadingToken}
          onStepPage={handleStepPage}
          onRetry={() => setLoadingToken((n) => n + 1)}
          isWireframe={isWireframe}
        />
      </div>
    ),
    'reader.zoomControls': ({ inlineStyle }) => (
      <div
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <button type="button" className="sloth-mini-ctrl" aria-label={t('缩小', 'Zoom out')} onClick={() => handleZoom(-0.2)}>
          −
        </button>
        <button type="button" className="sloth-mini-ctrl" aria-label={t('放大', 'Zoom in')} onClick={() => handleZoom(0.2)}>
          +
        </button>
        <button
          type="button"
          className="sloth-mini-ctrl"
          aria-label={t('全屏检视', 'Fullscreen')}
          onClick={() => {
            recordMotion('M07', 'Open fullscreen score viewer', scaledMs(200), 'reader.zoomControls');
            setFullscreenOpen(true);
          }}
        >
          ⛶
        </button>
      </div>
    ),
    'reader.pageControls': ({ inlineStyle }) => (
      <div
        data-testid="score-page-controls"
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontFamily: 'Georgia, serif',
        }}
      >
        <button
          type="button"
          className="sloth-mini-ctrl"
          aria-label={t('上一页', 'Previous page')}
          disabled={safePageIdx <= 0}
          onClick={() => handleStepPage(-1)}
        >
          ←
        </button>
        <span style={{ whiteSpace: 'nowrap', fontSize: 14, letterSpacing: '0.03em' }}>
          {scorePayload.visiblePages.length === 0
            ? '0/0'
            : scorePayload.isNonContiguousPreview
              ? `p.${currentScorePage?.pageNumber} (${safePageIdx + 1}/${scorePayload.visiblePages.length})`
              : `${currentScorePage?.pageNumber ?? safePageIdx + 1}/${scorePayload.totalPages}`}
        </span>
        <button
          type="button"
          className="sloth-mini-ctrl"
          aria-label={t('下一页', 'Next page')}
          disabled={safePageIdx >= scorePayload.visiblePages.length - 1}
          onClick={() => handleStepPage(1)}
        >
          →
        </button>
      </div>
    ),
  };

  const catalogSlots: SlotRenderMap = {
    ...sharedLeftSlots,
    'reader.composerHeader': ({ inlineStyle, isWireframe }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 20 }}>
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: '50%',
            overflow: 'hidden',
            flexShrink: 0,
            border: isWireframe ? '1.5px dashed #475569' : 'none',
            background: '#D9D5D0',
          }}
        >
          <img
            src={getComposerPortraitDataUri(composer)}
            alt={composer.originalName}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: `${composer.avatarFocusX ?? 50}% ${composer.avatarFocusY ?? 35}%`,
              filter: isWireframe ? 'grayscale(1) opacity(0.5)' : 'grayscale(1)',
            }}
          />
        </div>
        <div>
          <h1
            style={{
              margin: 0,
              fontFamily: "Georgia, 'Cormorant Garamond', serif",
              fontSize: 36,
              fontWeight: 400,
              lineHeight: 1.15,
              color: '#161412',
            }}
          >
            {composer.originalName}
          </h1>
          <div style={{ marginTop: 6, fontSize: 18, color: '#38332E', display: 'flex', gap: 16 }}>
            <span>{composer.chineseName}</span>
            <span style={{ fontFamily: 'Georgia, serif' }}>
              {composer.birthYear}–{composer.deathYear}
            </span>
          </div>
        </div>
      </div>
    ),
    'reader.genreCatalog': ({ isWireframe }) => (
      <GenreAccordionCatalog
        groups={genreGroups}
        expandedPinyin={expandedGenre}
        selectedWorkId={activeWork?.id ?? ''}
        initialScrollTop={session.catalogScrollTop}
        lastTriggerWorkId={session.lastTriggerWorkId}
        onToggleGenre={(pinyin) =>
          updateSession({ expandedGenrePinyin: expandedGenre === pinyin ? null : pinyin })
        }
        onSelectWork={handleSelectWork}
        onOpenAnalysis={handleOpenAnalysis}
        onJumpToFeaturedWork={() => {
          const firstPublished = data.works.find((w) => w.published);
          if (!firstPublished) return;
          updateSession({
            composerId: firstPublished.composerId,
            workId: firstPublished.id,
            scorePageIndex: 0,
            expandedGenrePinyin: firstPublished.genrePinyin,
          });
          navigate({ name: 'reader-catalog', composerId: firstPublished.composerId, workId: firstPublished.id });
        }}
        isWireframe={isWireframe}
      />
    ),
  };

  const analysisSlots: SlotRenderMap = {
    ...sharedLeftSlots,
    'reader.backToCatalogBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="back-to-catalog-btn"
        onClick={() => {
          recordMotion('M08', 'Return to Genre Catalog (restore scroll & focus)', scaledMs(220), 'reader.backToCatalogBtn');
          if (onEmbeddedViewChange) onEmbeddedViewChange('catalog', activeWork?.id);
          else navigate({ name: 'reader-catalog', composerId: composer.id, workId: activeWork?.id });
        }}
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          border: 'none',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: 0,
        }}
      >
        {label}
      </button>
    ),
    'reader.workHeading': ({ inlineStyle }) => {
      if (!activeWork) return null;
      return (
        <div
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            borderBottom: '1px solid var(--sloth-hairline, #DFD6CE)',
            paddingBottom: 14,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {activeWork.isArtSong ? (
            <>
              <h1
                style={{
                  margin: 0,
                  fontFamily: "Georgia, 'Cormorant Garamond', serif",
                  fontStyle: 'italic',
                  fontSize: 44,
                  fontWeight: 400,
                  lineHeight: 1.15,
                  color: '#181614',
                }}
              >
                {activeWork.originalTitle}
              </h1>
              <div style={{ marginTop: 8, fontSize: 19, color: '#38332E' }}>
                {activeWork.chineseTitle} · {composer.originalName} · {activeWork.subtitle || activeWork.catalogueNumber}
              </div>
            </>
          ) : (
            <>
              <h1
                style={{
                  margin: 0,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'baseline',
                  gap: 14,
                  lineHeight: 1.15,
                  color: '#181614',
                }}
              >
                <span style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif", fontStyle: 'italic', fontSize: 46, fontWeight: 400 }}>
                  {activeWork.originalTitle}
                </span>
                <span style={{ fontSize: 32, fontWeight: 500 }}>{activeWork.chineseTitle}</span>
              </h1>
              <div style={{ marginTop: 8, fontSize: 18, color: '#38332E', fontFamily: 'Georgia, serif' }}>
                {composer.originalName} &nbsp;/&nbsp; {activeWork.subtitle || activeWork.catalogueNumber}
              </div>
            </>
          )}
        </div>
      );
    },
    'reader.analysisScroll': ({ inlineStyle }) => {
      if (!activeWork) return null;
      const prompt = pickText(activeWork.readingPrompt);
      const bg = pickText(activeWork.background);
      const bgParagraphs = bg.text ? bg.text.split(/\n\s*\n/).filter(Boolean) : [];
      const formIntro = pickText(activeWork.formIntro);
      const hasAnyKeyArea = activeWork.formRows.some((r) => Boolean(r.keyArea));

      return (
        <div
          data-testid="analysis-scroll-pane"
          className="sloth-thin-scroll"
          style={{
            ...inlineStyle,
            width: '100%',
            height: '100%',
            overflowY: 'auto',
            paddingRight: 16,
            paddingBottom: 28,
            borderBottom: '1px solid var(--sloth-hairline, #DDD3CC)',
          }}
        >
          {prompt.text && (
            <p style={{ marginTop: 4, marginBottom: 20, fontSize: 17.5, color: '#22262E', lineHeight: 1.65 }}>
              {prompt.text}
              {prompt.fallbackBadge && <span className="sloth-lang-badge">{prompt.fallbackBadge}</span>}
            </p>
          )}

          {bgParagraphs.length > 0 && (
            <section style={{ marginBottom: 16 }} data-testid="work-background-section">
              <h3 className="sloth-analysis-h3" style={{ marginTop: 0, marginBottom: 6 }}>
                <span>{t('背景', 'Background')}</span>
                <span style={{ opacity: 0.45, margin: '0 8px' }}>/</span>
                <em style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif" }}>Background</em>
              </h3>
              {bgParagraphs.map((para, idx) => (
                <p key={idx} style={{ margin: '5px 0 8px', lineHeight: 1.62 }}>
                  {para}
                </p>
              ))}
            </section>
          )}

          {/* PRD Sec 03: Optional Form Table — rendered ONLY when formTableEnabled is true! */}
          {activeWork.formTableEnabled && activeWork.formRows.length > 0 && (
            <div style={{ marginBottom: 20 }} data-testid="work-form-table">
              <h3 className="sloth-analysis-h3" style={{ marginTop: 0, marginBottom: 4 }}>
                <span>{t('曲式分析', 'Form Analysis')}</span>
                <span style={{ opacity: 0.45, margin: '0 8px' }}>/</span>
                <em style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif" }}>Form Analysis</em>
              </h3>
              {formIntro.text && (
                <p style={{ margin: '4px 0 8px', lineHeight: 1.55 }}>{formIntro.text}</p>
              )}
              <table className="sloth-form-table">
                <thead>
                  <tr>
                    <th>{t('Section', 'Section')}</th>
                    <th>{t('Measures', 'Measures')}</th>
                    <th>{hasAnyKeyArea ? t('调性 / 音乐特征', 'Key / Musical Features') : t('Musical Features', 'Musical Features')}</th>
                  </tr>
                </thead>
                <tbody>
                  {activeWork.formRows.map((row, idx) => {
                    const cueText = pickText(row.listeningCue).text;
                    const featureCell =
                      row.keyArea && cueText ? `${row.keyArea} · ${cueText}` : row.keyArea || cueText || '—';
                    return (
                      <tr key={idx}>
                        <td style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif", fontWeight: 500 }}>{row.section}</td>
                        <td style={{ fontFamily: 'Georgia, serif', whiteSpace: 'nowrap' }}>{row.measures}</td>
                        <td>{featureCell}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeWork.blocks.map((block) => {
            if (block.type === 'heading_text') {
              const paras =
                lang === 'en' && block.paragraphsEn && block.paragraphsEn.length > 0
                  ? block.paragraphsEn
                  : block.paragraphsZh;
              const missingEn = lang === 'en' && (!block.paragraphsEn || block.paragraphsEn.length === 0);

              return (
                <section key={block.id} style={{ marginBottom: 24 }}>
                  <h3 className="sloth-analysis-h3">
                    <span>{block.headingZh}</span>
                    {block.headingEn && !block.headingZh.includes(block.headingEn) && (
                      <>
                        <span style={{ opacity: 0.45, margin: '0 8px' }}>/</span>
                        <em style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif" }}>{block.headingEn}</em>
                      </>
                    )}
                    {missingEn && <span className="sloth-lang-badge">Chinese only</span>}
                  </h3>
                  {block.htmlOverride ? (
                    <div
                      className="sloth-rich-html"
                      dangerouslySetInnerHTML={{ __html: sanitizeAuthorHtml(block.htmlOverride) }}
                    />
                  ) : (
                    paras.map((p, idx) => (
                      <p key={idx} style={{ margin: '8px 0 12px', lineHeight: 1.75 }}>
                        {p}
                      </p>
                    ))
                  )}
                  {block.linkedTermIds && block.linkedTermIds.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      {block.linkedTermIds.map((tid) => {
                        const term = data.terms.find((tm) => tm.id === tid);
                        if (!term) return null;
                        return (
                          <button
                            key={tid}
                            type="button"
                            className="sloth-term-pill"
                            onClick={() => navigate({ name: 'terms', termId: tid })}
                          >
                            # {lang === 'zh' ? `${term.nameZh} (${term.nameEn})` : term.nameEn}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            }

            if (block.type === 'lyrics') {
              // PRD Sec 13 & Design Doc Sec 08: Art song stanza-by-stanza aligned lyrics!
              const isContinuation = block.id === 'blk-gret-lyrics-2';
              return (
                <section
                  key={block.id}
                  style={{ marginTop: isContinuation ? 56 : 0, marginBottom: 26 }}
                  data-testid="art-song-lyrics"
                >
                  <h3 className="sloth-analysis-h3">
                    <span>{block.headingZh}</span>
                    <span style={{ opacity: 0.45, margin: '0 8px' }}>/</span>
                    <em style={{ fontFamily: "Georgia, 'Cormorant Garamond', serif" }}>{block.headingEn}</em>
                  </h3>
                  {block.stanzas.map((stanza) => {
                    const comm =
                      lang === 'en' && stanza.commentaryEn && stanza.commentaryEn.length > 0
                        ? stanza.commentaryEn
                        : stanza.commentaryZh;
                    return (
                      <div key={stanza.id} style={{ marginBottom: 20 }}>
                        <div className="sloth-lyrics-stanza">
                          {stanza.lines.map((line, lIdx) => (
                            <div key={lIdx} className="sloth-lyric-pair">
                              <div className="sloth-lyric-orig">{line.original}</div>
                              <div className="sloth-lyric-trans">{lang === 'zh' ? line.zh : line.en}</div>
                            </div>
                          ))}
                        </div>
                        {comm && comm.length > 0 && (
                          <div style={{ marginTop: 10 }}>
                            {comm.map((c, cIdx) => (
                              <p key={cIdx} style={{ margin: '6px 0 8px', color: '#2E3645' }}>
                                {c}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              );
            }

            if (block.type === 'quote') {
              return (
                <blockquote key={block.id} className="sloth-quote-block">
                  <p style={{ margin: 0 }}>{lang === 'en' && block.quoteEn ? block.quoteEn : block.quoteZh}</p>
                  <footer style={{ marginTop: 6, fontSize: 13, color: '#6B645E' }}>— {block.source}</footer>
                </blockquote>
              );
            }

            if (block.type === 'references') {
              return (
                <div key={block.id} style={{ marginTop: 18, paddingTop: 12, borderTop: '1px dashed #DFD6CE', fontSize: 14, color: '#5A524B' }}>
                  <strong>{t('参考文献与谱本来源', 'References & Sources')}</strong>
                  <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                    {block.items.map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                </div>
              );
            }

            return null;
          })}
        </div>
      );
    },
    'reader.fullArticleBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        data-testid="open-full-article-btn"
        className="sloth-underline-action"
        onClick={() => activeWork && navigate({ name: 'work-article', workId: activeWork.id })}
        style={{ ...inlineStyle, width: 'auto', height: '100%', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
      >
        <span>{label}</span>
      </button>
    ),
    'reader.downloadScoreBtn': ({ label, inlineStyle }) => {
      const text =
        scorePayload.mode === 'free_all'
          ? t('免费下载标注谱 ↓', 'Free Score PDF ↓')
          : scorePayload.canDownloadFullScore
            ? t('下载完整标注谱 ↓', 'Download Full Score ↓')
            : label;
      return (
        <button
          type="button"
          data-testid="download-score-btn"
          className="sloth-underline-action"
          onClick={handleScoreDownload}
          style={{ ...inlineStyle, width: 'auto', height: '100%', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
        >
          <span>{text}</span>
        </button>
      );
    },
  };

  return (
    <main className="sloth-page-shell" style={{ position: 'relative' }}>
      {/* Mobile drawer trigger (Design Doc Sec 03: narrow screens use "作品目录" drawer) */}
      <button
        type="button"
        className="sloth-mobile-catalog-trigger"
        onClick={() => setDrawerOpen(true)}
      >
        ☰ {t('作品目录', 'Works Catalog')} ({composerWorks.length})
      </button>

      <LayerRenderer
        pageId={isAnalysisView ? 'reader-analysis' : 'reader-catalog'}
        slots={isAnalysisView ? analysisSlots : catalogSlots}
      />

      {downloadNotice && (
        <div className="sloth-toast-banner" role="status">
          <span>{downloadNotice}</span>
          <button type="button" className="sloth-subtle-btn" onClick={() => setDownloadNotice(null)}>
            ✕
          </button>
        </div>
      )}

      {/* Fullscreen score lightbox */}
      {fullscreenOpen && activeWork && currentScorePage && (
        <div className="sloth-modal-backdrop" onClick={() => setFullscreenOpen(false)} role="dialog" aria-modal="true">
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(760px, 94vw)',
              maxHeight: '92vh',
              overflow: 'auto',
              background: '#FEFAF7',
              borderRadius: 8,
              padding: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong>
                {activeWork.originalTitle} · {t(`原谱第 ${currentScorePage.pageNumber} 页`, `Page ${currentScorePage.pageNumber}`)}
              </strong>
              <button type="button" className="sloth-subtle-btn" onClick={() => setFullscreenOpen(false)}>
                {t('关闭全屏', 'Close')} ✕
              </button>
            </div>
            <img
              src={getScorePageDataUri(currentScorePage.svgKey, activeWork.originalTitle, composer.originalName, currentScorePage.pageNumber)}
              alt={activeWork.originalTitle}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
        </div>
      )}

      {/* Custom Preview Score Unlock / Checkout Modal */}
      {checkoutOpen && activeWork && (
        <div className="sloth-modal-backdrop" onClick={() => setCheckoutOpen(false)} role="dialog" aria-modal="true">
          <div className="sloth-checkout-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>
              {t('解锁完整标注谱与深度分析文章', 'Unlock Full Annotated Score & Article')}
            </h3>
            <p style={{ fontSize: 14, color: '#5A524B' }}>
              {t(
                `本曲当前开放预览 ${scorePayload.visiblePages.length} / ${scorePayload.totalPages} 页。购买「完整分析文章」即可解锁整谱并下载原件（教学 PPT 独立计价，互不绑定）。`,
                `Currently showing ${scorePayload.visiblePages.length} / ${scorePayload.totalPages} preview pages. Purchasing the Full Analysis Article unlocks the complete annotated score (Teaching PPT sold separately).`,
              )}
            </p>
            <div className="sloth-checkout-box">
              <div>
                <strong>{activeWork.originalTitle}</strong> · {activeWork.chineseTitle}
              </div>
              <div style={{ fontSize: 13, color: '#5A524B', marginTop: 4 }}>
                {lang === 'zh' ? activeWork.article.fullOnlySummaryZh : activeWork.article.fullOnlySummaryEn}
              </div>
              <div style={{ marginTop: 8, fontWeight: 700, color: '#263E74' }}>
                {activeWork.article.currency} {activeWork.article.price}
              </div>
            </div>
            <label style={{ display: 'block', marginTop: 12, fontSize: 13 }}>
              {t('订单接收与找回邮箱', 'Order email (for receipt & recovery)')}
              <input
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="sloth-input"
                style={{ marginTop: 4 }}
              />
            </label>
            <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="sloth-primary-btn"
                onClick={() => {
                  const res = placeOrder({
                    email: buyerEmail,
                    productId: activeWork.article.productId,
                    productKind: 'article',
                    titleZh: `《${activeWork.chineseTitle}》完整分析文章`,
                    titleEn: `${activeWork.originalTitle} · Full Analysis`,
                    price: activeWork.article.price,
                    currency: activeWork.article.currency,
                    version: activeWork.article.version,
                    fileLanguage: activeWork.article.fileLanguage,
                    includedItemsZh: [activeWork.article.fullOnlySummaryZh],
                    includedItemsEn: [activeWork.article.fullOnlySummaryEn],
                  });
                  setCheckoutOpen(false);
                  setDownloadNotice(
                    res.duplicate
                      ? t('您已购买过此商品，已直接恢复下载权限（不重复发货）。', 'Already purchased—download unlocked without duplicate fulfillment.')
                      : t(`付款核实成功（订单 ${res.order.orderId}），完整标注谱与文章已解锁！`, `Payment verified (${res.order.orderId})! Full score & article unlocked.`),
                  );
                }}
              >
                {t('模拟完成付款并解锁', 'Complete Demo Payment')}
              </button>
              <button
                type="button"
                className="sloth-subtle-btn"
                onClick={() => {
                  const res = placeOrder({
                    email: buyerEmail,
                    productId: activeWork.article.productId,
                    productKind: 'article',
                    titleZh: `《${activeWork.chineseTitle}》完整分析文章`,
                    titleEn: `${activeWork.originalTitle} · Full Analysis`,
                    price: activeWork.article.price,
                    currency: activeWork.article.currency,
                    version: activeWork.article.version,
                    fileLanguage: activeWork.article.fileLanguage,
                    includedItemsZh: [activeWork.article.fullOnlySummaryZh],
                    includedItemsEn: [activeWork.article.fullOnlySummaryEn],
                    simulatePending: true,
                  });
                  setCheckoutOpen(false);
                  setDownloadNotice(
                    t(`订单 ${res.order.orderId} 正在确认付款中，请前往「已购资料」刷新状态。`, `Order ${res.order.orderId} pending confirmation—check Purchases to refresh.`),
                  );
                }}
              >
                {t('模拟「正在确认付款」状态', 'Simulate Pending Payment')}
              </button>
              <button type="button" className="sloth-subtle-btn" onClick={() => setCheckoutOpen(false)}>
                {t('取消（不授权）', 'Cancel')}
              </button>
            </div>
            {hasArticleEntitlement(activeWork, viewerRole, data.orders) && (
              <div style={{ marginTop: 10, fontSize: 12, color: '#166534' }}>
                ✓ {t('当前视角已具备下载权限', 'Current role already holds entitlement')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Narrow-screen Works Catalog Drawer */}
      {drawerOpen && (
        <div className="sloth-modal-backdrop" onClick={() => setDrawerOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(380px, 90vw)',
              height: '86vh',
              background: '#FEFAF7',
              borderRadius: 10,
              padding: 18,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <strong>
                {composer.originalName} · {composer.chineseName}
              </strong>
              <button type="button" className="sloth-subtle-btn" onClick={() => setDrawerOpen(false)}>
                ✕
              </button>
            </div>
            <GenreAccordionCatalog
              groups={genreGroups}
              expandedPinyin={expandedGenre}
              selectedWorkId={activeWork?.id ?? ''}
              initialScrollTop={0}
              lastTriggerWorkId={null}
              onToggleGenre={(p) => updateSession({ expandedGenrePinyin: expandedGenre === p ? null : p })}
              onSelectWork={handleSelectWork}
              onOpenAnalysis={(w, st) => {
                setDrawerOpen(false);
                handleOpenAnalysis(w, st);
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
};
