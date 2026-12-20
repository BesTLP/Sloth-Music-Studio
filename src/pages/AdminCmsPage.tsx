import React, { useMemo, useState } from 'react';
import { getBookCoverArtworkSvg, getComposerPortraitDataUri } from '../assets/bookArtwork';
import { getScorePageDataUri } from '../assets/svgScores';
import { sanitizeAuthorHtml } from '../data/accessGuard';
import { useData } from '../data/dataStore';
import { ERA_METAS, SEED_DATA } from '../data/seedData';
import type { AnalysisBlock, Composer, EraId, ViewerRole, Work } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useRouter } from '../router/RouterContext';

type AdminTab = 'composers' | 'works' | 'score_access' | 'ppts_stories';

export const AdminCmsPage: React.FC = () => {
  const { data, viewerRole, setViewerRole, upsertComposer, upsertWork, upsertStory, resetAllData, exportSnapshotJson } = useData();
  const { t } = useI18n();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<AdminTab>('composers');
  const [selectedComposerId, setSelectedComposerId] = useState(
    data.composers.find((c) => c.id === 'monteverdi')?.id ?? data.composers[0].id,
  );
  const [previewMode, setPreviewMode] = useState<'cover' | 'spine' | 'avatar'>('cover');
  const [selectedWorkId, setSelectedWorkId] = useState('monteverdi-lamento-della-ninfa');
  const [htmlModeBlockId, setHtmlModeBlockId] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [selectAllPrompt, setSelectAllPrompt] = useState(false);

  const composer = data.composers.find((c) => c.id === selectedComposerId) ?? data.composers[0];
  const work = data.works.find((w) => w.id === selectedWorkId) ?? data.works[0];

  const [composerDraft, setComposerDraft] = useState<Composer>(() => structuredClone(composer));
  const [workDraft, setWorkDraft] = useState<Work>(() => structuredClone(work));

  const switchComposer = (id: string) => {
    setSelectedComposerId(id);
    const found = data.composers.find((c) => c.id === id);
    if (found) setComposerDraft(structuredClone(found));
    setSaveBanner(null);
  };

  const switchWork = (id: string) => {
    setSelectedWorkId(id);
    const found = data.works.find((w) => w.id === id);
    if (found) setWorkDraft(structuredClone(found));
    setHtmlModeBlockId(null);
    setSelectAllPrompt(false);
    setSaveBanner(null);
  };

  // PRD Sec 04: Duplicate detection by composer + catalogue number
  const duplicateWarning = useMemo(() => {
    return data.works.some(
      (w) =>
        w.id !== workDraft.id &&
        w.composerId === workDraft.composerId &&
        w.catalogueNumber.trim().toLowerCase() === workDraft.catalogueNumber.trim().toLowerCase() &&
        w.catalogueNumber.trim().length > 0,
    );
  }, [data.works, workDraft.catalogueNumber, workDraft.composerId, workDraft.id]);

  const handleSaveComposer = () => {
    upsertComposer(composerDraft);
    setSaveBanner(
      t(
        `已保存《${composerDraft.originalName}》外观与资料（${new Date().toLocaleTimeString()}），仅影响该书，其他作曲家与购买记录保持不变。`,
        `Saved ${composerDraft.originalName} appearance without affecting other books or orders.`,
      ),
    );
  };

  const handleResetComposerDefault = () => {
    const seed = SEED_DATA.composers.find((c) => c.id === composerDraft.id);
    if (seed) {
      setComposerDraft(structuredClone(seed));
      setSaveBanner(t('已恢复当前书籍草稿至默认配色（点击“保存修改”生效）。', 'Draft restored to defaults.'));
    }
  };

  const handleSaveWork = () => {
    upsertWork(workDraft);
    setSaveBanner(
      t(
        `已保存作品《${workDraft.originalTitle} · ${workDraft.chineseTitle}》并保留原商品 ID (${workDraft.article.productId}) 与旧订单。`,
        `Saved ${workDraft.originalTitle} preserving productId ${workDraft.article.productId}.`,
      ),
    );
  };

  const toggleScorePreviewPage = (pageNum: number) => {
    if (!workDraft.score) return;
    const current = new Set(workDraft.score.previewPages);
    if (current.has(pageNum)) current.delete(pageNum);
    else current.add(pageNum);
    const sorted = [...current].sort((a, b) => a - b);
    // PRD Sec 05: Prompt switch to Free Access if author ticks all pages (without adding a 3rd option!)
    if (sorted.length === workDraft.score.totalPages && workDraft.score.accessMode === 'custom_preview') {
      setSelectAllPrompt(true);
    } else {
      setSelectAllPrompt(false);
    }
    setWorkDraft({
      ...workDraft,
      score: { ...workDraft.score, previewPages: sorted },
    });
  };

  const addBlock = (kind: AnalysisBlock['type']) => {
    const id = `blk-${Date.now()}`;
    let block: AnalysisBlock;
    if (kind === 'lyrics') {
      block = {
        id,
        type: 'lyrics',
        headingZh: '新增诗节对译',
        headingEn: 'New Stanza',
        originalLang: 'Deutsch',
        stanzas: [
          {
            id: `st-${Date.now()}`,
            lines: [{ original: 'Neue Zeile...', zh: '中文逐行译文...', en: 'English line translation...' }],
            commentaryZh: ['在此补充该诗节的音乐分析段落。'],
          },
        ],
      };
    } else if (kind === 'quote') {
      block = { id, type: 'quote', quoteZh: '在此录入谱本序言或书信引文。', source: '来源出处' };
    } else if (kind === 'references') {
      block = { id, type: 'references', items: ['参考文献条目 1'] };
    } else {
      block = {
        id,
        type: 'heading_text',
        headingZh: '新分析小节',
        headingEn: 'New Analytical Point',
        paragraphsZh: ['第一段分析正文。', '同一标题下可自由撰写第二段正文。'],
      };
    }
    setWorkDraft({ ...workDraft, blocks: [...workDraft.blocks, block] });
  };

  const moveBlock = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= workDraft.blocks.length) return;
    const copy = [...workDraft.blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setWorkDraft({ ...workDraft, blocks: copy });
  };

  return (
    <main className="sloth-admin-shell">
      <div className="sloth-admin-topbar">
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>{t('站长内容管理后台 · Admin CMS', 'Station Master CMS')}</h1>
          <div style={{ fontSize: 13, color: '#6B645E' }}>
            {t('免改代码管理作曲家书封、自由编排单曲文章（富文本/HTML）、配置标注谱权限与三视角预览', 'Manage book covers, freeform work analysis, score permissions & role preview without editing code.')}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {(['guest', 'article_buyer', 'ppt_buyer'] as ViewerRole[]).map((role) => (
            <button
              key={role}
              type="button"
              className={`sloth-chip-btn ${viewerRole === role ? 'is-active' : ''}`}
              onClick={() => setViewerRole(role)}
            >
              {role === 'guest' ? t('访客视角', 'Visitor') : role === 'article_buyer' ? t('文章买家', 'Article Buyer') : t('课件买家', 'PPT Buyer')}
            </button>
          ))}
          <button
            type="button"
            className="sloth-subtle-btn"
            onClick={() => {
              const blob = new Blob([exportSnapshotJson()], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'sloth-music-cms-snapshot.json';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            {t('导出数据快照', 'Export JSON')}
          </button>
          <button type="button" className="sloth-subtle-btn" onClick={resetAllData}>
            {t('恢复种子数据', 'Reset Seed')}
          </button>
        </div>
      </div>

      <div className="sloth-admin-tabs">
        <button type="button" className={tab === 'composers' ? 'is-active' : ''} onClick={() => setTab('composers')}>
          01 {t('作曲家与书封定制', 'Composers & Covers')}
        </button>
        <button type="button" className={tab === 'works' ? 'is-active' : ''} onClick={() => setTab('works')}>
          02 {t('作品与自由文章编辑（富文本/HTML）', 'Works & Article Blocks')}
        </button>
        <button type="button" className={tab === 'score_access' ? 'is-active' : ''} onClick={() => setTab('score_access')}>
          03 {t('标注谱免费/自定义预览', 'Score Preview Access')}
        </button>
        <button type="button" className={tab === 'ppts_stories' ? 'is-active' : ''} onClick={() => setTab('ppts_stories')}>
          04 {t('漫画排序与快速验收跳转', 'Stories & QA Shortcuts')}
        </button>
      </div>

      {saveBanner && <div className="sloth-inline-feedback" style={{ marginBottom: 14 }}>{saveBanner}</div>}

      {/* === TAB 1: COMPOSERS & COVERS === */}
      {tab === 'composers' && (
        <div className="sloth-admin-grid">
          <div className="sloth-admin-card">
            <label className="sloth-field">
              <span>{t('选择要定制外观的书籍', 'Select Composer Book')}</span>
              <select className="sloth-select" value={selectedComposerId} onChange={(e) => switchComposer(e.target.value)}>
                {data.composers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.originalName} ({c.chineseName}) · {c.era}
                  </option>
                ))}
              </select>
            </label>

            <div className="sloth-two-col" style={{ marginTop: 12 }}>
              <label className="sloth-field">
                <span>{t('原文姓名', 'Original Name')}</span>
                <input className="sloth-input" value={composerDraft.originalName} onChange={(e) => setComposerDraft({ ...composerDraft, originalName: e.target.value })} />
              </label>
              <label className="sloth-field">
                <span>{t('中文名', 'Chinese Name')}</span>
                <input className="sloth-input" value={composerDraft.chineseName} onChange={(e) => setComposerDraft({ ...composerDraft, chineseName: e.target.value })} />
              </label>
              <label className="sloth-field">
                <span>{t('索引姓氏 (A–Z)', 'Sort Surname')}</span>
                <input className="sloth-input" value={composerDraft.sortSurname} onChange={(e) => setComposerDraft({ ...composerDraft, sortSurname: e.target.value })} />
              </label>
              <label className="sloth-field">
                <span>{t('音乐时期', 'Era')}</span>
                <select className="sloth-select" value={composerDraft.era} onChange={(e) => setComposerDraft({ ...composerDraft, era: e.target.value as EraId })}>
                  {ERA_METAS.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.zh} / {em.en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sloth-field">
                <span>{t('封面底色 (HEX)', 'Cover Color')}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="color" value={composerDraft.appearance.coverColor} onChange={(e) => setComposerDraft({ ...composerDraft, appearance: { ...composerDraft.appearance, coverColor: e.target.value } })} />
                  <input className="sloth-input" value={composerDraft.appearance.coverColor} onChange={(e) => setComposerDraft({ ...composerDraft, appearance: { ...composerDraft.appearance, coverColor: e.target.value } })} />
                </div>
              </label>
              <label className="sloth-field">
                <span>{t('书脊色 (HEX)', 'Spine Color')}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="color" value={composerDraft.appearance.spineColor} onChange={(e) => setComposerDraft({ ...composerDraft, appearance: { ...composerDraft.appearance, spineColor: e.target.value } })} />
                  <input className="sloth-input" value={composerDraft.appearance.spineColor} onChange={(e) => setComposerDraft({ ...composerDraft, appearance: { ...composerDraft.appearance, spineColor: e.target.value } })} />
                </div>
              </label>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={Boolean(composerDraft.appearance.hideOverlayText)}
                onChange={(e) =>
                  setComposerDraft({
                    ...composerDraft,
                    appearance: { ...composerDraft.appearance, hideOverlayText: e.target.checked },
                  })
                }
              />
              {t('自绘封面隐藏自动叠加书名文字', 'Hide auto-overlay title on custom cover image')}
            </label>

            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button type="button" className="sloth-primary-btn" onClick={handleSaveComposer}>
                {t('保存修改', 'Save Changes')}
              </button>
              <button type="button" className="sloth-subtle-btn" onClick={handleResetComposerDefault}>
                {t('恢复默认', 'Restore Default')}
              </button>
              <button type="button" className="sloth-subtle-btn" onClick={() => navigate({ name: 'shelf' })}>
                {t('前往书架验收 ↗', 'Verify on Shelf ↗')}
              </button>
            </div>
          </div>

          {/* Live 3-mode book preview (Design Doc Sec 04) */}
          <div className="sloth-admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong>{t('实时外观预览', 'Live Appearance Preview')}</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className={`sloth-chip-btn ${previewMode === 'cover' ? 'is-active' : ''}`} onClick={() => setPreviewMode('cover')}>
                  {t('完整封面', 'Full Cover')}
                </button>
                <button type="button" className={`sloth-chip-btn ${previewMode === 'spine' ? 'is-active' : ''}`} onClick={() => setPreviewMode('spine')}>
                  {t('并排书脊', 'Spine')}
                </button>
                <button type="button" className={`sloth-chip-btn ${previewMode === 'avatar' ? 'is-active' : ''}`} onClick={() => setPreviewMode('avatar')}>
                  {t('读谱头像', 'Reader Avatar')}
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 360, background: '#F6E6D5', borderRadius: 8, padding: 20 }}>
              {previewMode === 'cover' && (
                <div style={{ width: 220, height: 330, position: 'relative', borderRadius: 6, overflow: 'hidden', boxShadow: '0 14px 28px rgba(0,0,0,0.28)' }}>
                  <img src={composerDraft.appearance.coverImageUrl || getBookCoverArtworkSvg(composerDraft)} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {!composerDraft.appearance.hideOverlayText && (
                    <div style={{ position: 'absolute', top: 18, left: 18, color: '#FAF5EC', fontFamily: 'Georgia, serif', fontSize: 28 }}>
                      {composerDraft.sortSurname}
                    </div>
                  )}
                </div>
              )}
              {previewMode === 'spine' && (
                <div
                  style={{
                    width: 60,
                    height: 320,
                    background: composerDraft.appearance.spineColor,
                    color: composerDraft.appearance.accentColor,
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    writingMode: 'vertical-rl',
                    fontFamily: 'Georgia, serif',
                    fontSize: 24,
                    boxShadow: '0 10px 20px rgba(0,0,0,0.25)',
                  }}
                >
                  {composerDraft.sortSurname}
                </div>
              )}
              {previewMode === 'avatar' && (
                <div style={{ textAlign: 'center' }}>
                  <img
                    src={getComposerPortraitDataUri(composerDraft)}
                    alt="avatar"
                    style={{ width: 112, height: 112, borderRadius: '50%', objectFit: 'cover', filter: 'grayscale(1)' }}
                  />
                  <div style={{ marginTop: 10, fontFamily: 'Georgia, serif', fontSize: 22 }}>{composerDraft.originalName}</div>
                  <div style={{ color: '#5A524B' }}>
                    {composerDraft.chineseName} {composerDraft.birthYear}–{composerDraft.deathYear}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === TAB 2: WORKS & FREEFORM MODULAR ARTICLE EDITOR (Rich Visual + HTML Source) === */}
      {tab === 'works' && (
        <div className="sloth-admin-card">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            <select className="sloth-select" value={selectedWorkId} onChange={(e) => switchWork(e.target.value)}>
              {data.works.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.originalTitle} · {w.chineseTitle} ({w.catalogueNumber})
                </option>
              ))}
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={workDraft.formTableEnabled}
                onChange={(e) => setWorkDraft({ ...workDraft, formTableEnabled: e.target.checked })}
              />
              {t('启用可选曲式表（默认关闭；关闭后前台小节表完全隐藏）', 'Enable Optional Form Table (Default OFF)')}
            </label>
            <button
              type="button"
              className="sloth-subtle-btn"
              onClick={() => navigate({ name: 'reader-analysis', composerId: workDraft.composerId, workId: workDraft.id })}
            >
              {t('预览双栏读谱效果 ↗', 'Preview Reader Split ↗')}
            </button>
          </div>

          {duplicateWarning && (
            <div style={{ padding: '8px 12px', background: '#FEF3C7', color: '#92400E', borderRadius: 6, marginBottom: 12, fontSize: 13 }}>
              ⚠ {t('检测到同一作曲家下存在相同作品号，请核对是否重复条目。', 'Possible duplicate catalogue number for this composer.')}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            <button type="button" className="sloth-chip-btn" onClick={() => addBlock('heading_text')}>
              + {t('标题与多段正文', 'Heading & Paragraphs')}
            </button>
            <button type="button" className="sloth-chip-btn" onClick={() => addBlock('lyrics')}>
              + {t('艺术歌曲歌词对译诗节', 'Art Song Lyrics Stanza')}
            </button>
            <button type="button" className="sloth-chip-btn" onClick={() => addBlock('quote')}>
              + {t('引用块', 'Quote')}
            </button>
            <button type="button" className="sloth-chip-btn" onClick={() => addBlock('references')}>
              + {t('参考文献', 'References')}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {workDraft.blocks.map((block, idx) => (
              <div key={block.id} style={{ border: '1px solid #DFD6CE', borderRadius: 8, padding: 14, background: '#FEFAF7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong>
                    #{idx + 1} · {block.type}
                  </strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {block.type === 'heading_text' && (
                      <button
                        type="button"
                        className="sloth-chip-btn"
                        onClick={() => setHtmlModeBlockId(htmlModeBlockId === block.id ? null : block.id)}
                      >
                        {htmlModeBlockId === block.id ? t('切换可视化编辑', 'Visual Mode') : t('切换 HTML 源码', 'HTML Source')}
                      </button>
                    )}
                    <button type="button" className="sloth-chip-btn" onClick={() => moveBlock(idx, -1)}>
                      ↑
                    </button>
                    <button type="button" className="sloth-chip-btn" onClick={() => moveBlock(idx, 1)}>
                      ↓
                    </button>
                    <button
                      type="button"
                      className="sloth-chip-btn"
                      onClick={() => {
                        const clone = { ...structuredClone(block), id: `blk-${Date.now()}` };
                        const next = [...workDraft.blocks];
                        next.splice(idx + 1, 0, clone);
                        setWorkDraft({ ...workDraft, blocks: next });
                      }}
                    >
                      {t('复制', 'Duplicate')}
                    </button>
                    <button
                      type="button"
                      className="sloth-chip-btn"
                      onClick={() =>
                        setWorkDraft({ ...workDraft, blocks: workDraft.blocks.filter((b) => b.id !== block.id) })
                      }
                    >
                      {t('删除', 'Delete')}
                    </button>
                  </div>
                </div>

                {block.type === 'heading_text' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div className="sloth-two-col">
                      <input
                        className="sloth-input"
                        value={block.headingZh}
                        onChange={(e) => {
                          const blocks = [...workDraft.blocks];
                          blocks[idx] = { ...block, headingZh: e.target.value };
                          setWorkDraft({ ...workDraft, blocks });
                        }}
                      />
                      <input
                        className="sloth-input"
                        value={block.headingEn}
                        onChange={(e) => {
                          const blocks = [...workDraft.blocks];
                          blocks[idx] = { ...block, headingEn: e.target.value };
                          setWorkDraft({ ...workDraft, blocks });
                        }}
                      />
                    </div>
                    {htmlModeBlockId === block.id ? (
                      <div>
                        <div style={{ fontSize: 12, color: '#8B261D', marginBottom: 4 }}>
                          {t('HTML 源码模式（自动使用 DOMPurify 过滤 <script> 及 on* 事件属性）', 'HTML Source (sanitized via DOMPurify)')}
                        </div>
                        <textarea
                          rows={4}
                          className="sloth-input"
                          style={{ fontFamily: 'monospace' }}
                          value={block.htmlOverride ?? block.paragraphsZh.map((p) => `<p>${p}</p>`).join('\n')}
                          onChange={(e) => {
                            const blocks = [...workDraft.blocks];
                            blocks[idx] = { ...block, htmlOverride: sanitizeAuthorHtml(e.target.value) };
                            setWorkDraft({ ...workDraft, blocks });
                          }}
                        />
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        className="sloth-input"
                        value={block.paragraphsZh.join('\n\n')}
                        onChange={(e) => {
                          const blocks = [...workDraft.blocks];
                          blocks[idx] = {
                            ...block,
                            htmlOverride: undefined,
                            paragraphsZh: e.target.value.split(/\n\n+/).map((s) => s.trim()).filter(Boolean),
                          };
                          setWorkDraft({ ...workDraft, blocks });
                        }}
                      />
                    )}
                  </div>
                )}

                {block.type === 'lyrics' && (
                  <div style={{ fontSize: 13, color: '#5A524B' }}>
                    {t(`包含 ${block.stanzas.length} 节德/汉/英逐行对齐诗节`, `Contains ${block.stanzas.length} aligned lyric stanzas`)}
                    <button
                      type="button"
                      className="sloth-chip-btn"
                      style={{ marginLeft: 10 }}
                      onClick={() => {
                        const blocks = [...workDraft.blocks];
                        blocks[idx] = {
                          ...block,
                          stanzas: [
                            ...block.stanzas,
                            {
                              id: `st-${Date.now()}`,
                              lines: [
                                {
                                  original: 'Mein armer Sinn ist mir verrückt,',
                                  zh: '我可怜的思绪已经全然迷乱，漫长的折磨令我心神不宁，',
                                  en: 'My poor mind is all distraught and shattered,',
                                },
                              ],
                            },
                          ],
                        };
                        setWorkDraft({ ...workDraft, blocks });
                      }}
                    >
                      + {t('新增一节长译文诗节', 'Add Long-Translation Stanza')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16 }}>
            <button type="button" className="sloth-primary-btn" onClick={handleSaveWork}>
              {t('保存作品并同步全站', 'Save & Publish Work')}
            </button>
          </div>
        </div>
      )}

      {/* === TAB 3: SCORE FREE ACCESS vs CUSTOM PREVIEW (PRD Section 05!) === */}
      {tab === 'score_access' && (
        <div className="sloth-admin-card">
          <div style={{ marginBottom: 14 }}>
            <select className="sloth-select" value={selectedWorkId} onChange={(e) => switchWork(e.target.value)}>
              {data.works.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.originalTitle} · {w.chineseTitle} ({w.score ? `${w.score.totalPages} pp.` : '无谱图'})
                </option>
              ))}
            </select>
          </div>

          {!workDraft.score ? (
            <div style={{ color: '#6B645E' }}>{t('本曲尚未上传标注谱。', 'No score attached to this work.')}</div>
          ) : (
            <>
              {/* Strictly ONLY two radio options per PRD Section 05! */}
              <div style={{ display: 'flex', gap: 18, marginBottom: 18, flexWrap: 'wrap' }}>
                <label className="sloth-radio-card">
                  <input
                    type="radio"
                    name="scoreAccessMode"
                    checked={workDraft.score.accessMode === 'free_all'}
                    onChange={() => {
                      setSelectAllPrompt(false);
                      setWorkDraft({
                        ...workDraft,
                        score: { ...workDraft.score!, accessMode: 'free_all' },
                      });
                    }}
                  />
                  <div>
                    <strong>{t('全部免费 Free Access', 'Free Access')}</strong>
                    <div style={{ fontSize: 12, color: '#6B645E' }}>
                      {t('开放整份标注谱在线查看与免费下载（文章与 PPT 仍保持独立收费）。', 'View & download all pages free; articles & PPTs stay paid.')}
                    </div>
                  </div>
                </label>

                <label className="sloth-radio-card">
                  <input
                    type="radio"
                    name="scoreAccessMode"
                    checked={workDraft.score.accessMode === 'custom_preview'}
                    onChange={() =>
                      setWorkDraft({
                        ...workDraft,
                        score: { ...workDraft.score!, accessMode: 'custom_preview' },
                      })
                    }
                  />
                  <div>
                    <strong>{t('自定义预览 Custom Preview', 'Custom Preview')}</strong>
                    <div style={{ fontSize: 12, color: '#6B645E' }}>
                      {t('逐页勾选连续或不连续免费页；未选页面在未购买前绝不向访客端加载。', 'Pick any contiguous or non-contiguous preview pages; rest stay locked.')}
                    </div>
                  </div>
                </label>
              </div>

              {workDraft.score.accessMode === 'custom_preview' && (
                <div>
                  <div style={{ fontSize: 14, marginBottom: 10 }}>
                    {t(
                      `已选免费页码：[${workDraft.score.previewPages.join(', ') || '无'}]（共 ${workDraft.score.previewPages.length} / ${workDraft.score.totalPages} 页）`,
                      `Selected preview pages: [${workDraft.score.previewPages.join(', ') || 'none'}] (${workDraft.score.previewPages.length} / ${workDraft.score.totalPages})`,
                    )}
                  </div>

                  {selectAllPrompt && (
                    <div style={{ padding: '10px 14px', background: '#FEF3C7', borderRadius: 6, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13 }}>
                        {t('您已勾选全部页面，建议切换为「全部免费」模式？', 'You selected all pages. Switch to Free Access?')}
                      </span>
                      <button
                        type="button"
                        className="sloth-primary-btn"
                        onClick={() => {
                          setSelectAllPrompt(false);
                          setWorkDraft({ ...workDraft, score: { ...workDraft.score!, accessMode: 'free_all' } });
                        }}
                      >
                        {t('确认切换为全部免费', 'Confirm Free Access')}
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))', gap: 12 }}>
                    {workDraft.score.pages.map((pg) => {
                      const checked = workDraft.score!.previewPages.includes(pg.pageNumber);
                      return (
                        <label
                          key={pg.pageNumber}
                          style={{
                            border: checked ? '2px solid #263E74' : '1px solid #DFD6CE',
                            borderRadius: 6,
                            padding: 8,
                            cursor: 'pointer',
                            background: checked ? '#E6EFFC' : '#FFFFFF',
                            textAlign: 'center',
                          }}
                        >
                          <img
                            src={getScorePageDataUri(pg.svgKey, workDraft.originalTitle, '', pg.pageNumber)}
                            alt={`p.${pg.pageNumber}`}
                            style={{ width: '100%', height: 150, objectFit: 'contain', display: 'block', marginBottom: 6 }}
                          />
                          <input type="checkbox" checked={checked} onChange={() => toggleScorePreviewPage(pg.pageNumber)} />{' '}
                          <span>{t(`第 ${pg.pageNumber} 页`, `Page ${pg.pageNumber}`)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
                <button type="button" className="sloth-primary-btn" onClick={handleSaveWork}>
                  {t('保存预览权限（无需重传原谱）', 'Save Preview Rules')}
                </button>
                <button
                  type="button"
                  className="sloth-subtle-btn"
                  onClick={() => navigate({ name: 'reader-catalog', composerId: workDraft.composerId, workId: workDraft.id })}
                >
                  {t('切至前台核对访客视角 ↗', 'Verify Visitor View ↗')}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* === TAB 4: STORIES COMIC ORDER & QUICK QA === */}
      {tab === 'ppts_stories' && (
        <div className="sloth-admin-card">
          <h3 className="sloth-analysis-h3" style={{ marginTop: 0 }}>
            {t('漫画画格顺序调整（海顿《告别交响曲》）', 'Comic Panel Ordering')}
          </h3>
          {data.stories
            .filter((s) => s.comicPanels && s.comicPanels.length > 0)
            .map((story) => (
              <div key={story.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[...story.comicPanels!]
                  .sort((a, b) => a.order - b.order)
                  .map((panel, idx, arr) => (
                    <div key={panel.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, border: '1px solid #E3D7CC', borderRadius: 6 }}>
                      <span>
                        <strong>#{panel.order}</strong> · {panel.captionZh}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="sloth-chip-btn"
                          disabled={idx === 0}
                          onClick={() => {
                            const updated = arr.map((p, i) =>
                              i === idx ? { ...p, order: idx } : i === idx - 1 ? { ...p, order: idx + 1 } : p,
                            );
                            upsertStory({ ...story, comicPanels: updated });
                          }}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="sloth-chip-btn"
                          disabled={idx === arr.length - 1}
                          onClick={() => {
                            const updated = arr.map((p, i) =>
                              i === idx ? { ...p, order: idx + 2 } : i === idx + 1 ? { ...p, order: idx + 1 } : p,
                            );
                            upsertStory({ ...story, comicPanels: updated });
                          }}
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            ))}
        </div>
      )}
    </main>
  );
};
