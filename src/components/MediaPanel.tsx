import React, { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, Upload, X } from 'lucide-react';
import { MediaItem, MockScreenId, SlideConfig } from '../types';
import { drawMockScreen } from '../presets/mockScreens';
import { MEDIA_DRAG_MIME } from '../utils/media';

interface MediaPanelProps {
  slide: SlideConfig;
  mediaLibrary: MediaItem[];
  onChange: (patch: Partial<SlideConfig>) => void;
  onAddMediaFiles: (
    files: FileList | File[],
    assignToSlot?: 'primary' | 'secondary'
  ) => void;
  onRemoveMediaItem: (mediaId: string) => void;
  onAutoFillMediaToSlides: () => void;
}

const MOCK_SCREENS: { id: MockScreenId; label: string }[] = [
  { id: 'fintech', label: 'Fintech' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'ai_chat', label: 'AI Chat' },
  { id: 'music', label: 'Music' },
  { id: 'analytics', label: 'Tasks' },
  { id: 'travel', label: 'Travel' },
];

const DemoScreenThumb: React.FC<{ screenId: MockScreenId }> = ({ screenId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 140;
    canvas.height = 280;
    drawMockScreen(ctx, screenId, 140, 280);
  }, [screenId]);

  return <canvas ref={ref} className="demo-thumb-canvas" />;
};

export const MediaPanel: React.FC<MediaPanelProps> = ({
  slide,
  mediaLibrary,
  onChange,
  onAddMediaFiles,
  onRemoveMediaItem,
  onAutoFillMediaToSlides,
}) => {
  const [targetSlot, setTargetSlot] = useState<'primary' | 'secondary'>('primary');
  const [isDropHover, setIsDropHover] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const hasSecondarySlot =
    slide.layout === 'dual_overlap' || slide.layout === 'feature_banner';
  const activeSlot: 'primary' | 'secondary' = hasSecondarySlot
    ? targetSlot
    : 'primary';

  const assignMediaUrl = (dataUrl: string) => {
    if (activeSlot === 'secondary') {
      onChange({ secondaryImage: dataUrl });
    } else {
      onChange({ primaryImage: dataUrl });
    }
  };

  const assignDemoScreen = (screenId: MockScreenId) => {
    if (activeSlot === 'secondary') {
      onChange({ secondaryImage: null, secondaryMockScreen: screenId });
    } else {
      onChange({ primaryImage: null, mockScreen: screenId });
    }
  };

  const handleMediaDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDropHover(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddMediaFiles(e.dataTransfer.files, activeSlot);
    }
  };

  return (
    <aside className="apple-media-panel" aria-label="Media Library">
      <div className="media-panel-header">
        <span className="media-panel-title">Media</span>
        {mediaLibrary.length > 1 && (
          <button
            className="apple-link-btn"
            onClick={onAutoFillMediaToSlides}
            title="Fill slides 1..N with your uploaded screenshots"
          >
            <Sparkles size={11} /> Auto-fill
          </button>
        )}
      </div>

      <div className="media-panel-body">
        <section className="inspector-section">
          <input
            ref={mediaInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onAddMediaFiles(e.target.files, activeSlot);
                e.target.value = '';
              }
            }}
          />

          <div
            className={`media-dropzone ${isDropHover ? 'drag-over' : ''}`}
            onClick={() => mediaInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDropHover(true);
            }}
            onDragLeave={() => setIsDropHover(false)}
            onDrop={handleMediaDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                mediaInputRef.current?.click();
              }
            }}
          >
            <div className="dropzone-icon">
              <Upload size={15} />
            </div>
            <div className="dropzone-copy">
              <strong>Drop screenshots</strong>
              <span>or click to upload</span>
            </div>
          </div>

          {hasSecondarySlot && (
            <div className="target-slot-row">
              <span className="apple-label" style={{ margin: 0 }}>
                Target
              </span>
              <div className="apple-icon-segment">
                <button
                  className={activeSlot === 'primary' ? 'active' : ''}
                  onClick={() => setTargetSlot('primary')}
                >
                  Screen 1
                </button>
                <button
                  className={activeSlot === 'secondary' ? 'active' : ''}
                  onClick={() => setTargetSlot('secondary')}
                >
                  Screen 2
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="inspector-section">
          <div className="section-heading-row">
            <div className="section-heading">
              Uploads ({mediaLibrary.length})
            </div>
            <div className="apple-icon-segment">
              <button
                className={slide.imageFit === 'cover' ? 'active' : ''}
                onClick={() => onChange({ imageFit: 'cover' })}
              >
                Fill
              </button>
              <button
                className={slide.imageFit === 'contain' ? 'active' : ''}
                onClick={() => onChange({ imageFit: 'contain' })}
              >
                Fit
              </button>
            </div>
          </div>

          {mediaLibrary.length === 0 ? (
            <p className="empty-state-copy">
              Drop screenshots above, then click or drag any item onto a slide.
            </p>
          ) : (
            <div className="media-library-grid">
              {mediaLibrary.map((item) => {
                const isPrimary = slide.primaryImage === item.dataUrl;
                const isSecondary =
                  hasSecondarySlot && slide.secondaryImage === item.dataUrl;
                const isSelected =
                  activeSlot === 'primary' ? isPrimary : isSecondary;

                return (
                  <div
                    key={item.id}
                    className={`media-tile ${isSelected ? 'selected' : ''} ${
                      isPrimary || isSecondary ? 'in-use' : ''
                    }`}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'copy';
                      e.dataTransfer.setData(
                        MEDIA_DRAG_MIME,
                        JSON.stringify({ id: item.id, dataUrl: item.dataUrl })
                      );
                    }}
                    onClick={() => assignMediaUrl(item.dataUrl)}
                    title={`${item.name} — click to apply or drag onto any slide`}
                  >
                    <div className="media-tile-thumb">
                      <img src={item.dataUrl} alt={item.name} draggable={false} />
                      {(isPrimary || isSecondary) && (
                        <span className="media-active-pill">
                          <Check size={10} />
                          {hasSecondarySlot
                            ? isPrimary && isSecondary
                              ? '1 & 2'
                              : isPrimary
                              ? '#1'
                              : '#2'
                            : 'Used'}
                        </span>
                      )}
                      <button
                        type="button"
                        className="media-remove-btn"
                        title="Remove from media library"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveMediaItem(item.id);
                        }}
                      >
                        <X size={11} />
                      </button>
                    </div>
                    <div className="media-tile-meta">
                      <strong>{item.name}</strong>
                      {item.width > 0 && (
                        <span>
                          {item.width}×{item.height}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="inspector-section">
          <div className="section-heading">Demo Screens</div>
          <div className="demo-screens-grid">
            {MOCK_SCREENS.map((ms) => {
              const isUsed =
                activeSlot === 'secondary'
                  ? !slide.secondaryImage && slide.secondaryMockScreen === ms.id
                  : !slide.primaryImage && slide.mockScreen === ms.id;

              return (
                <button
                  key={ms.id}
                  className={`demo-screen-tile ${isUsed ? 'selected' : ''}`}
                  onClick={() => assignDemoScreen(ms.id)}
                >
                  <div className="demo-thumb-box">
                    <DemoScreenThumb screenId={ms.id} />
                  </div>
                  <span>{ms.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
