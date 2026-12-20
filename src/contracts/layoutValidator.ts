import type {
  DesignTokens,
  LayoutHealthReport,
  PageLayer,
  PageLayoutDocument,
  PageLayoutId,
  SlotId,
} from './layout.types';
import { getSlotsForPage } from './slots';

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function sanitizeLayer(raw: unknown, fallback?: PageLayer): PageLayer | null {
  if (!raw || typeof raw !== 'object') return fallback ? structuredClone(fallback) : null;
  const obj = raw as Record<string, unknown>;
  const frameRaw = (obj.frame && typeof obj.frame === 'object' ? obj.frame : {}) as Record<string, unknown>;
  const styleRaw = (obj.style && typeof obj.style === 'object' ? obj.style : {}) as Record<string, unknown>;

  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallback?.id ?? `layer_${Math.random().toString(36).slice(2, 8)}`;
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallback?.name ?? id;
  const kind =
    obj.kind === 'widget' || obj.kind === 'button' || obj.kind === 'text' || obj.kind === 'image' || obj.kind === 'shape'
      ? obj.kind
      : fallback?.kind ?? 'text';

  return {
    id,
    name,
    kind,
    slot: typeof obj.slot === 'string' ? (obj.slot as SlotId) : fallback?.slot,
    locked: typeof obj.locked === 'boolean' ? obj.locked : fallback?.locked ?? false,
    visible: typeof obj.visible === 'boolean' ? obj.visible : fallback?.visible ?? true,
    frame: {
      x: isFiniteNum(frameRaw.x) ? frameRaw.x : fallback?.frame.x ?? 40,
      y: isFiniteNum(frameRaw.y) ? frameRaw.y : fallback?.frame.y ?? 40,
      w: isFiniteNum(frameRaw.w) && frameRaw.w >= 12 ? frameRaw.w : fallback?.frame.w ?? 200,
      h: isFiniteNum(frameRaw.h) && frameRaw.h >= 12 ? frameRaw.h : fallback?.frame.h ?? 48,
      zIndex: isFiniteNum(frameRaw.zIndex) ? frameRaw.zIndex : fallback?.frame.zIndex ?? 10,
      mobileOrder: isFiniteNum(frameRaw.mobileOrder) ? frameRaw.mobileOrder : fallback?.frame.mobileOrder,
      mobileHidden: typeof frameRaw.mobileHidden === 'boolean' ? frameRaw.mobileHidden : fallback?.frame.mobileHidden,
    },
    style: {
      ...(fallback?.style ?? {}),
      ...(styleRaw as PageLayer['style']),
    },
    content: obj.content && typeof obj.content === 'object' ? (obj.content as PageLayer['content']) : fallback?.content,
  };
}

/**
 * Validates any Dev 1 layout JSON (including hand/AI edited files) against the
 * immutable Dev 2 slot contract. Missing required slots are automatically healed
 * from `fallbackDoc` so interactions and motions can NEVER break.
 */
export function validateAndHealLayout(
  pageId: PageLayoutId,
  rawDoc: unknown,
  fallbackDoc: PageLayoutDocument,
): { document: PageLayoutDocument; report: LayoutHealthReport } {
  const warnings: string[] = [];
  const requiredSpecs = getSlotsForPage(pageId).filter((s) => s.required);

  if (!rawDoc || typeof rawDoc !== 'object') {
    warnings.push(`Layout payload for "${pageId}" was missing or invalid; restored defaults.`);
    return {
      document: structuredClone(fallbackDoc),
      report: {
        pageId,
        valid: false,
        totalRequiredSlots: requiredSpecs.length,
        boundRequiredSlots: requiredSpecs.length,
        missingSlots: [],
        hiddenRequiredSlots: [],
        healedSlots: requiredSpecs.map((s) => s.slot),
        warnings,
      },
    };
  }

  const obj = rawDoc as Record<string, unknown>;
  const rawLayers = Array.isArray(obj.layers) ? obj.layers : [];
  const fallbackBySlot = new Map<SlotId, PageLayer>();
  for (const fl of fallbackDoc.layers) {
    if (fl.slot) fallbackBySlot.set(fl.slot, fl);
  }

  const seenIds = new Set<string>();
  const sanitizedLayers: PageLayer[] = [];

  for (const item of rawLayers) {
    const slotMaybe = item && typeof item === 'object' ? ((item as Record<string, unknown>).slot as SlotId | undefined) : undefined;
    const fallbackLayer = slotMaybe ? fallbackBySlot.get(slotMaybe) : undefined;
    const cleaned = sanitizeLayer(item, fallbackLayer);
    if (!cleaned) continue;
    if (seenIds.has(cleaned.id)) {
      cleaned.id = `${cleaned.id}_${sanitizedLayers.length}`;
      warnings.push(`Duplicate layer id deduplicated to "${cleaned.id}".`);
    }
    seenIds.add(cleaned.id);
    sanitizedLayers.push(cleaned);
  }

  const presentSlots = new Set<SlotId>();
  const hiddenRequiredSlots: SlotId[] = [];
  for (const layer of sanitizedLayers) {
    if (layer.slot) {
      presentSlots.add(layer.slot);
      const spec = requiredSpecs.find((s) => s.slot === layer.slot);
      if (spec && !layer.visible) {
        hiddenRequiredSlots.push(layer.slot);
        warnings.push(`Required interactive slot "${layer.slot}" is hidden by Dev 1 layout.`);
      }
    }
  }

  const healedSlots: SlotId[] = [];
  const missingSlots: SlotId[] = [];

  for (const spec of requiredSpecs) {
    if (!presentSlots.has(spec.slot)) {
      missingSlots.push(spec.slot);
      const fallbackLayer = fallbackBySlot.get(spec.slot);
      if (fallbackLayer) {
        sanitizedLayers.push(structuredClone(fallbackLayer));
        healedSlots.push(spec.slot);
        warnings.push(`Required slot "${spec.slot}" was missing and auto-healed from contract defaults.`);
      }
    }
  }

  const canvasRaw = (obj.canvas && typeof obj.canvas === 'object' ? obj.canvas : {}) as Record<string, unknown>;
  const titleRaw = (obj.title && typeof obj.title === 'object' ? obj.title : {}) as Record<string, unknown>;

  const document: PageLayoutDocument = {
    schemaVersion: '1.0',
    pageId,
    title: {
      zh: typeof titleRaw.zh === 'string' ? titleRaw.zh : fallbackDoc.title.zh,
      en: typeof titleRaw.en === 'string' ? titleRaw.en : fallbackDoc.title.en,
    },
    canvas: {
      width: 1440,
      height: isFiniteNum(canvasRaw.height) && canvasRaw.height >= 64 ? canvasRaw.height : fallbackDoc.canvas.height,
      background: typeof canvasRaw.background === 'string' ? canvasRaw.background : fallbackDoc.canvas.background,
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    layers: sanitizedLayers,
  };

  const boundRequiredSlots = requiredSpecs.filter((s) => document.layers.some((l) => l.slot === s.slot)).length;

  return {
    document,
    report: {
      pageId,
      valid: missingSlots.length === 0 && warnings.length === 0,
      totalRequiredSlots: requiredSpecs.length,
      boundRequiredSlots,
      missingSlots,
      hiddenRequiredSlots,
      healedSlots,
      warnings,
    },
  };
}

export function applyDesignTokensToRoot(tokens: DesignTokens, root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--sloth-paper-warm', tokens.colors.paperWarm);
  root.style.setProperty('--sloth-paper-muted', tokens.colors.paperMuted);
  root.style.setProperty('--sloth-shelf-wall-start', tokens.colors.shelfWallStart);
  root.style.setProperty('--sloth-shelf-wall-end', tokens.colors.shelfWallEnd);
  root.style.setProperty('--sloth-ink-blue', tokens.colors.inkBlue);
  root.style.setProperty('--sloth-ink-accent', tokens.colors.inkAccent);
  root.style.setProperty('--sloth-selection-bg', tokens.colors.selectionBg);
  root.style.setProperty('--sloth-brick-red', tokens.colors.brickRed);
  root.style.setProperty('--sloth-body-text', tokens.colors.bodyText);
  root.style.setProperty('--sloth-muted-text', tokens.colors.mutedText);
  root.style.setProperty('--sloth-hairline', tokens.colors.hairline);
  root.style.setProperty('--sloth-gold-accent', tokens.colors.goldAccent);
  root.style.setProperty('--sloth-font-zh', tokens.typography.serifZh);
  root.style.setProperty('--sloth-font-en', tokens.typography.serifEn);
  root.style.setProperty('--sloth-body-size', `${tokens.typography.bodySizePx}px`);
  root.style.setProperty('--sloth-nav-size', `${tokens.typography.navSizePx}px`);
  root.style.setProperty('--sloth-genre-size', `${tokens.typography.navSizePx + tokens.typography.genreDeltaPx}px`);
}
