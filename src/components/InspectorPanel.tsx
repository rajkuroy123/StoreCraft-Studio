import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  CopyCheck,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  BackgroundPattern,
  BackgroundType,
  BadgeIcon,
  DeviceFinish,
  DeviceFrameType,
  FloatingBadge,
  SlideConfig,
  SlideLayout,
} from '../types';
import { FONT_OPTIONS } from '../presets/storeFormats';
import { animateSpring } from '../utils/physics';

interface InspectorPanelProps {
  slide: SlideConfig;
  onChange: (patch: Partial<SlideConfig>) => void;
  onApplyStyleToAll: () => void;
}

type InspectorTab = 'content' | 'device' | 'backdrop' | 'badges';

const TABS: { id: InspectorTab; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'device', label: 'Device' },
  { id: 'backdrop', label: 'Style' },
  { id: 'badges', label: 'Badges' },
];

const LAYOUT_OPTIONS: { id: SlideLayout; label: string }[] = [
  { id: 'top_text', label: 'Top Text' },
  { id: 'bottom_text', label: 'Bottom Text' },
  { id: 'tilted_left', label: 'Tilt Left' },
  { id: 'tilted_right', label: 'Tilt Right' },
  { id: 'dual_overlap', label: 'Dual Phones' },
  { id: 'zoom_bleed', label: 'Zoom Bleed' },
  { id: 'feature_banner', label: 'Banner Split' },
];

const DEVICE_FRAMES: { id: DeviceFrameType; label: string }[] = [
  { id: 'iphone_16_pro', label: 'iPhone 16 Pro' },
  { id: 'iphone_classic', label: 'iPhone Notch' },
  { id: 'android_pixel', label: 'Android Pixel' },
  { id: 'ipad_pro', label: 'iPad Pro 13"' },
  { id: 'frameless', label: 'Frameless' },
  { id: 'none', label: 'Raw Screen' },
];

const DEVICE_FINISHES: { id: DeviceFinish; label: string; hex: string }[] = [
  { id: 'space_black', label: 'Space Black', hex: '#1c1c1e' },
  { id: 'natural_titanium', label: 'Natural Titanium', hex: '#8e8e93' },
  { id: 'silver', label: 'Silver', hex: '#e5e5ea' },
  { id: 'gold', label: 'Desert Gold', hex: '#dec19b' },
  { id: 'white', label: 'Ceramic White', hex: '#ffffff' },
];

const BG_TYPES: { id: BackgroundType; label: string }[] = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'linear', label: 'Linear' },
  { id: 'radial', label: 'Radial' },
  { id: 'solid', label: 'Solid' },
];

const PATTERNS: { id: BackgroundPattern; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'grid', label: 'Grid' },
  { id: 'dots', label: 'Dots' },
  { id: 'orbs', label: 'Orbs' },
  { id: 'diagonal', label: 'Stripes' },
];

const BADGE_ICONS: { id: BadgeIcon; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'sparkles', label: 'Spark' },
  { id: 'shield', label: 'Shield' },
  { id: 'zap', label: 'Bolt' },
  { id: 'award', label: 'Award' },
  { id: 'check', label: 'Check' },
  { id: 'none', label: 'None' },
];

function ColorWell({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#007aff';
  return (
    <div className="apple-color-well">
      <span className="apple-color-label">{label}</span>
      <div className="apple-color-control">
        <label className="apple-swatch-circle" style={{ backgroundColor: value }}>
          <input
            type="color"
            value={safeHex}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          aria-label={label}
        />
      </div>
    </div>
  );
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  slide,
  onChange,
  onApplyStyleToAll,
}) => {
  const [tab, setTab] = useState<InspectorTab>('content');
  const [tabDir, setTabDir] = useState<1 | -1>(1);
  const resetStopsRef = useRef<(() => void)[]>([]);

  const tabIndex = TABS.findIndex((t) => t.id === tab);

  const handleSelectTab = (nextTab: InspectorTab) => {
    const nextIdx = TABS.findIndex((t) => t.id === nextTab);
    setTabDir(nextIdx >= tabIndex ? 1 : -1);
    setTab(nextTab);
  };

  const handleResetTransform = () => {
    resetStopsRef.current.forEach((stop) => stop());
    resetStopsRef.current = [
      animateSpring({
        from: slide.deviceScale,
        to: 1,
        response: 0.28,
        onUpdate: (v) => onChange({ deviceScale: Math.round(v * 100) / 100 }),
      }),
      animateSpring({
        from: slide.deviceRotation,
        to: 0,
        response: 0.28,
        onUpdate: (v) => onChange({ deviceRotation: Math.round(v) }),
      }),
      animateSpring({
        from: slide.deviceOffsetX,
        to: 0,
        response: 0.28,
        onUpdate: (v) => onChange({ deviceOffsetX: Math.round(v * 10) / 10 }),
      }),
      animateSpring({
        from: slide.deviceOffsetY,
        to: 4,
        response: 0.28,
        onUpdate: (v) => onChange({ deviceOffsetY: Math.round(v * 10) / 10 }),
      }),
    ];
  };

  const handleLayoutChange = (layout: SlideLayout) => {
    const patch: Partial<SlideConfig> = { layout };
    if (layout === 'top_text') {
      patch.deviceRotation = 0;
      patch.deviceOffsetX = 0;
      patch.deviceOffsetY = 4;
      patch.deviceScale = 1.0;
    } else if (layout === 'bottom_text') {
      patch.deviceRotation = 0;
      patch.deviceOffsetX = 0;
      patch.deviceOffsetY = -2;
      patch.deviceScale = 0.96;
    } else if (layout === 'tilted_left') {
      patch.deviceRotation = -10;
      patch.deviceOffsetX = 2;
      patch.deviceOffsetY = 5;
      patch.deviceScale = 0.98;
    } else if (layout === 'tilted_right') {
      patch.deviceRotation = 10;
      patch.deviceOffsetX = -2;
      patch.deviceOffsetY = 5;
      patch.deviceScale = 0.98;
    } else if (layout === 'dual_overlap') {
      patch.deviceRotation = 0;
      patch.deviceOffsetX = 0;
      patch.deviceOffsetY = 4;
      patch.deviceScale = 0.96;
    } else if (layout === 'zoom_bleed') {
      patch.deviceRotation = 0;
      patch.deviceOffsetX = 0;
      patch.deviceOffsetY = 10;
      patch.deviceScale = 1.18;
    } else if (layout === 'feature_banner') {
      patch.deviceRotation = -8;
      patch.deviceOffsetX = 0;
      patch.deviceOffsetY = 0;
      patch.deviceScale = 1.0;
      patch.textAlign = 'left';
    }
    onChange(patch);
  };

  const addBadge = () => {
    const newBadge: FloatingBadge = {
      id: `badge-${Date.now()}`,
      text: '4.9 ★ App Store',
      icon: 'star',
      x: 24,
      y: 42,
      style: 'glass',
      color: 'rgba(255,255,255,0.18)',
      textColor: '#ffffff',
    };
    onChange({ badges: [...slide.badges, newBadge] });
  };

  const updateBadge = (id: string, patch: Partial<FloatingBadge>) => {
    onChange({
      badges: slide.badges.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const removeBadge = (id: string) => {
    onChange({ badges: slide.badges.filter((b) => b.id !== id) });
  };

  return (
    <aside className="apple-inspector">
      <div className="inspector-header">
        <div
          className="apple-segmented-control full-width"
          role="tablist"
          aria-label="Inspector Sections"
        >
          <div
            className="segmented-thumb"
            style={{
              width: `calc((100% - 6px) / ${TABS.length})`,
              transform: `translateX(${tabIndex * 100}%)`,
            }}
          />
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => handleSelectTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="inspector-body">
        <div
          key={tab}
          className={`inspector-tab-pane ${tabDir > 0 ? 'dir-next' : 'dir-prev'}`}
        >
          {tab === 'content' && (
            <>
              <section className="inspector-section">
                <div className="section-heading">Composition</div>
                <div className="pill-choice-grid">
                  {LAYOUT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`choice-pill ${slide.layout === opt.id ? 'active' : ''}`}
                      onClick={() => handleLayoutChange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading">Text</div>

                <div className="field-stack">
                  <label className="apple-label">Slide Name</label>
                  <input
                    type="text"
                    className="apple-input"
                    value={slide.label}
                    onChange={(e) => onChange({ label: e.target.value })}
                  />
                </div>

                <div className="field-stack">
                  <label className="apple-label">Eyebrow Tag</label>
                  <input
                    type="text"
                    className="apple-input"
                    placeholder="Optional pill label"
                    value={slide.eyebrow}
                    onChange={(e) => onChange({ eyebrow: e.target.value })}
                  />
                </div>

                <div className="field-stack">
                  <div className="label-row">
                    <label className="apple-label">Headline</label>
                    <span className="label-hint">*word* for accent</span>
                  </div>
                  <textarea
                    rows={2}
                    className="apple-textarea"
                    value={slide.headline}
                    onChange={(e) => onChange({ headline: e.target.value })}
                  />
                </div>

                <div className="field-stack">
                  <label className="apple-label">Subtitle</label>
                  <textarea
                    rows={2}
                    className="apple-textarea"
                    value={slide.subtitle}
                    onChange={(e) => onChange({ subtitle: e.target.value })}
                  />
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading">Typography</div>
                <div className="field-stack">
                  <select
                    className="apple-select"
                    value={slide.fontFamily}
                    onChange={(e) => onChange({ fontFamily: e.target.value })}
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="inline-controls-row">
                  <div className="apple-icon-segment">
                    <button
                      className={slide.textAlign === 'left' ? 'active' : ''}
                      onClick={() => onChange({ textAlign: 'left' })}
                      title="Align Left"
                    >
                      <AlignLeft size={14} />
                    </button>
                    <button
                      className={slide.textAlign === 'center' ? 'active' : ''}
                      onClick={() => onChange({ textAlign: 'center' })}
                      title="Align Center"
                    >
                      <AlignCenter size={14} />
                    </button>
                    <button
                      className={slide.textAlign === 'right' ? 'active' : ''}
                      onClick={() => onChange({ textAlign: 'right' })}
                      title="Align Right"
                    >
                      <AlignRight size={14} />
                    </button>
                  </div>

                  <div className="compact-slider">
                    <span>{Math.round(slide.headlineScale * 100)}%</span>
                    <input
                      type="range"
                      min={0.7}
                      max={1.35}
                      step={0.02}
                      value={slide.headlineScale}
                      onChange={(e) =>
                        onChange({ headlineScale: parseFloat(e.target.value) })
                      }
                      aria-label="Headline Scale"
                    />
                  </div>
                </div>

                <div className="color-wells-grid">
                  <ColorWell
                    label="Text"
                    value={slide.textColor}
                    onChange={(val) => onChange({ textColor: val })}
                  />
                  <ColorWell
                    label="Accent"
                    value={slide.accentColor}
                    onChange={(val) => onChange({ accentColor: val })}
                  />
                  <ColorWell
                    label="Tag Text"
                    value={slide.eyebrowColor}
                    onChange={(val) => onChange({ eyebrowColor: val })}
                  />
                  <ColorWell
                    label="Tag Pill"
                    value={slide.eyebrowBg}
                    onChange={(val) => onChange({ eyebrowBg: val })}
                  />
                </div>
              </section>
            </>
          )}

          {tab === 'device' && (
            <>
              <section className="inspector-section">
                <div className="section-heading">Hardware Frame</div>
                <div className="pill-choice-grid">
                  {DEVICE_FRAMES.map((df) => (
                    <button
                      key={df.id}
                      className={`choice-pill ${
                        slide.deviceFrame === df.id ? 'active' : ''
                      }`}
                      onClick={() => onChange({ deviceFrame: df.id })}
                    >
                      {df.label}
                    </button>
                  ))}
                </div>

                <div className="finish-picker-row">
                  <span className="apple-label" style={{ margin: 0 }}>
                    Finish
                  </span>
                  <div className="finish-dots">
                    {DEVICE_FINISHES.map((fin) => (
                      <button
                        key={fin.id}
                        className={`finish-dot ${
                          slide.deviceFinish === fin.id ? 'active' : ''
                        }`}
                        onClick={() => onChange({ deviceFinish: fin.id })}
                        title={fin.label}
                      >
                        <span style={{ backgroundColor: fin.hex }} />
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading-row">
                  <div className="section-heading">Position & Tilt</div>
                  <button className="apple-link-btn" onClick={handleResetTransform}>
                    <RotateCcw size={11} /> Reset
                  </button>
                </div>

                <div className="apple-slider-row">
                  <span>Scale</span>
                  <input
                    type="range"
                    min={0.65}
                    max={1.4}
                    step={0.02}
                    value={slide.deviceScale}
                    onChange={(e) =>
                      onChange({ deviceScale: parseFloat(e.target.value) })
                    }
                  />
                  <b>{Math.round(slide.deviceScale * 100)}%</b>
                </div>

                <div className="apple-slider-row">
                  <span>Tilt</span>
                  <input
                    type="range"
                    min={-25}
                    max={25}
                    step={1}
                    value={slide.deviceRotation}
                    onChange={(e) =>
                      onChange({ deviceRotation: parseFloat(e.target.value) })
                    }
                  />
                  <b>{slide.deviceRotation}°</b>
                </div>

                <div className="apple-slider-row">
                  <span>X Offset</span>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={slide.deviceOffsetX}
                    onChange={(e) =>
                      onChange({ deviceOffsetX: parseFloat(e.target.value) })
                    }
                  />
                  <b>{Math.round(slide.deviceOffsetX)}%</b>
                </div>

                <div className="apple-slider-row">
                  <span>Y Offset</span>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={slide.deviceOffsetY}
                    onChange={(e) =>
                      onChange({ deviceOffsetY: parseFloat(e.target.value) })
                    }
                  />
                  <b>{Math.round(slide.deviceOffsetY)}%</b>
                </div>

                <div className="apple-slider-row">
                  <span>Shadow</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={slide.deviceShadow}
                    onChange={(e) =>
                      onChange({ deviceShadow: parseFloat(e.target.value) })
                    }
                  />
                  <b>{Math.round(slide.deviceShadow * 100)}%</b>
                </div>
              </section>
            </>
          )}

          {tab === 'backdrop' && (
            <>
              <section className="inspector-section">
                <div className="section-heading">Background</div>
                <div className="pill-choice-grid">
                  {BG_TYPES.map((bt) => (
                    <button
                      key={bt.id}
                      className={`choice-pill ${
                        slide.backgroundType === bt.id ? 'active' : ''
                      }`}
                      onClick={() => onChange({ backgroundType: bt.id })}
                    >
                      {bt.label}
                    </button>
                  ))}
                </div>

                <div className="color-wells-grid">
                  <ColorWell
                    label="Base"
                    value={slide.bgColor1}
                    onChange={(val) => onChange({ bgColor1: val })}
                  />
                  {slide.backgroundType !== 'solid' && (
                    <>
                      <ColorWell
                        label="Mid"
                        value={slide.bgColor2}
                        onChange={(val) => onChange({ bgColor2: val })}
                      />
                      <ColorWell
                        label="Glow"
                        value={slide.bgColor3}
                        onChange={(val) => onChange({ bgColor3: val })}
                      />
                    </>
                  )}
                </div>

                {slide.backgroundType === 'linear' && (
                  <div className="apple-slider-row" style={{ marginTop: 10 }}>
                    <span>Angle</span>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={slide.bgAngle}
                      onChange={(e) =>
                        onChange({ bgAngle: parseInt(e.target.value, 10) })
                      }
                    />
                    <b>{slide.bgAngle}°</b>
                  </div>
                )}
              </section>

              <section className="inspector-section">
                <div className="section-heading">Texture Pattern</div>
                <div className="pill-choice-grid">
                  {PATTERNS.map((pt) => (
                    <button
                      key={pt.id}
                      className={`choice-pill ${
                        slide.pattern === pt.id ? 'active' : ''
                      }`}
                      onClick={() => onChange({ pattern: pt.id })}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>

                {slide.pattern !== 'none' && (
                  <div className="apple-slider-row" style={{ marginTop: 10 }}>
                    <span>Opacity</span>
                    <input
                      type="range"
                      min={0.04}
                      max={0.6}
                      step={0.02}
                      value={slide.patternOpacity}
                      onChange={(e) =>
                        onChange({ patternOpacity: parseFloat(e.target.value) })
                      }
                    />
                    <b>{Math.round(slide.patternOpacity * 100)}%</b>
                  </div>
                )}
              </section>

              <section className="inspector-section">
                <button
                  className="apple-apply-all-btn"
                  onClick={onApplyStyleToAll}
                >
                  <CopyCheck size={14} /> Sync Style Across All Slides
                </button>
              </section>
            </>
          )}

          {tab === 'badges' && (
            <section className="inspector-section">
              <div className="section-heading-row">
                <div className="section-heading">Floating Badges</div>
                <button className="apple-pill-btn" onClick={addBadge}>
                  <Plus size={12} /> Add
                </button>
              </div>

              {slide.badges.length === 0 ? (
                <p className="empty-state-copy">
                  No badges on this slide. Add one to call out ratings or awards,
                  then drag it directly on the canvas.
                </p>
              ) : (
                <div className="badges-stack">
                  {slide.badges.map((b, idx) => (
                    <div key={b.id} className="badge-row-item">
                      <div className="badge-row-head">
                        <span>Badge {idx + 1}</span>
                        <button
                          className="apple-icon-btn danger"
                          onClick={() => removeBadge(b.id)}
                          title="Remove badge"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <input
                        type="text"
                        className="apple-input"
                        value={b.text}
                        onChange={(e) =>
                          updateBadge(b.id, { text: e.target.value })
                        }
                      />

                      <div
                        className="inline-controls-row"
                        style={{ marginTop: 8 }}
                      >
                        <select
                          className="apple-select"
                          value={b.icon}
                          onChange={(e) =>
                            updateBadge(b.id, {
                              icon: e.target.value as BadgeIcon,
                            })
                          }
                        >
                          {BADGE_ICONS.map((ic) => (
                            <option key={ic.id} value={ic.id}>
                              Icon: {ic.label}
                            </option>
                          ))}
                        </select>

                        <select
                          className="apple-select"
                          value={b.style}
                          onChange={(e) =>
                            updateBadge(b.id, {
                              style: e.target.value as FloatingBadge['style'],
                            })
                          }
                        >
                          <option value="glass">Glass</option>
                          <option value="solid">Solid</option>
                          <option value="outline">Outline</option>
                        </select>
                      </div>

                      <div className="apple-slider-row">
                        <span>Pos X</span>
                        <input
                          type="range"
                          min={6}
                          max={94}
                          value={b.x}
                          onChange={(e) =>
                            updateBadge(b.id, {
                              x: parseInt(e.target.value, 10),
                            })
                          }
                        />
                        <b>{b.x}%</b>
                      </div>

                      <div className="apple-slider-row">
                        <span>Pos Y</span>
                        <input
                          type="range"
                          min={6}
                          max={94}
                          value={b.y}
                          onChange={(e) =>
                            updateBadge(b.id, {
                              y: parseInt(e.target.value, 10),
                            })
                          }
                        />
                        <b>{b.y}%</b>
                      </div>

                      <div className="color-wells-grid">
                        <ColorWell
                          label="Fill"
                          value={b.color}
                          onChange={(val) => updateBadge(b.id, { color: val })}
                        />
                        <ColorWell
                          label="Text"
                          value={b.textColor}
                          onChange={(val) =>
                            updateBadge(b.id, { textColor: val })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </aside>
  );
};
