import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { DEFAULT_LAYOUTS } from '../src/contracts/defaultLayouts';

describe('Dev 1 Style Mutation ↔ Dev 2 Interaction & Motion Resilience', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '#/shelf';
  });

  it('keeps all shelf & reader interactions 100% functional after heavily mutating Dev 1 layout coordinates, z-index, styles & injecting custom layers', () => {
    // Mutate shelf.layout.json as if Dev 1 drastically redesigned the page in Studio or via AI
    const mutatedShelf = structuredClone(DEFAULT_LAYOUTS.shelf);
    mutatedShelf.layers = mutatedShelf.layers.map((layer, idx) => ({
      ...layer,
      frame: {
        ...layer.frame,
        x: layer.frame.x + (idx % 2 === 0 ? 115 : -40),
        y: Math.max(10, layer.frame.y + 45),
        w: layer.frame.w + 30,
        zIndex: 40 - idx,
      },
      style: {
        ...layer.style,
        backgroundColor: layer.kind === 'button' ? '#8B261D' : layer.style.backgroundColor,
        color: layer.kind === 'button' ? '#FFFFFF' : layer.style.color,
        borderRadius: 20,
      },
    }));
    mutatedShelf.layers.push({
      id: 'dev1_extra_badge',
      name: '开发1自定义徽章',
      kind: 'text',
      visible: true,
      frame: { x: 40, y: 120, w: 220, h: 36, zIndex: 99 },
      style: { color: '#263E74', fontSize: 16 },
      content: { zh: 'DEV1_CUSTOM_BADGE', en: 'DEV1_CUSTOM_BADGE' },
    });

    window.localStorage.setItem('sloth_studio_layout_draft_v1_shelf', JSON.stringify(mutatedShelf));

    render(<App initialRoute={{ name: 'shelf' }} />);

    // 1. Custom Dev 1 layer renders directly with zero Dev 2 code changes
    expect(screen.getByText('DEV1_CUSTOM_BADGE')).toBeInTheDocument();

    // 2. Clicking next book button still advances chronologically Monteverdi -> Corelli -> Purcell despite moved coordinates
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Claudio Monteverdi');
    fireEvent.click(screen.getByTestId('shelf-next-btn'));
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Arcangelo Corelli');

    // 3. Clicking prev returns to Monteverdi
    fireEvent.click(screen.getByTestId('shelf-prev-btn'));
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Claudio Monteverdi');
  });

  it('renders Dev 2 Motion Lab in Neutral Wireframe mode and Chaos Layout mode without crashing', () => {
    render(<App initialRoute={{ name: 'motion-lab' }} />);
    expect(screen.getByTestId('dev2-motion-lab')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('skin-wireframe-btn'));
    expect(document.documentElement.dataset.skinMode).toBe('wireframe');

    fireEvent.click(screen.getByTestId('chaos-toggle-btn'));
    fireEvent.click(screen.getByTestId('shelf-next-btn'));
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Arcangelo Corelli');
  });

  it('expands book horizontally in-place on 1st spine click, opens seamlessly into Page 2 on 2nd cover click, and supports hierarchical ESC back navigation', async () => {
    const { container } = render(<App initialRoute={{ name: 'shelf' }} />);
    const getOrder = () =>
      Array.from(container.querySelectorAll('[data-book-id]')).map((el) => el.getAttribute('data-book-id'));

    const expectedChronoOrder = [
      'monteverdi',
      'corelli',
      'purcell',
      'couperin',
      'vivaldi',
      'telemann',
      'rameau',
      'handel',
      'bach',
      'scarlatti',
      'haydn',
      'mozart',
      'beethoven',
      'schubert',
      'chopin',
      'debussy',
      'ravel',
    ];
    expect(getOrder()).toEqual(expectedChronoOrder);
    // Strict rule: on initial load NO book is laid flat until a standing spine is explicitly clicked!
    expect(container.querySelectorAll('[data-book-role="front-cover"]').length).toBe(0);
    expect(container.querySelectorAll('[data-book-role="spine"]').length).toBe(17);

    // Selecting Classical in period dropdown OR clicking arrows glides carousel WITHOUT laying any book flat!
    fireEvent.click(screen.getByTestId('period-dropdown-btn'));
    const classicalOpt = container.querySelector('[data-period-option="classical"]');
    expect(classicalOpt).not.toBeNull();
    fireEvent.click(classicalOpt!);
    expect(getOrder()).toEqual(expectedChronoOrder);
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Joseph Haydn');
    expect(container.querySelectorAll('[data-book-role="front-cover"]').length).toBe(0);

    fireEvent.click(screen.getByTestId('shelf-next-btn'));
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Wolfgang Amadeus Mozart');
    expect(container.querySelectorAll('[data-book-role="front-cover"]').length).toBe(0);

    // Click 1 on Monteverdi standing spine -> ONLY now does Monteverdi expand horizontally IN PLACE!
    const monteverdiSpine = container.querySelector('[data-book-id="monteverdi"][data-book-role="spine"]');
    expect(monteverdiSpine).not.toBeNull();
    fireEvent.click(monteverdiSpine!);
    expect(getOrder()).toEqual(expectedChronoOrder);
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Claudio Monteverdi');
    expect(container.querySelector('[data-book-id="monteverdi"][data-book-role="front-cover"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-book-role="front-cover"]').length).toBe(1);
    expect(window.location.hash).toBe('#/shelf');

    // Non-spine navigation (next arrow) folds Monteverdi back upright instead of expanding Corelli!
    fireEvent.click(screen.getByTestId('shelf-next-btn'));
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Arcangelo Corelli');
    expect(container.querySelectorAll('[data-book-role="front-cover"]').length).toBe(0);

    // Re-click Monteverdi standing spine -> expands Monteverdi -> Click 2 on expanded cover -> opens Page 2 directly!
    fireEvent.click(container.querySelector('[data-book-id="monteverdi"][data-book-role="spine"]')!);
    const monteverdiCover = container.querySelector('[data-book-id="monteverdi"][data-book-role="front-cover"]');
    expect(monteverdiCover).not.toBeNull();
    fireEvent.click(monteverdiCover!);
    expect(window.location.hash).toContain('/composer/monteverdi');
    expect(container.querySelector('.sloth-page-transition-stage.is-book-unfolding')).not.toBeNull();
    await waitFor(
      () => {
        expect(container.querySelector('.sloth-paper-book-canvas')).not.toBeNull();
      },
      { timeout: 500 },
    );

    // Once transition finishes (~580ms), Page 2 is completely displayed and GPU paper stage is cleanly gone!
    await waitFor(
      () => {
        expect(container.querySelector('.sloth-paper-book-canvas')).toBeNull();
      },
      { timeout: 1500 },
    );
    expect(container.querySelector('[data-page-layout="reader-catalog"]')).not.toBeNull();

    // Pressing ESC from reader-catalog returns cleanly to parent page (#/shelf)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.location.hash).toBe('#/shelf');
    expect(screen.getByTestId('shelf-composer-name')).toHaveTextContent('Claudio Monteverdi');
  });

  it('navigates up the full hierarchy on ESC: work-article -> reader-analysis -> reader-catalog -> shelf', () => {
    render(<App initialRoute={{ name: 'work-article', workId: 'monteverdi-lamento-della-ninfa' }} />);
    expect(window.location.hash === '#/shelf' || document.querySelector('[data-page-layout="work-article"]') !== null).toBe(true);

    // Level 3 -> Level 2 (reader-analysis)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.location.hash).toContain('/composer/monteverdi/analysis/monteverdi-lamento-della-ninfa');

    // Level 2 -> Level 1 (reader-catalog)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.location.hash).toContain('/composer/monteverdi');
    expect(window.location.hash).not.toContain('/analysis/');

    // Level 1 -> Level 0 (shelf)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.location.hash).toBe('#/shelf');
  });
});
