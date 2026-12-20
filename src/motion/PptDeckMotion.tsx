import React, { useState } from 'react';
import { getPptSlideDataUri } from '../assets/pptSlides';
import type { PptDeck } from '../data/types';
import { useI18n } from '../i18n/i18n';
import { useMotion } from './MotionContext';

interface PptDeckMotionProps {
  deck: PptDeck;
  activeSlideIndex: number;
  onSelectSlideIndex: (idx: number) => void;
  isWireframe?: boolean;
}

/**
 * M09: Landscape Slide Stack with 2 trailing paper edges behind active top slide,
 * smooth top-sheet transition on chapter/thumbnail switch, and zoom lightbox.
 */
export const PptDeckMotion: React.FC<PptDeckMotionProps> = ({
  deck,
  activeSlideIndex,
  onSelectSlideIndex,
  isWireframe = false,
}) => {
  const { t } = useI18n();
  const { scaledMs, recordMotion } = useMotion();
  const [zoomed, setZoomed] = useState(false);

  const previewSet = new Set(deck.previewSlides);
  const openSlides = deck.slides.filter((s) => previewSet.has(s.slideNumber));
  const safeIdx = Math.min(activeSlideIndex, Math.max(0, openSlides.length - 1));
  const currentSlide = openSlides[safeIdx] ?? deck.slides[0];

  if (!currentSlide) {
    return <div style={{ padding: 24 }}>{t('暂无开放样页', 'No preview slides available')}</div>;
  }

  const uri = getPptSlideDataUri(
    currentSlide.svgKey,
    currentSlide.title,
    currentSlide.subtitle,
    currentSlide.slideNumber,
    deck.totalSlides,
  );

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Landscape stacked slides with 2 visible trailing paper edges (Design Doc Sec 05) */}
      <div style={{ position: 'relative', flex: 1, minHeight: 280, paddingRight: 22, paddingBottom: 14 }}>
        {/* 2nd back paper sheet */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '14px 0 0 22px',
            background: isWireframe ? '#CBD5E1' : '#EDE4DA',
            border: '1px solid #D8CBBF',
            borderRadius: 6,
          }}
        />
        {/* 1st back paper sheet */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '7px 11px 7px 11px',
            background: isWireframe ? '#E2E8F0' : '#F5EEE6',
            border: '1px solid #DDD1C5',
            borderRadius: 6,
          }}
        />
        {/* Active top landscape slide */}
        <button
          type="button"
          onClick={() => {
            setZoomed(true);
            recordMotion('M09', `Zoom PPT slide #${currentSlide.slideNumber}`, scaledMs(220), 'ppt.slideStack');
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            padding: 0,
            border: '1px solid #D5C8BB',
            borderRadius: 6,
            overflow: 'hidden',
            background: isWireframe ? '#F8FAFC' : '#FBF7F2',
            boxShadow: isWireframe ? 'none' : '0 14px 28px rgba(36, 28, 20, 0.12)',
            cursor: 'zoom-in',
            transition: `transform ${scaledMs(260)}ms cubic-bezier(0.22, 0.85, 0.32, 1)`,
          }}
          title={t('点击放大查看样页', 'Click to enlarge preview slide')}
        >
          {isWireframe ? (
            <div style={{ padding: 28, textAlign: 'left', color: '#1E293B' }}>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{currentSlide.title}</div>
              <div style={{ marginTop: 8 }}>{currentSlide.subtitle}</div>
              <div style={{ marginTop: 14, fontSize: 12, color: '#64748B' }}>
                [M09 Slide Stack · Slide {currentSlide.slideNumber} / {deck.totalSlides}]
              </div>
            </div>
          ) : (
            <img
              key={`${deck.id}-${currentSlide.slideNumber}`}
              src={uri}
              alt={currentSlide.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                animation: `slothSlideSwap ${scaledMs(260)}ms ease-out`,
              }}
            />
          )}
        </button>
      </div>

      {/* Preview slide thumbnail strip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflowX: 'auto', paddingBottom: 2 }}>
        {openSlides.map((slide, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={slide.slideNumber}
              type="button"
              onClick={() => {
                onSelectSlideIndex(idx);
                recordMotion('M09', `Switch PPT slide → #${slide.slideNumber}`, scaledMs(240), 'ppt.slideStack');
              }}
              style={{
                padding: '6px 12px',
                borderRadius: 5,
                border: active ? '1.5px solid #263E74' : '1px solid #DDD2C7',
                background: active ? '#E6EFFC' : '#FFFFFF',
                color: active ? '#1E3A6D' : '#3E3833',
                fontSize: 13,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {t(`样页 ${slide.slideNumber}`, `Slide ${slide.slideNumber}`)}
              {slide.exampleTag ? ` · ${slide.exampleTag}` : ''}
            </button>
          );
        })}
        <span style={{ fontSize: 12, color: '#6B645E', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
          {t(
            `公开 ${openSlides.length} / 共 ${deck.totalSlides} 页`,
            `Preview ${openSlides.length} / ${deck.totalSlides} slides`,
          )}
        </span>
      </div>

      {/* Zoom lightbox */}
      {zoomed && (
        <div
          className="sloth-modal-backdrop"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(960px, 92vw)',
              background: '#FEFAF7',
              borderRadius: 10,
              padding: 18,
              boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong>
                {currentSlide.title} ({currentSlide.slideNumber} / {deck.totalSlides})
              </strong>
              <button type="button" className="sloth-subtle-btn" onClick={() => setZoomed(false)}>
                {t('关闭', 'Close')} ✕
              </button>
            </div>
            <img src={uri} alt={currentSlide.title} style={{ width: '100%', height: 'auto', borderRadius: 6 }} />
          </div>
        </div>
      )}
    </div>
  );
};
