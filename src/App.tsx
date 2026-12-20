import React, { useEffect, useRef } from 'react';
import { FooterUtilityBar } from './components/FooterUtilityBar';
import { GlobalHeader } from './components/GlobalHeader';
import { LayoutProvider } from './contracts/layoutStore';
import { DataProvider, useData } from './data/dataStore';
import { I18nProvider } from './i18n/i18n';
import { MotionLabPage } from './motion-lab/MotionLabPage';
import { BookOpenPaperCanvas } from './motion/BookOpenPaperCanvas';
import { MotionProvider, useMotion } from './motion/MotionContext';
import { AboutPage } from './pages/AboutPage';
import { AdminCmsPage } from './pages/AdminCmsPage';
import { PptPage } from './pages/PptPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { ReaderPage } from './pages/ReaderPage';
import { ShelfPage } from './pages/ShelfPage';
import { StoriesPage } from './pages/StoriesPage';
import { TermsPage } from './pages/TermsPage';
import { WorkArticlePage } from './pages/WorkArticlePage';
import { RouterProvider, useRouter, type RouteState } from './router/RouterContext';
import { StudioPage } from './studio/StudioPage';

const AppShell: React.FC = () => {
  const { route, navigate, session, closeSearch } = useRouter();
  const { data } = useData();
  const { bookTransition } = useMotion();
  const isWorkspaceTool = route.name === 'studio' || route.name === 'motion-lab';
  const isReaderRoute = route.name === 'reader-catalog' || route.name === 'reader-analysis';
  const isBookUnfolding = bookTransition.active && isReaderRoute;
  const isBookRunning = isBookUnfolding && bookTransition.phase === 'running';
  const isBookPreparing = isBookUnfolding && bookTransition.phase === 'preparing';
  const livePageRef = useRef<HTMLDivElement | null>(null);

  // Global ESC hierarchical back navigation: closes open modals first, otherwise returns one level up!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;

      // Priority 1: Close global search modal
      if (session.searchOpen) {
        e.preventDefault();
        closeSearch();
        return;
      }

      // Priority 2: Close any open modal / fullscreen score / slide preview lightbox first
      const openBackdrop = document.querySelector('[role="dialog"].sloth-modal-backdrop') as HTMLElement | null;
      if (openBackdrop) {
        e.preventDefault();
        openBackdrop.click();
        return;
      }

      // Avoid hijacking ESC while user is editing inside form fields (blur field instead)
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        activeEl?.blur();
        return;
      }

      // Priority 3: Navigate cleanly up one hierarchical page level
      if (route.name === 'shelf') return;
      e.preventDefault();

      if (route.name === 'work-article') {
        const work = data.works.find((w) => w.id === route.workId);
        const targetComposerId = work?.composerId || session.composerId || 'ravel';
        const targetWorkId = work?.id || route.workId || session.workId;
        if (targetWorkId) {
          navigate({ name: 'reader-analysis', composerId: targetComposerId, workId: targetWorkId });
        } else {
          navigate({ name: 'reader-catalog', composerId: targetComposerId });
        }
        return;
      }

      if (route.name === 'reader-analysis') {
        navigate({
          name: 'reader-catalog',
          composerId: route.composerId || session.composerId || 'ravel',
          workId: route.workId || session.workId,
        });
        return;
      }

      // reader-catalog, ppt, terms, stories, about, purchases, admin, studio, motion-lab -> back to bookshelf home
      navigate({ name: 'shelf' });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeSearch, data.works, navigate, route, session.composerId, session.searchOpen, session.workId]);

  return (
    <div className={`sloth-app-root ${isBookUnfolding ? 'is-book-transitioning' : ''}`}>
      {/* Frozen Page 1 Shelf behind the opening book so the clicked book lifts directly out of its real slot! */}
      {isBookUnfolding && (
        <div
          className="sloth-transition-shelf-underlay"
          aria-hidden="true"
          style={{ '--open-dur': `${bookTransition.durationMs}ms` } as React.CSSProperties}
        >
          <GlobalHeader forceShelfMode />
          <ShelfPage
            isTransitionUnderlay
            frozenComposerId={bookTransition.underlayActiveComposerId ?? bookTransition.composerId}
            frozenExpandedBookId={bookTransition.underlayActiveComposerId}
          />
        </div>
      )}

      {/* Active Page Stage: 100% GPU-composited single-turn curved cover opening directly into live Page 2 */}
      <div
        className={`sloth-page-transition-stage ${isBookUnfolding ? 'is-book-unfolding' : ''} ${
          isBookPreparing ? 'is-book-preparing' : ''
        } ${isBookRunning ? 'is-book-running' : ''}`}
        style={
          isBookUnfolding
            ? ({
                '--open-dur': `${bookTransition.durationMs}ms`,
                '--book-start-dx': `${bookTransition.startDx}px`,
                '--book-start-dy': `${bookTransition.startDy}px`,
                '--book-start-scale': String(bookTransition.startScale),
              } as React.CSSProperties)
            : undefined
        }
      >
        <div
          ref={livePageRef}
          className={`sloth-page-live-inner ${isBookUnfolding ? 'is-book-unfolding' : ''} ${
            isBookRunning ? 'is-book-running' : ''
          }`}
        >
          {!isWorkspaceTool && <GlobalHeader />}

          {route.name === 'shelf' && <ShelfPage />}
          {isReaderRoute && <ReaderPage />}
          {route.name === 'work-article' && <WorkArticlePage />}
          {route.name === 'ppt' && <PptPage />}
          {route.name === 'terms' && <TermsPage />}
          {route.name === 'stories' && <StoriesPage />}
          {route.name === 'about' && <AboutPage />}
          {route.name === 'purchases' && <PurchasesPage />}
          {route.name === 'admin' && <AdminCmsPage />}
          {route.name === 'studio' && <StudioPage />}
          {route.name === 'motion-lab' && <MotionLabPage />}
        </div>

        {/* Single-draw-call WebGL 48x24 continuous curved real-paper cover (<0.2ms/frame GPU!) */}
        {isBookRunning && <BookOpenPaperCanvas livePageRef={livePageRef} />}
      </div>

      {!isWorkspaceTool && !isBookUnfolding && <FooterUtilityBar />}
    </div>
  );
};

export const App: React.FC<{ initialRoute?: RouteState }> = ({ initialRoute }) => (
  <I18nProvider>
    <LayoutProvider>
      <DataProvider>
        <MotionProvider>
          <RouterProvider initialRoute={initialRoute}>
            <AppShell />
          </RouterProvider>
        </MotionProvider>
      </DataProvider>
    </LayoutProvider>
  </I18nProvider>
);

export default App;
