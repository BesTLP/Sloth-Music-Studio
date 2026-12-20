import React, { useMemo, useState } from 'react';
import { LayerRenderer, useStudioCanvasMode, type SlotRenderMap } from './LayerRenderer';
import { useData } from '../data/dataStore';
import { useI18n } from '../i18n/i18n';
import { useMotion } from '../motion/MotionContext';
import { TreeShadowCanvas } from '../motion/TreeShadowCanvas';
import { useRouter } from '../router/RouterContext';

export const GlobalHeader: React.FC<{
  forceShelfMode?: boolean;
  activeSectionOverride?: 'score' | 'ppt' | 'terms' | 'stories' | 'none';
}> = ({ forceShelfMode = false, activeSectionOverride }) => {
  const { route, navigate, session, openSearch, closeSearch, updateSession } = useRouter();
  const { data } = useData();
  const { lang, toggleLang, t } = useI18n();
  const { recordMotion, scaledMs, skinMode } = useMotion();
  const isInStudioCanvas = useStudioCanvasMode();
  const [query, setQuery] = useState('');

  const isShelf = forceShelfMode || (!activeSectionOverride && route.name === 'shelf');
  const isScoreSection = activeSectionOverride
    ? activeSectionOverride === 'score'
    : route.name === 'shelf' ||
      route.name === 'reader-catalog' ||
      route.name === 'reader-analysis' ||
      route.name === 'work-article';
  const effectiveWireframe = !isInStudioCanvas && skinMode === 'wireframe';

  const navClick = (target: 'shelf' | 'ppt' | 'terms' | 'stories' | 'purchases') => {
    recordMotion('M10', `Top nav → ${target}`, scaledMs(180));
    if (target === 'shelf') navigate({ name: 'shelf' });
    else if (target === 'ppt') navigate({ name: 'ppt', pptId: session.lastPptId });
    else if (target === 'terms') navigate({ name: 'terms' });
    else if (target === 'stories') navigate({ name: 'stories' });
    else if (target === 'purchases') navigate({ name: 'purchases' });
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { composers: [], works: [], terms: [], decks: [] };
    return {
      composers: data.composers.filter(
        (c) =>
          c.published &&
          (c.originalName.toLowerCase().includes(q) ||
            c.chineseName.toLowerCase().includes(q) ||
            c.sortSurname.toLowerCase().includes(q)),
      ),
      works: data.works.filter(
        (w) =>
          w.published &&
          (w.originalTitle.toLowerCase().includes(q) ||
            w.chineseTitle.toLowerCase().includes(q) ||
            w.catalogueNumber.toLowerCase().includes(q) ||
            w.analysisTopics.some((tp) => tp.toLowerCase().includes(q))),
      ),
      terms: data.terms.filter(
        (term) =>
          term.nameZh.toLowerCase().includes(q) ||
          term.nameEn.toLowerCase().includes(q) ||
          term.aliases.some((a) => a.toLowerCase().includes(q)),
      ),
      decks: data.pptDecks.filter(
        (d) =>
          d.published &&
          (d.titleZh.toLowerCase().includes(q) ||
            d.titleEn.toLowerCase().includes(q) ||
            d.summaryZh.toLowerCase().includes(q)),
      ),
    };
  }, [data, query]);

  const headerSlots: SlotRenderMap = {
    'nav.brand': ({ inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('shelf')}
        style={{
          ...inlineStyle,
          width: '100%',
          height: '100%',
          border: 'none',
          background: inlineStyle.backgroundColor || 'transparent',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          padding: 0,
        }}
        aria-label="sloth music home"
      >
        <span style={{ fontStyle: 'normal', fontWeight: 500 }}>sloth</span>
        <span style={{ width: 6 }} />
        <span style={{ fontStyle: 'italic', fontWeight: 400 }}>music</span>
      </button>
    ),
    'nav.scoreAnalysis': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('shelf')}
        className={`sloth-nav-link ${isScoreSection ? 'is-active' : ''}`}
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <span>{label}</span>
      </button>
    ),
    'nav.ppt': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('ppt')}
        className={`sloth-nav-link ${(activeSectionOverride ? activeSectionOverride === 'ppt' : route.name === 'ppt') ? 'is-active' : ''}`}
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <span>{label}</span>
      </button>
    ),
    'nav.terms': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('terms')}
        className={`sloth-nav-link ${(activeSectionOverride ? activeSectionOverride === 'terms' : route.name === 'terms') ? 'is-active' : ''}`}
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <span>{label}</span>
      </button>
    ),
    'nav.stories': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('stories')}
        className={`sloth-nav-link ${(activeSectionOverride ? activeSectionOverride === 'stories' : route.name === 'stories') ? 'is-active' : ''}`}
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <span>{label}</span>
      </button>
    ),
    'nav.purchasesBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() => navClick('purchases')}
        title={t('已购资料与订单找回', 'Purchases & Order Recovery')}
        className={`sloth-icon-btn ${route.name === 'purchases' ? 'is-active' : ''}`}
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        {label}
      </button>
    ),
    'nav.searchBtn': ({ inlineStyle }) => (
      <button
        type="button"
        onClick={() => {
          recordMotion('M10', 'Open global search modal', scaledMs(160), 'nav.searchBtn');
          openSearch();
        }}
        title={t('全局搜索（作曲家、曲目、作品号、术语）', 'Search composers, works, opus, terms')}
        aria-label={t('搜索', 'Search')}
        className="sloth-icon-btn"
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" />
        </svg>
      </button>
    ),
    'nav.langToggle': ({ inlineStyle }) => (
      <button
        type="button"
        onClick={() => {
          toggleLang();
          recordMotion('M10', `Switch language → ${lang === 'zh' ? 'EN' : 'ZH'}`, scaledMs(100), 'nav.langToggle');
        }}
        data-testid="lang-toggle-btn"
        className="sloth-icon-btn"
        style={{ ...inlineStyle, width: '100%', height: '100%' }}
      >
        <span style={{ fontWeight: lang === 'zh' ? 700 : 400, opacity: lang === 'zh' ? 1 : 0.6 }}>中</span>
        <span style={{ margin: '0 4px', opacity: 0.5 }}>/</span>
        <span style={{ fontWeight: lang === 'en' ? 700 : 400, opacity: lang === 'en' ? 1 : 0.6 }}>EN</span>
      </button>
    ),
  };

  return (
    <>
      <header
        className={`sloth-global-header ${isShelf ? 'is-overlay-shelf' : 'is-paper-header'}`}
        style={{
          position: isShelf ? 'absolute' : 'relative',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          background: effectiveWireframe
            ? '#E2E8F0'
            : isShelf
              ? 'transparent'
              : '#FAF0EA',
          boxShadow: isShelf ? 'none' : 'inset 0 -1px 0 #E5DAD2',
        }}
      >
        {!isShelf && !effectiveWireframe && <TreeShadowCanvas subtleHeaderMode />}
        <LayerRenderer pageId="chrome-header" slots={headerSlots} />
      </header>

      {/* Global Search Modal (PRD Sec 02 & 09: direct jump to target work!) */}
      {!isInStudioCanvas && session.searchOpen && (
        <div
          className="sloth-modal-backdrop"
          onClick={closeSearch}
          role="dialog"
          aria-modal="true"
          aria-label={t('全局搜索', 'Global Search')}
        >
          <div className="sloth-search-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #E4D9CE', paddingBottom: 12 }}>
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  '搜索作曲家（Monteverdi / 蒙特威尔第）、曲名（仙女的哀歌）、术语（Basso Ostinato / 第二实践）…',
                  'Search composer (Monteverdi), work (Lamento della ninfa), or term (Basso Ostinato / Seconda Pratica)…',
                )}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: 16,
                  background: 'transparent',
                  fontFamily: 'inherit',
                }}
              />
              <button type="button" className="sloth-subtle-btn" onClick={closeSearch}>
                Esc ✕
              </button>
            </div>

            {!query.trim() ? (
              <div style={{ padding: '18px 0 6px', fontSize: 14, color: '#6B645E' }}>
                <div style={{ marginBottom: 10 }}>{t('快捷试搜：', 'Quick searches:')}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {['Monteverdi', '蒙特威尔第', '仙女的哀歌', 'Lamento', 'Basso Ostinato', 'Seconda Pratica', 'Text Painting'].map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      className="sloth-chip-btn"
                      onClick={() => setQuery(kw)}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ maxHeight: 420, overflowY: 'auto', marginTop: 14, display: 'grid', gap: 16 }}>
                {searchResults.works.length > 0 && (
                  <div>
                    <div className="sloth-search-group-title">{t('谱例作品（直达目标曲目）', 'Works (Jump to Score)')}</div>
                    {searchResults.works.map((w) => {
                      const comp = data.composers.find((c) => c.id === w.composerId);
                      return (
                        <button
                          key={w.id}
                          type="button"
                          className="sloth-search-hit"
                          onClick={() => {
                            updateSession({
                              composerId: w.composerId,
                              workId: w.id,
                              scorePageIndex: 0,
                              expandedGenrePinyin: w.genrePinyin,
                            });
                            closeSearch();
                            navigate({ name: 'reader-catalog', composerId: w.composerId, workId: w.id });
                          }}
                        >
                          <span>
                            <em>{w.originalTitle}</em> · {w.chineseTitle}
                          </span>
                          <span style={{ color: '#6B645E', fontSize: 13 }}>
                            {comp?.originalName} · {w.catalogueNumber}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {searchResults.composers.length > 0 && (
                  <div>
                    <div className="sloth-search-group-title">{t('作曲家作品集', 'Composers')}</div>
                    {searchResults.composers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="sloth-search-hit"
                        onClick={() => {
                          updateSession({ era: c.era, composerId: c.id });
                          closeSearch();
                          navigate({ name: 'reader-catalog', composerId: c.id });
                        }}
                      >
                        <span>
                          {c.originalName} · {c.chineseName}
                        </span>
                        <span style={{ color: '#6B645E', fontSize: 13 }}>
                          {c.birthYear}–{c.deathYear}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.terms.length > 0 && (
                  <div>
                    <div className="sloth-search-group-title">{t('音乐术语', 'Music Terms')}</div>
                    {searchResults.terms.map((term) => (
                      <button
                        key={term.id}
                        type="button"
                        className="sloth-search-hit"
                        onClick={() => {
                          closeSearch();
                          navigate({ name: 'terms', termId: term.id });
                        }}
                      >
                        <span>
                          {term.nameZh} / {term.nameEn}
                        </span>
                        <span style={{ color: '#6B645E', fontSize: 13 }}>{term.aliases.join(', ')}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.decks.length > 0 && (
                  <div>
                    <div className="sloth-search-group-title">{t('教学课件 PPT', 'Teaching PPTs')}</div>
                    {searchResults.decks.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="sloth-search-hit"
                        onClick={() => {
                          updateSession({ lastPptId: d.id, lastPptSlideIndex: 0 });
                          closeSearch();
                          navigate({ name: 'ppt', pptId: d.id });
                        }}
                      >
                        <span>{lang === 'zh' ? d.titleZh : d.titleEn}</span>
                        <span style={{ color: '#6B645E', fontSize: 13 }}>
                          {d.currency} {d.price}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.works.length === 0 &&
                  searchResults.composers.length === 0 &&
                  searchResults.terms.length === 0 &&
                  searchResults.decks.length === 0 && (
                    <div style={{ color: '#6B645E', padding: '14px 4px' }}>
                      {t('未找到匹配内容，请尝试搜索作曲家姓氏、作品号或中英文术语。', 'No matching results found.')}
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
