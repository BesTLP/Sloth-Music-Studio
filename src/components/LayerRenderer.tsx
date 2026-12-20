import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { LayerStyle, PageLayer, PageLayoutDocument, PageLayoutId, SlotId } from '../contracts/layout.types';
import { getSlotSpec } from '../contracts/slots';
import { useLayouts } from '../contracts/layoutStore';
import { useI18n } from '../i18n/i18n';
import { useMotion } from '../motion/MotionContext';

/**
 * When true, LayerRenderer renders at exact 1:1 logical 1440px coordinates with zero viewport
 * rescaling, zero wireframe override, and zero chaos perturbation — enabling true WYSIWYG
 * live-frontend editing inside Dev 1's StudioPage.
 */
export const StudioCanvasContext = createContext<boolean>(false);
export function useStudioCanvasMode(): boolean {
  return useContext(StudioCanvasContext);
}

export interface ViewportFillMetrics {
  /** Extra logical height below 812px on tall shelf screens (0 on 16:9 / wide / Studio) */
  shelfExtraH: number;
  /** Logical Y of the wooden shelf top edge (664 on 16:9, shifted down on tall screens) */
  shelfPlankTopY: number;
  /** Logical Y of the wooden shelf bottom edge (730 on 16:9, shifted down on tall screens) */
  shelfPlankBottomY: number;
  /** Horizontal outer wing width in logical px on wide/ultrawide screens (0 on 16:9 / tall / Studio) */
  shelfCenterOffsetLogical: number;
}

const DEFAULT_VIEWPORT_FILL_METRICS: ViewportFillMetrics = {
  shelfExtraH: 0,
  shelfPlankTopY: 664,
  shelfPlankBottomY: 730,
  shelfCenterOffsetLogical: 0,
};

export const ViewportFillContext = createContext<ViewportFillMetrics>(DEFAULT_VIEWPORT_FILL_METRICS);
export function useViewportFillMetrics(): ViewportFillMetrics {
  return useContext(ViewportFillContext);
}

const SUBPAGE_SPLIT_SPEC: Partial<Record<PageLayoutId, { splitX: number; leftBg: string; rightBg: string }>> = {
  'reader-catalog': { splitX: 720, leftBg: '#EBE4E0', rightBg: '#FBF2EE' },
  'reader-analysis': { splitX: 720, leftBg: '#EBE4E0', rightBg: '#FBF2EE' },
  ppt: { splitX: 576, leftBg: '#FBF2EE', rightBg: '#EBE4E0' },
  terms: { splitX: 490, leftBg: '#EBE4E0', rightBg: '#FBF2EE' },
  stories: { splitX: 461, leftBg: '#EBE4E0', rightBg: '#FBF2EE' },
  'work-article': { splitX: 950, leftBg: '#FBF2EE', rightBg: '#EBE4E0' },
  about: { splitX: 806, leftBg: '#FBF2EE', rightBg: '#EBE4E0' },
  purchases: { splitX: 518, leftBg: '#EBE4E0', rightBg: '#FBF2EE' },
};

const SUBPAGE_STRETCH_HEIGHT_SLOTS = new Set<SlotId>([
  'reader.genreCatalog',
  'reader.analysisScroll',
  'article.contentBody',
  'article.purchaseSidebar',
  'ppt.indexList',
  'terms.categoryNav',
  'terms.termDetail',
  'stories.listSidebar',
  'stories.readerColumn',
  'about.bioColumn',
  'about.consultCard',
  'purchases.lookupBox',
  'purchases.ordersList',
]);

const READER_SCORE_GROUP_SLOTS = new Set<SlotId>([
  'reader.scoreStage',
  'reader.zoomControls',
  'reader.pageControls',
]);

const READER_BOTTOM_ACTION_SLOTS = new Set<SlotId>([
  'reader.fullArticleBtn',
  'reader.downloadScoreBtn',
]);

const SHELF_TOP_PINNED_SLOTS = new Set<SlotId>([
  'shelf.subBrand',
  'shelf.composerDropdown',
  'shelf.periodDropdown',
]);

const SHELF_BOTTOM_APRON_SLOTS = new Set<SlotId>(['shelf.periodLabel', 'shelf.timeline']);

export interface SlotRenderContext {
  layer: PageLayer;
  label: string;
  inlineStyle: React.CSSProperties;
  isWireframe: boolean;
}

export type SlotRenderMap = Partial<Record<SlotId, (ctx: SlotRenderContext) => React.ReactNode>>;

interface LayerRendererProps {
  pageId: PageLayoutId;
  slots: SlotRenderMap;
  overrideDoc?: PageLayoutDocument;
  interactiveMode?: 'runtime' | 'studio-preview';
  selectedLayerId?: string | null;
  onSelectLayer?: (layerId: string) => void;
  className?: string;
}

export function buildLayerVisualStyle(style: LayerStyle, isWireframe: boolean): React.CSSProperties {
  if (isWireframe) {
    return {
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: Math.min(style.fontSize ?? 14, 16),
      color: '#1E293B',
      backgroundColor: 'rgba(241, 245, 249, 0.92)',
      border: '1.5px dashed #475569',
      borderRadius: 6,
      padding: style.padding ?? '4px 8px',
      opacity: 1,
      boxShadow: 'none',
    };
  }

  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize ? `${style.fontSize}px` : undefined,
    fontWeight: style.fontWeight,
    fontStyle: style.fontStyle,
    letterSpacing: style.letterSpacing,
    lineHeight: style.lineHeight,
    textAlign: style.textAlign,
    color: style.color,
    backgroundColor: style.backgroundColor,
    border: style.border,
    borderRadius: style.borderRadius !== undefined ? `${style.borderRadius}px` : undefined,
    boxShadow: style.boxShadow,
    padding: style.padding,
    opacity: style.opacity,
  };
}

/**
 * Dual-Wrapper Transform-Isolated Renderer:
 * - Outer wrapper `[data-layer-frame]` is owned 100% by Dev 1's layout coordinates/size/z-index.
 * - Inner wrapper `[data-motion-target]` is owned 100% by Dev 2's animations & interactions.
 * - Scales cleanly for desktop viewports (1440 logical canvas) and adapts to mobile flow below 1024px.
 */
export const LayerRenderer: React.FC<LayerRendererProps> = ({
  pageId,
  slots,
  overrideDoc,
  interactiveMode = 'runtime',
  selectedLayerId,
  onSelectLayer,
  className,
}) => {
  const { layouts } = useLayouts();
  const { lang } = useI18n();
  const { skinMode, chaosMap } = useMotion();
  const isInStudioCanvas = useStudioCanvasMode();
  const doc = overrideDoc ?? layouts[pageId];
  const isWireframe = !isInStudioCanvas && skinMode === 'wireframe' && interactiveMode === 'runtime';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [windowWidth, setWindowWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [windowHeight, setWindowHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 812,
  );

  useEffect(() => {
    const update = () => {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
      if (containerRef.current && containerRef.current.clientWidth > 0) {
        setContainerWidth(containerRef.current.clientWidth);
      } else {
        setContainerWidth(window.innerWidth);
      }
    };
    update();
    window.addEventListener('resize', update);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(update);
      ro.observe(containerRef.current);
    }
    return () => {
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, []);

  const isMobileFlow = !isInStudioCanvas && interactiveMode === 'runtime' && pageId !== 'chrome-header' && windowWidth < 960;
  const scale = useMemo(() => {
    if (isInStudioCanvas || interactiveMode === 'studio-preview') return 1;
    if (isMobileFlow) return 1;
    const scaleW = containerWidth / doc.canvas.width;
    // Full responsive fit from small laptops up to 4K/5K monitors while keeping the full 812px vertical design inside the viewport
    const scaleH = windowHeight / 812;
    const minScale = pageId === 'chrome-header' ? 0.25 : 0.45;
    return Math.min(4.0, Math.max(minScale, Math.min(scaleW, scaleH)));
  }, [containerWidth, windowHeight, doc.canvas.width, interactiveMode, isMobileFlow, isInStudioCanvas, pageId]);

  const sortedLayers = useMemo(() => {
    const visibleLayers = doc.layers.filter((l) => l.visible);
    if (isMobileFlow) {
      return visibleLayers
        .filter((l) => !l.frame.mobileHidden)
        .sort((a, b) => (a.frame.mobileOrder ?? 99) - (b.frame.mobileOrder ?? 99));
    }
    return [...visibleLayers].sort((a, b) => a.frame.zIndex - b.frame.zIndex);
  }, [doc.layers, isMobileFlow]);

  // Full-viewport runtime geometry (enabled on live pages across 4:3, 3:2, 16:10, 16:9, 21:9, 4K; disabled in Studio & MotionLab panes)
  const isFullViewportRuntime =
    !isInStudioCanvas &&
    interactiveMode === 'runtime' &&
    !isMobileFlow &&
    Math.abs(containerWidth - windowWidth) <= 24;

  const scaledHeight = Math.round(doc.canvas.height * scale);
  const scaledWidth = Math.round(doc.canvas.width * scale);
  const centerOffset = isInStudioCanvas ? 0 : Math.max(0, Math.floor((containerWidth - scaledWidth) / 2));

  // Shelf full-viewport vertical fill on taller screens (16:10, 3:2, 4:3, etc.)
  const shelfOuterHeight =
    isFullViewportRuntime && pageId === 'shelf' ? Math.max(scaledHeight, windowHeight) : scaledHeight;
  const shelfExtraLogicalH =
    isFullViewportRuntime && pageId === 'shelf'
      ? Math.max(0, shelfOuterHeight / scale - doc.canvas.height)
      : 0;
  const shelfUpperExtra = Math.round(shelfExtraLogicalH * 0.58);
  const shelfLowerExtra = Math.max(0, shelfExtraLogicalH - shelfUpperExtra);
  const shelfBottomShift = shelfUpperExtra + Math.round(shelfLowerExtra * 0.38);

  // Subpage full-viewport vertical fill below GlobalHeader (68px logical height)
  const headerScaledHeight = Math.round(68 * scale);
  const subpageOuterMinHeight =
    isFullViewportRuntime && pageId !== 'chrome-header' && pageId !== 'shelf'
      ? Math.max(scaledHeight, windowHeight - headerScaledHeight)
      : scaledHeight;
  const subpageExtraLogicalH =
    isFullViewportRuntime && pageId !== 'chrome-header' && pageId !== 'shelf'
      ? Math.max(0, Math.floor((subpageOuterMinHeight - scaledHeight) / scale))
      : 0;

  const splitSpec = SUBPAGE_SPLIT_SPEC[pageId];
  const isRuntimeSplit = !isInStudioCanvas && interactiveMode === 'runtime' && !isWireframe && Boolean(splitSpec);
  const splitScreenPx = splitSpec ? Math.round(centerOffset + splitSpec.splitX * scale) : 0;

  const viewportFillMetrics = useMemo<ViewportFillMetrics>(
    () => ({
      shelfExtraH: shelfExtraLogicalH,
      shelfPlankTopY: 664 + shelfUpperExtra,
      shelfPlankBottomY: 730 + shelfUpperExtra,
      shelfCenterOffsetLogical: pageId === 'shelf' && centerOffset > 0 ? centerOffset / scale : 0,
    }),
    [centerOffset, pageId, scale, shelfExtraLogicalH, shelfUpperExtra],
  );

  // Seamless edge-to-edge outer background matching each page's exact split ratio & paper tone across every monitor aspect ratio
  const outerBackground = useMemo(() => {
    if (isWireframe) return '#F1F5F9';
    if (pageId === 'chrome-header') return doc.canvas.background;
    if (isRuntimeSplit && splitSpec) {
      return `linear-gradient(90deg, ${splitSpec.leftBg} 0px, ${splitSpec.leftBg} ${splitScreenPx}px, ${splitSpec.rightBg} ${splitScreenPx}px, ${splitSpec.rightBg} 100%)`;
    }
    return doc.canvas.background;
  }, [doc.canvas.background, isRuntimeSplit, isWireframe, pageId, splitScreenPx, splitSpec]);

  const renderLayerContent = (layer: PageLayer) => {
    const label = (lang === 'zh' ? layer.content?.zh : layer.content?.en) || layer.content?.zh || layer.content?.en || '';
    const inlineStyle = buildLayerVisualStyle(layer.style, isWireframe);

    if (layer.slot && slots[layer.slot]) {
      const slotSpec = getSlotSpec(pageId, layer.slot);
      return (
        <div
          className="sloth-motion-target"
          data-motion-target={layer.slot}
          style={{ width: '100%', height: '100%', position: 'relative' }}
        >
          {isWireframe && (
            <div className="sloth-wireframe-badge" title={slotSpec?.description}>
              <span>{layer.slot}</span>
              {slotSpec && slotSpec.motionIds.length > 0 && (
                <span className="sloth-wireframe-motion">{slotSpec.motionIds.join('·')}</span>
              )}
            </div>
          )}
          {slots[layer.slot]!({ layer, label, inlineStyle, isWireframe })}
        </div>
      );
    }

    // Pure Dev 1 decorative / static layers (text, button, image, shape) — zero Dev 2 code required!
    if (layer.kind === 'image') {
      return (
        <div className="sloth-motion-target" style={{ width: '100%', height: '100%', ...inlineStyle }}>
          {layer.content?.src ? (
            <img
              src={layer.content.src}
              alt={layer.content.alt || layer.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: inlineStyle.borderRadius }}
            />
          ) : (
            <div className="sloth-decorative-placeholder">{layer.name}</div>
          )}
        </div>
      );
    }

    if (layer.kind === 'shape') {
      return <div className="sloth-motion-target" style={{ width: '100%', height: '100%', ...inlineStyle }} />;
    }

    if (layer.kind === 'button') {
      return (
        <button
          type="button"
          className="sloth-motion-target sloth-custom-layer-btn"
          style={{ width: '100%', height: '100%', ...inlineStyle }}
        >
          {label || layer.name}
        </button>
      );
    }

    return (
      <div className="sloth-motion-target" style={{ width: '100%', height: '100%', ...inlineStyle }}>
        {label || layer.name}
      </div>
    );
  };

  if (isMobileFlow) {
    return (
      <ViewportFillContext.Provider value={DEFAULT_VIEWPORT_FILL_METRICS}>
        <div
          ref={containerRef}
          className={`sloth-mobile-page ${className ?? ''}`}
          data-page-layout={pageId}
          style={{
            background: isWireframe ? '#F8FAFC' : doc.canvas.background,
            minHeight: pageId === 'shelf' ? '100vh' : `calc(100vh - ${headerScaledHeight}px)`,
            padding: `${pageId === 'shelf' ? headerScaledHeight + 18 : 20}px 16px 40px`,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {sortedLayers.map((layer) => (
            <div
              key={layer.id}
              data-layer-frame={layer.id}
              data-slot={layer.slot}
              style={{ width: '100%', position: 'relative' }}
            >
              {renderLayerContent(layer)}
            </div>
          ))}
        </div>
      </ViewportFillContext.Provider>
    );
  }

  const canvasLogicalHeight =
    pageId === 'shelf' && shelfExtraLogicalH > 0
      ? Math.ceil(shelfOuterHeight / scale)
      : subpageExtraLogicalH > 0
        ? doc.canvas.height + subpageExtraLogicalH
        : doc.canvas.height;

  const isShelfRuntimeFill =
    interactiveMode === 'runtime' && !isWireframe && !isInStudioCanvas && pageId === 'shelf';

  return (
    <ViewportFillContext.Provider value={viewportFillMetrics}>
      <div
        ref={containerRef}
        className={`sloth-stage-outer ${isRuntimeSplit ? 'is-runtime-split' : ''} ${className ?? ''}`}
        data-page-layout={pageId}
        style={{
          width: '100%',
          height:
            pageId === 'chrome-header'
              ? `${scaledHeight}px`
              : pageId === 'shelf'
                ? `${shelfOuterHeight}px`
                : 'auto',
          minHeight:
            pageId === 'chrome-header'
              ? `${scaledHeight}px`
              : pageId === 'shelf'
                ? `${shelfOuterHeight}px`
                : `${subpageOuterMinHeight}px`,
          flex: pageId === 'chrome-header' || pageId === 'shelf' ? undefined : '1 0 auto',
          position: 'relative',
          overflow: pageId === 'chrome-header' ? 'visible' : 'hidden',
          background: outerBackground,
        }}
      >
        {/* Full-height 1px editorial column divider extending seamlessly to 100vh on every screen ratio */}
        {isRuntimeSplit && splitSpec && (
          <div
            aria-hidden="true"
            className="sloth-stage-split-divider"
            style={{
              position: 'absolute',
              left: `${splitScreenPx}px`,
              top: 0,
              bottom: 0,
              width: '1px',
              background: '#DDD3CC',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          />
        )}

        <div
          className="sloth-stage-canvas"
          style={{
            width: `${doc.canvas.width}px`,
            height: `${canvasLogicalHeight}px`,
            position: 'absolute',
            left: `${centerOffset}px`,
            top: 0,
            background:
              isWireframe || pageId === 'chrome-header' || isRuntimeSplit || isShelfRuntimeFill
                ? undefined
                : doc.canvas.background,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {sortedLayers.map((layer) => {
            const chaos = !isInStudioCanvas && interactiveMode === 'runtime' ? chaosMap[layer.id] : undefined;
            const isFullBleedShelfWall =
              isShelfRuntimeFill &&
              !chaos &&
              layer.slot === 'shelf.treeShadow' &&
              layer.frame.x === 0 &&
              layer.frame.w >= doc.canvas.width;
            const isFullBleedWoodPlank =
              isShelfRuntimeFill &&
              !chaos &&
              layer.slot === 'shelf.woodenShelf' &&
              layer.frame.x === 0 &&
              layer.frame.w >= doc.canvas.width;

            let adaptiveDy = 0;
            let adaptiveDh = 0;

            if (!chaos && isFullViewportRuntime && pageId === 'shelf' && shelfExtraLogicalH > 0) {
              if (layer.slot === 'shelf.treeShadow') {
                adaptiveDy = 0;
              } else if (
                (layer.slot && SHELF_TOP_PINNED_SLOTS.has(layer.slot)) ||
                (!layer.slot && layer.frame.y < 110)
              ) {
                adaptiveDy = 0;
              } else if (
                (layer.slot && SHELF_BOTTOM_APRON_SLOTS.has(layer.slot)) ||
                (!layer.slot && layer.frame.y >= 730)
              ) {
                adaptiveDy = shelfBottomShift;
              } else {
                adaptiveDy = shelfUpperExtra;
              }
            } else if (!chaos && isFullViewportRuntime && subpageExtraLogicalH > 0 && layer.slot) {
              if (SUBPAGE_STRETCH_HEIGHT_SLOTS.has(layer.slot)) {
                adaptiveDh = subpageExtraLogicalH;
              } else if (READER_SCORE_GROUP_SLOTS.has(layer.slot)) {
                adaptiveDy = Math.round(subpageExtraLogicalH * 0.42);
              } else if (READER_BOTTOM_ACTION_SLOTS.has(layer.slot)) {
                adaptiveDy = subpageExtraLogicalH;
              } else if (layer.slot === 'ppt.slideStack') {
                adaptiveDy = Math.round(subpageExtraLogicalH * 0.35);
              } else if (layer.slot === 'ppt.metaPurchase') {
                adaptiveDy = Math.round(subpageExtraLogicalH * 0.65);
              }
            }

            const x =
              (isFullBleedShelfWall || isFullBleedWoodPlank) && centerOffset > 0
                ? -(centerOffset / scale)
                : layer.frame.x + (chaos?.dx ?? 0);
            const y = isFullBleedShelfWall ? 0 : layer.frame.y + adaptiveDy + (chaos?.dy ?? 0);
            const w =
              (isFullBleedShelfWall || isFullBleedWoodPlank) && centerOffset > 0
                ? Math.ceil(containerWidth / scale) + 2
                : Math.max(24, layer.frame.w + (chaos?.dw ?? 0));
            const h = isFullBleedShelfWall
              ? Math.ceil(shelfOuterHeight / scale) + 2
              : Math.max(20, layer.frame.h + adaptiveDh + (chaos?.dh ?? 0));
            const isSelected = selectedLayerId === layer.id;

            return (
              <div
                key={layer.id}
                className={`sloth-layer-frame ${isSelected ? 'is-studio-selected' : ''}`}
                data-layer-frame={layer.id}
                data-layer-kind={layer.kind}
                data-slot={layer.slot}
                onClick={
                  interactiveMode === 'studio-preview' && onSelectLayer
                    ? (e) => {
                        e.stopPropagation();
                        onSelectLayer(layer.id);
                      }
                    : undefined
                }
                style={{
                  position: 'absolute',
                  left: `${x}px`,
                  top: `${y}px`,
                  width: `${w}px`,
                  height: `${h}px`,
                  zIndex: layer.frame.zIndex,
                  backgroundColor: chaos?.bgTint,
                  pointerEvents: layer.slot === 'shelf.treeShadow' ? 'none' : undefined,
                  transition: chaos ? 'left 260ms ease, top 260ms ease, width 260ms ease, height 260ms ease' : undefined,
                }}
              >
                {renderLayerContent(layer)}
              </div>
            );
          })}
        </div>
      </div>
    </ViewportFillContext.Provider>
  );
};
