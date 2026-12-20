import React, { useMemo, useState } from 'react';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { hasPptEntitlement } from '../data/accessGuard';
import { useData } from '../data/dataStore';
import type { FileLanguage, PptDeck } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { PptDeckMotion } from '../motion/PptDeckMotion';
import { useRouter } from '../router/RouterContext';

export const PptPage: React.FC = () => {
  const { route, navigate, session, updateSession } = useRouter();
  const { data, viewerRole, placeOrder, verifiedEmail } = useData();
  const { lang, t, formatFileLanguage } = useI18n();

  const [typeFilter, setTypeFilter] = useState<'all' | PptDeck['deckType']>('all');
  const [catFilter, setCatFilter] = useState<'all' | PptDeck['category']>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | PptDeck['level']>('all');
  const [langFilter, setLangFilter] = useState<'all' | FileLanguage>('all');
  const [buyerEmail, setBuyerEmail] = useState(verifiedEmail || 'teacher@demo.slothmusic.org');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredDecks = useMemo(
    () =>
      data.pptDecks.filter(
        (d) =>
          d.published &&
          (typeFilter === 'all' || d.deckType === typeFilter) &&
          (catFilter === 'all' || d.category === catFilter) &&
          (levelFilter === 'all' || d.level === levelFilter) &&
          (langFilter === 'all' || d.fileLanguage === langFilter),
      ),
    [data.pptDecks, typeFilter, catFilter, levelFilter, langFilter],
  );

  const activeDeck = useMemo(() => {
    const targetId = route.pptId || session.lastPptId;
    return filteredDecks.find((d) => d.id === targetId) ?? filteredDecks[0] ?? null;
  }, [filteredDecks, route.pptId, session.lastPptId]);

  const unlocked = activeDeck ? hasPptEntitlement(activeDeck, viewerRole, data.orders) : false;

  const openSlides = useMemo(() => {
    if (!activeDeck) return [];
    const allowed = new Set(activeDeck.previewSlides);
    return activeDeck.slides.filter((s) => allowed.has(s.slideNumber));
  }, [activeDeck]);

  const handleSelectDeck = (deck: PptDeck) => {
    updateSession({ lastPptId: deck.id, lastPptSlideIndex: 0 });
    navigate({ name: 'ppt', pptId: deck.id });
    setNotice(null);
  };

  const handleBuyDeck = () => {
    if (!activeDeck) return;
    const res = placeOrder({
      email: buyerEmail,
      productId: activeDeck.productId,
      productKind: 'ppt',
      titleZh: `教学课件 PPT：${activeDeck.titleZh}`,
      titleEn: `Teaching PPT: ${activeDeck.titleEn}`,
      price: activeDeck.price,
      currency: activeDeck.currency,
      version: activeDeck.version,
      fileLanguage: activeDeck.fileLanguage,
      includedItemsZh: [`${activeDeck.fileFormat}（共 ${activeDeck.totalSlides} 页）`, activeDeck.classroomScopeZh],
      includedItemsEn: [`${activeDeck.fileFormat} (${activeDeck.totalSlides} slides)`, activeDeck.classroomScopeEn],
    });
    setNotice(
      res.duplicate
        ? t('该邮箱已购本课件，已恢复全站关联入口下载权限。', 'Already purchased—unlocked across all linked works.')
        : t(`付款成功（${res.order.orderId}）！本课件在专题目录与所有关联作品页均已解锁。`, `Purchase verified (${res.order.orderId})! Unlocked here and on all linked work pages.`),
    );
  };

  const linkedWorks = useMemo(
    () => (activeDeck ? data.works.filter((w) => activeDeck.linkedWorkIds.includes(w.id)) : []),
    [activeDeck, data.works],
  );

  const slots: SlotRenderMap = {
    'ppt.header': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>{label}</div>
    ),
    'ppt.filters': () => (
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', width: '100%', height: '100%' }}>
        <select className="sloth-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}>
          <option value="all">{t('全部类型（单曲/专题）', 'All Deck Types')}</option>
          <option value="thematic">{t('专题型 Thematic', 'Thematic')}</option>
          <option value="single_work">{t('单曲型 Single Work', 'Single Work')}</option>
        </select>
        <select className="sloth-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value as typeof catFilter)}>
          <option value="all">{t('全部分类', 'All Categories')}</option>
          <option value="history">{t('音乐史 Music History', 'Music History')}</option>
          <option value="theory">{t('音乐理论 Music Theory', 'Music Theory')}</option>
          <option value="analysis">{t('作品分析 Work Analysis', 'Work Analysis')}</option>
        </select>
        <select className="sloth-select" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}>
          <option value="all">{t('全部适用程度', 'All Levels')}</option>
          <option value="high_school">{t('海外高中 / AP / IB', 'High School / AP / IB')}</option>
          <option value="undergraduate">{t('大学本科', 'Undergraduate')}</option>
          <option value="advanced">{t('高阶 / 音乐学院', 'Advanced / Conservatory')}</option>
        </select>
        <select className="sloth-select" value={langFilter} onChange={(e) => setLangFilter(e.target.value as typeof langFilter)}>
          <option value="all">{t('全部语言', 'All Languages')}</option>
          <option value="bilingual">{t('中英混排', 'Bilingual')}</option>
          <option value="zh">{t('仅中文', 'Chinese')}</option>
          <option value="en">{t('仅英文', 'English')}</option>
        </select>
        <span style={{ fontSize: 13, color: '#6B645E', marginLeft: 'auto' }}>
          {t(`共 ${filteredDecks.length} 套课件`, `${filteredDecks.length} decks`)}
        </span>
      </div>
    ),
    'ppt.indexList': () => (
      <div style={{ width: '100%', height: '100%', overflowY: 'auto', paddingRight: 10, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredDecks.map((deck) => {
          const isSelected = activeDeck?.id === deck.id;
          const isOwned = hasPptEntitlement(deck, viewerRole, data.orders);
          return (
            <div
              key={deck.id}
              data-ppt-card={deck.id}
              style={{
                border: isSelected ? '1.5px solid #263E74' : '1px solid #E3D7CC',
                background: isSelected ? '#F2F6FD' : '#FFFFFF',
                borderRadius: 8,
                padding: '14px 16px',
              }}
            >
              <button
                type="button"
                onClick={() => handleSelectDeck(deck)}
                style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', gap: 8, fontSize: 11, color: '#8B261D', fontWeight: 600 }}>
                  <span>{deck.deckType === 'thematic' ? t('专题型', 'THEMATIC') : t('单曲型', 'SINGLE WORK')}</span>
                  <span>·</span>
                  <span>
                    {deck.category === 'history' ? t('音乐史', 'HISTORY') : deck.category === 'theory' ? t('音乐理论', 'THEORY') : t('作品分析', 'ANALYSIS')}
                  </span>
                  {isOwned && <span style={{ color: '#166534', marginLeft: 'auto' }}>✓ {t('已购', 'Owned')}</span>}
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, color: '#1E1D1B', marginTop: 4 }}>
                  {lang === 'zh' ? deck.titleZh : deck.titleEn}
                </div>
                <div style={{ fontSize: 13, color: '#5A524B', marginTop: 4, lineHeight: 1.5 }}>
                  {lang === 'zh' ? deck.summaryZh : deck.summaryEn}
                </div>
              </button>

              {isSelected && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #D6CBC0' }}>
                  <div style={{ fontSize: 12, color: '#6B645E', marginBottom: 6 }}>
                    {t('章节样页切换（点击置换右侧顶层幻灯片）：', 'Chapters & Examples:')}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {deck.chapters.map((ch) => (
                      <div key={ch.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="sloth-chapter-btn"
                          onClick={() => {
                            const slideIdx = openSlides.findIndex((s) => s.slideNumber === ch.slideNumbers[0]);
                            if (slideIdx >= 0) updateSession({ lastPptSlideIndex: slideIdx });
                          }}
                        >
                          {lang === 'zh' ? ch.titleZh : ch.titleEn}
                        </button>
                        {ch.slideNumbers.length > 1 && (
                          <div style={{ display: 'flex', gap: 4 }}>
                            {ch.slideNumbers.map((sn, i) => (
                              <button
                                key={sn}
                                type="button"
                                className="sloth-chip-btn"
                                onClick={() => {
                                  const idx = openSlides.findIndex((s) => s.slideNumber === sn);
                                  if (idx >= 0) updateSession({ lastPptSlideIndex: idx });
                                }}
                              >
                                {ch.exampleLabels?.[i] ?? `#${sn}`}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* PRD Sec 08: Hide linked works completely if deck has zero linked works AND zero unlinked work names! */}
                  {(linkedWorks.length > 0 || deck.unlinkedWorkNames.length > 0) && (
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #D6CBC0' }} data-testid="ppt-linked-works">
                      <div style={{ fontSize: 12, color: '#6B645E', marginBottom: 6 }}>
                        {t('关联作品（点开后返回保留本课件状态）：', 'Linked Works:')}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {linkedWorks.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            className="sloth-term-pill"
                            onClick={() =>
                              navigate({ name: 'reader-analysis', composerId: w.composerId, workId: w.id })
                            }
                          >
                            {w.originalTitle} · {w.chineseTitle} ↗
                          </button>
                        ))}
                        {/* PRD Sec 08: Plain text mentions without dead links */}
                        {deck.unlinkedWorkNames.map((plain, idx) => (
                          <span key={idx} style={{ fontSize: 12, color: '#6B645E', padding: '4px 8px', background: '#F3ECE4', borderRadius: 4 }}>
                            {plain}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    ),
    'ppt.slideStack': ({ isWireframe }) =>
      activeDeck ? (
        <PptDeckMotion
          deck={activeDeck}
          activeSlideIndex={session.lastPptSlideIndex}
          onSelectSlideIndex={(idx) => updateSession({ lastPptSlideIndex: idx })}
          isWireframe={isWireframe}
        />
      ) : (
        <div style={{ padding: 24 }}>{t('无符合筛选条件的课件', 'No matching PPT decks.')}</div>
      ),
    'ppt.metaPurchase': ({ inlineStyle }) => {
      if (!activeDeck) return null;
      return (
        <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 280, fontSize: 13, color: '#38332E', lineHeight: 1.65 }}>
            <div>
              <strong>{t('格式与语言', 'Format & Lang')}:</strong> {activeDeck.fileFormat} · {activeDeck.totalSlides} {t('页', 'slides')} ·{' '}
              {formatFileLanguage(activeDeck.fileLanguage)} ·{' '}
              {activeDeck.editable ? t('支持编辑', 'Editable') : t('只读版', 'Read-only')}
            </div>
            <div>
              <strong>{t('课堂使用范围', 'Classroom License')}:</strong>{' '}
              {lang === 'zh' ? activeDeck.classroomScopeZh : activeDeck.classroomScopeEn}
            </div>
            {notice && <div style={{ marginTop: 4, color: '#166534', fontWeight: 600 }}>{notice}</div>}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, minWidth: 220 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#263E74', fontFamily: 'Georgia, serif' }}>
              {activeDeck.currency} {activeDeck.price}
            </div>
            {unlocked ? (
              <button
                type="button"
                data-testid="download-ppt-btn"
                className="sloth-primary-btn"
                onClick={() =>
                  setNotice(
                    t(
                      `已通过受限链接开始下载：${activeDeck.titleZh}.${activeDeck.fileFormat.toLowerCase()} (商品 ID: ${activeDeck.productId})`,
                      `Downloading ${activeDeck.titleEn} (${activeDeck.productId})`,
                    ),
                  )
                }
              >
                {t('下载完整 PPT 课件 ↓', 'Download Full PPT ↓')}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="sloth-input"
                  style={{ width: 170 }}
                />
                <button type="button" data-testid="buy-ppt-btn" className="sloth-primary-btn" onClick={handleBuyDeck}>
                  {t('购买课件', 'Buy PPT')}
                </button>
              </div>
            )}
          </div>
        </div>
      );
    },
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="ppt" slots={slots} />
    </main>
  );
};
