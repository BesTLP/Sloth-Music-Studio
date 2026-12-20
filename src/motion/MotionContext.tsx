import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { SlotId } from '../contracts/layout.types';

export type SkinMode = 'live' | 'wireframe';

export interface MotionTelemetryEvent {
  id: string;
  motionId: string;
  slotId?: SlotId;
  label: string;
  durationMs: number;
  timestamp: number;
}

export interface ChaosOffset {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  bgTint?: string;
}

export interface BookOpenTransitionOptions {
  composerId: string;
  composerName: string;
  givenNames: string;
  surname: string;
  chineseName: string;
  lifespan: string;
  coverColor: string;
  spineColor: string;
  accentColor: string;
  fullBookImgUrl?: string | null;
  coverImgUrl?: string | null;
  spineImgUrl?: string | null;
  hideOverlayText?: boolean;
  fromSpine?: boolean;
  slotId?: SlotId;
}

export interface BookOpenTransitionState {
  active: boolean;
  phase: 'idle' | 'preparing' | 'running';
  composerId: string;
  underlayActiveComposerId: string | null;
  composerName: string;
  givenNames: string;
  surname: string;
  chineseName: string;
  lifespan: string;
  coverColor: string;
  spineColor: string;
  accentColor: string;
  fullBookImgUrl?: string | null;
  coverImgUrl?: string | null;
  spineImgUrl?: string | null;
  hideOverlayText?: boolean;
  fromSpine: boolean;
  /** FLIP start offsets from full-screen Page 2 center spine (50%, 50%) back to clicked book slot on shelf */
  startDx: number;
  startDy: number;
  startScale: number;
  durationMs: number;
}

export interface TreeShadowMetrics {
  running: boolean;
  fps: number;
  maxJitterMs: number;
  elapsedSec: number;
  branchTipPx: number;
}

interface MotionContextValue {
  speedScale: number;
  setSpeedScale: (scale: number) => void;
  reducedMotion: boolean;
  setReducedMotionOverride: (v: boolean | null) => void;
  reducedMotionOverride: boolean | null;
  skinMode: SkinMode;
  setSkinMode: (mode: SkinMode) => void;
  chaosActive: boolean;
  chaosMap: Record<string, ChaosOffset>;
  triggerChaosLayout: (layerIds: string[]) => void;
  clearChaosLayout: () => void;
  scaledMs: (baseMs: number) => number;
  recordMotion: (motionId: string, label: string, durationMs: number, slotId?: SlotId) => void;
  clearTelemetry: () => void;
  bookTransition: BookOpenTransitionState;
  triggerBookOpenTransition: (opts: BookOpenTransitionOptions, onComplete: () => void) => void;
  reportTreeMetrics: (m: TreeShadowMetrics) => void;
}

interface MotionTelemetryContextValue {
  telemetry: MotionTelemetryEvent[];
  treeMetrics: TreeShadowMetrics;
}

const MotionContext = createContext<MotionContextValue | null>(null);
const MotionTelemetryContext = createContext<MotionTelemetryContextValue | null>(null);

const INITIAL_BOOK_TRANSITION: BookOpenTransitionState = {
  active: false,
  phase: 'idle',
  composerId: '',
  underlayActiveComposerId: null,
  composerName: '',
  givenNames: '',
  surname: '',
  chineseName: '',
  lifespan: '',
  coverColor: '#16273E',
  spineColor: '#1A2D46',
  accentColor: '#E5BD6E',
  fromSpine: false,
  startDx: 0,
  startDy: 0,
  startScale: 0.62,
  durationMs: 580,
};

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [speedScale, setSpeedScale] = useState<number>(1);
  const [systemReduced, setSystemReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [reducedMotionOverride, setReducedMotionOverride] = useState<boolean | null>(null);
  const [skinMode, setSkinMode] = useState<SkinMode>('live');
  const [chaosMap, setChaosMap] = useState<Record<string, ChaosOffset>>({});
  const [telemetry, setTelemetry] = useState<MotionTelemetryEvent[]>([]);
  const [bookTransition, setBookTransition] = useState<BookOpenTransitionState>(INITIAL_BOOK_TRANSITION);
  const [treeMetrics, setTreeMetrics] = useState<TreeShadowMetrics>({
    running: false,
    fps: 60,
    maxJitterMs: 0,
    elapsedSec: 0,
    branchTipPx: 0,
  });

  const openTimerRef = useRef<number | null>(null);
  const openRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setSystemReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
      if (openRafRef.current !== null) {
        window.cancelAnimationFrame(openRafRef.current);
      }
    };
  }, []);

  const reducedMotion = reducedMotionOverride !== null ? reducedMotionOverride : systemReduced;

  const scaledMs = useCallback(
    (baseMs: number) => {
      if (reducedMotion) return 0;
      const safeScale = Math.max(0.2, Math.min(4, speedScale));
      return Math.round(baseMs / safeScale);
    },
    [reducedMotion, speedScale],
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--sloth-motion-scale', String(reducedMotion ? 0 : 1 / speedScale));
    document.documentElement.dataset.skinMode = skinMode;
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
  }, [speedScale, reducedMotion, skinMode]);

  const recordMotion = useCallback(
    (motionId: string, label: string, durationMs: number, slotId?: SlotId) => {
      setTelemetry((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          motionId,
          slotId,
          label,
          durationMs,
          timestamp: Date.now(),
        },
        ...prev.slice(0, 49),
      ]);
    },
    [],
  );

  const clearTelemetry = useCallback(() => setTelemetry([]), []);

  const triggerChaosLayout = useCallback(
    (layerIds: string[]) => {
      const tints = ['rgba(38,62,116,0.08)', 'rgba(139,38,29,0.08)', 'rgba(180,120,20,0.08)'];
      const next: Record<string, ChaosOffset> = {};
      layerIds.forEach((id, i) => {
        const seed = Math.sin(Date.now() * 0.001 + i * 17.3);
        const seed2 = Math.cos(Date.now() * 0.001 + i * 29.1);
        next[id] = {
          dx: Math.round(seed * 72),
          dy: Math.round(seed2 * 36),
          dw: Math.round(seed * 24),
          dh: Math.round(seed2 * 12),
          bgTint: tints[i % tints.length],
        };
      });
      setChaosMap(next);
      recordMotion('CHAOS', `Applied random layout perturbation to ${layerIds.length} layers`, 0);
    },
    [recordMotion],
  );

  const clearChaosLayout = useCallback(() => {
    setChaosMap({});
    recordMotion('CHAOS', 'Cleared layout perturbation back to Dev 1 layout', 0);
  }, [recordMotion]);

  const triggerBookOpenTransition = useCallback(
    (opts: BookOpenTransitionOptions, onComplete: () => void) => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      if (openRafRef.current !== null) {
        window.cancelAnimationFrame(openRafRef.current);
        openRafRef.current = null;
      }

      const dur = scaledMs(640);
      recordMotion(
        'M04',
        `WebGL Real-Paper Curved Cover Open → Page 2 (${opts.composerName})`,
        dur,
        opts.slotId ?? 'shelf.bookStage',
      );
      if (dur === 0) {
        onComplete();
        return;
      }

      // Freeze whichever book was currently expanded on the shelf so the underlay stays 100% still behind!
      const currentFrontId =
        document.querySelector('[data-book-role="front-cover"]')?.getAttribute('data-book-id') ?? null;

      // Dynamic FLIP measurement: grab the exact clicked book wherever Dev 1 positioned shelf.bookStage!
      const clickedBookEl =
        document.querySelector(`[data-book-id="${opts.composerId}"]`) ||
        document.querySelector('[data-book-role="front-cover"]') ||
        document.querySelector('[data-slot="shelf.bookStage"]');
      const rect = clickedBookEl?.getBoundingClientRect();

      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 812;

      const originLeft = rect && rect.width > 16 ? rect.left : vw * 0.5;
      const originTop = rect && rect.height > 40 ? rect.top : 128;
      const originHeight = rect && rect.height > 40 ? rect.height : 538;

      const startScale = Number(Math.max(0.46, Math.min(0.72, originHeight / Math.max(360, vh))).toFixed(3));
      const startDx = Math.round(originLeft - vw * 0.5);
      const startDy = Math.round(originTop + originHeight * 0.5 - vh * 0.5);

      // Phase 1 ('preparing'): mount ReaderPage invisibly behind frozen shelf so React mount cost finishes BEFORE Frame 0!
      setBookTransition({
        active: true,
        phase: 'preparing',
        composerId: opts.composerId,
        underlayActiveComposerId: currentFrontId,
        composerName: opts.composerName,
        givenNames: opts.givenNames,
        surname: opts.surname,
        chineseName: opts.chineseName,
        lifespan: opts.lifespan,
        coverColor: opts.coverColor,
        spineColor: opts.spineColor,
        accentColor: opts.accentColor,
        fullBookImgUrl: opts.fullBookImgUrl,
        coverImgUrl: opts.coverImgUrl,
        spineImgUrl: opts.spineImgUrl,
        hideOverlayText: opts.hideOverlayText,
        fromSpine: Boolean(opts.fromSpine),
        startDx,
        startDy,
        startScale,
        durationMs: dur,
      });

      onComplete();

      // Phase 2 ('running'): wait 2 paint frames so ReaderPage layout + GPU textures finish BEFORE Frame 0!
      openRafRef.current = window.requestAnimationFrame(() => {
        openRafRef.current = window.requestAnimationFrame(() => {
          openRafRef.current = null;
          setBookTransition((prev) => (prev.active ? { ...prev, phase: 'running' } : prev));
          openTimerRef.current = window.setTimeout(() => {
            setBookTransition(INITIAL_BOOK_TRANSITION);
            openTimerRef.current = null;
          }, dur + 30);
        });
      });
    },
    [recordMotion, scaledMs],
  );

  const reportTreeMetrics = useCallback((m: TreeShadowMetrics) => {
    setTreeMetrics(m);
  }, []);

  const value = useMemo<MotionContextValue>(
    () => ({
      speedScale,
      setSpeedScale,
      reducedMotion,
      setReducedMotionOverride,
      reducedMotionOverride,
      skinMode,
      setSkinMode,
      chaosActive: Object.keys(chaosMap).length > 0,
      chaosMap,
      triggerChaosLayout,
      clearChaosLayout,
      scaledMs,
      recordMotion,
      clearTelemetry,
      bookTransition,
      triggerBookOpenTransition,
      reportTreeMetrics,
    }),
    [
      speedScale,
      reducedMotion,
      reducedMotionOverride,
      skinMode,
      chaosMap,
      triggerChaosLayout,
      clearChaosLayout,
      scaledMs,
      recordMotion,
      clearTelemetry,
      bookTransition,
      triggerBookOpenTransition,
      reportTreeMetrics,
    ],
  );

  const telemetryValue = useMemo<MotionTelemetryContextValue>(
    () => ({ telemetry, treeMetrics }),
    [telemetry, treeMetrics],
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionTelemetryContext.Provider value={telemetryValue}>{children}</MotionTelemetryContext.Provider>
    </MotionContext.Provider>
  );
};

export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion must be used inside MotionProvider');
  return ctx;
}

export function useMotionTelemetry(): MotionTelemetryContextValue {
  const ctx = useContext(MotionTelemetryContext);
  if (!ctx) throw new Error('useMotionTelemetry must be used inside MotionProvider');
  return ctx;
}
