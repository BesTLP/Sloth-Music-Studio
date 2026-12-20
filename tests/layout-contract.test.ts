import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUTS } from '../src/contracts/defaultLayouts';
import { validateAndHealLayout } from '../src/contracts/layoutValidator';
import { getSlotsForPage, PAGE_LAYOUT_IDS } from '../src/contracts/slots';

describe('Dev 1 ↔ Dev 2 Layout Contract Validation & Auto-Healing', () => {
  it('validates all 10 default page layouts with zero missing required slots', () => {
    for (const pageId of PAGE_LAYOUT_IDS) {
      const doc = DEFAULT_LAYOUTS[pageId];
      const { report } = validateAndHealLayout(pageId, doc, doc);
      expect(report.missingSlots).toEqual([]);
      expect(report.healedSlots).toEqual([]);
      expect(report.boundRequiredSlots).toBe(report.totalRequiredSlots);
    }
  });

  it('automatically heals a required slot if Dev 1 or an AI agent accidentally deletes it from JSON', () => {
    const brokenShelf = structuredClone(DEFAULT_LAYOUTS.shelf);
    brokenShelf.layers = brokenShelf.layers.filter((l) => l.slot !== 'shelf.openCollectionBtn');

    const { document, report } = validateAndHealLayout('shelf', brokenShelf, DEFAULT_LAYOUTS.shelf);
    expect(report.missingSlots).toContain('shelf.openCollectionBtn');
    expect(report.healedSlots).toContain('shelf.openCollectionBtn');
    expect(document.layers.some((l) => l.slot === 'shelf.openCollectionBtn')).toBe(true);
    expect(report.boundRequiredSlots).toBe(getSlotsForPage('shelf').filter((s) => s.required).length);
  });

  it('preserves extra decorative layers added by Dev 1 alongside protected contract slots', () => {
    const customShelf = structuredClone(DEFAULT_LAYOUTS.shelf);
    customShelf.layers.push({
      id: 'dev1_custom_ribbon',
      name: '季节限定角标',
      kind: 'text',
      visible: true,
      frame: { x: 900, y: 40, w: 180, h: 36, zIndex: 50 },
      style: { color: '#8B261D', fontSize: 16 },
      content: { zh: '春季专题', en: 'Spring Special' },
    });

    const { document, report } = validateAndHealLayout('shelf', customShelf, DEFAULT_LAYOUTS.shelf);
    expect(report.valid).toBe(true);
    expect(document.layers.some((l) => l.id === 'dev1_custom_ribbon')).toBe(true);
  });
});
