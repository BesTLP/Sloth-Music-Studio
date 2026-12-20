import React from 'react';
import { getComicPanelDataUri } from '../assets/pptSlides';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { useData } from '../data/dataStore';
import { useI18n } from '../i18n/i18n';
import { useRouter } from '../router/RouterContext';

export const StoriesPage: React.FC = () => {
  const { route, navigate } = useRouter();
  const { data } = useData();
  const { lang, t } = useI18n();

  const activeStory = data.stories.find((s) => s.id === route.storyId) ?? data.stories[0];

  const slots: SlotRenderMap = {
    'stories.header': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>{label}</div>
    ),
    'stories.listSidebar': () => (
      <div style={{ width: '100%', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.stories.map((story) => {
          const active = activeStory?.id === story.id;
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => navigate({ name: 'stories', storyId: story.id })}
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 6,
                border: active ? '1.5px solid #263E74' : '1px solid #E3D7CC',
                background: active ? '#E6EFFC' : '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 11, color: '#8B261D', fontWeight: 600 }}>
                {story.kind === 'comic'
                  ? t('音乐漫画', 'MUSIC COMIC')
                  : story.kind === 'visual_arts'
                    ? t('音乐与视觉艺术', 'MUSIC & VISUAL ARTS')
                    : t('短篇随笔', 'SHORT ESSAY')}
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>
                {lang === 'en' && story.titleEn ? story.titleEn : story.titleZh}
              </div>
              <div style={{ fontSize: 13, color: '#6B645E', marginTop: 4 }}>
                {lang === 'en' && story.subtitleEn ? story.subtitleEn : story.subtitleZh}
              </div>
            </button>
          );
        })}
      </div>
    ),
    'stories.readerColumn': ({ inlineStyle }) => {
      if (!activeStory) return null;
      const paras =
        lang === 'en' && activeStory.paragraphsEn && activeStory.paragraphsEn.length > 0
          ? activeStory.paragraphsEn
          : activeStory.paragraphsZh;
      const linkedWorks = data.works.filter((w) => activeStory.linkedWorkIds.includes(w.id));

      return (
        <article style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto' }}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <div style={{ fontSize: 12, color: '#8B261D', letterSpacing: '0.08em' }}>
              {activeStory.figures.join(' · ')} · {activeStory.publishedAt}
            </div>
            <h2 style={{ margin: '8px 0 6px', fontSize: 30, fontWeight: 500 }}>
              {lang === 'en' && activeStory.titleEn ? activeStory.titleEn : activeStory.titleZh}
            </h2>
            <p style={{ color: '#6B645E', fontSize: 16, marginBottom: 20 }}>
              {lang === 'en' && activeStory.subtitleEn ? activeStory.subtitleEn : activeStory.subtitleZh}
            </p>

            {paras.map((p, idx) => (
              <p key={idx} style={{ fontSize: 18, lineHeight: 1.8, marginBottom: 16 }}>
                {p}
              </p>
            ))}

            {/* Design Doc Sec 05 & PRD Sec 04: Vertical comic panels preserving order + captions */}
            {activeStory.comicPanels && activeStory.comicPanels.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, margin: '24px 0' }} data-testid="story-comic-panels">
                {[...activeStory.comicPanels]
                  .sort((a, b) => a.order - b.order)
                  .map((panel) => {
                    const caption = lang === 'en' && panel.captionEn ? panel.captionEn : panel.captionZh;
                    return (
                      <figure key={panel.id} style={{ margin: 0 }}>
                        <img
                          src={getComicPanelDataUri(panel.svgKey, caption, panel.order)}
                          alt={caption}
                          style={{ width: '100%', height: 'auto', borderRadius: 8, display: 'block' }}
                        />
                        <figcaption style={{ fontSize: 14, color: '#5A524B', marginTop: 6 }}>{caption}</figcaption>
                      </figure>
                    );
                  })}
              </div>
            )}

            <div style={{ fontSize: 13, color: '#6B645E', marginTop: 20, paddingTop: 12, borderTop: '1px solid #EAE1D8' }}>
              {activeStory.sourceNote}
            </div>

            {linkedWorks.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 13, color: '#8B261D', fontWeight: 600, marginBottom: 8 }}>
                  {t('沿文末链接回到关联作品读谱 →', 'Continue to Related Score Analysis →')}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {linkedWorks.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      className="sloth-term-pill"
                      onClick={() => navigate({ name: 'reader-analysis', composerId: w.composerId, workId: w.id })}
                    >
                      <em>{w.originalTitle}</em> · {w.chineseTitle} ↗
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      );
    },
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="stories" slots={slots} />
    </main>
  );
};
