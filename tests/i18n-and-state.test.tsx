import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { SEED_DATA } from '../src/data/seedData';

describe('PRD Real Content, Form Table & Bilingual Preservation (Monteverdi)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('contains ONLY the real Monteverdi work (all AI demo works deleted) and renders Background + 3-part Form Table + 3 Analysis sections', () => {
    expect(SEED_DATA.works).toHaveLength(1);
    expect(SEED_DATA.works[0].id).toBe('monteverdi-lamento-della-ninfa');
    expect(SEED_DATA.works[0].score?.totalPages).toBe(6);

    render(
      <App
        initialRoute={{
          name: 'reader-analysis',
          composerId: 'monteverdi',
          workId: 'monteverdi-lamento-della-ninfa',
        }}
      />,
    );

    expect(screen.getByTestId('work-background-section')).toBeInTheDocument();
    expect(screen.getByText(/提倡第二实践（Seconda Pratica）/)).toBeInTheDocument();
    expect(screen.getByTestId('work-form-table')).toBeInTheDocument();
    expect(screen.getByText('Prima parte')).toBeInTheDocument();
    expect(screen.getByText('Seconda parte')).toBeInTheDocument();
    expect(screen.getByText('Terza parte')).toBeInTheDocument();
    expect(screen.getByText(/男声三重唱，叙述故事背景/)).toBeInTheDocument();
    expect(screen.getByText(/女高音哀歌、男声评论及固定低音/)).toBeInTheDocument();
    expect(screen.getByText(/1\. Concertato Madrigal（协奏式牧歌）/)).toBeInTheDocument();
    expect(screen.getByText(/2\. Basso Ostinato（固定低音）/)).toBeInTheDocument();
    expect(screen.getByText(/3\. Text Painting（歌词描绘）/)).toBeInTheDocument();
  });

  it('preserves Italian original poetry and active work while switching language on Lamento della ninfa', () => {
    render(
      <App
        initialRoute={{
          name: 'reader-analysis',
          composerId: 'monteverdi',
          workId: 'monteverdi-lamento-della-ninfa',
        }}
      />,
    );

    expect(screen.getAllByTestId('art-song-lyrics').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Perché di lui mi struggo, tutt’orgoglioso sta,/)).toBeInTheDocument();
    expect(screen.getByText(/为何我为他如此痛苦憔悴，他却依旧满怀傲慢，/)).toBeInTheDocument();

    // Switch to English: Italian original remains, translation updates to English, same work stays mounted!
    fireEvent.click(screen.getByTestId('lang-toggle-btn'));
    expect(screen.getByText(/Perché di lui mi struggo, tutt’orgoglioso sta,/)).toBeInTheDocument();
    expect(screen.getByText(/I am destroying myself because of him/)).toBeInTheDocument();
  });

  it('hides linked works section completely for zero-linked thematic PPT (Music History around 1900)', () => {
    render(<App initialRoute={{ name: 'ppt', pptId: 'ppt-mh-1900' }} />);
    expect(screen.queryByTestId('ppt-linked-works')).not.toBeInTheDocument();
  });
});
