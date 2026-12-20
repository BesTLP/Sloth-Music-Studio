import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GlobalHeader } from '../components/GlobalHeader';
import { StudioCanvasContext } from '../components/LayerRenderer';
import type { LayerKind, PageLayer, PageLayoutDocument, PageLayoutId } from '../contracts/layout.types';
import { useLayouts } from '../contracts/layoutStore';
import { getSlotSpec, PAGE_LAYOUT_IDS } from '../contracts/slots';
import { AboutPage } from '../pages/AboutPage';
import { PptPage } from '../pages/PptPage';
import { PurchasesPage } from '../pages/PurchasesPage';
import { ReaderPage } from '../pages/ReaderPage';
import { ShelfPage } from '../pages/ShelfPage';
import { StoriesPage } from '../pages/StoriesPage';
import { TermsPage } from '../pages/TermsPage';
import { WorkArticlePage } from '../pages/WorkArticlePage';
import { useRouter } from '../router/RouterContext';
import '../styles/studio-pro.css';

type ResizeHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
  targetPageId: PageLayoutId;
  layerId: string;
  mode: ResizeHandle;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
}

interface LayerTarget {
  targetPageId: PageLayoutId;
  layerId: string;
}

interface HistoryEntry {
  targetPageId: PageLayoutId;
  doc: PageLayoutDocument;
}

interface SmartGuideState {
  verticalX: number[];
  horizontalY: number[];
}

const PAGE_LABELS: Record<PageLayoutId, string> = {
  'chrome-header': '全局导航页眉 (chrome-header)',
  shelf: '01 作曲家书架首页 (shelf)',
  'reader-catalog': '02 读谱页 · 曲目目录',
  'reader-analysis': '03 读谱页 · 分析与歌词',
  'work-article': '04 完整分析与购买页',
  ppt: '05 音乐历史 PPT',
  terms: '06 音乐术语索引',
  stories: '07 音乐小故事与漫画',
  about: '08 关于与辅导咨询',
  purchases: '09 已购资料与找回',
};

const SHADOW_PRESETS = [
  { label: '无阴影', value: '' },
  { label: '柔和纸影', value: '0 8px 24px rgba(34, 24, 16, 0.12)' },
  { label: '浮起卡片', value: '0 14px 36px rgba(30, 20, 12, 0.22)' },
  { label: '古籍深影', value: '8px 14px 28px rgba(32, 18, 8, 0.34)' },
];

const FONT_PRESETS = [
  { label: '跟随全站默认', value: '' },
  { label: 'Georgia 古典衬线', value: "Georgia, 'Cormorant Garamond', serif" },
  { label: '宋体 / 思源宋体', value: "'Noto Serif SC', 'Songti SC', 'SimSun', serif" },
  { label: '现代无衬线', value: "system-ui, -apple-system, 'PingFang SC', sans-serif" },
  { label: '等宽代码体', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

function kindGlyph(layer: PageLayer): string {
  if (layer.slot) return '⚡';
  if (layer.kind === 'text') return 'T';
  if (layer.kind === 'button') return '▣';
  if (layer.kind === 'image') return '◫';
  if (layer.kind === 'shape') return '□';
  return '◈';
}

function toHexSafe(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  return fallback;
}

export const StudioPage: React.FC = () => {
  const {
    layouts,
    healthReports,
    tokens,
    hasLocalDraft,
    localFsSupported,
    githubConfig,
    setGitHubConfig,
    updateLayoutInMemory,
    saveLayout,
    resetLayoutToDefault,
    updateTokens,
    publishToGitHub,
    exportAllLayoutsJson,
  } = useLayouts();
  const { navigate } = useRouter();

  const [pageId, setPageId] = useState<PageLayoutId>('shelf');
  const [selectedTarget, setSelectedTarget] = useState<LayerTarget | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<LayerTarget | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [fitZoom, setFitZoom] = useState<number>(0.85);
  const [snapGrid, setSnapGrid] = useState<boolean>(true);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [smartGuides, setSmartGuides] = useState<SmartGuideState>({ verticalX: [], horizontalY: [] });
  const [inspectorTab, setInspectorTab] = useState<'layer' | 'tokens'>('layer');
  const [layerQuery, setLayerQuery] = useState('');
  const [headerGroupOpen, setHeaderGroupOpen] = useState(true);
  const [pageGroupOpen, setPageGroupOpen] = useState(true);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const [dirtyHeader, setDirtyHeader] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonEditText, setJsonEditText] = useState('');
  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [pushing, setPushing] = useState(false);

  const canvasAreaRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const doc = layouts[pageId];
  const headerDoc = layouts['chrome-header'];
  const health = healthReports[pageId];

  const artboardWidth = doc.canvas.width;
  const hasTopHeaderAbove = pageId !== 'shelf' && pageId !== 'chrome-header';
  const showInlineHeaderOverlay = pageId !== 'chrome-header';
  const overlayTopOffset = hasTopHeaderAbove ? 68 : 0;
  const artboardHeight = pageId === 'chrome-header' ? 812 : hasTopHeaderAbove ? 68 + doc.canvas.height : doc.canvas.height;

  // Responsive auto-fit zoom filling the dark Figma workspace cleanly
  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!el) return;
    const measure = () => {
      const availW = Math.max(320, el.clientWidth - 96);
      const availH = Math.max(260, el.clientHeight - 98);
      const nextFit = Math.max(0.35, Math.min(1, Math.min(availW / artboardWidth, availH / artboardHeight)));
      setFitZoom(Number(nextFit.toFixed(3)));
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [artboardWidth, artboardHeight]);

  const zoom = zoomMode === 'fit' ? fitZoom : zoomMode;

  const selectedPageId: PageLayoutId = selectedTarget?.targetPageId ?? pageId;
  const selectedLayer = useMemo(() => {
    if (!selectedTarget) return null;
    const targetDoc = layouts[selectedTarget.targetPageId];
    return targetDoc?.layers.find((l) => l.id === selectedTarget.layerId) ?? null;
  }, [layouts, selectedTarget]);

  const queryLower = layerQuery.trim().toLowerCase();
  const layersByStack = useMemo(
    () =>
      [...doc.layers]
        .filter(
          (l) =>
            !queryLower ||
            l.name.toLowerCase().includes(queryLower) ||
            (l.slot ?? '').toLowerCase().includes(queryLower),
        )
        .sort((a, b) => b.frame.zIndex - a.frame.zIndex),
    [doc.layers, queryLower],
  );
  const headerLayersByStack = useMemo(
    () =>
      [...headerDoc.layers]
        .filter(
          (l) =>
            !queryLower ||
            l.name.toLowerCase().includes(queryLower) ||
            (l.slot ?? '').toLowerCase().includes(queryLower),
        )
        .sort((a, b) => b.frame.zIndex - a.frame.zIndex),
    [headerDoc.layers, queryLower],
  );

  const pushHistory = (targetPageId: PageLayoutId, prevDoc: PageLayoutDocument) => {
    setHistory((h) => [...h.slice(-29), { targetPageId, doc: structuredClone(prevDoc) }]);
    setFuture([]);
  };

  const applyDocChange = (
    targetPageId: PageLayoutId,
    nextDoc: PageLayoutDocument,
    recordHistory = true,
  ) => {
    const currentDoc = layouts[targetPageId];
    if (recordHistory) pushHistory(targetPageId, currentDoc);
    if (targetPageId === 'chrome-header') setDirtyHeader(true);
    updateLayoutInMemory(targetPageId, nextDoc);
  };

  const updateLayerOn = (
    targetPageId: PageLayoutId,
    layerId: string,
    updater: (l: PageLayer) => PageLayer,
    recordHistory = true,
  ) => {
    const currentDoc = layouts[targetPageId];
    const next: PageLayoutDocument = {
      ...currentDoc,
      layers: currentDoc.layers.map((l) => (l.id === layerId ? updater(l) : l)),
    };
    applyDocChange(targetPageId, next, recordHistory);
  };

  const updateSelected = (updater: (l: PageLayer) => PageLayer, recordHistory = true) => {
    if (!selectedTarget) return;
    updateLayerOn(selectedTarget.targetPageId, selectedTarget.layerId, updater, recordHistory);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [{ targetPageId: prev.targetPageId, doc: structuredClone(layouts[prev.targetPageId]) }, ...f]);
    updateLayoutInMemory(prev.targetPageId, prev.doc);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, { targetPageId: next.targetPageId, doc: structuredClone(layouts[next.targetPageId]) }]);
    updateLayoutInMemory(next.targetPageId, next.doc);
  };

  const handleSave = async () => {
    const res = await saveLayout(pageId, doc);
    if (pageId !== 'chrome-header' && (dirtyHeader || hasLocalDraft['chrome-header'])) {
      const hdrRes = await saveLayout('chrome-header', headerDoc);
      setDirtyHeader(false);
      setStatusMsg(`${res.message} ｜ 同时已保存全局页眉 (${hdrRes.ok ? '已写入' : '草稿'})`);
    } else {
      if (pageId === 'chrome-header') setDirtyHeader(false);
      setStatusMsg(res.message);
    }
  };

  const deleteLayer = (targetPageId: PageLayoutId, layer: PageLayer) => {
    if (layer.slot) {
      const spec = getSlotSpec(targetPageId, layer.slot);
      if (spec?.required) {
        setStatusMsg(`⚠「${layer.name}」绑定必填动效锚点 ${layer.slot}，禁止删除；可自由移动、缩放或改样式。`);
        return;
      }
    }
    const targetDoc = layouts[targetPageId];
    applyDocChange(targetPageId, { ...targetDoc, layers: targetDoc.layers.filter((l) => l.id !== layer.id) });
    if (selectedTarget?.targetPageId === targetPageId && selectedTarget.layerId === layer.id) {
      setSelectedTarget(null);
    }
  };

  // Drag, 8-point resize & Figma magnetic smart-alignment guides
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;
      const snap = (v: number) => (snapGrid ? Math.round(v / 8) * 8 : Math.round(v));

      if (drag.mode === 'move') {
        let nx = snap(drag.origX + dx);
        let ny = snap(drag.origY + dy);
        const targetDoc = layouts[drag.targetPageId];
        const yOffsetForArtboard = drag.targetPageId === 'chrome-header' ? 0 : overlayTopOffset;
        const vGuides: number[] = [];
        const hGuides: number[] = [];

        // Magnetic smart alignment to artboard center + sibling edges/centers (within 5px)
        const threshold = 5;
        const candX: number[] = [Math.round(targetDoc.canvas.width / 2)];
        const candY: number[] = [Math.round(targetDoc.canvas.height / 2)];
        for (const sib of targetDoc.layers) {
          if (sib.id === drag.layerId || !sib.visible) continue;
          if (sib.frame.w >= targetDoc.canvas.width && sib.frame.h >= targetDoc.canvas.height) continue;
          candX.push(sib.frame.x, Math.round(sib.frame.x + sib.frame.w / 2), sib.frame.x + sib.frame.w);
          candY.push(sib.frame.y, Math.round(sib.frame.y + sib.frame.h / 2), sib.frame.y + sib.frame.h);
        }

        // Check left, center, right of dragged box
        const xChecks = [
          { val: nx, delta: 0 },
          { val: Math.round(nx + drag.origW / 2), delta: -Math.round(drag.origW / 2) },
          { val: nx + drag.origW, delta: -drag.origW },
        ];
        for (const chk of xChecks) {
          const hit = candX.find((cx) => Math.abs(cx - chk.val) <= threshold);
          if (hit !== undefined) {
            nx = hit + chk.delta;
            vGuides.push(hit);
            break;
          }
        }

        const yChecks = [
          { val: ny, delta: 0 },
          { val: Math.round(ny + drag.origH / 2), delta: -Math.round(drag.origH / 2) },
          { val: ny + drag.origH, delta: -drag.origH },
        ];
        for (const chk of yChecks) {
          const hit = candY.find((cy) => Math.abs(cy - chk.val) <= threshold);
          if (hit !== undefined) {
            ny = hit + chk.delta;
            hGuides.push(hit + yOffsetForArtboard);
            break;
          }
        }

        setSmartGuides({ verticalX: vGuides, horizontalY: hGuides });
        updateLayerOn(
          drag.targetPageId,
          drag.layerId,
          (l) => ({ ...l, frame: { ...l.frame, x: nx, y: ny } }),
          false,
        );
        return;
      }

      // 8-point Figma resize handling
      setSmartGuides({ verticalX: [], horizontalY: [] });
      let x = drag.origX;
      let y = drag.origY;
      let w = drag.origW;
      let h = drag.origH;

      if (drag.mode.includes('e')) {
        w = Math.max(24, snap(drag.origW + dx));
      }
      if (drag.mode.includes('s')) {
        h = Math.max(20, snap(drag.origH + dy));
      }
      if (drag.mode.includes('w')) {
        const right = drag.origX + drag.origW;
        const nextX = Math.min(right - 24, snap(drag.origX + dx));
        x = nextX;
        w = right - nextX;
      }
      if (drag.mode.includes('n')) {
        const bottom = drag.origY + drag.origH;
        const nextY = Math.min(bottom - 20, snap(drag.origY + dy));
        y = nextY;
        h = bottom - nextY;
      }

      updateLayerOn(
        drag.targetPageId,
        drag.layerId,
        (l) => ({ ...l, frame: { ...l.frame, x, y, w, h } }),
        false,
      );
    };

    const onPointerUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setSmartGuides({ verticalX: [], horizontalY: [] });
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  });

  // Pro Figma keyboard shortcuts (Arrow nudge, Ctrl+Z/Shift+Z, Ctrl+S, Delete, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        setSelectedTarget(null);
        return;
      }
      if (!selectedLayer || !selectedTarget || selectedLayer.locked) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteLayer(selectedTarget.targetPageId, selectedLayer);
        return;
      }
      const step = e.shiftKey ? 8 : 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateLayerOn(selectedTarget.targetPageId, selectedLayer.id, (l) => ({ ...l, frame: { ...l.frame, x: l.frame.x - step } }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateLayerOn(selectedTarget.targetPageId, selectedLayer.id, (l) => ({ ...l, frame: { ...l.frame, x: l.frame.x + step } }));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateLayerOn(selectedTarget.targetPageId, selectedLayer.id, (l) => ({ ...l, frame: { ...l.frame, y: l.frame.y - step } }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateLayerOn(selectedTarget.targetPageId, selectedLayer.id, (l) => ({ ...l, frame: { ...l.frame, y: l.frame.y + step } }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const startDrag = (
    e: React.PointerEvent,
    targetPageId: PageLayoutId,
    layer: PageLayer,
    mode: ResizeHandle,
  ) => {
    e.stopPropagation();
    setMoreMenuOpen(false);
    setSelectedTarget({ targetPageId, layerId: layer.id });
    setInspectorTab('layer');
    if (layer.locked) return;
    pushHistory(targetPageId, layouts[targetPageId]);
    dragRef.current = {
      targetPageId,
      layerId: layer.id,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: layer.frame.x,
      origY: layer.frame.y,
      origW: layer.frame.w,
      origH: layer.frame.h,
    };
  };

  const addCustomLayer = (kind: LayerKind) => {
    const maxZ = Math.max(24, ...doc.layers.map((l) => l.frame.zIndex));
    const newLayer: PageLayer = {
      id: `custom_${kind}_${Date.now().toString(36)}`,
      name:
        kind === 'text'
          ? '自定义文字'
          : kind === 'button'
            ? '自定义按钮'
            : kind === 'image'
              ? '自定义图片'
              : '装饰色块',
      kind,
      visible: true,
      frame: {
        x: 160,
        y: 160,
        w: kind === 'shape' ? 240 : 200,
        h: kind === 'shape' ? 110 : 44,
        zIndex: maxZ + 1,
      },
      style:
        kind === 'button'
          ? {
              fontSize: 15,
              color: '#FFFFFF',
              backgroundColor: '#1E3A6D',
              borderRadius: 6,
              padding: '8px 16px',
            }
          : kind === 'shape'
            ? {
                backgroundColor: 'rgba(139, 38, 29, 0.12)',
                border: '1px solid #8B261D',
                borderRadius: 6,
              }
            : {
                fontSize: 20,
                color: '#1A1816',
                backgroundColor: 'transparent',
              },
      content:
        kind === 'text'
          ? { zh: '在右侧面板编辑文字', en: 'Edit text in Inspector' }
          : kind === 'button'
            ? { zh: '自定义按钮', en: 'Custom Button' }
            : undefined,
    };
    applyDocChange(pageId, { ...doc, layers: [...doc.layers, newLayer] });
    setSelectedTarget({ targetPageId: pageId, layerId: newLayer.id });
    setInspectorTab('layer');
    setStatusMsg(`已新增「${newLayer.name}」，可自由拖拽摆放与调样式。`);
  };

  const alignSelected = (kind: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom') => {
    if (!selectedLayer || !selectedTarget || selectedLayer.locked) return;
    const c = layouts[selectedTarget.targetPageId].canvas;
    updateSelected((l) => {
      const f = { ...l.frame };
      if (kind === 'left') f.x = 0;
      if (kind === 'hcenter') f.x = Math.round((c.width - f.w) / 2);
      if (kind === 'right') f.x = Math.round(c.width - f.w);
      if (kind === 'top') f.y = 0;
      if (kind === 'vcenter') f.y = Math.round((c.height - f.h) / 2);
      if (kind === 'bottom') f.y = Math.round(c.height - f.h);
      return { ...l, frame: f };
    });
  };

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.35, Math.min(1.5, Number((zoom + delta).toFixed(2))));
    setZoomMode(next);
  };

  const jumpToLivePage = () => {
    if (pageId === 'shelf' || pageId === 'chrome-header') navigate({ name: 'shelf' });
    else if (pageId === 'reader-catalog')
      navigate({ name: 'reader-catalog', composerId: 'monteverdi', workId: 'monteverdi-lamento-della-ninfa' });
    else if (pageId === 'reader-analysis')
      navigate({ name: 'reader-analysis', composerId: 'monteverdi', workId: 'monteverdi-lamento-della-ninfa' });
    else if (pageId === 'work-article')
      navigate({ name: 'work-article', workId: 'monteverdi-lamento-della-ninfa' });
    else if (pageId === 'ppt') navigate({ name: 'ppt' });
    else if (pageId === 'terms') navigate({ name: 'terms' });
    else if (pageId === 'stories') navigate({ name: 'stories' });
    else if (pageId === 'about') navigate({ name: 'about' });
    else if (pageId === 'purchases') navigate({ name: 'purchases' });
  };

  const renderHitboxHandles = (targetPageId: PageLayoutId, layer: PageLayer) => (
    <>
      <div className="spro-handle is-nw" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'nw')} />
      <div className="spro-handle is-n" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'n')} />
      <div className="spro-handle is-ne" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'ne')} />
      <div className="spro-handle is-e" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'e')} />
      <div className="spro-handle is-se" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'se')} />
      <div className="spro-handle is-s" onPointerDown={(e) => startDrag(e, targetPageId, layer, 's')} />
      <div className="spro-handle is-sw" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'sw')} />
      <div className="spro-handle is-w" onPointerDown={(e) => startDrag(e, targetPageId, layer, 'w')} />
    </>
  );

  const rulerTicksX = [0, 200, 400, 600, 800, 1000, 1200, 1400];
  const rulerTicksY = useMemo(() => {
    const ticks: number[] = [];
    for (let py = 0; py <= artboardHeight; py += 200) {
      ticks.push(py);
    }
    return ticks;
  }, [artboardHeight]);

  const computeHudStyle = (x: number, y: number, w: number, offsetTop: number): React.CSSProperties => {
    const putBelow = offsetTop + y < 34;
    const alignRight = x + Math.max(w, 260) > artboardWidth;
    return {
      ...(putBelow ? { top: 'calc(100% + 7px)' } : {}),
      ...(alignRight ? { left: 'auto', right: 0 } : { left: 0, right: 'auto' }),
    };
  };

  return (
    <div
      className="sloth-pro-studio"
      data-testid="dev1-studio-page"
      onClick={() => setMoreMenuOpen(false)}
    >
      {/* TOP BAR: Compact 46px Figma/Photoshop Chrome */}
      <header className="spro-topbar">
        <div className="spro-topbar-left">
          <span className="spro-brand-badge" title="Sloth Music Visual Studio">
            S
          </span>
          <select
            className="spro-page-select"
            data-testid="studio-page-select"
            value={pageId}
            onChange={(e) => {
              setPageId(e.target.value as PageLayoutId);
              setSelectedTarget(null);
              setHistory([]);
              setFuture([]);
            }}
          >
            {PAGE_LAYOUT_IDS.map((pid) => (
              <option key={pid} value={pid}>
                {PAGE_LABELS[pid]}
                {hasLocalDraft[pid] ? ' •' : ''}
              </option>
            ))}
          </select>

          <span
            className={`spro-health-chip ${health.missingSlots.length === 0 ? 'is-ok' : 'is-warn'}`}
            data-testid="studio-contract-health"
            title="开发 2 动效与交互锚点契约状态"
          >
            {health.missingSlots.length === 0
              ? `● ${health.boundRequiredSlots}/${health.totalRequiredSlots} 锚点`
              : `⚠ 缺 ${health.missingSlots.length} 锚点`}
          </span>
        </div>

        {/* CENTER: Figma Tool Strip + Undo/Redo */}
        <div className="spro-topbar-center">
          <div className="spro-tool-group" role="toolbar" aria-label="设计工具">
            <button
              type="button"
              className="spro-icon-btn is-active"
              title="选择与拖拽工具 (V)"
              onClick={() => setSelectedTarget(null)}
            >
              ↖ 选择
            </button>
            <span className="spro-divider-v" />
            <button type="button" className="spro-icon-btn" title="插入文字图层" onClick={() => addCustomLayer('text')}>
              <strong>T</strong> 文字
            </button>
            <button type="button" className="spro-icon-btn" title="插入按钮图层" onClick={() => addCustomLayer('button')}>
              ▣ 按钮
            </button>
            <button type="button" className="spro-icon-btn" title="插入矩形/色块" onClick={() => addCustomLayer('shape')}>
              □ 色块
            </button>
            <button type="button" className="spro-icon-btn" title="插入图片图层" onClick={() => addCustomLayer('image')}>
              ◫ 图片
            </button>
          </div>

          <div className="spro-tool-group">
            <button
              type="button"
              className="spro-icon-btn"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="撤销 (Ctrl+Z)"
            >
              ↩ 撤销
            </button>
            <button
              type="button"
              className="spro-icon-btn"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="重做 (Ctrl+Shift+Z)"
            >
              ↪
            </button>
          </div>
        </div>

        {/* RIGHT: Zoom, Guides, Overflow Menu, Preview & Primary Save */}
        <div className="spro-topbar-right">
          <div className="spro-tool-group">
            <button type="button" className="spro-icon-btn" title="缩小" onClick={() => adjustZoom(-0.1)}>
              −
            </button>
            <button
              type="button"
              className="spro-icon-btn"
              title="自适应画布"
              onClick={() => setZoomMode('fit')}
              style={{ minWidth: 50 }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="spro-icon-btn" title="放大" onClick={() => adjustZoom(0.1)}>
              +
            </button>
          </div>

          <div className="spro-tool-group">
            <button
              type="button"
              className={`spro-icon-btn ${showGuides ? 'is-active' : ''}`}
              title="显示/隐藏全部图层辅助线框"
              onClick={() => setShowGuides((v) => !v)}
            >
              ⊞
            </button>
            <button
              type="button"
              className={`spro-icon-btn ${snapGrid ? 'is-active' : ''}`}
              title="8px 网格吸附"
              onClick={() => setSnapGrid((v) => !v)}
            >
              #
            </button>
          </div>

          <div className="spro-popover-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="spro-btn-secondary"
              title="更多操作（JSON / 导出 / GitHub 直推 / 重置）"
              onClick={() => setMoreMenuOpen((v) => !v)}
            >
              ⋯
            </button>
            {moreMenuOpen && (
              <div className="spro-popover-menu">
                <button
                  type="button"
                  className="spro-popover-item"
                  onClick={() => {
                    setJsonEditText(JSON.stringify(doc, null, 2));
                    setJsonModalOpen(true);
                    setMoreMenuOpen(false);
                  }}
                >
                  <span>{`{ } 编辑当前页 JSON`}</span>
                </button>
                <button
                  type="button"
                  className="spro-popover-item"
                  onClick={() => {
                    const blob = new Blob([`${JSON.stringify(doc, null, 2)}\n`], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${pageId}.layout.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    setMoreMenuOpen(false);
                  }}
                >
                  <span>导出本页 JSON</span>
                </button>
                <button
                  type="button"
                  className="spro-popover-item"
                  onClick={() => {
                    const blob = new Blob([exportAllLayoutsJson()], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'sloth-all-layouts-bundle.json';
                    a.click();
                    URL.revokeObjectURL(url);
                    setMoreMenuOpen(false);
                  }}
                >
                  <span>导出全站布局包</span>
                </button>
                <button
                  type="button"
                  className="spro-popover-item"
                  onClick={() => {
                    setGithubModalOpen(true);
                    setMoreMenuOpen(false);
                  }}
                >
                  <span>GitHub 直推部署…</span>
                </button>
                <div className="spro-popover-sep" />
                <button
                  type="button"
                  className="spro-popover-item"
                  onClick={() => {
                    resetLayoutToDefault(pageId);
                    setMoreMenuOpen(false);
                    setStatusMsg(`已重置「${pageId}」为默认布局。`);
                  }}
                >
                  <span>重置当前页默认布局</span>
                </button>
                {pageId !== 'chrome-header' && (
                  <button
                    type="button"
                    className="spro-popover-item"
                    onClick={() => {
                      resetLayoutToDefault('chrome-header');
                      setDirtyHeader(false);
                      setMoreMenuOpen(false);
                      setStatusMsg('已重置全局导航页眉为默认布局。');
                    }}
                  >
                    <span>重置全局页眉默认布局</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button type="button" className="spro-btn-secondary" onClick={jumpToLivePage} title="前往前台查看实际交互效果">
            前台预览 ↗
          </button>
          <button
            type="button"
            className="spro-btn-secondary"
            onClick={() => navigate({ name: 'motion-lab' })}
            title="打开开发 2 独立动效验收台"
          >
            ⚡ 动效台
          </button>
          <button
            type="button"
            data-testid="studio-save-btn"
            className="spro-btn-primary"
            onClick={handleSave}
            title="保存并同步生效 (Ctrl+S)"
          >
            {localFsSupported ? '保存写入仓库' : '保存生效'}
          </button>
        </div>
      </header>

      {/* MAIN 3-PANE FIGMA WORKSPACE */}
      <div className="spro-workspace">
        {/* LEFT PANEL: Compact Figma/PS Multi-Layer Tree */}
        <aside className="spro-left-panel">
          <div className="spro-panel-header">
            <span className="spro-panel-title">图层 Layers</span>
            <span style={{ fontSize: 11, color: '#8A8A8A' }}>
              {(showInlineHeaderOverlay ? headerDoc.layers.length : 0) + doc.layers.length} 项
            </span>
          </div>
          <div className="spro-search-box">
            <input
              type="search"
              className="spro-search-input"
              placeholder="筛选图层名称或锚点…"
              value={layerQuery}
              onChange={(e) => setLayerQuery(e.target.value)}
            />
          </div>

          <div className="spro-layers-scroll">
            {showInlineHeaderOverlay && (
              <>
                <div
                  className="spro-layer-group-hd"
                  onClick={() => setHeaderGroupOpen((v) => !v)}
                >
                  <span>{headerGroupOpen ? '▾' : '▸'} 🌐 全局导航页眉</span>
                  <span>{headerLayersByStack.length}</span>
                </div>
                {headerGroupOpen &&
                  headerLayersByStack.map((layer) => {
                    const isSel =
                      selectedTarget?.targetPageId === 'chrome-header' && selectedTarget.layerId === layer.id;
                    return (
                      <div
                        key={`hdr-${layer.id}`}
                        className={`spro-layer-row ${isSel ? 'is-selected' : ''} ${layer.slot ? 'is-slot' : ''} ${
                          !layer.visible ? 'is-hidden' : ''
                        }`}
                        onClick={() => {
                          setSelectedTarget({ targetPageId: 'chrome-header', layerId: layer.id });
                          setInspectorTab('layer');
                        }}
                      >
                        <span className="spro-layer-kind-icon">{kindGlyph(layer)}</span>
                        <span className="spro-layer-name" title={layer.name}>
                          {layer.name}
                        </span>
                        <span className="spro-layer-z">z{layer.frame.zIndex}</span>
                        <span className="spro-layer-actions">
                          <button
                            type="button"
                            className="spro-row-act"
                            title={layer.locked ? '解锁' : '锁定'}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateLayerOn('chrome-header', layer.id, (l) => ({ ...l, locked: !l.locked }));
                            }}
                          >
                            {layer.locked ? '🔒' : '🔓'}
                          </button>
                          <button
                            type="button"
                            className="spro-row-act"
                            title={layer.visible ? '隐藏' : '显示'}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateLayerOn('chrome-header', layer.id, (l) => ({ ...l, visible: !l.visible }));
                            }}
                          >
                            {layer.visible ? '👁' : '◌'}
                          </button>
                        </span>
                      </div>
                    );
                  })}
              </>
            )}

            <div
              className="spro-layer-group-hd"
              style={{ marginTop: showInlineHeaderOverlay ? 6 : 0 }}
              onClick={() => setPageGroupOpen((v) => !v)}
            >
              <span>{pageGroupOpen ? '▾' : '▸'} 📄 当前页 · {pageId}</span>
              <span>{layersByStack.length}</span>
            </div>
            {pageGroupOpen &&
              layersByStack.map((layer) => {
                const isSel = selectedTarget?.targetPageId === pageId && selectedTarget.layerId === layer.id;
                return (
                  <div
                    key={layer.id}
                    className={`spro-layer-row ${isSel ? 'is-selected' : ''} ${layer.slot ? 'is-slot' : ''} ${
                      !layer.visible ? 'is-hidden' : ''
                    }`}
                    onClick={() => {
                      setSelectedTarget({ targetPageId: pageId, layerId: layer.id });
                      setInspectorTab('layer');
                    }}
                  >
                    <span className="spro-layer-kind-icon">{kindGlyph(layer)}</span>
                    <span className="spro-layer-name" title={layer.name}>
                      {layer.name}
                    </span>
                    <span className="spro-layer-z">z{layer.frame.zIndex}</span>
                    <span className="spro-layer-actions">
                      <button
                        type="button"
                        className="spro-row-act"
                        title="上移层级"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayerOn(pageId, layer.id, (l) => ({
                            ...l,
                            frame: { ...l.frame, zIndex: l.frame.zIndex + 1 },
                          }));
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="spro-row-act"
                        title="下移层级"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayerOn(pageId, layer.id, (l) => ({
                            ...l,
                            frame: { ...l.frame, zIndex: Math.max(0, l.frame.zIndex - 1) },
                          }));
                        }}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="spro-row-act"
                        title={layer.locked ? '解锁' : '锁定'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayerOn(pageId, layer.id, (l) => ({ ...l, locked: !l.locked }));
                        }}
                      >
                        {layer.locked ? '🔒' : '🔓'}
                      </button>
                      <button
                        type="button"
                        className="spro-row-act"
                        title={layer.visible ? '隐藏' : '显示'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateLayerOn(pageId, layer.id, (l) => ({ ...l, visible: !l.visible }));
                        }}
                      >
                        {layer.visible ? '👁' : '◌'}
                      </button>
                      <button
                        type="button"
                        className="spro-row-act"
                        title="删除图层"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteLayer(pageId, layer);
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  </div>
                );
              })}
          </div>
        </aside>

        {/* CENTER: Infinite Dark Dot-Grid Figma Canvas + Rulers + Live 1:1 Artboard */}
        <section
          ref={canvasAreaRef}
          className="spro-canvas-viewport"
          onClick={() => setSelectedTarget(null)}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              adjustZoom(e.deltaY < 0 ? 0.08 : -0.08);
            }
          }}
        >
          <div
            className="spro-artboard-wrapper"
            style={{
              width: Math.round(artboardWidth * zoom),
              height: Math.round(artboardHeight * zoom),
            }}
          >
            {/* Figma Artboard Frame Label */}
            <div className="spro-frame-title">
              <strong>{PAGE_LABELS[pageId]}</strong>
              <span>
                {artboardWidth} × {artboardHeight}
              </span>
            </div>

            {/* Subtle Top & Left Pixel Rulers */}
            <div className="spro-ruler-top">
              {rulerTicksX.map((px) => (
                <span key={px} className="spro-ruler-tick-x" style={{ left: `${Math.round(px * zoom)}px` }}>
                  {px}
                </span>
              ))}
            </div>
            <div className="spro-ruler-left">
              {rulerTicksY.map((py) => (
                <span key={py} className="spro-ruler-tick-y" style={{ top: `${Math.round(py * zoom)}px` }}>
                  <span>{py}</span>
                </span>
              ))}
            </div>

            <div
              style={{
                width: Math.round(artboardWidth * zoom),
                height: Math.round(artboardHeight * zoom),
                position: 'relative',
                boxShadow: '0 24px 70px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                borderRadius: 3,
                overflow: 'hidden',
                background: doc.canvas.background,
              }}
            >
              <div
                style={{
                  width: artboardWidth,
                  height: artboardHeight,
                  position: 'relative',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
              >
                {/* LAYER A: 100% Exact Live Frontend Page Render */}
                <StudioCanvasContext.Provider value={true}>
                  <div
                    className="sloth-studio-live-render"
                    data-testid="studio-live-artboard"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: artboardWidth,
                      height: artboardHeight,
                      display: 'flex',
                      flexDirection: 'column',
                      pointerEvents: 'none',
                      userSelect: 'none',
                    }}
                  >
                    {pageId === 'shelf' && (
                      <>
                        <GlobalHeader forceShelfMode activeSectionOverride="score" />
                        <ShelfPage />
                      </>
                    )}
                    {pageId === 'chrome-header' && (
                      <>
                        <GlobalHeader activeSectionOverride="score" />
                        <div style={{ flex: 1, opacity: 0.42, filter: 'saturate(0.72)' }}>
                          <ReaderPage
                            forcedView="catalog"
                            forcedComposerId="monteverdi"
                            forcedWorkId="monteverdi-lamento-della-ninfa"
                          />
                        </div>
                      </>
                    )}
                    {pageId === 'reader-catalog' && (
                      <>
                        <GlobalHeader activeSectionOverride="score" />
                        <ReaderPage
                          forcedView="catalog"
                          forcedComposerId="monteverdi"
                          forcedWorkId="monteverdi-lamento-della-ninfa"
                        />
                      </>
                    )}
                    {pageId === 'reader-analysis' && (
                      <>
                        <GlobalHeader activeSectionOverride="score" />
                        <ReaderPage
                          forcedView="analysis"
                          forcedComposerId="monteverdi"
                          forcedWorkId="monteverdi-lamento-della-ninfa"
                        />
                      </>
                    )}
                    {pageId === 'work-article' && (
                      <>
                        <GlobalHeader activeSectionOverride="score" />
                        <WorkArticlePage />
                      </>
                    )}
                    {pageId === 'ppt' && (
                      <>
                        <GlobalHeader activeSectionOverride="ppt" />
                        <PptPage />
                      </>
                    )}
                    {pageId === 'terms' && (
                      <>
                        <GlobalHeader activeSectionOverride="terms" />
                        <TermsPage />
                      </>
                    )}
                    {pageId === 'stories' && (
                      <>
                        <GlobalHeader activeSectionOverride="stories" />
                        <StoriesPage />
                      </>
                    )}
                    {pageId === 'about' && (
                      <>
                        <GlobalHeader activeSectionOverride="none" />
                        <AboutPage />
                      </>
                    )}
                    {pageId === 'purchases' && (
                      <>
                        <GlobalHeader activeSectionOverride="none" />
                        <PurchasesPage />
                      </>
                    )}
                  </div>
                </StudioCanvasContext.Provider>

                {/* LAYER B1: Current Page Interactive Hitbox + 8-Point Resize Handles */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: overlayTopOffset,
                    width: doc.canvas.width,
                    height: doc.canvas.height,
                    zIndex: 90,
                    backgroundImage:
                      showGuides && snapGrid
                        ? 'linear-gradient(rgba(13,153,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(13,153,255,0.08) 1px, transparent 1px)'
                        : undefined,
                    backgroundSize: '32px 32px',
                  }}
                >
                  {[...doc.layers]
                    .filter((l) => l.visible)
                    .sort((a, b) => a.frame.zIndex - b.frame.zIndex)
                    .map((layer) => {
                      const isSel = selectedTarget?.targetPageId === pageId && selectedTarget.layerId === layer.id;
                      const isHov = hoveredTarget?.targetPageId === pageId && hoveredTarget.layerId === layer.id;
                      const isFullBg =
                        layer.slot === 'shelf.treeShadow' &&
                        layer.frame.w >= doc.canvas.width &&
                        layer.frame.h >= doc.canvas.height;
                      const hudStyle = computeHudStyle(layer.frame.x, layer.frame.y, layer.frame.w, overlayTopOffset);

                      return (
                        <div
                          key={layer.id}
                          data-studio-layer={layer.id}
                          data-studio-slot={layer.slot}
                          onPointerEnter={() => setHoveredTarget({ targetPageId: pageId, layerId: layer.id })}
                          onPointerLeave={() =>
                            setHoveredTarget((curr) =>
                              curr?.targetPageId === pageId && curr.layerId === layer.id ? null : curr,
                            )
                          }
                          onPointerDown={(e) => startDrag(e, pageId, layer, 'move')}
                          onClick={(e) => e.stopPropagation()}
                          className={`spro-hitbox ${isSel ? 'is-selected' : ''} ${isHov ? 'is-hovered' : ''} ${
                            showGuides && !isFullBg ? 'has-guide' : ''
                          }`}
                          style={{
                            position: 'absolute',
                            left: layer.frame.x,
                            top: layer.frame.y,
                            width: layer.frame.w,
                            height: layer.frame.h,
                            zIndex: layer.frame.zIndex,
                            cursor: layer.locked ? 'not-allowed' : isSel ? 'move' : 'pointer',
                          }}
                        >
                          {!isSel && ((isHov && !isFullBg) || (showGuides && !isFullBg)) && (
                            <div className="spro-hover-pill" style={hudStyle}>
                              {layer.name}
                            </div>
                          )}
                          {isSel && !layer.locked && (
                            <>
                              <div className="spro-selected-hud sloth-studio-hud" style={hudStyle}>
                                {layer.name} · {layer.frame.x}, {layer.frame.y} · {layer.frame.w}×{layer.frame.h}
                              </div>
                              {renderHitboxHandles(pageId, layer)}
                            </>
                          )}
                        </div>
                      );
                    })}
                </div>

                {/* LAYER B2: Direct Global Header Interactive Hitboxes (draggable on EVERY page!) */}
                {showInlineHeaderOverlay && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: headerDoc.canvas.width,
                      height: headerDoc.canvas.height,
                      zIndex: 96,
                      pointerEvents: 'none',
                    }}
                  >
                    {[...headerDoc.layers]
                      .filter((l) => l.visible)
                      .sort((a, b) => a.frame.zIndex - b.frame.zIndex)
                      .map((layer) => {
                        const isSel =
                          selectedTarget?.targetPageId === 'chrome-header' && selectedTarget.layerId === layer.id;
                        const isHov =
                          hoveredTarget?.targetPageId === 'chrome-header' && hoveredTarget.layerId === layer.id;
                        const hudStyle = computeHudStyle(layer.frame.x, layer.frame.y, layer.frame.w, 0);

                        return (
                          <div
                            key={`hdr-hit-${layer.id}`}
                            data-studio-layer={layer.id}
                            data-studio-slot={layer.slot}
                            data-studio-page="chrome-header"
                            onPointerEnter={() =>
                              setHoveredTarget({ targetPageId: 'chrome-header', layerId: layer.id })
                            }
                            onPointerLeave={() =>
                              setHoveredTarget((curr) =>
                                curr?.targetPageId === 'chrome-header' && curr.layerId === layer.id ? null : curr,
                              )
                            }
                            onPointerDown={(e) => startDrag(e, 'chrome-header', layer, 'move')}
                            onClick={(e) => e.stopPropagation()}
                            className={`spro-hitbox ${isSel ? 'is-selected' : ''} ${isHov ? 'is-hovered' : ''} ${
                              showGuides ? 'has-guide' : ''
                            }`}
                            style={{
                              position: 'absolute',
                              left: layer.frame.x,
                              top: layer.frame.y,
                              width: layer.frame.w,
                              height: layer.frame.h,
                              zIndex: layer.frame.zIndex,
                              pointerEvents: 'auto',
                              cursor: layer.locked ? 'not-allowed' : isSel ? 'move' : 'pointer',
                            }}
                          >
                            {!isSel && (isHov || showGuides) && (
                              <div className="spro-hover-pill" style={hudStyle}>
                                🌐 {layer.name}
                              </div>
                            )}
                            {isSel && !layer.locked && (
                              <>
                                <div className="spro-selected-hud sloth-studio-hud" style={hudStyle}>
                                  🌐 {layer.name} · {layer.frame.x}, {layer.frame.y} · {layer.frame.w}×{layer.frame.h}
                                </div>
                                {renderHitboxHandles('chrome-header', layer)}
                              </>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* LAYER C: Real-Time Magenta Figma Smart Alignment Guides */}
                {smartGuides.verticalX.map((gx, i) => (
                  <div key={`vg-${i}-${gx}`} className="spro-smart-guide-v" style={{ left: gx }} />
                ))}
                {smartGuides.horizontalY.map((gy, i) => (
                  <div key={`hg-${i}-${gy}`} className="spro-smart-guide-h" style={{ top: gy }} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Pro Figma Design Inspector */}
        <aside className="spro-right-panel">
          <div className="spro-tabs">
            <button
              type="button"
              className={`spro-tab-btn ${inspectorTab === 'layer' ? 'is-active' : ''}`}
              onClick={() => setInspectorTab('layer')}
            >
              设计 Design
            </button>
            <button
              type="button"
              className={`spro-tab-btn ${inspectorTab === 'tokens' ? 'is-active' : ''}`}
              onClick={() => setInspectorTab('tokens')}
            >
              主题色板 Tokens
            </button>
          </div>

          <div className="spro-inspector-scroll">
            {inspectorTab === 'layer' ? (
              selectedLayer ? (
                <>
                  {/* 6-Button Figma Quick Artboard Alignment Bar */}
                  <div className="spro-align-bar" role="toolbar" aria-label="画布快速对齐">
                    <button type="button" className="spro-align-btn" title="左对齐画布" onClick={() => alignSelected('left')}>
                      ⫷
                    </button>
                    <button type="button" className="spro-align-btn" title="水平居中" onClick={() => alignSelected('hcenter')}>
                      ⫯
                    </button>
                    <button type="button" className="spro-align-btn" title="右对齐画布" onClick={() => alignSelected('right')}>
                      ⫸
                    </button>
                    <button type="button" className="spro-align-btn" title="顶对齐画布" onClick={() => alignSelected('top')}>
                      ⤒
                    </button>
                    <button type="button" className="spro-align-btn" title="垂直居中" onClick={() => alignSelected('vcenter')}>
                      ⇕
                    </button>
                    <button type="button" className="spro-align-btn" title="底对齐画布" onClick={() => alignSelected('bottom')}>
                      ⤓
                    </button>
                  </div>

                  {/* Layer Name & Contract Anchor */}
                  <div className="spro-section">
                    <div className="spro-prop-pill" style={{ marginBottom: selectedLayer.slot ? 8 : 0 }}>
                      <span className="spro-prop-label">名</span>
                      <input
                        className="spro-prop-input"
                        value={selectedLayer.name}
                        onChange={(e) => updateSelected((l) => ({ ...l, name: e.target.value }))}
                      />
                    </div>
                    {selectedLayer.slot && (
                      <div className="spro-anchor-card">
                        <strong>
                          {selectedPageId === 'chrome-header' ? '🌐 ' : '⚡ '}
                          {selectedLayer.slot}
                        </strong>
                        <span>{getSlotSpec(selectedPageId, selectedLayer.slot)?.description}</span>
                      </div>
                    )}
                  </div>

                  {/* Frame Position, Size, Z-Index & Opacity */}
                  <div className="spro-section">
                    <div className="spro-section-hd">
                      <span>位置与尺寸 Layout</span>
                      <span style={{ color: '#7D7D7D', fontSize: 10.5 }}>{selectedPageId}</span>
                    </div>
                    <div className="spro-grid-2">
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">X</span>
                        <input
                          type="number"
                          className="spro-prop-input"
                          value={selectedLayer.frame.x}
                          onChange={(e) =>
                            updateSelected((l) => ({ ...l, frame: { ...l.frame, x: Number(e.target.value) } }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">Y</span>
                        <input
                          type="number"
                          className="spro-prop-input"
                          value={selectedLayer.frame.y}
                          onChange={(e) =>
                            updateSelected((l) => ({ ...l, frame: { ...l.frame, y: Number(e.target.value) } }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">W</span>
                        <input
                          type="number"
                          className="spro-prop-input"
                          value={selectedLayer.frame.w}
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              frame: { ...l.frame, w: Math.max(16, Number(e.target.value)) },
                            }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">H</span>
                        <input
                          type="number"
                          className="spro-prop-input"
                          value={selectedLayer.frame.h}
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              frame: { ...l.frame, h: Math.max(16, Number(e.target.value)) },
                            }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">Z</span>
                        <input
                          type="number"
                          className="spro-prop-input"
                          value={selectedLayer.frame.zIndex}
                          onChange={(e) =>
                            updateSelected((l) => ({ ...l, frame: { ...l.frame, zIndex: Number(e.target.value) } }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">透明</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          className="spro-prop-input"
                          value={Math.round((selectedLayer.style.opacity ?? 1) * 100)}
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              style: {
                                ...l.style,
                                opacity: Math.max(0, Math.min(1, Number(e.target.value) / 100)),
                              },
                            }))
                          }
                        />
                        <span style={{ color: '#777', fontSize: 10 }}>%</span>
                      </label>
                    </div>
                  </div>

                  {/* Typography */}
                  <div className="spro-section">
                    <div className="spro-section-hd">
                      <span>排版 Typography</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <select
                        className="spro-prop-select"
                        value={selectedLayer.style.fontFamily ?? ''}
                        onChange={(e) =>
                          updateSelected((l) => ({
                            ...l,
                            style: { ...l.style, fontFamily: e.target.value || undefined },
                          }))
                        }
                      >
                        {FONT_PRESETS.map((fp) => (
                          <option key={fp.label} value={fp.value}>
                            {fp.label}
                          </option>
                        ))}
                      </select>
                      <div className="spro-grid-2">
                        <label className="spro-prop-pill">
                          <span className="spro-prop-label">字号</span>
                          <input
                            type="number"
                            className="spro-prop-input"
                            value={selectedLayer.style.fontSize ?? 16}
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                style: { ...l.style, fontSize: Number(e.target.value) },
                              }))
                            }
                          />
                        </label>
                        <select
                          className="spro-prop-select"
                          value={String(selectedLayer.style.fontWeight ?? 400)}
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              style: { ...l.style, fontWeight: Number(e.target.value) },
                            }))
                          }
                        >
                          <option value="300">细体 300</option>
                          <option value="400">常规 400</option>
                          <option value="500">中等 500</option>
                          <option value="600">半粗 600</option>
                          <option value="700">粗体 700</option>
                        </select>
                      </div>
                      <div className="spro-grid-2">
                        <label className="spro-prop-pill">
                          <span className="spro-prop-label">字距</span>
                          <input
                            className="spro-prop-input"
                            value={selectedLayer.style.letterSpacing ?? ''}
                            placeholder="0.04em"
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                style: { ...l.style, letterSpacing: e.target.value || undefined },
                              }))
                            }
                          />
                        </label>
                        <div className="spro-tool-group" style={{ justifyContent: 'space-between' }}>
                          {(['left', 'center', 'right'] as const).map((al) => (
                            <button
                              key={al}
                              type="button"
                              className={`spro-icon-btn ${selectedLayer.style.textAlign === al ? 'is-active' : ''}`}
                              style={{ flex: 1, height: 22 }}
                              onClick={() =>
                                updateSelected((l) => ({ ...l, style: { ...l.style, textAlign: al } }))
                              }
                            >
                              {al === 'left' ? '左' : al === 'center' ? '中' : '右'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fill, Stroke, Radius & Shadow */}
                  <div className="spro-section">
                    <div className="spro-section-hd">
                      <span>外观 Fill & Stroke</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <div className="spro-color-row">
                        <span className="spro-prop-label" style={{ width: 28 }}>文字</span>
                        <input
                          type="color"
                          className="spro-color-swatch"
                          value={toHexSafe(selectedLayer.style.color, '#1A1816')}
                          onChange={(e) =>
                            updateSelected((l) => ({ ...l, style: { ...l.style, color: e.target.value } }))
                          }
                        />
                        <div className="spro-prop-pill" style={{ flex: 1 }}>
                          <input
                            className="spro-prop-input"
                            value={selectedLayer.style.color ?? ''}
                            placeholder="#1A1816"
                            onChange={(e) =>
                              updateSelected((l) => ({ ...l, style: { ...l.style, color: e.target.value } }))
                            }
                          />
                        </div>
                      </div>

                      <div className="spro-color-row">
                        <span className="spro-prop-label" style={{ width: 28 }}>填充</span>
                        {!selectedLayer.style.backgroundColor ||
                        selectedLayer.style.backgroundColor.trim().toLowerCase() === 'transparent' ? (
                          <div className="spro-swatch-checker" title="透明填充（点击选取背景色）">
                            <input
                              type="color"
                              value="#FFFFFF"
                              onChange={(e) =>
                                updateSelected((l) => ({
                                  ...l,
                                  style: { ...l.style, backgroundColor: e.target.value },
                                }))
                              }
                            />
                          </div>
                        ) : (
                          <input
                            type="color"
                            className="spro-color-swatch"
                            value={toHexSafe(selectedLayer.style.backgroundColor, '#FFFFFF')}
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                style: { ...l.style, backgroundColor: e.target.value },
                              }))
                            }
                          />
                        )}
                        <div className="spro-prop-pill" style={{ flex: 1 }}>
                          <input
                            className="spro-prop-input"
                            value={selectedLayer.style.backgroundColor ?? ''}
                            placeholder="transparent"
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                style: { ...l.style, backgroundColor: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="spro-row-act"
                          title="设为透明"
                          onClick={() =>
                            updateSelected((l) => ({
                              ...l,
                              style: { ...l.style, backgroundColor: 'transparent' },
                            }))
                          }
                        >
                          ⊘
                        </button>
                      </div>

                      <div className="spro-grid-2">
                        <label className="spro-prop-pill">
                          <span className="spro-prop-label">圆角</span>
                          <input
                            type="number"
                            className="spro-prop-input"
                            value={selectedLayer.style.borderRadius ?? 0}
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                style: { ...l.style, borderRadius: Number(e.target.value) },
                              }))
                            }
                          />
                        </label>
                        <select
                          className="spro-prop-select"
                          value={selectedLayer.style.boxShadow ?? ''}
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              style: { ...l.style, boxShadow: e.target.value || undefined },
                            }))
                          }
                        >
                          {SHADOW_PRESETS.map((sp) => (
                            <option key={sp.label} value={sp.value}>
                              {sp.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">边框</span>
                        <input
                          className="spro-prop-input"
                          value={selectedLayer.style.border ?? ''}
                          placeholder="1px solid #263E74"
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              style: { ...l.style, border: e.target.value || undefined },
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>

                  {/* Content & Bilingual Text */}
                  <div className="spro-section" style={{ borderBottom: 'none' }}>
                    <div className="spro-section-hd">
                      <span>内容 Content</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">中</span>
                        <input
                          className="spro-prop-input"
                          value={selectedLayer.content?.zh ?? ''}
                          placeholder="中文文案"
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              content: { ...(l.content ?? {}), zh: e.target.value },
                            }))
                          }
                        />
                      </label>
                      <label className="spro-prop-pill">
                        <span className="spro-prop-label">EN</span>
                        <input
                          className="spro-prop-input"
                          value={selectedLayer.content?.en ?? ''}
                          placeholder="English label"
                          onChange={(e) =>
                            updateSelected((l) => ({
                              ...l,
                              content: { ...(l.content ?? {}), en: e.target.value },
                            }))
                          }
                        />
                      </label>
                      {selectedLayer.kind === 'image' && (
                        <label className="spro-prop-pill">
                          <span className="spro-prop-label">图</span>
                          <input
                            className="spro-prop-input"
                            value={selectedLayer.content?.src ?? ''}
                            placeholder="https://... 或 assets/..."
                            onChange={(e) =>
                              updateSelected((l) => ({
                                ...l,
                                content: { ...(l.content ?? {}), src: e.target.value },
                              }))
                            }
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="spro-empty-inspector">
                  <strong>直接点击画布中任意元素开始设计</strong>
                  画布呈现与前台 1:1 实时同步，包括顶部「谱例分析 / 音乐历史PPT」在内的所有元素均可直接拖拽、8 点缩放与样式精调。
                  <div style={{ marginTop: 14 }}>
                    <div className="spro-kbd-row">
                      <span>1px / 8px 方向微调</span>
                      <span className="spro-kbd">↑↓←→ / Shift</span>
                    </div>
                    <div className="spro-kbd-row">
                      <span>撤销 / 重做</span>
                      <span className="spro-kbd">Ctrl+Z / Shift+Z</span>
                    </div>
                    <div className="spro-kbd-row">
                      <span>保存并生效</span>
                      <span className="spro-kbd">Ctrl+S</span>
                    </div>
                    <div className="spro-kbd-row">
                      <span>画布缩放</span>
                      <span className="spro-kbd">Ctrl + 滚轮</span>
                    </div>
                    <div className="spro-kbd-row" style={{ borderBottom: 'none' }}>
                      <span>取消选中</span>
                      <span className="spro-kbd">Esc</span>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <div className="spro-section" style={{ borderBottom: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="spro-section-hd">
                  <span>全站设计色板 Design Tokens</span>
                </div>
                {(Object.keys(tokens.colors) as Array<keyof typeof tokens.colors>).map((key) => (
                  <div key={key} className="spro-color-row">
                    <input
                      type="color"
                      className="spro-color-swatch"
                      value={toHexSafe(tokens.colors[key], '#263E74')}
                      onChange={(e) =>
                        updateTokens({ ...tokens, colors: { ...tokens.colors, [key]: e.target.value } }, false)
                      }
                    />
                    <div className="spro-prop-pill" style={{ flex: 1 }}>
                      <span className="spro-prop-label" style={{ minWidth: 66, fontSize: 10 }}>
                        {key}
                      </span>
                      <input
                        className="spro-prop-input"
                        value={tokens.colors[key]}
                        onChange={(e) =>
                          updateTokens({ ...tokens, colors: { ...tokens.colors, [key]: e.target.value } }, false)
                        }
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="spro-btn-primary"
                  style={{ marginTop: 8, justifyContent: 'center' }}
                  onClick={async () => {
                    const res = await updateTokens(tokens, true);
                    setStatusMsg(res.message);
                  }}
                >
                  保存全站色板 Token
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Floating Bottom Status Toast */}
      {statusMsg && (
        <div className="spro-toast" role="status">
          <span>{statusMsg}</span>
          <button type="button" className="spro-toast-close" onClick={() => setStatusMsg(null)}>
            ✕
          </button>
        </div>
      )}

      {/* JSON Source Modal */}
      {jsonModalOpen && (
        <div className="sloth-modal-backdrop" onClick={() => setJsonModalOpen(false)}>
          <div className="spro-modal-card" style={{ width: 'min(760px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
            <h3>{pageId}.layout.json（支持 Codex / Claude Code / Antigravity 直接粘贴导入）</h3>
            <textarea
              rows={18}
              className="spro-modal-textarea"
              value={jsonEditText}
              onChange={(e) => setJsonEditText(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
              <button type="button" className="spro-btn-secondary" onClick={() => setJsonModalOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="spro-btn-primary"
                onClick={() => {
                  try {
                    const parsed = JSON.parse(jsonEditText) as PageLayoutDocument;
                    applyDocChange(pageId, parsed);
                    setJsonModalOpen(false);
                    setStatusMsg('已应用 JSON 源码（经契约校验），请点击「保存」固化生效。');
                  } catch {
                    setStatusMsg('⚠ JSON 语法有误，请检查括号与引号。');
                  }
                }}
              >
                应用 JSON 源码
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GitHub Direct Publish Modal */}
      {githubModalOpen && (
        <div className="sloth-modal-backdrop" onClick={() => setGithubModalOpen(false)}>
          <div className="spro-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>直推布局至 GitHub 仓库（自动触发 Pages 部署）</h3>
            <p style={{ fontSize: 12, color: '#A3A3A3', margin: '0 0 12px' }}>
              Token 仅保存在当前浏览器 localStorage，不会上传至任何第三方服务器。
            </p>
            <div style={{ display: 'grid', gap: 8 }}>
              <label className="spro-prop-pill">
                <span className="spro-prop-label" style={{ width: 52 }}>Owner</span>
                <input
                  className="spro-prop-input"
                  value={githubConfig.owner}
                  onChange={(e) => setGitHubConfig({ ...githubConfig, owner: e.target.value })}
                />
              </label>
              <label className="spro-prop-pill">
                <span className="spro-prop-label" style={{ width: 52 }}>Repo</span>
                <input
                  className="spro-prop-input"
                  value={githubConfig.repo}
                  onChange={(e) => setGitHubConfig({ ...githubConfig, repo: e.target.value })}
                />
              </label>
              <label className="spro-prop-pill">
                <span className="spro-prop-label" style={{ width: 52 }}>Branch</span>
                <input
                  className="spro-prop-input"
                  value={githubConfig.branch}
                  onChange={(e) => setGitHubConfig({ ...githubConfig, branch: e.target.value })}
                />
              </label>
              <label className="spro-prop-pill">
                <span className="spro-prop-label" style={{ width: 52 }}>Token</span>
                <input
                  type="password"
                  className="spro-prop-input"
                  placeholder="Fine-Grained PAT (Contents: Read & Write)"
                  value={githubConfig.token}
                  onChange={(e) => setGitHubConfig({ ...githubConfig, token: e.target.value })}
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <button type="button" className="spro-btn-secondary" onClick={() => setGithubModalOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="spro-btn-primary"
                disabled={pushing}
                onClick={async () => {
                  setPushing(true);
                  const targets: PageLayoutId[] =
                    pageId !== 'chrome-header' && (dirtyHeader || hasLocalDraft['chrome-header'])
                      ? [pageId, 'chrome-header']
                      : [pageId];
                  const res = await publishToGitHub(targets);
                  setPushing(false);
                  setStatusMsg(res.message);
                  if (res.ok) setGithubModalOpen(false);
                }}
              >
                {pushing ? '提交中…' : `推送 ${pageId}.layout.json`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
