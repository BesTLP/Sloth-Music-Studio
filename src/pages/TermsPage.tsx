import React, { useMemo, useState } from 'react';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { useData } from '../data/dataStore';
import type { TermCategory } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useRouter } from '../router/RouterContext';

const CATEGORIES: Array<{ id: 'all' | TermCategory; zh: string; en: string }> = [
  { id: 'all', zh: '全部', en: 'All' },
  { id: 'form', zh: '曲式', en: 'Form' },
  { id: 'harmony', zh: '和声', en: 'Harmony' },
  { id: 'counterpoint', zh: '对位', en: 'Counterpoint' },
  { id: 'rhythm', zh: '节奏', en: 'Rhythm' },
  { id: 'texture', zh: '织体', en: 'Texture' },
  { id: 'modern', zh: '现代技法', en: 'Modern' },
];

export const TermsPage: React.FC = () => {
  const { route, navigate } = useRouter();
  const { data } = useData();
  const { lang, t } = useI18n();
  const [cat, setCat] = useState<'all' | TermCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.terms.filter(
      (term) =>
        (cat === 'all' || term.category === cat) &&
        (!q ||
          term.nameZh.toLowerCase().includes(q) ||
          term.nameEn.toLowerCase().includes(q) ||
          term.aliases.some((a) => a.toLowerCase().includes(q))),
    );
  }, [data.terms, cat, query]);

  const activeTerm = filtered.find((tm) => tm.id === route.termId) ?? filtered[0] ?? data.terms[0];

  const slots: SlotRenderMap = {
    'terms.header': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>{label}</div>
    ),
    'terms.categoryNav': () => (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          type="search"
          className="sloth-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('输入中英文别名（如 回归段 / Ritornello）', 'Filter by ZH/EN alias (e.g. Ritornello)')}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`sloth-chip-btn ${cat === c.id ? 'is-active' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {t(c.zh, c.en)}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map((term) => {
            const active = activeTerm?.id === term.id;
            return (
              <button
                key={term.id}
                type="button"
                onClick={() => navigate({ name: 'terms', termId: term.id })}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: 6,
                  border: active ? '1.5px solid #263E74' : '1px solid #E3D7CC',
                  background: active ? '#E6EFFC' : '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 16, color: '#1E1D1B' }}>{term.nameZh}</div>
                <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', color: '#5A524B', fontSize: 14 }}>
                  {term.nameEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    ),
    'terms.termDetail': ({ inlineStyle }) => {
      if (!activeTerm) return null;
      const linkedWorks = data.works.filter((w) => activeTerm.linkedWorkIds.includes(w.id));
      return (
        <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto' }}>
          <div style={{ fontSize: 12, color: '#8B261D', fontWeight: 600, letterSpacing: '0.1em' }}>
            {activeTerm.category.toUpperCase()}
          </div>
          <h2 style={{ margin: '8px 0 4px', fontSize: 32, fontWeight: 500 }}>
            {activeTerm.nameZh}{' '}
            <em style={{ fontFamily: 'Georgia, serif', fontWeight: 400, color: '#3A342E' }}>/ {activeTerm.nameEn}</em>
          </h2>
          <div style={{ fontSize: 13, color: '#6B645E', marginBottom: 18 }}>
            {t('收录中英文别名：', 'Aliases: ')} {activeTerm.aliases.join(' · ')}
          </div>

          <p style={{ fontSize: 18, lineHeight: 1.75 }}>
            {lang === 'en' && activeTerm.definitionEn ? activeTerm.definitionEn : activeTerm.definitionZh}
          </p>

          <div
            style={{
              margin: '20px 0',
              padding: '16px 20px',
              background: '#FAF3EC',
              borderLeft: '4px solid #8B261D',
              borderRadius: '0 6px 6px 0',
            }}
          >
            <div style={{ fontSize: 12, color: '#8B261D', fontWeight: 600, marginBottom: 4 }}>
              {t('开放探究问题（首版不设评论区）', 'OPEN INQUIRY PROMPT')}
            </div>
            <div style={{ fontSize: 16, lineHeight: 1.65 }}>
              {lang === 'en' && activeTerm.inquiryPromptEn ? activeTerm.inquiryPromptEn : activeTerm.inquiryPromptZh}
            </div>
          </div>

          <h3 className="sloth-analysis-h3">{t('跨作品比较与返回原谱', 'Compare Across Works')}</h3>
          <p style={{ fontSize: 15, color: '#5A524B', marginBottom: 14 }}>
            {lang === 'en' && activeTerm.comparisonNoteEn ? activeTerm.comparisonNoteEn : activeTerm.comparisonNoteZh}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {linkedWorks.map((w) => {
              const comp = data.composers.find((c) => c.id === w.composerId);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => navigate({ name: 'reader-analysis', composerId: w.composerId, workId: w.id })}
                  style={{
                    textAlign: 'left',
                    padding: 14,
                    borderRadius: 6,
                    border: '1px solid #DFD6CE',
                    background: '#FEFAF7',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 17 }}>{w.originalTitle}</div>
                  <div style={{ fontSize: 14, color: '#2A2724', marginTop: 2 }}>{w.chineseTitle}</div>
                  <div style={{ fontSize: 12, color: '#6B645E', marginTop: 6 }}>
                    {comp?.originalName} → {t('对照原谱', 'Open Score')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    },
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="terms" slots={slots} />
    </main>
  );
};
