import React, { useState } from 'react';
import { LayerRenderer, type SlotRenderMap } from '../components/LayerRenderer';
import { useI18n } from '../i18n/i18n';

export const AboutPage: React.FC = () => {
  const { t } = useI18n();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', background: '', goal: '', timezone: 'UTC+8 / EST' });

  const slots: SlotRenderMap = {
    'about.header': ({ label, inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>{label}</div>
    ),
    'about.bioColumn': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto', lineHeight: 1.78 }}>
        <h3 className="sloth-analysis-h3">{t('关于作者与教学方向', 'About the Author & Teaching Focus')}</h3>
        <p>
          {t(
            'sloth music 面向已有读谱基础的备考学生、海外高中与大学音乐专业学生及一线音乐教师。所有谱例分析与课堂课件均基于原谱证据与手写批注编写，支持中英双语对照，帮助学生在 Score ID、笔试与口试中用规范英文术语组织分析。',
            'sloth music serves exam-prep students, international high school & university music students, and classroom instructors. Every analysis and PPT deck is rooted in primary score evidence and authentic handwritten annotations.',
          )}
        </p>

        <h3 className="sloth-analysis-h3">{t('可辅导方向', 'Tutoring Areas')}</h3>
        <ul>
          <li>{t('音乐理论与和声对位（AP Music Theory / IB / A-Level / 大学乐理）', 'Music Theory, Harmony & Counterpoint (AP / IB / A-Level / Undergraduate)')}</li>
          <li>{t('作品分析、Score ID 听辨与英文分析论文写作', 'Score Analysis, Score ID & English Analytical Writing')}</li>
          <li>{t('音乐史专题梳理与音乐学院申请面试准备', 'Music History Seminars & Conservatory Interview Prep')}</li>
        </ul>

        <h3 className="sloth-analysis-h3">{t('谱本来源说明与勘误反馈', 'Sources, Editions & Errata')}</h3>
        <p style={{ fontSize: 15, color: '#5A524B' }}>
          {t(
            '本站所有展示底谱均优先采用公版初版/权威全集（如 Breitkopf & Härtel、Durand、E. Demets 等），手写蓝墨批注、分析文章与教学 PPT 为 sloth music 原创。如发现小节号、译文或版权标注勘误，请通过右侧联系表或发信至 errata@slothmusic.org。',
            'Base scores rely on verified public-domain editions (Breitkopf & Härtel, Durand, E. Demets); handwritten blue-ink annotations, articles, and PPTs are original works by sloth music. Report any errata via errata@slothmusic.org.',
          )}
        </p>
      </div>
    ),
    'about.consultCard': ({ inlineStyle }) => (
      <div style={{ ...inlineStyle, width: '100%', height: '100%', overflowY: 'auto' }}>
        <h3 className="sloth-analysis-h3" style={{ marginTop: 0 }}>
          {t('辅导咨询与课件定制联系', 'Tutoring & Inquiry Form')}
        </h3>
        <p style={{ fontSize: 14, color: '#5A524B' }}>
          {t('请填写您的学习背景、当前目标与所在时区，以便高效安排试听或课程规划：', 'Please share your musical background, goals, and timezone:')}
        </p>
        {submitted ? (
          <div className="sloth-unlocked-panel">
            <strong>✓ {t('已收到您的咨询信息', 'Inquiry recorded')}</strong>
            <p style={{ margin: '6px 0 0', fontSize: 14 }}>
              {t('我们将在 24 小时内通过邮件联系您。', 'We will reply by email within 24 hours.')}
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <label className="sloth-field">
              <span>{t('姓名 / 称呼', 'Name')}</span>
              <input required className="sloth-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="sloth-field">
              <span>{t('联系邮箱', 'Email')}</span>
              <input required type="email" className="sloth-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="sloth-field">
              <span>{t('学习背景（乐器、读谱程度、目前年级）', 'Learning Background')}</span>
              <input required className="sloth-input" value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} />
            </label>
            <label className="sloth-field">
              <span>{t('学习目标（Score ID / 笔试口试 / 论文 / 课堂备课）', 'Target Goal')}</span>
              <textarea required rows={3} className="sloth-input" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
            </label>
            <label className="sloth-field">
              <span>{t('所在时区', 'Timezone')}</span>
              <input required className="sloth-input" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
            </label>
            <button type="submit" className="sloth-primary-btn">
              {t('提交咨询', 'Send Inquiry')}
            </button>
          </form>
        )}
      </div>
    ),
  };

  return (
    <main className="sloth-page-shell">
      <LayerRenderer pageId="about" slots={slots} />
    </main>
  );
};
