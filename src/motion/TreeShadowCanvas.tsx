import React, { useEffect, useRef } from 'react';
import { assetUrl } from '../assets/assetUrl';
import { useStudioCanvasMode, useViewportFillMetrics } from '../components/LayerRenderer';
import { useMotion } from './MotionContext';

interface TreeShadowCanvasProps {
  active?: boolean;
  subtleHeaderMode?: boolean;
}

/**
 * Evaluates a lifelike, aperiodic afternoon window breeze in [~ -0.25 .. +1.15]:
 * - Starts with a gentle welcoming gust around t=1.5..3.5s so motion is immediately noticeable.
 * - Combines continuous slow outdoor air drift with irregular passing gusts (irrational ratios
 *   1 : 1.618 : 2.718) and gust-modulated outer-leaf flutter so it never repeats mechanically.
 */
function sampleRealisticWind(tSec: number): { mainForce: number; leafFlutter: number } {
  // Continuous gentle ambient outdoor sway (always softly alive, never dead-still)
  const ambientDrift =
    0.26 * Math.sin(tSec * 0.62 + 0.15) +
    0.16 * Math.sin(tSec * 0.383 + 1.1);

  // Aperiodic passing afternoon gusts (irrational frequency ratios -> never repeats identically!)
  // Phase-aligned so a natural soft gust rises around t=1.5..4s, relaxes ~5..8s, next stronger gust ~10..14s
  const gustWave =
    0.50 * Math.sin(tSec * 0.56 - 0.35) +
    0.32 * Math.sin(tSec * 0.906 + 0.55) +
    0.18 * Math.sin(tSec * 1.522 - 0.9);

  // Smooth positive gust envelope with gentle calm lulls between gusts
  const pos = Math.max(0, (gustWave + 0.42) / 1.42);
  const gustEnvelope = Math.pow(pos, 1.35);

  // Delicate outer-leaf micro-flutter (gentle even in ambient drift, livelier as a gust brushes by)
  const flutterAmp = 0.25 + 0.75 * gustEnvelope;
  const leafFlutter =
    flutterAmp *
    (0.55 * Math.sin(tSec * 2.15 + 0.3) +
      0.30 * Math.sin(tSec * 3.48 + 1.9) +
      0.15 * Math.sin(tSec * 5.12 + 0.7));

  return {
    mainForce: ambientDrift + gustEnvelope * 0.88,
    leafFlutter,
  };
}

/**
 * M01: Home Page Realistic Afternoon Breeze Tree Shadow (PRD Section 12):
 * - Base layer: `shelf-wall-exact.jpg` — exact sunlit apricot-gold afternoon plaster wall,
 *   soft diagonal & vertical window mullion shadows, and below-shelf apron from 01_作曲家书架.png.
 * - Multiply botanical canopy layer: `shelf-tree-shadow.png` anchored at upper-left (`0% 6%`)
 *   driven by a 2nd-order damped olive-branch spring oscillator + aperiodic wind gusts (pure GPU
 *   `transform` writes via ref, 0 React re-renders/sec; ~3–5px gentle breath -> ~10–14px soft gust).
 * - Automatically pauses during book-open transition, inside Studio canvas, when tab is hidden,
 *   or when `prefers-reduced-motion` is enabled.
 */
export const TreeShadowCanvas: React.FC<TreeShadowCanvasProps> = ({
  active = true,
  subtleHeaderMode = false,
}) => {
  const { reducedMotion, speedScale, skinMode, bookTransition, reportTreeMetrics } = useMotion();
  const isInStudioCanvas = useStudioCanvasMode();
  const { shelfExtraH, shelfPlankTopY, shelfPlankBottomY, shelfCenterOffsetLogical } = useViewportFillMetrics();
  const canopyRef = useRef<HTMLImageElement | null>(null);
  const isSwaying = active && !reducedMotion && !bookTransition.active && !isInStudioCanvas;

  useEffect(() => {
    if (subtleHeaderMode || !isSwaying) {
      if (canopyRef.current) {
        canopyRef.current.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg) skew(0deg, 0deg)';
      }
      if (!subtleHeaderMode) {
        reportTreeMetrics({ running: false, fps: 0, maxJitterMs: 0, elapsedSec: 0, branchTipPx: 0 });
      }
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    let lastTs = startTs;
    let simTime = 0;
    let frames = 0;
    let maxJitter = 0;
    let lastReportTs = startTs;

    // 2nd-order damped spring state for main branch lean & trailing flexible outer leaves
    let branchPos = 0.08;
    let branchVel = 0;
    let flexPos = 0;
    let flexVel = 0;

    // Real olive-branch spring physics: natural ~3.8s sway period + realistic damping (organic rebound, not mechanical)
    const omegaBranch = 1.65; // rad/s
    const zetaBranch = 0.38;
    const omegaFlex = 2.75; // rad/s (outer twigs/leaves flex slightly faster and lag behind main branch)
    const zetaFlex = 0.44;

    const tick = (now: number) => {
      const rawDtMs = now - lastTs;
      lastTs = now;

      if (typeof document !== 'undefined' && document.hidden) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      frames += 1;
      if (rawDtMs > 24 && rawDtMs < 200) {
        maxJitter = Math.max(maxJitter, Math.round(rawDtMs - 16.67));
      }

      const safeScale = Math.max(0.2, Math.min(4, speedScale));
      const dt = Math.min(0.04, Math.max(0.001, rawDtMs / 1000)) * safeScale;
      simTime += dt;

      const { mainForce, leafFlutter } = sampleRealisticWind(simTime);

      // Integrate main olive branch inertia
      const branchAcc =
        omegaBranch * omegaBranch * (mainForce - branchPos) - 2 * zetaBranch * omegaBranch * branchVel;
      branchVel += branchAcc * dt;
      branchPos += branchVel * dt;

      // Trailing flexible leaf-tip shear driven by branch momentum + gust-modulated leaf shimmer
      const flexTarget = branchPos * 0.52 - branchVel * 0.32 + leafFlutter * 0.34;
      const flexAcc =
        omegaFlex * omegaFlex * (flexTarget - flexPos) - 2 * zetaFlex * omegaFlex * flexVel;
      flexVel += flexAcc * dt;
      flexPos += flexVel * dt;

      // Clearly visible, graceful, lifelike afternoon sunlight projection:
      // Gentle ambient breath ~3-5px, passing soft gusts ~10-14px tip arc with subtle flexible skew
      const tx = branchPos * 4.4 + flexPos * 1.1;
      const ty = branchPos * 2.1 + flexPos * 0.55;
      const rotDeg = branchPos * 0.92 + flexPos * 0.16;
      const skewXDeg = flexPos * 0.72;
      const skewYDeg = flexPos * 0.28;

      if (canopyRef.current) {
        canopyRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rotDeg.toFixed(3)}deg) skew(${skewXDeg.toFixed(3)}deg, ${skewYDeg.toFixed(3)}deg)`;
      }

      if (now - lastReportTs >= 400) {
        const fps = Math.min(120, Math.round((frames * 1000) / Math.max(1, now - lastReportTs)));
        const tipPx = Math.abs(540 * ((rotDeg * Math.PI) / 180) + tx + skewXDeg * 2.4);
        reportTreeMetrics({
          running: true,
          fps,
          maxJitterMs: maxJitter,
          elapsedSec: Math.round((now - startTs) / 100) / 10,
          branchTipPx: Math.round(tipPx * 10) / 10,
        });
        frames = 0;
        lastReportTs = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      reportTreeMetrics({ running: false, fps: 0, maxJitterMs: 0, elapsedSec: 0, branchTipPx: 0 });
    };
  }, [isSwaying, reportTreeMetrics, speedScale, subtleHeaderMode]);

  if (skinMode === 'wireframe' && !subtleHeaderMode && !isInStudioCanvas) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#475569',
          fontSize: 13,
          pointerEvents: 'none',
        }}
      >
        [M01 Tree Shadow Canvas · {reducedMotion ? 'STATIC (reduced-motion)' : 'REALISTIC APERIODIC SPRING BREEZE'}]
      </div>
    );
  }

  if (subtleHeaderMode) {
    return (
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}
      >
        <div style={{ position: 'relative', maxWidth: 1440, height: '100%', margin: '0 auto' }}>
          <img
            src={assetUrl('assets/design/header-foliage-left.png')}
            alt=""
            style={{ position: 'absolute', left: '14.8%', top: 0, height: '100%', width: 'auto', opacity: 0.92 }}
          />
          <img
            src={assetUrl('assets/design/header-foliage-right.png')}
            alt=""
            style={{ position: 'absolute', right: '11.5%', top: 0, height: '100%', width: 'auto', opacity: 0.92 }}
          />
        </div>
      </div>
    );
  }

  const useArchitecturalSplitWall = !isInStudioCanvas && shelfExtraH > 0.5;
  const upperWallBandH = Math.round(shelfPlankTopY + 16);
  const upperWallImgH = Math.round(upperWallBandH / 0.814);
  const canopyW = Math.round(580 + Math.min(260, shelfCenterOffsetLogical * 0.85));
  const canopyH = Math.round(canopyW * (386 / 580));

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'hidden',
        isolation: 'isolate',
        background: '#EED6C0',
      }}
    >
      {useArchitecturalSplitWall ? (
        <>
          {/* Tall-screen architectural upper sunlit wall (rows 0..81.4% of shelf-wall-exact.jpg, cleanly tucked behind wooden plank) */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: `${upperWallBandH}px`,
              overflow: 'hidden',
            }}
          >
            <img
              src={assetUrl('assets/design/shelf-wall-exact.jpg')}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${upperWallImgH}px`,
                objectFit: 'fill',
                display: 'block',
                userSelect: 'none',
              }}
            />
          </div>

          {/* Tall-screen warm cream lower apron below the wooden shelf extending seamlessly to 100vh */}
          <div
            style={{
              position: 'absolute',
              top: `${shelfPlankBottomY - 6}px`,
              left: 0,
              right: 0,
              bottom: 0,
              overflow: 'hidden',
              background:
                'linear-gradient(90deg, #F4D9C4 0%, #F9DFC6 25%, #F3D5BD 50%, #F1CDB3 75%, #ECC7AA 100%)',
            }}
          >
            {/* Exact natural under-shelf soft contact shadow slice (rows 90%..100%) smoothly feathered into apron */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '92px',
                overflow: 'hidden',
                WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 66%, transparent 100%)',
                maskImage: 'linear-gradient(180deg, #000 0%, #000 66%, transparent 100%)',
              }}
            >
              <img
                src={assetUrl('assets/design/shelf-wall-exact.jpg')}
                alt=""
                draggable={false}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: '100%',
                  height: '920px',
                  objectFit: 'fill',
                  display: 'block',
                  userSelect: 'none',
                }}
              />
            </div>
          </div>
        </>
      ) : (
        /* 1:1 exact sunlit plaster wall + static window mullions + below-shelf apron on 16:9 / wide / Studio */
        <img
          src={assetUrl('assets/design/shelf-wall-exact.jpg')}
          alt=""
          draggable={false}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
            userSelect: 'none',
          }}
        />
      )}

      {/* Graceful multi-branch olive foliage shadow cluster (aspect-locked across all screen ratios) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: isInStudioCanvas ? '40.2778%' : `${canopyW}px`,
          height: isInStudioCanvas ? '47.5369%' : `${canopyH}px`,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <img
          ref={canopyRef}
          src={assetUrl('assets/design/shelf-tree-shadow.png')}
          alt=""
          draggable={false}
          className="sloth-tree-canopy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
            mixBlendMode: 'multiply',
            opacity: 0.88,
            transformOrigin: '0% 6%',
            willChange: isSwaying ? 'transform' : undefined,
            userSelect: 'none',
          }}
        />
      </div>
    </div>
  );
};
