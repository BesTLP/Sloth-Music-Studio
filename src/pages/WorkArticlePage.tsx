import React, { useState } from 'react';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { getVisibleScorePayload, hasArticleEntitlement, hasPptEntitlement } from '../data/accessGuard';
import { useData } from '../data/dataStore';
import { useI18n } from '../i18n/i18n';
import { useRouter } from '../router/RouterContext';

export const WorkArticlePage: React.FC = () => {
  const { route, navigate, updateSession } = useRouter();
  const { data, viewerRole, placeOrder, verifiedEmail } = useData();
  const { lang, t, pickText, formatFileLanguage } = useI18n();
  const [email, setEmail] = useState(verifiedEmail || 'student@demo.slothmusic.org');
  const [feedback, setFeedback] = useState<string | null>(null);

  const work = data.works.find((w) => w.id === route.workId) ?? data.works[0];
  const composer = data.composers.find((c) => c.id === work.composerId);
  const articleUnlocked = hasArticleEntitlement(work, viewerRole, data.orders);
  const scorePayload = getVisibleScorePayload(work, viewerRole, data.orders);
  const linkedPpts = data.pptDecks.filter((d) => d.published && work.linkedPptIds.includes(d.id));

  const buyArticle = (simulatePending = false) => {
    const res = placeOrder({
      email,
      productId: work.article.productId,
      productKind: 'article',
      titleZh: `《${work.chineseTitle}》完整分析文章`,
      titleEn: `${work.originalTitle} · Full Analysis Article`,
      price: work.article.price,
      currency: work.article.currency,
      version: work.article.version,
      fileLanguage: work.article.fileLanguage,
      includedItemsZh: [work.article.fullOnlySummaryZh],
      includedItemsEn: [work.article.fullOnlySummaryEn],
      simulatePending,
    });
    setFeedback(
      res.duplicate
        ? t('该邮箱已购本项目，权限已生效（不会重复发货）。', 'Already owned—entitlement active without duplicate delivery.')
        : simulatePending
          ? t(`订单 ${res.order.orderId} 正在确认付款，请到「已购资料」刷新。`, `Order ${res.order.orderId} pending confirmation.`)
          : t(`已核实付款（${res.order.orderId}），完整分析文章已解锁！关联教学 PPT 仍独立计价。`, `Payment verified (${res.order.orderId}). Full article unlocked! Linked PPT remains separate.`),
    );
  };

  const slots: SlotRenderMap = {
    'article.backBtn': ({ label, inlineStyle }) => (
      <button
        type="button"
        onClick={() =>
          navigate({ name: 'reader-analysis', composerId: work.composerId, workId: work.id })
        }
        style={{ ...inlineStyle, width: '100%', height: '100%', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0 }}
      >
        {label}
      </button>
    ),
    'article.header': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', borderBottom: '1px solid #DFD6CE' }}>
        <div style={{ fontSize: 13, color: '#8B261D', letterSpacing: '0.08em' }}>
          {composer?.originalName} · {work.catalogueNumber} · {formatFileLanguage(work.article.fileLanguage)}
        </div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 38, fontWeight: 400, fontFamily: 'Georgia, serif' }}>
          <em>{work.originalTitle}</em> <span style={{ fontStyle: 'normal', fontSize: 28 }}>{work.chineseTitle}</span>
        </h1>
        <div style={{ fontSize: 14, color: '#6B645E' }}>{work.sourceNote}</div>
      </div>
    ),
    'article.contentBody': ({ inlineStyle }) => {
      const bg = pickText(work.background);
      const bgParagraphs = bg.text ? bg.text.split(/\n\s*\n/).filter(Boolean) : [];
      const formIntro = pickText(work.formIntro);
      const hasAnyKeyArea = work.formRows.some((r) => Boolean(r.keyArea));
      const previews =
        lang === 'en' && work.article.previewParagraphsEn && work.article.previewParagraphsEn.length > 0
          ? work.article.previewParagraphsEn
          : work.article.previewParagraphsZh;

      return (
        <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto', paddingRight: 18, paddingBottom: 24 }}>
          {bgParagraphs.length > 0 && (
            <section style={{ marginBottom: 22 }}>
              <h3 className="sloth-analysis-h3">{t('背景', 'Background')}</h3>
              {bgParagraphs.map((para, idx) => (
                <p key={idx} style={{ lineHeight: 1.75 }}>
                  {para}
                </p>
              ))}
            </section>
          )}

          {work.formTableEnabled && work.formRows.length > 0 && (
            <section style={{ marginBottom: 22 }}>
              <h3 className="sloth-analysis-h3">{t('曲式分析', 'Form Analysis')}</h3>
              {formIntro.text && <p style={{ margin: '6px 0 10px' }}>{formIntro.text}</p>}
              <table className="sloth-form-table">
                <thead>
                  <tr>
                    <th>{t('Section', 'Section')}</th>
                    <th>{t('Measures', 'Measures')}</th>
                    {hasAnyKeyArea && <th>{t('调性', 'Key')}</th>}
                    <th>{t('Musical Features', 'Musical Features')}</th>
                  </tr>
                </thead>
                <tbody>
                  {work.formRows.map((row, idx) => (
                    <tr key={idx}>
                      <td>{row.section}</td>
                      <td>{row.measures}</td>
                      {hasAnyKeyArea && <td>{row.keyArea || '—'}</td>}
                      <td>{pickText(row.listeningCue).text || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section style={{ marginBottom: 22 }}>
            <h3 className="sloth-analysis-h3">{t('文章导读与网页试读', 'Article Preview')}</h3>
            {previews.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </section>

          {articleUnlocked ? (
            <section className="sloth-unlocked-panel" data-testid="article-unlocked-content">
              <h3 style={{ marginTop: 0, color: '#166534' }}>
                ✓ {t('已解锁完整分析文章与原件下载', 'Full Article Unlocked')}
              </h3>
              <p>{lang === 'zh' ? work.article.fullOnlySummaryZh : work.article.fullOnlySummaryEn}</p>
              <button
                type="button"
                className="sloth-primary-btn"
                onClick={() =>
                  setFeedback(
                    t(
                      `正在通过受限签名链接下载：《${work.chineseTitle}》完整文章 ${work.article.fileFormat} (v${work.article.version})`,
                      `Downloading via signed link: ${work.originalTitle} Full Article ${work.article.fileFormat} (v${work.article.version})`,
                    ),
                  )
                }
              >
                {t(`下载文章原件 (${work.article.fileFormat}) ↓`, `Download Article (${work.article.fileFormat}) ↓`)}
              </button>
            </section>
          ) : (
            <section className="sloth-paywall-notice" data-testid="article-locked-notice">
              <strong>{t('完整分析文章需付费解锁', 'Full Analysis Article Requires Purchase')}</strong>
              <p style={{ margin: '6px 0 0', fontSize: 15 }}>
                {lang === 'zh' ? work.article.fullOnlySummaryZh : work.article.fullOnlySummaryEn}
              </p>
            </section>
          )}

          {work.linkedTermIds.length > 0 && (
            <section style={{ marginTop: 22 }}>
              <h3 className="sloth-analysis-h3">{t('关联音乐术语', 'Related Music Terms')}</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {work.linkedTermIds.map((tid) => {
                  const term = data.terms.find((tm) => tm.id === tid);
                  if (!term) return null;
                  return (
                    <button
                      key={tid}
                      type="button"
                      className="sloth-term-pill"
                      onClick={() => navigate({ name: 'terms', termId: tid })}
                    >
                      {term.nameZh} / {term.nameEn} →
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      );
    },
    'article.purchaseSidebar': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 12, color: '#8B261D', fontWeight: 600, letterSpacing: '0.08em' }}>
            {t('资料清单与独立授权', 'FILES & INDEPENDENT ENTITLEMENTS')}
          </div>
          <h3 style={{ margin: '6px 0' }}>{t('01 完整分析文章', '01 Full Analysis Article')}</h3>
          <div style={{ fontSize: 13, color: '#5A524B', lineHeight: 1.6 }}>
            <div>• {t('格式与语言', 'Format & Lang')}: {work.article.fileFormat} · {formatFileLanguage(work.article.fileLanguage)}</div>
            <div>• {t('版本', 'Version')}: v{work.article.version}</div>
            <div>• {t('使用范围', 'Usage')}: {lang === 'zh' ? work.article.usageNoteZh : work.article.usageNoteEn}</div>
            <div>
              • {t('价格', 'Price')}: <strong style={{ color: '#263E74', fontSize: 16 }}>{work.article.currency} {work.article.price}</strong>
            </div>
          </div>

          {!articleUnlocked ? (
            <div style={{ marginTop: 10 }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sloth-input"
                placeholder="email@example.com"
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" data-testid="buy-article-btn" className="sloth-primary-btn" onClick={() => buyArticle(false)}>
                  {t('购买文章', 'Buy Article')}
                </button>
                <button type="button" className="sloth-subtle-btn" onClick={() => buyArticle(true)}>
                  {t('测试确认中', 'Test Pending')}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 8, color: '#166534', fontWeight: 600, fontSize: 14 }}>
              ✓ {t('已获得文章原件下载权限', 'Article download unlocked')}
            </div>
          )}
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #DFD6CE', margin: 0 }} />

        <div>
          <h3 style={{ margin: '0 0 6px' }}>{t('02 完整标注谱', '02 Annotated Score')}</h3>
          <div style={{ fontSize: 13, color: '#5A524B' }}>
            {scorePayload.mode === 'free_all'
              ? t(`全部免费开放（${scorePayload.totalPages} 页），可直接下载。文章与 PPT 仍独立计价。`, `Free Access (${scorePayload.totalPages} pp.). Article & PPT priced separately.`)
              : scorePayload.canDownloadFullScore
                ? t(`已随文章解锁全部 ${scorePayload.totalPages} 页标注谱。`, `All ${scorePayload.totalPages} pages unlocked.`)
                : scorePayload.mode === 'no_score'
                  ? t('本曲暂未上传标注谱。', 'No score uploaded yet.')
                  : t(`自定义预览：当前免费查看 ${scorePayload.visiblePages.length} / ${scorePayload.totalPages} 页。`, `Custom Preview: ${scorePayload.visiblePages.length} / ${scorePayload.totalPages} pp. free.`)}
          </div>
        </div>

        {linkedPpts.length > 0 && (
          <>
            <hr style={{ border: 'none', borderTop: '1px solid #DFD6CE', margin: 0 }} />
            <div>
              <h3 style={{ margin: '0 0 8px' }}>{t('03 关联教学课件 PPT（独立计价）', '03 Linked Teaching PPT (Separate)')}</h3>
              {linkedPpts.map((deck) => {
                const pptUnlocked = hasPptEntitlement(deck, viewerRole, data.orders);
                return (
                  <div key={deck.id} style={{ padding: 12, background: '#FFFFFF', borderRadius: 6, border: '1px solid #E3D7CC', marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{lang === 'zh' ? deck.titleZh : deck.titleEn}</div>
                    <div style={{ fontSize: 12, color: '#6B645E', marginTop: 4 }}>
                      {deck.totalSlides} {t('页', 'slides')} · {deck.fileFormat} · {deck.currency} {deck.price}
                    </div>
                    <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: pptUnlocked ? '#166534' : '#8B261D' }}>
                        {pptUnlocked ? t('✓ 已购可下载', '✓ Unlocked') : t('未购买（与文章权限独立）', 'Separate purchase required')}
                      </span>
                      <button
                        type="button"
                        className="sloth-subtle-btn"
                        onClick={() => {
                          updateSession({ lastPptId: deck.id, lastPptSlideIndex: 0 });
                          navigate({ name: 'ppt', pptId: deck.id });
                        }}
                      >
                        {pptUnlocked ? t('去下载 →', 'Download →') : t('查看样页 →', 'Preview →')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {feedback && <div className="sloth-inline-feedback">{feedback}</div>}
      </div>
    ),
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="work-article" slots={slots} />
    </main>
  );
};
