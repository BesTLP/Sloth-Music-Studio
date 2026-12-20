import React, { useState } from 'react';
import { useLayouts } from '../contracts/layoutStore';
import { useI18n } from '../i18n/i18n';
import { useMotion, useMotionTelemetry } from '../motion/MotionContext';
import { PptPage } from '../pages/PptPage';
import { ReaderPage } from '../pages/ReaderPage';
import { ShelfPage } from '../pages/ShelfPage';
import { useRouter } from '../router/RouterContext';

interface MotionCheckSpec {
  id: string;
  title: string;
  targetMs: string;
  slots: string[];
  stage: 'shelf' | 'reader-catalog' | 'reader-analysis' | 'ppt';
  verifyTip: string;
}

const MOTION_SPECS: MotionCheckSpec[] = [
  {
    id: 'M01',
    title: '首页真实午后微风树影（非周期阵风 + 二阶阻尼弹簧）',
    targetMs: '静息 ~1px · 阵风 5–7.5px（非周期）',
    slots: ['shelf.treeShadow'],
    stage: 'shelf',
    verifyTip: '模拟真实窗外午后微风：平时近乎静止轻呼吸，每隔数秒不定期拂过轻柔阵风并带枝梢延迟微颤与阻尼回弹，无机械周期感；进入读谱页或减弱动效时自动静默。',
  },
  {
    id: 'M02',
    title: '书脊悬停上提 6px + 作曲家全名浮标',
    targetMs: '120ms',
    slots: ['shelf.bookStage'],
    stage: 'shelf',
    verifyTip: '鼠标悬停右侧 8 本书脊，观察平滑提起约 6px 并浮显完整姓名。',
  },
  {
    id: 'M03',
    title: '固定年代顺序点书脊原地横向展开（不重排、不直接跳页）',
    targetMs: '460ms',
    slots: ['shelf.prevBookBtn', 'shelf.nextBookBtn', 'shelf.bookStage'],
    stage: 'shelf',
    verifyTip: '所有书籍永久按生年固定排序：首次点击任意书脊后原地横向展开精装封面，相邻书籍平滑推开，暂不跳页。',
  },
  {
    id: 'M04',
    title: 'WebGL 48×24 连续真纸曲面单次翻开直达第二页（零折痕 / 零卡顿）',
    targetMs: '580ms',
    slots: ['shelf.openCollectionBtn', 'shelf.bookStage'],
    stage: 'shelf',
    verifyTip: '再次点击已展开的精装封面，单次 DrawCall WebGL 48×24 连续曲面真纸带自然斜角微卷与柔光阴影翻开，无折纸折痕、零卡顿、直接呈现真实第二页；按 ESC 逐级返回。',
  },
  {
    id: 'M05',
    title: '时期切换与底部时间轴拖拽吸附联动',
    targetMs: '280ms',
    slots: ['shelf.periodDropdown', 'shelf.timeline'],
    stage: 'shelf',
    verifyTip: '切换时期（如印象与近代）或拖动底部圆点，书架与生卒年份同步联动。',
  },
  {
    id: 'M06',
    title: '读谱页换曲防错配转场（清空旧图 + 竞态保护）',
    targetMs: '110ms / 竞态安全',
    slots: ['reader.scoreStage', 'reader.genreCatalog'],
    stage: 'reader-catalog',
    verifyTip: '连续快速点击不同曲名，左栏立即更新并只显示最后一次点击的谱面。',
  },
  {
    id: 'M07',
    title: '谱页真纸卷角翻页、缩放与 6 页真实手写标注谱全屏检视',
    targetMs: '180ms',
    slots: ['reader.zoomControls', 'reader.pageControls', 'reader.scoreStage'],
    stage: 'reader-catalog',
    verifyTip: '在蒙特威尔第《仙女的哀歌》中拖动右下角卷页或点击 ← / → 翻阅 6 页真实标注谱。',
  },
  {
    id: 'M08',
    title: '体裁手风琴互斥展开 & 目录 ↔ 分析返回状态恢复',
    targetMs: '240ms',
    slots: ['reader.genreCatalog', 'reader.backToCatalogBtn', 'reader.analysisScroll'],
    stage: 'reader-analysis',
    verifyTip: '右栏独立滚动不影响左栏谱页；返回目录恢复展开体裁、选中行与滚动位置。',
  },
  {
    id: 'M09',
    title: '教学课件横版纸叠样页切换与放大预览',
    targetMs: '260ms',
    slots: ['ppt.slideStack', 'ppt.indexList'],
    stage: 'ppt',
    verifyTip: '切换历史专题样页，观察顶层纸张平滑置换与高清放大检视。',
  },
  {
    id: 'M10',
    title: '声乐作品双栏对译切换语言保留意大利语原诗',
    targetMs: '100ms',
    slots: ['nav.langToggle', 'reader.analysisScroll'],
    stage: 'reader-analysis',
    verifyTip: '在蒙特威尔第《仙女的哀歌》切换中/EN，左列意大利语原文保留、右列译文随界面语言切换。',
  },
];

export const MotionLabPage: React.FC = () => {
  const {
    speedScale,
    setSpeedScale,
    reducedMotion,
    reducedMotionOverride,
    setReducedMotionOverride,
    skinMode,
    setSkinMode,
    chaosActive,
    triggerChaosLayout,
    clearChaosLayout,
    clearTelemetry,
  } = useMotion();
  const { telemetry, treeMetrics } = useMotionTelemetry();
  const { layouts } = useLayouts();
  const { navigate, updateSession } = useRouter();
  const { lang, toggleLang } = useI18n();

  const [stage, setStage] = useState<MotionCheckSpec['stage']>('shelf');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const currentLayoutId =
    stage === 'shelf'
      ? 'shelf'
      : stage === 'reader-catalog'
        ? 'reader-catalog'
        : stage === 'ppt'
          ? 'ppt'
          : 'reader-analysis';

  const switchStage = (next: MotionCheckSpec['stage']) => {
    setStage(next);
    if (next === 'reader-catalog') {
      updateSession({
        composerId: 'monteverdi',
        workId: 'monteverdi-lamento-della-ninfa',
        expandedGenrePinyin: 'muge',
        scorePageIndex: 0,
      });
    } else if (next === 'reader-analysis') {
      updateSession({
        composerId: 'monteverdi',
        workId: 'monteverdi-lamento-della-ninfa',
        scorePageIndex: 0,
      });
    }
  };

  const handleChaosToggle = () => {
    if (chaosActive) {
      clearChaosLayout();
      return;
    }
    const ids = layouts[currentLayoutId].layers.map((l) => l.id);
    triggerChaosLayout(ids);
  };

  const exportQaReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      skinMode,
      speedScale,
      reducedMotion,
      chaosActive,
      treeShadowMetrics: treeMetrics,
      checklist: MOTION_SPECS.map((m) => ({
        id: m.id,
        title: m.title,
        passed: Boolean(checkedIds[m.id]),
        boundSlots: m.slots,
      })),
      recentTelemetry: telemetry.slice(0, 20),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dev2-motion-qa-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="sloth-motionlab-root" data-testid="dev2-motion-lab">
      <header className="sloth-studio-topbar" style={{ background: '#17253B', color: '#F8FAFC', borderBottomColor: '#2B3E5C' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 16 }}>⚡ 开发 2 · 动效与交互独立验收台 (Motion Lab)</strong>
          <div style={{ display: 'flex', gap: 4, background: '#0F172A', padding: 3, borderRadius: 6 }}>
            <button
              type="button"
              data-testid="skin-wireframe-btn"
              onClick={() => setSkinMode('wireframe')}
              style={{
                padding: '5px 10px',
                borderRadius: 4,
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                background: skinMode === 'wireframe' ? '#3B82F6' : 'transparent',
                color: '#F8FAFC',
              }}
            >
              🧱 中立骨架模式（隔离样式）
            </button>
            <button
              type="button"
              data-testid="skin-live-btn"
              onClick={() => setSkinMode('live')}
              style={{
                padding: '5px 10px',
                borderRadius: 4,
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                background: skinMode === 'live' ? '#3B82F6' : 'transparent',
                color: '#F8FAFC',
              }}
            >
              🎨 开发 1 实装样式
            </button>
          </div>

          <button
            type="button"
            data-testid="chaos-toggle-btn"
            onClick={handleChaosToggle}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              border: '1px solid #F59E0B',
              background: chaosActive ? '#F59E0B' : 'transparent',
              color: chaosActive ? '#111827' : '#FDE68A',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {chaosActive ? '🌪 扰动压测中（点此还原布局）' : '🌪 布局随机扰动压测（验证关联不失效）'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, opacity: 0.8 }}>倍速:</span>
          {[0.25, 0.5, 1, 2].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeedScale(sp)}
              style={{
                padding: '4px 8px',
                borderRadius: 4,
                border: '1px solid #475569',
                background: speedScale === sp ? '#3B82F6' : 'transparent',
                color: '#F8FAFC',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {sp}x
            </button>
          ))}

          <button
            type="button"
            data-testid="reduced-motion-toggle"
            onClick={() => setReducedMotionOverride(reducedMotionOverride === true ? false : true)}
            style={{
              padding: '5px 10px',
              borderRadius: 4,
              border: '1px solid #64748B',
              background: reducedMotion ? '#DC2626' : 'transparent',
              color: '#F8FAFC',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {reducedMotion ? '减弱动效：开' : '减弱动效：关'}
          </button>

          <button
            type="button"
            onClick={toggleLang}
            style={{
              padding: '5px 10px',
              borderRadius: 4,
              border: '1px solid #64748B',
              background: 'transparent',
              color: '#F8FAFC',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            语言: {lang.toUpperCase()}
          </button>

          <button type="button" className="sloth-chip-btn" onClick={exportQaReport}>
            导出验收报告
          </button>
          <button
            type="button"
            className="sloth-chip-btn"
            onClick={() => {
              setSkinMode('live');
              clearChaosLayout();
              navigate({ name: 'shelf' });
            }}
          >
            返回主站 ↗
          </button>
        </div>
      </header>

      <div className="sloth-motionlab-body">
        {/* Left QA Checklist + Live Tree Shadow 30s Monitor + Telemetry */}
        <aside className="sloth-motionlab-rail">
          <div style={{ padding: 12, borderRadius: 8, background: '#0F172A', color: '#E2E8F0', fontSize: 12, marginBottom: 12 }}>
            <div style={{ fontWeight: 700, color: '#93C5FD', marginBottom: 6 }}>
              M01 微风树影实时监控（PRD 30s 循环验收）
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <div>状态: {treeMetrics.running ? '运行中' : reducedMotion ? '静态影' : '已停止'}</div>
              <div>FPS: {treeMetrics.fps}</div>
              <div>连续时长: {treeMetrics.elapsedSec}s</div>
              <div>枝梢摆幅: {treeMetrics.branchTipPx}px</div>
              <div style={{ gridColumn: '1 / -1' }}>最大帧抖动: {treeMetrics.maxJitterMs} ms</div>
            </div>
          </div>

          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>M01–M10 独立验收清单</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', flex: 1 }}>
            {MOTION_SPECS.map((spec) => (
              <div
                key={spec.id}
                style={{
                  border: '1px solid #CBD5E1',
                  borderRadius: 6,
                  padding: 10,
                  background: checkedIds[spec.id] ? '#F0FDF4' : '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(checkedIds[spec.id])}
                      onChange={(e) => setCheckedIds((p) => ({ ...p, [spec.id]: e.target.checked }))}
                    />
                    <span>
                      {spec.id} · {spec.title}
                    </span>
                  </label>
                </div>
                <div style={{ fontSize: 11, color: '#475569', marginTop: 4 }}>
                  目标时长: <strong>{spec.targetMs}</strong> · 绑定槽位: <code>{spec.slots.join(', ')}</code>
                </div>
                <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>{spec.verifyTip}</div>
                <button
                  type="button"
                  className="sloth-chip-btn"
                  style={{ marginTop: 6 }}
                  onClick={() => switchStage(spec.stage)}
                >
                  切至此验收舞台 →
                </button>
              </div>
            ))}
          </div>

          {/* Live Motion Telemetry */}
          <div style={{ marginTop: 12, borderTop: '1px solid #CBD5E1', paddingTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 12 }}>实时动效事件遥测 ({telemetry.length})</strong>
              <button type="button" className="sloth-tiny-btn" onClick={clearTelemetry}>
                清空
              </button>
            </div>
            <div style={{ maxHeight: 130, overflowY: 'auto', fontSize: 11, fontFamily: 'monospace', background: '#0F172A', color: '#CBD5E1', padding: 8, borderRadius: 6 }}>
              {telemetry.length === 0 ? (
                <div style={{ opacity: 0.6 }}>操作右侧舞台触发任意动效以记录日志…</div>
              ) : (
                telemetry.map((ev) => (
                  <div key={ev.id} style={{ marginBottom: 4 }}>
                    <span style={{ color: '#60A5FA' }}>[{ev.motionId}]</span> {ev.label}{' '}
                    <span style={{ color: '#34D399' }}>({ev.durationMs}ms)</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Right Interactive Embedded Stage */}
        <section className="sloth-motionlab-stage">
          <div style={{ display: 'flex', gap: 6, padding: '10px 16px', background: '#E2E8F0', borderBottom: '1px solid #CBD5E1', flexWrap: 'wrap' }}>
            <button type="button" className={`sloth-chip-btn ${stage === 'shelf' ? 'is-active' : ''}`} onClick={() => switchStage('shelf')}>
              01 书架首页
            </button>
            <button type="button" className={`sloth-chip-btn ${stage === 'reader-catalog' ? 'is-active' : ''}`} onClick={() => switchStage('reader-catalog')}>
              02 蒙特威尔第读谱目录
            </button>
            <button type="button" className={`sloth-chip-btn ${stage === 'reader-analysis' ? 'is-active' : ''}`} onClick={() => switchStage('reader-analysis')}>
              03 《仙女的哀歌》实谱分析
            </button>
            <button type="button" className={`sloth-chip-btn ${stage === 'ppt' ? 'is-active' : ''}`} onClick={() => switchStage('ppt')}>
              04 音乐历史 PPT
            </button>
          </div>
          <div style={{ flex: 1, overflow: 'auto', position: 'relative' }}>
            {stage === 'shelf' && <ShelfPage />}
            {stage === 'reader-catalog' && (
              <ReaderPage
                forcedView="catalog"
                forcedComposerId="monteverdi"
                forcedWorkId="monteverdi-lamento-della-ninfa"
                onEmbeddedViewChange={(view) =>
                  setStage(view === 'analysis' ? 'reader-analysis' : 'reader-catalog')
                }
              />
            )}
            {stage === 'reader-analysis' && (
              <ReaderPage
                forcedView="analysis"
                forcedComposerId="monteverdi"
                forcedWorkId="monteverdi-lamento-della-ninfa"
                onEmbeddedViewChange={(view) =>
                  setStage(view === 'catalog' ? 'reader-catalog' : 'reader-analysis')
                }
              />
            )}
            {stage === 'ppt' && <PptPage />}
          </div>
        </section>
      </div>
    </div>
  );
};
