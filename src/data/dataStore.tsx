import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { SEED_DATA } from './seedData';
import type {
  AppDataSnapshot,
  Composer,
  OrderRecord,
  PptDeck,
  StoryEntry,
  TermEntry,
  ViewerRole,
  Work,
} from './types';

const DATA_STORAGE_KEY = 'sloth_music_cms_snapshot_v09_monteverdi';

export interface DataStorageAdapter {
  load: () => AppDataSnapshot;
  save: (snapshot: AppDataSnapshot) => void;
  reset: () => AppDataSnapshot;
}

export const localStorageDataAdapter: DataStorageAdapter = {
  load() {
    try {
      const raw = window.localStorage.getItem(DATA_STORAGE_KEY);
      if (!raw) return structuredClone(SEED_DATA);
      const parsed = JSON.parse(raw) as AppDataSnapshot;
      if (!parsed || !Array.isArray(parsed.composers) || !Array.isArray(parsed.works)) {
        return structuredClone(SEED_DATA);
      }
      return parsed;
    } catch {
      return structuredClone(SEED_DATA);
    }
  },
  save(snapshot: AppDataSnapshot) {
    try {
      window.localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore quota errors
    }
  },
  reset() {
    try {
      window.localStorage.removeItem(DATA_STORAGE_KEY);
    } catch {
      // ignore
    }
    return structuredClone(SEED_DATA);
  },
};

export interface CreateOrderInput {
  email: string;
  productId: string;
  productKind: 'article' | 'ppt';
  titleZh: string;
  titleEn: string;
  price: number;
  currency: 'USD' | 'CNY';
  version: string;
  fileLanguage: 'zh' | 'en' | 'bilingual';
  includedItemsZh: string[];
  includedItemsEn: string[];
  simulatePending?: boolean;
}

interface DataContextValue {
  data: AppDataSnapshot;
  viewerRole: ViewerRole;
  setViewerRole: (role: ViewerRole) => void;
  verifiedEmail: string;
  setVerifiedEmail: (email: string) => void;
  // Composer CRUD
  upsertComposer: (composer: Composer) => void;
  // Work CRUD
  upsertWork: (work: Work) => void;
  deleteWork: (workId: string) => void;
  // PPT / Term / Story CRUD
  upsertPptDeck: (deck: PptDeck) => void;
  upsertTerm: (term: TermEntry) => void;
  upsertStory: (story: StoryEntry) => void;
  // Order & Purchase state machine (PRD Sec 03/04: no duplicate fulfillment, confirm pending, reissue expired)
  placeOrder: (input: CreateOrderInput) => { order: OrderRecord; duplicate: boolean };
  confirmPendingOrder: (orderId: string) => void;
  reissueExpiredOrder: (orderId: string) => void;
  resetAllData: () => void;
  exportSnapshotJson: () => string;
  importSnapshotJson: (raw: string) => boolean;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{
  adapter?: DataStorageAdapter;
  children: React.ReactNode;
}> = ({ adapter = localStorageDataAdapter, children }) => {
  const [data, setData] = useState<AppDataSnapshot>(() => adapter.load());
  const [viewerRole, setViewerRole] = useState<ViewerRole>('guest');
  const [verifiedEmail, setVerifiedEmail] = useState<string>('student@demo.slothmusic.org');

  const commit = useCallback(
    (updater: (prev: AppDataSnapshot) => AppDataSnapshot) => {
      setData((prev) => {
        const next = updater(prev);
        adapter.save(next);
        return next;
      });
    },
    [adapter],
  );

  const upsertComposer = useCallback(
    (composer: Composer) => {
      commit((prev) => {
        const exists = prev.composers.some((c) => c.id === composer.id);
        return {
          ...prev,
          composers: exists
            ? prev.composers.map((c) => (c.id === composer.id ? composer : c))
            : [...prev.composers, composer],
        };
      });
    },
    [commit],
  );

  const upsertWork = useCallback(
    (work: Work) => {
      commit((prev) => {
        const exists = prev.works.some((w) => w.id === work.id);
        return {
          ...prev,
          works: exists
            ? prev.works.map((w) => (w.id === work.id ? work : w))
            : [...prev.works, work],
        };
      });
    },
    [commit],
  );

  const deleteWork = useCallback(
    (workId: string) => {
      commit((prev) => ({
        ...prev,
        works: prev.works.filter((w) => w.id !== workId),
      }));
    },
    [commit],
  );

  const upsertPptDeck = useCallback(
    (deck: PptDeck) => {
      commit((prev) => {
        const exists = prev.pptDecks.some((d) => d.id === deck.id);
        return {
          ...prev,
          pptDecks: exists
            ? prev.pptDecks.map((d) => (d.id === deck.id ? deck : d))
            : [...prev.pptDecks, deck],
        };
      });
    },
    [commit],
  );

  const upsertTerm = useCallback(
    (term: TermEntry) => {
      commit((prev) => {
        const exists = prev.terms.some((t) => t.id === term.id);
        return {
          ...prev,
          terms: exists
            ? prev.terms.map((t) => (t.id === term.id ? term : t))
            : [...prev.terms, term],
        };
      });
    },
    [commit],
  );

  const upsertStory = useCallback(
    (story: StoryEntry) => {
      commit((prev) => {
        const exists = prev.stories.some((s) => s.id === story.id);
        return {
          ...prev,
          stories: exists
            ? prev.stories.map((s) => (s.id === story.id ? story : s))
            : [...prev.stories, story],
        };
      });
    },
    [commit],
  );

  const placeOrder = useCallback(
    (input: CreateOrderInput): { order: OrderRecord; duplicate: boolean } => {
      // PRD Section 03: Duplicate payment notifications never duplicate fulfillment
      const existing = data.orders.find(
        (o) =>
          o.productId === input.productId &&
          o.email.toLowerCase() === input.email.trim().toLowerCase() &&
          o.status === 'paid',
      );
      if (existing) {
        return { order: existing, duplicate: true };
      }

      const created: OrderRecord = {
        orderId: `ORD-${Date.now().toString().slice(-8)}`,
        email: input.email.trim(),
        productId: input.productId,
        productKind: input.productKind,
        titleZh: input.titleZh,
        titleEn: input.titleEn,
        price: input.price,
        currency: input.currency,
        status: input.simulatePending ? 'pending_confirmation' : 'paid',
        createdAt: new Date().toISOString(),
        version: input.version,
        fileLanguage: input.fileLanguage,
        includedItemsZh: input.includedItemsZh,
        includedItemsEn: input.includedItemsEn,
      };
      commit((prev) => ({ ...prev, orders: [created, ...prev.orders] }));
      setVerifiedEmail(created.email);
      return { order: created, duplicate: false };
    },
    [commit, data.orders],
  );

  const confirmPendingOrder = useCallback(
    (orderId: string) => {
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.orderId === orderId && o.status === 'pending_confirmation'
            ? { ...o, status: 'paid' }
            : o,
        ),
      }));
    },
    [commit],
  );

  const reissueExpiredOrder = useCallback(
    (orderId: string) => {
      commit((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.orderId === orderId && o.status === 'link_expired'
            ? { ...o, status: 'paid' }
            : o,
        ),
      }));
    },
    [commit],
  );

  const resetAllData = useCallback(() => {
    const fresh = adapter.reset();
    setData(fresh);
    setViewerRole('guest');
  }, [adapter]);

  const exportSnapshotJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importSnapshotJson = useCallback(
    (raw: string): boolean => {
      try {
        const parsed = JSON.parse(raw) as AppDataSnapshot;
        if (!parsed || !Array.isArray(parsed.composers) || !Array.isArray(parsed.works)) {
          return false;
        }
        adapter.save(parsed);
        setData(parsed);
        return true;
      } catch {
        return false;
      }
    },
    [adapter],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      viewerRole,
      setViewerRole,
      verifiedEmail,
      setVerifiedEmail,
      upsertComposer,
      upsertWork,
      deleteWork,
      upsertPptDeck,
      upsertTerm,
      upsertStory,
      placeOrder,
      confirmPendingOrder,
      reissueExpiredOrder,
      resetAllData,
      exportSnapshotJson,
      importSnapshotJson,
    }),
    [
      data,
      viewerRole,
      verifiedEmail,
      upsertComposer,
      upsertWork,
      deleteWork,
      upsertPptDeck,
      upsertTerm,
      upsertStory,
      placeOrder,
      confirmPendingOrder,
      reissueExpiredOrder,
      resetAllData,
      exportSnapshotJson,
      importSnapshotJson,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
