import React, { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../assets/assetUrl';
import { useMotion } from './MotionContext';
import { BookPaperWebGLRenderer, computeWeChatBookLeftRevealPct } from './bookPaperWebGL';
import { computeWeChatFoldUniforms, evalWeChatFlight } from './wechatCurlMath';

interface BookOpenPaperCanvasProps {
  /** Live Page 2 container synced frame-for-frame behind the turning curved WeGL WeChat Read cover */
  livePageRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * 100% GPU WebGL WeChat Read (微信读书仿真翻页) Book-Open Transition:
 * - Single-draw-call 72x96 cylindrical corner-peel mesh ported from BesTLP/sloth-music-library (<0.22ms/frame).
 * - Smooth bottom-right corner peel sweeping diagonally across the spine with Spine-Taut Relaxation.
 * - Front face: crisp real composer antique cover with studio sunlight & satin sheen.
 * - Back face: velvety archival cotton-rag paper dissolving cleanly into live Page 2.
 */
export const BookOpenPaperCanvas: React.FC<BookOpenPaperCanvasProps> = ({ livePageRef }) => {
  const { bookTransition } = useMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rimRef = useRef<HTMLDivElement | null>(null);
  const [fallbackCss, setFallbackCss] = useState(false);

  useEffect(() => {
    if (!bookTransition.active || bookTransition.phase !== 'running') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = BookPaperWebGLRenderer.create(canvas);
    if (!renderer) {
      setFallbackCss(true);
      return;
    }
    setFallbackCss(false);

    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 812;
    // Isotropic world half-height matching right half width = 1.0 (full width = 2.0)
    const halfH = Math.max(0.35, Math.min(1.1, vh / Math.max(320, vw)));
    const bleedScale = 1.24;
    const targetCssW = vw * bleedScale;
    const targetCssH = vh * bleedScale;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const scaleCap = Math.min(1, 1600 / Math.max(1, targetCssW * dpr));
    const bufW = Math.max(320, Math.round(targetCssW * dpr * scaleCap));
    const bufH = Math.max(200, Math.round(targetCssH * dpr * scaleCap));
    canvas.width = bufW;
    canvas.height = bufH;

    const isFullBookImg = Boolean(bookTransition.fullBookImgUrl);
    const coverImgUrl =
      bookTransition.fullBookImgUrl || bookTransition.coverImgUrl || assetUrl('assets/design/book-bach-full.png');

    renderer.uploadCoverSyncOrAsync({
      cacheKey: `${bookTransition.composerId}:${coverImgUrl}:${bookTransition.surname}`,
      coverImgUrl,
      coverColor: bookTransition.coverColor,
      isFullBookImg,
      givenNames: bookTransition.givenNames,
      surname: bookTransition.surname,
      hideOverlayText: Boolean(bookTransition.hideOverlayText),
    });

    const totalMs = Math.max(240, bookTransition.durationMs);
    const startTs = performance.now();
    const cornerY = -halfH;
    const arcY = halfH * 0.24;
    let rafId = 0;
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;
      const p = Math.min(1, (now - startTs) / totalMs);

      // 0..3% brief calm start, 3..82% silky WeChat Read diagonal corner-peel flight, 82..100% soft dissolve into Page 2
      const flightU = p <= 0.03 ? 0 : p >= 0.82 ? 1 : (p - 0.03) / 0.79;
      const pt = evalWeChatFlight(0.995, cornerY, -1.0, cornerY, 1, cornerY, arcY, flightU, halfH);
      const fold = computeWeChatFoldUniforms(1, cornerY, pt.x, pt.y, halfH);
      const foldActive = fold.travel > 1e-4;

      // Back cotton paper stays 100% opaque while sweeping over left half; dissolves cleanly once settled flat
      const backAlpha = p < 0.78 ? 1 : Math.max(0, 1 - (p - 0.78) / 0.22);

      // Sync live Page 2 left-half clip-path strictly behind the 100%-opaque sweeping WeChat Read back-face
      const leftRevealPct = p >= 0.82 ? 0 : computeWeChatBookLeftRevealPct(fold, halfH);
      const liveEl = livePageRef?.current;
      if (liveEl) {
        liveEl.style.clipPath = leftRevealPct <= 0.05 ? 'inset(0 0 0 0%)' : `inset(0 0 0 ${leftRevealPct.toFixed(2)}%)`;
      }

      const rimEl = rimRef.current;
      if (rimEl) {
        const rimLeft = leftRevealPct <= 0.05 ? '-54px' : `${leftRevealPct.toFixed(2)}%`;
        rimEl.style.clipPath = `inset(-54px -54px -54px ${rimLeft})`;
        rimEl.style.opacity = String(p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28));
      }

      renderer.render(bufW, bufH, halfH, fold, foldActive, backAlpha);

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tick(startTs);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (livePageRef?.current) {
        livePageRef.current.style.clipPath = '';
      }
      renderer.dispose();
    };
  }, [
    bookTransition.active,
    bookTransition.phase,
    bookTransition.composerId,
    bookTransition.coverColor,
    bookTransition.coverImgUrl,
    bookTransition.durationMs,
    bookTransition.fullBookImgUrl,
    bookTransition.givenNames,
    bookTransition.hideOverlayText,
    bookTransition.surname,
    livePageRef,
  ]);

  if (!bookTransition.active || bookTransition.phase !== 'running') return null;

  const isFullBookImg = Boolean(bookTransition.fullBookImgUrl);
  const coverImgUrl =
    bookTransition.fullBookImgUrl || bookTransition.coverImgUrl || assetUrl('assets/design/book-bach-full.png');

  return (
    <div
      aria-hidden="true"
      className="sloth-paper-book-canvas sloth-gpu-paper-stage"
      style={{ '--open-dur': `${bookTransition.durationMs}ms` } as React.CSSProperties}
    >
      <div ref={rimRef} className="sloth-gpu-book-rim" />

      {!fallbackCss ? (
        <canvas ref={canvasRef} className="sloth-webgl-paper-canvas" />
      ) : (
        <div className="sloth-fallback-single-leaf">
          <div
            className="sloth-gpu-slice-front"
            style={{
              backgroundColor: bookTransition.coverColor,
              backgroundImage: coverImgUrl ? `url("${coverImgUrl}")` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {!isFullBookImg && !bookTransition.hideOverlayText && (
              <div className="sloth-gpu-slice-title-wrap">
                {bookTransition.givenNames && <div className="sloth-gpu-cover-given">{bookTransition.givenNames}</div>}
                <div className="sloth-gpu-cover-surname">{bookTransition.surname}</div>
              </div>
            )}
          </div>
          <div className="sloth-gpu-slice-back" />
        </div>
      )}
    </div>
  );
};
