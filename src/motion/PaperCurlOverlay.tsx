import React, { useEffect, useRef } from 'react';
import {
  clampVal,
  clampWeChatTarget,
  computeWeChatFoldUniforms,
  evalWeChatFlight,
} from './wechatCurlMath';
import {
  SCORE_BLEED_EXIT_LEFT,
  SCORE_BLEED_EXIT_RIGHT,
  SCORE_BLEED_HINGE,
  SCORE_BLEED_Y,
  WeChatScoreCurlRenderer,
} from './wechatScoreCurlWebGL';

export interface ScoreCurlFlight {
  fromX: number;
  fromYRatio: number;
  toX: number;
  toYRatio: number;
  arcYRatio: number;
  durationMs: number;
  commitDelta: -1 | 0 | 1;
}

export interface ScoreCurlSession {
  id: number;
  /** The score page curling away on top (current/outgoing page in both forward & backward turns). */
  topImgSrc: string;
  /** The flat score page revealed cleanly underneath (next page on forward turn; previous page on backward turn). */
  underImgSrc: string;
  /** false = Right -> Left peel (Next Page); true = Left -> Right symmetric mirror peel (Previous Page). */
  mirror: boolean;
  /** Snapped grab anchor Y in [-1, 1] (-1 = bottom corner, +1 = top corner, 0 = middle edge). */
  cornerYRatio: number;
  /** Live pointer target in canonical curl space while dragging; null while running an automated flight. */
  dragTarget: { x: number; yRatio: number } | null;
  /** Active smooth curved WeChat Read completion or spring-back flight. */
  flight: ScoreCurlFlight | null;
}

interface PaperCurlOverlayProps {
  session: ScoreCurlSession | null;
  /** Ref exposing the smoothed live curl pointer coordinates (x in [-1, 1], yRatio in [-1, 1]) for release velocity & seamless handoff */
  livePointerRef?: React.MutableRefObject<{ x: number; yRatio: number }>;
  onWebGLReady?: (ready: boolean) => void;
  onFlightComplete: (sessionId: number, commitDelta: -1 | 0 | 1) => void;
}

/**
 * Authentic WeChat Read (微信读书仿真翻页) WebGL 3D Cylindrical Page-Curl Overlay for Score Pages (M07).
 * - Ported directly from BesTLP/sloth-music-library (conicalBookReader.ts) kinematics & 3-region cylinder shader.
 * - Renders BOTH the revealed underneath page (with real directional roll shadow) and the 72x96 3D curling page
 *   in one <0.18ms/frame GPU canvas with generous bleed margins so the turning corner never hard-clips.
 */
export const PaperCurlOverlay: React.FC<PaperCurlOverlayProps> = ({
  session,
  livePointerRef,
  onWebGLReady,
  onFlightComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WeChatScoreCurlRenderer | null>(null);
  const sessionRef = useRef<ScoreCurlSession | null>(session);
  const onCompleteRef = useRef(onFlightComplete);
  const onReadyRef = useRef(onWebGLReady);
  const webglFailedRef = useRef(false);

  // Persistent pointer smoothing state across React prop updates during interactive drag -> flight handoff
  const animStateRef = useRef<{
    sessionId: number;
    pointerX: number;
    pointerYRatio: number;
    flightStartMs: number | null;
    flightKey: string;
    completedFlightKey: string;
    loadedTop: string;
    loadedUnder: string;
    lastTs: number;
  }>({
    sessionId: -1,
    pointerX: 0.995,
    pointerYRatio: -1,
    flightStartMs: null,
    flightKey: '',
    completedFlightKey: '',
    loadedTop: '',
    loadedUnder: '',
    lastTs: 0,
  });

  sessionRef.current = session;
  onCompleteRef.current = onFlightComplete;
  onReadyRef.current = onWebGLReady;

  // Safe non-WebGL fallback completion whenever a flight starts without a live WebGL renderer
  useEffect(() => {
    if (!session?.flight || !webglFailedRef.current) return undefined;
    const timer = window.setTimeout(() => {
      onCompleteRef.current(session.id, session.flight!.commitDelta);
    }, Math.max(16, Math.min(120, session.flight.durationMs)));
    return () => window.clearTimeout(timer);
  }, [session?.id, session?.flight]);

  useEffect(() => {
    if (!session) {
      onReadyRef.current?.(false);
      return undefined;
    }
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const renderer = WeChatScoreCurlRenderer.create(canvas);
    if (!renderer) {
      webglFailedRef.current = true;
      onReadyRef.current?.(false);
      if (session.flight) {
        const timer = window.setTimeout(() => {
          onCompleteRef.current(session.id, session.flight!.commitDelta);
        }, Math.max(16, Math.min(120, session.flight.durationMs)));
        return () => window.clearTimeout(timer);
      }
      return undefined;
    }
    webglFailedRef.current = false;
    rendererRef.current = renderer;

    const bleedL = session.mirror ? SCORE_BLEED_HINGE : SCORE_BLEED_EXIT_LEFT;
    const bleedR = session.mirror ? SCORE_BLEED_EXIT_RIGHT : SCORE_BLEED_HINGE;
    const parent = canvas.parentElement;
    const pageW = Math.max(180, parent?.clientWidth || 536);
    const pageH = Math.max(220, parent?.clientHeight || 612);
    const aspectH = pageH / pageW;
    const halfH = aspectH * 0.5;

    const totalW = pageW * (1 + bleedL + bleedR);
    const totalH = pageH * (1 + 2 * SCORE_BLEED_Y);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const scaleCap = Math.min(1, 1600 / Math.max(1, totalW * dpr));
    const bufW = Math.max(320, Math.round(totalW * dpr * scaleCap));
    const bufH = Math.max(320, Math.round(totalH * dpr * scaleCap));
    canvas.width = bufW;
    canvas.height = bufH;

    let rafId = 0;
    let disposed = false;
    let reportedReady = false;

    const syncTextures = (cur: ScoreCurlSession) => {
      const st = animStateRef.current;
      if (st.loadedTop !== cur.topImgSrc) {
        st.loadedTop = cur.topImgSrc;
        renderer.uploadSheet('top', cur.topImgSrc, aspectH);
      }
      if (st.loadedUnder !== cur.underImgSrc) {
        st.loadedUnder = cur.underImgSrc;
        renderer.uploadSheet('under', cur.underImgSrc, aspectH);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const cur = sessionRef.current;
      if (!cur) return;

      syncTextures(cur);

      const st = animStateRef.current;
      const dt = st.lastTs > 0 ? Math.min(0.05, Math.max(0.001, (now - st.lastTs) / 1000)) : 0.016;
      st.lastTs = now;

      if (st.sessionId !== cur.id) {
        st.sessionId = cur.id;
        st.flightStartMs = null;
        st.flightKey = '';
        st.completedFlightKey = '';
        if (cur.flight) {
          st.pointerX = cur.flight.fromX;
          st.pointerYRatio = cur.flight.fromYRatio;
        } else if (cur.dragTarget) {
          st.pointerX = cur.dragTarget.x;
          st.pointerYRatio = cur.dragTarget.yRatio;
        } else {
          st.pointerX = 0.995;
          st.pointerYRatio = cur.cornerYRatio;
        }
      }

      const cornerY = cur.cornerYRatio * halfH;

      if (cur.flight) {
        const f = cur.flight;
        const fKey = `${cur.id}:${f.fromX.toFixed(3)}:${f.toX.toFixed(3)}:${f.commitDelta}`;
        if (st.flightKey !== fKey) {
          st.flightKey = fKey;
          st.flightStartMs = now;
        }
        const elapsed = now - (st.flightStartMs ?? now);
        const u = f.durationMs <= 0 ? 1 : clampVal(elapsed / f.durationMs, 0, 1);
        const pt = evalWeChatFlight(
          f.fromX,
          f.fromYRatio * halfH,
          f.toX,
          f.toYRatio * halfH,
          1,
          cornerY,
          f.arcYRatio * halfH,
          u,
          halfH,
        );
        st.pointerX = pt.x;
        st.pointerYRatio = halfH > 1e-4 ? pt.y / halfH : 0;

        if (livePointerRef) {
          livePointerRef.current = { x: st.pointerX, yRatio: st.pointerYRatio };
        }

        const fold = computeWeChatFoldUniforms(1, cornerY, pt.x, pt.y, halfH);
        const foldActive = fold.travel > 1e-4;
        renderer.render(bufW, bufH, halfH, fold, foldActive, cur.mirror, bleedL, bleedR);
        if (!reportedReady) {
          reportedReady = true;
          onReadyRef.current?.(true);
        }

        if (u >= 1) {
          if (st.completedFlightKey !== fKey) {
            st.completedFlightKey = fKey;
            onCompleteRef.current(cur.id, f.commitDelta);
          }
          return;
        }
      } else if (cur.dragTarget) {
        const smooth = 1 - Math.exp(-dt * 24);
        const clampedTarget = clampWeChatTarget(
          1,
          cornerY,
          cur.dragTarget.x,
          cur.dragTarget.yRatio * halfH,
          halfH,
        );
        const curY = st.pointerYRatio * halfH;
        const nextX = st.pointerX + (clampedTarget.x - st.pointerX) * smooth;
        const nextY = curY + (clampedTarget.y - curY) * smooth;
        const clampedNow = clampWeChatTarget(1, cornerY, nextX, nextY, halfH);

        st.pointerX = clampedNow.x;
        st.pointerYRatio = halfH > 1e-4 ? clampedNow.y / halfH : 0;

        if (livePointerRef) {
          livePointerRef.current = { x: st.pointerX, yRatio: st.pointerYRatio };
        }

        const fold = computeWeChatFoldUniforms(1, cornerY, clampedNow.x, clampedNow.y, halfH);
        renderer.render(bufW, bufH, halfH, fold, fold.travel > 1e-4, cur.mirror, bleedL, bleedR);
        if (!reportedReady) {
          reportedReady = true;
          onReadyRef.current?.(true);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    animStateRef.current.loadedTop = '';
    animStateRef.current.loadedUnder = '';
    animStateRef.current.lastTs = 0;
    // Draw Frame 0 synchronously so there is ZERO blank gap on mount!
    tick(performance.now());

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      onReadyRef.current?.(false);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [Boolean(session), session?.id, session?.mirror, livePointerRef]);

  if (!session) return null;

  const bleedL = session.mirror ? SCORE_BLEED_HINGE : SCORE_BLEED_EXIT_LEFT;
  const bleedR = session.mirror ? SCORE_BLEED_EXIT_RIGHT : SCORE_BLEED_HINGE;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="sloth-score-paper-curl"
      data-testid="score-wechat-curl-canvas"
      style={{
        position: 'absolute',
        display: 'block',
        left: `${-bleedL * 100}%`,
        top: `${-SCORE_BLEED_Y * 100}%`,
        width: `${(1 + bleedL + bleedR) * 100}%`,
        height: `${(1 + 2 * SCORE_BLEED_Y) * 100}%`,
        pointerEvents: 'none',
        zIndex: 8,
      }}
    />
  );
};
