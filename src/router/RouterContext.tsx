import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { EraFilterId } from '../data/types';

export type RouteName =
  | 'shelf'
  | 'reader-catalog'
  | 'reader-analysis'
  | 'work-article'
  | 'ppt'
  | 'terms'
  | 'stories'
  | 'about'
  | 'purchases'
  | 'admin'
  | 'studio'
  | 'motion-lab';

export interface RouteState {
  name: RouteName;
  composerId?: string;
  workId?: string;
  pptId?: string;
  termId?: string;
  storyId?: string;
}

export interface ReaderSessionMemory {
  era: EraFilterId;
  composerId: string;
  workId: string;
  scorePageIndex: number; // index into permitted visiblePages
  scoreZoom: number;
  expandedGenrePinyin: string | null;
  catalogScrollTop: number;
  lastTriggerWorkId: string | null;
  lastPptId: string;
  lastPptSlideIndex: number;
  searchOpen: boolean;
}

interface RouterContextValue {
  route: RouteState;
  navigate: (next: RouteState) => void;
  session: ReaderSessionMemory;
  updateSession: (patch: Partial<ReaderSessionMemory>) => void;
  openSearch: () => void;
  closeSearch: () => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function parseHashToRoute(hash: string): RouteState {
  const clean = (hash || '#/shelf').replace(/^#/, '').split('?')[0];
  const parts = clean.split('/').filter(Boolean);
  const head = parts[0] || 'shelf';

  switch (head) {
    case 'shelf':
      return { name: 'shelf' };
    case 'composer':
      if (parts[2] === 'analysis' && parts[3]) {
        return { name: 'reader-analysis', composerId: parts[1], workId: parts[3] };
      }
      return { name: 'reader-catalog', composerId: parts[1] || 'monteverdi', workId: parts[2] };
    case 'work':
      return { name: 'work-article', workId: parts[1] || 'monteverdi-lamento-della-ninfa' };
    case 'ppt':
      return { name: 'ppt', pptId: parts[1] };
    case 'terms':
      return { name: 'terms', termId: parts[1] };
    case 'stories':
      return { name: 'stories', storyId: parts[1] };
    case 'about':
      return { name: 'about' };
    case 'purchases':
      return { name: 'purchases' };
    case 'admin':
      return { name: 'admin' };
    case 'studio':
      return { name: 'studio' };
    case 'motion-lab':
      return { name: 'motion-lab' };
    default:
      return { name: 'shelf' };
  }
}

export function routeToHash(r: RouteState): string {
  switch (r.name) {
    case 'shelf':
      return '#/shelf';
    case 'reader-catalog':
      return r.workId
        ? `#/composer/${r.composerId || 'monteverdi'}/${r.workId}`
        : `#/composer/${r.composerId || 'monteverdi'}`;
    case 'reader-analysis':
      return `#/composer/${r.composerId || 'monteverdi'}/analysis/${r.workId || 'monteverdi-lamento-della-ninfa'}`;
    case 'work-article':
      return `#/work/${r.workId || 'monteverdi-lamento-della-ninfa'}`;
    case 'ppt':
      return r.pptId ? `#/ppt/${r.pptId}` : '#/ppt';
    case 'terms':
      return r.termId ? `#/terms/${r.termId}` : '#/terms';
    case 'stories':
      return r.storyId ? `#/stories/${r.storyId}` : '#/stories';
    case 'about':
      return '#/about';
    case 'purchases':
      return '#/purchases';
    case 'admin':
      return '#/admin';
    case 'studio':
      return '#/studio';
    case 'motion-lab':
      return '#/motion-lab';
  }
}

export const RouterProvider: React.FC<{
  initialRoute?: RouteState;
  children: React.ReactNode;
}> = ({ initialRoute, children }) => {
  const [route, setRoute] = useState<RouteState>(() => {
    if (initialRoute) return initialRoute;
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'studio') return { name: 'studio' };
    if (viewParam === 'motion-lab') return { name: 'motion-lab' };
    return parseHashToRoute(window.location.hash);
  });

  const [session, setSession] = useState<ReaderSessionMemory>({
    era: 'all',
    composerId: 'monteverdi',
    workId: 'monteverdi-lamento-della-ninfa',
    scorePageIndex: 0,
    scoreZoom: 1,
    expandedGenrePinyin: null,
    catalogScrollTop: 0,
    lastTriggerWorkId: null,
    lastPptId: 'ppt-mh-1900',
    lastPptSlideIndex: 0,
    searchOpen: false,
  });

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    setRoute(next);
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  const updateSession = useCallback((patch: Partial<ReaderSessionMemory>) => {
    setSession((prev) => ({ ...prev, ...patch }));
  }, []);

  const openSearch = useCallback(() => setSession((prev) => ({ ...prev, searchOpen: true })), []);
  const closeSearch = useCallback(() => setSession((prev) => ({ ...prev, searchOpen: false })), []);

  const value = useMemo<RouterContextValue>(
    () => ({ route, navigate, session, updateSession, openSearch, closeSearch }),
    [route, navigate, session, updateSession, openSearch, closeSearch],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}
