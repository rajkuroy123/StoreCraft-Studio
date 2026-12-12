import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ShowcaseTemplate, SlideConfig } from '../types';
import { TEMPLATES } from '../presets/templates';
import { STORE_FORMATS } from '../presets/storeFormats';
import { SlideCanvas } from './SlideCanvas';

const PREVIEW_SLIDES_BY_TEMPLATE: Record<string, SlideConfig[]> = Object.fromEntries(
  TEMPLATES.map((tpl) => [
    tpl.id,
    tpl.slides.map((s, idx) => ({ ...s, id: `${tpl.id}-preview-${idx}` })),
  ])
);

interface TemplatesModalProps {
  isOpen: boolean;
  activeTemplateId: string;
  onClose: () => void;
  onSelectTemplate: (template: ShowcaseTemplate) => void;
}

const CATEGORIES = ['All', 'App Store', 'Play Store', 'Universal', 'Feature Graphic'] as const;

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  isOpen,
  activeTemplateId,
  onClose,
  onSelectTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>('All');
  const [rendered, setRendered] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      setClosing(false);
    } else if (rendered) {
      setClosing(true);
      const t = setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 170);
      return () => clearTimeout(t);
    }
  }, [isOpen, rendered]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (gridRef.current) gridRef.current.scrollTop = 0;
  }, [selectedCategory]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return TEMPLATES;
    return TEMPLATES.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  const catIndex = CATEGORIES.indexOf(selectedCategory);

  if (!rendered) return null;

  return (
    <div
      className={`apple-sheet-backdrop ${closing ? 'closing' : 'opening'}`}
      onClick={onClose}
    >
      <div
        className={`apple-sheet templates-sheet ${closing ? 'closing' : 'opening'}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Templates Gallery"
      >
        <div className="sheet-header">
          <div className="sheet-header-left">
            <button
              className="mac-close-btn"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close"
            >
              <X size={14} />
            </button>
            <div>
              <h2>Templates</h2>
              <p>Pick a layout pack to start</p>
            </div>
          </div>

          <div className="apple-segmented-control compact">
            <div
              className="segmented-thumb"
              style={{
                width: `calc((100% - 6px) / ${CATEGORIES.length})`,
                transform: `translateX(${catIndex * 100}%)`,
              }}
            />
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={selectedCategory === cat ? 'active' : ''}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={gridRef}
          className="templates-gallery-grid"
        >
          {filtered.map((tpl) => {
            const fmt =
              STORE_FORMATS.find((f) => f.id === tpl.recommendedFormatId) ??
              STORE_FORMATS[0];
            const isCurrent = tpl.id === activeTemplateId;
            const previewW = fmt.isLandscape ? 1024 : 720;
            const previewH = fmt.isLandscape
              ? 500
              : Math.round(720 * (fmt.height / fmt.width));
            const previewSlides = PREVIEW_SLIDES_BY_TEMPLATE[tpl.id] ?? [];
            const shownSlides = fmt.isLandscape
              ? previewSlides.slice(0, 1)
              : previewSlides.slice(0, 3);
            const fanCount = shownSlides.length;

            return (
              <button
                key={tpl.id}
                type="button"
                className={`tpl-gallery-card ${isCurrent ? 'selected' : ''}`}
                onClick={() => onSelectTemplate(tpl)}
              >
                <div className="tpl-stage-box">
                  <div className={`tpl-fan count-${fanCount}`}>
                    {shownSlides.map((s, idx) => (
                      <div
                        key={s.id}
                        className={`tpl-fan-slide idx-${idx} ${
                          fmt.isLandscape ? 'landscape' : ''
                        }`}
                      >
                        <SlideCanvas
                          slide={s}
                          width={previewW}
                          height={previewH}
                          slideIndex={idx}
                          totalSlides={tpl.slides.length}
                          panoramicBg={tpl.panoramicBg}
                          maxRenderWidth={fmt.isLandscape ? 420 : 320}
                          className="tpl-fan-canvas"
                        />
                      </div>
                    ))}
                  </div>
                  {isCurrent && (
                    <span className="tpl-current-badge">
                      <Check size={11} /> Active
                    </span>
                  )}
                </div>

                <div className="tpl-meta">
                  <div className="tpl-meta-head">
                    <strong>{tpl.name}</strong>
                    <span className="tpl-dim-tag">{tpl.slides.length} slides</span>
                  </div>
                  <div className="tpl-meta-sub">
                    <span>{tpl.tags.slice(0, 2).join(' · ')}</span>
                    <span className="tpl-dim-tag">
                      {fmt.width}×{fmt.height}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
