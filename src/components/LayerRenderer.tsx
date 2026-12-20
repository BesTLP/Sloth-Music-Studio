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
    // Uncapped responsive fit across 1080p / 2K / 4K monitors while keeping the full 812px vertical composition above the fold
    const scaleH = windowHeight / 812;
    return Math.min(2.5, Math.max(0.45, Math.min(scaleW, scaleH)));
  }, [containerWidth, windowHeight, doc.canvas.width, interactiveMode, isMobileFlow, isInStudioCanvas]);

  const sortedLayers = useMemo(() => {
    const visibleLayers = doc.layers.filter((l) => l.visible);
    if (isMobileFlow) {
      return visibleLayers
        .filter((l) => !l.frame.mobileHidden)
        .sort((a, b) => (a.frame.mobileOrder ?? 99) - (b.frame.mobileOrder ?? 99));
    }
    return [...visibleLayers].sort((a, b) => a.frame.zIndex - b.frame.zIndex);
  }, [doc.layers, isMobileFlow]);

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
      <div
        ref={containerRef}
        className={`sloth-mobile-page ${className ?? ''}`}
        data-page-layout={pageId}
        style={{
          background: isWireframe ? '#F8FAFC' : doc.canvas.background,
          minHeight: 'calc(100vh - 68px)',
          padding: '84px 16px 40px',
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
    );
  }

  const scaledHeight = Math.round(doc.canvas.height * scale);
  const scaledWidth = Math.round(doc.canvas.width * scale);
  const centerOffset = isInStudioCanvas ? 0 : Math.max(0, Math.floor((containerWidth - scaledWidth) / 2));

  // On wide/ultrawide screens (centerOffset > 0), seamlessly extend outer wings matching each page's left/right edge tone
  const outerBackground = useMemo(() => {
    if (isWireframe) return '#F1F5F9';
    if (pageId === 'chrome-header') return doc.canvas.background;
    if (pageId === 'work-article' || pageId === 'about') {
      return 'linear-gradient(90deg, #FBF2EE 0%, #FBF2EE 50%, #EBE4E0 50%, #EBE4E0 100%)';
    }
    if (pageId === 'ppt' || pageId === 'terms' || pageId === 'stories' || pageId === 'purchases') {
      return 'linear-gradient(90deg, #EBE4E0 0%, #EBE4E0 50%, #FBF2EE 50%, #FBF2EE 100%)';
    }
    return doc.canvas.background;
  }, [doc.canvas.background, isWireframe, pageId]);

  return (
    <div
      ref={containerRef}
      className={`sloth-stage-outer ${className ?? ''}`}
      data-page-layout={pageId}
      style={{
        width: '100%',
        height: pageId === 'chrome-header' || pageId === 'shelf' ? `${scaledHeight}px` : 'auto',
        minHeight: `${scaledHeight}px`,
        flex: pageId === 'chrome-header' || pageId === 'shelf' ? undefined : '1 0 auto',
        position: 'relative',
        overflow: pageId === 'chrome-header' ? 'visible' : 'hidden',
        background: outerBackground,
      }}
    >
      <div
        className="sloth-stage-canvas"
        style={{
          width: `${doc.canvas.width}px`,
          height: `${doc.canvas.height}px`,
          position: 'absolute',
          left: `${centerOffset}px`,
          top: 0,
          background: isWireframe ? undefined : pageId === 'chrome-header' ? undefined : doc.canvas.background,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {sortedLayers.map((layer) => {
          const chaos = !isInStudioCanvas && interactiveMode === 'runtime' ? chaosMap[layer.id] : undefined;
          const isFullBleedShelfLayer =
            interactiveMode === 'runtime' &&
            !isWireframe &&
            !chaos &&
            pageId === 'shelf' &&
            centerOffset > 0 &&
            (layer.slot === 'shelf.treeShadow' || layer.slot === 'shelf.woodenShelf') &&
            layer.frame.x === 0 &&
            layer.frame.w >= doc.canvas.width;

          const x = isFullBleedShelfLayer ? -(centerOffset / scale) : layer.frame.x + (chaos?.dx ?? 0);
          const y = layer.frame.y + (chaos?.dy ?? 0);
          const w = isFullBleedShelfLayer
            ? Math.ceil(containerWidth / scale) + 2
            : Math.max(24, layer.frame.w + (chaos?.dw ?? 0));
          const h = Math.max(20, layer.frame.h + (chaos?.dh ?? 0));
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
  );
};
