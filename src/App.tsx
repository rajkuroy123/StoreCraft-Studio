import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FolderOpen,
  Layers,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  Save,
  Sun,
  Moon,
  Trash2,
} from 'lucide-react';
import { ProjectState, ShowcaseTemplate, SlideConfig } from './types';
import { STORE_FORMATS } from './presets/storeFormats';
import { TEMPLATES, instantiateTemplateSlides } from './presets/templates';
import { SlideCanvas } from './components/SlideCanvas';
import { MediaPanel } from './components/MediaPanel';
import { InspectorPanel } from './components/InspectorPanel';
import { TemplatesModal } from './components/TemplatesModal';
import { StoreListingPreview } from './components/StoreListingPreview';
import {
  exportAllSlidesZip,
  exportProjectJson,
  exportSingleSlidePng,
} from './engine/exporter';
import { filesToMediaItems, MEDIA_DRAG_MIME } from './utils/media';

const STORAGE_KEY = 'storecraft_studio_project_v1';

type ViewMode = 'canvas' | 'strip' | 'store';
type OpenPopover = 'format' | 'export' | 'more' | null;

const VIEW_TABS: { id: ViewMode; label: string }[] = [
  { id: 'canvas', label: 'Editor' },
  { id: 'strip', label: 'All Slides' },
  { id: 'store', label: 'Store Preview' },
];

function createInitialProject(): ProjectState {
  const defaultTemplate = TEMPLATES[0];
  const slides = instantiateTemplateSlides(defaultTemplate);
  return {
    projectName: 'Nova Finance',
    activeTemplateId: defaultTemplate.id,
    formatId: defaultTemplate.recommendedFormatId,
    customWidth: 1290,
    customHeight: 2796,
    panoramicBg: defaultTemplate.panoramicBg,
    slides,
    activeSlideId: slides[0].id,
    appMeta: {
      name: 'Nova Wealth',
      developer: 'Nova Labs Inc.',
      rating: '4.9',
      reviewsCount: '48.2K',
      category: 'Finance',
      ageRating: '4+',
      priceLabel: 'Free',
      tagline: 'Smart Banking & Portfolio Tracker',
    },
    mediaLibrary: [],
  };
}

function loadSavedProject(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProject();
    const parsed = JSON.parse(raw) as ProjectState;
    if (!parsed.slides || parsed.slides.length === 0) return createInitialProject();
    return parsed;
  } catch {
    return createInitialProject();
  }
}

export function App() {
  const [project, setProject] = useState<ProjectState>(loadSavedProject);
  const [viewMode, setViewMode] = useState<ViewMode>('canvas');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [renderedPopover, setRenderedPopover] = useState<OpenPopover>(null);
  const [closingPopover, setClosingPopover] = useState(false);
  const [slideDir, setSlideDir] = useState<'next' | 'prev' | 'none'>('none');
  const artboardRef = useRef<HTMLDivElement | null>(null);
  const [zoomScale, setZoomScale] = useState<number | 'fit'>('fit');
  const [darkMat, setDarkMat] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastClosing, setToastClosing] = useState(false);
  const [dragOverDockSlideId, setDragOverDockSlideId] = useState<string | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToastClosing(false);
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t1 = setTimeout(() => setToastClosing(true), 2350);
    const t2 = setTimeout(() => {
      setToast(null);
      setToastClosing(false);
    }, 2550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [toast]);

  // Animate popover exit before unmounting
  useEffect(() => {
    if (openPopover) {
      setRenderedPopover(openPopover);
      setClosingPopover(false);
    } else if (renderedPopover) {
      setClosingPopover(true);
      const t = setTimeout(() => {
        setRenderedPopover(null);
        setClosingPopover(false);
      }, 145);
      return () => clearTimeout(t);
    }
  }, [openPopover, renderedPopover]);

  // Close popovers on outside pointer-down or Escape
  useEffect(() => {
    if (!openPopover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.popover-anchor')) {
        setOpenPopover(null);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [openPopover]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore quota errors for large custom images
    }
  }, [project]);

  const activeFormat = useMemo(
    () => STORE_FORMATS.find((f) => f.id === project.formatId) ?? STORE_FORMATS[0],
    [project.formatId]
  );

  const canvasWidth =
    project.formatId === 'custom'
      ? Math.max(200, project.customWidth || 1290)
      : activeFormat.width;
  const canvasHeight =
    project.formatId === 'custom'
      ? Math.max(200, project.customHeight || 2796)
      : activeFormat.height;

  const activeSlideIndex = Math.max(
    0,
    project.slides.findIndex((s) => s.id === project.activeSlideId)
  );
  const activeSlide = project.slides[activeSlideIndex] ?? project.slides[0];

  const updateActiveSlide = (patch: Partial<SlideConfig>) => {
    setProject((prev) => ({
      ...prev,
      slides: prev.slides.map((s) =>
        s.id === activeSlide.id ? { ...s, ...patch } : s
      ),
    }));
  };

  const selectSlide = (targetId: string) => {
    if (targetId === activeSlide.id) return;
    const nextIdx = project.slides.findIndex((s) => s.id === targetId);
    setSlideDir(nextIdx >= activeSlideIndex ? 'next' : 'prev');
    setProject((p) => ({ ...p, activeSlideId: targetId }));
  };

  useEffect(() => {
    if (slideDir === 'none' || !artboardRef.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dx = slideDir === 'next' ? 10 : -10;
    const anim = artboardRef.current.animate(
      reduced
        ? [{ opacity: 0.88 }, { opacity: 1 }]
        : [
            { opacity: 0.82, transform: `translateX(${dx}px)` },
            { opacity: 1, transform: 'translateX(0)' },
          ],
      {
        duration: reduced ? 110 : 190,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }
    );
    return () => anim.cancel();
  }, [activeSlide.id, slideDir]);

  const handleSelectTemplate = (tpl: ShowcaseTemplate) => {
    const newSlides = instantiateTemplateSlides(tpl);
    setSlideDir('none');
    setProject((prev) => ({
      ...prev,
      activeTemplateId: tpl.id,
      formatId: tpl.recommendedFormatId,
      panoramicBg: tpl.panoramicBg,
      slides: newSlides,
      activeSlideId: newSlides[0].id,
    }));
    setTemplatesOpen(false);
    showToast(`Applied ${tpl.name}`);
  };

  const handleAddSlide = () => {
    const base = activeSlide;
    const newSlide: SlideConfig = {
      ...base,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `Slide ${project.slides.length + 1}`,
      headline: 'Highlight your *best* feature',
      primaryImage: null,
      secondaryImage: null,
      badges: [],
    };
    setProject((prev) => ({
      ...prev,
      slides: [...prev.slides, newSlide],
      activeSlideId: newSlide.id,
    }));
  };

  const handleDuplicateSlide = (slide: SlideConfig) => {
    const copy: SlideConfig = {
      ...slide,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${slide.label} Copy`,
      badges: slide.badges.map((b, i) => ({
        ...b,
        id: `badge-${Date.now()}-${i}`,
      })),
    };
    const idx = project.slides.findIndex((s) => s.id === slide.id);
    const next = [...project.slides];
    next.splice(idx + 1, 0, copy);
    setProject((prev) => ({
      ...prev,
      slides: next,
      activeSlideId: copy.id,
    }));
  };

  const handleDeleteSlide = (slideId: string) => {
    if (project.slides.length <= 1) {
      showToast('At least one slide is required');
      return;
    }
    const idx = project.slides.findIndex((s) => s.id === slideId);
    const remaining = project.slides.filter((s) => s.id !== slideId);
    const nextActive =
      remaining[Math.min(idx, remaining.length - 1)]?.id ?? remaining[0].id;
    setProject((prev) => ({
      ...prev,
      slides: remaining,
      activeSlideId: nextActive,
    }));
  };

  const handleMoveSlide = (slideId: string, dir: -1 | 1) => {
    const idx = project.slides.findIndex((s) => s.id === slideId);
    const target = idx + dir;
    if (target < 0 || target >= project.slides.length) return;
    const next = [...project.slides];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setProject((prev) => ({ ...prev, slides: next }));
  };

  const handleApplyStyleToAll = () => {
    setProject((prev) => ({
      ...prev,
      slides: prev.slides.map((s) => ({
        ...s,
        fontFamily: activeSlide.fontFamily,
        textColor: activeSlide.textColor,
        accentColor: activeSlide.accentColor,
        eyebrowBg: activeSlide.eyebrowBg,
        eyebrowColor: activeSlide.eyebrowColor,
        backgroundType: activeSlide.backgroundType,
        bgColor1: activeSlide.bgColor1,
        bgColor2: activeSlide.bgColor2,
        bgColor3: activeSlide.bgColor3,
        bgAngle: activeSlide.bgAngle,
        pattern: activeSlide.pattern,
        patternOpacity: activeSlide.patternOpacity,
        deviceFrame: activeSlide.deviceFrame,
        deviceFinish: activeSlide.deviceFinish,
      })),
    }));
    showToast('Synced style across all slides');
  };

  const mediaLibrary = project.mediaLibrary ?? [];

  const handleAddMediaFiles = async (
    files: FileList | File[],
    assignToSlot: 'primary' | 'secondary' = 'primary',
    targetSlideId?: string
  ) => {
    const newItems = await filesToMediaItems(files);
    if (newItems.length === 0) return;

    const slideIdToUpdate = targetSlideId ?? activeSlide.id;
    const firstUrl = newItems[0].dataUrl;

    setProject((prev) => {
      const existing = prev.mediaLibrary ?? [];
      const existingUrls = new Set(existing.map((m) => m.dataUrl));
      const uniqueNew = newItems.filter((item) => !existingUrls.has(item.dataUrl));
      const nextLibrary = [...uniqueNew, ...existing];

      const nextSlides = prev.slides.map((s) => {
        if (s.id !== slideIdToUpdate) return s;
        return assignToSlot === 'secondary'
          ? { ...s, secondaryImage: firstUrl }
          : { ...s, primaryImage: firstUrl };
      });

      return {
        ...prev,
        mediaLibrary: nextLibrary,
        slides: nextSlides,
      };
    });

    showToast(
      newItems.length === 1
        ? `Added "${newItems[0].name}" to Media`
        : `Added ${newItems.length} screenshots to Media`
    );
  };

  const handleRemoveMediaItem = (mediaId: string) => {
    setProject((prev) => {
      const existing = prev.mediaLibrary ?? [];
      const target = existing.find((m) => m.id === mediaId);
      const nextLibrary = existing.filter((m) => m.id !== mediaId);
      const nextSlides = target
        ? prev.slides.map((s) => ({
            ...s,
            primaryImage: s.primaryImage === target.dataUrl ? null : s.primaryImage,
            secondaryImage:
              s.secondaryImage === target.dataUrl ? null : s.secondaryImage,
          }))
        : prev.slides;
      return { ...prev, mediaLibrary: nextLibrary, slides: nextSlides };
    });
  };

  const handleAutoFillMediaToSlides = () => {
    if (mediaLibrary.length === 0) return;
    setProject((prev) => {
      const libs = prev.mediaLibrary ?? [];
      const ordered = [...libs].reverse();
      const nextSlides = prev.slides.map((s, idx) =>
        idx < ordered.length ? { ...s, primaryImage: ordered[idx].dataUrl } : s
      );
      return { ...prev, slides: nextSlides };
    });
    showToast(`Applied screenshots across slides`);
  };

  const handleDockSlideDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetSlideId: string,
    slideIndex: number
  ) => {
    e.preventDefault();
    setDragOverDockSlideId(null);

    const mediaPayload = e.dataTransfer.getData(MEDIA_DRAG_MIME);
    if (mediaPayload) {
      try {
        const parsed = JSON.parse(mediaPayload) as { dataUrl?: string };
        if (parsed.dataUrl) {
          setProject((prev) => ({
            ...prev,
            activeSlideId: targetSlideId,
            slides: prev.slides.map((sl) =>
              sl.id === targetSlideId ? { ...sl, primaryImage: parsed.dataUrl! } : sl
            ),
          }));
          showToast(`Assigned screenshot to Slide ${slideIndex + 1}`);
          return;
        }
      } catch {
        // Fall through
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleAddMediaFiles(e.dataTransfer.files, 'primary', targetSlideId);
    }
  };

  const handleExportCurrent = async () => {
    setOpenPopover(null);
    try {
      setExportStatus('Exporting PNG…');
      await exportSingleSlidePng({
        slide: activeSlide,
        slideIndex: activeSlideIndex,
        totalSlides: project.slides.length,
        panoramicBg: project.panoramicBg,
        width: canvasWidth,
        height: canvasHeight,
        projectName: project.projectName,
      });
      showToast(`Saved ${canvasWidth}×${canvasHeight} PNG`);
    } catch {
      showToast('Export failed');
    } finally {
      setExportStatus(null);
    }
  };

  const handleExportAllZip = async () => {
    setOpenPopover(null);
    try {
      await exportAllSlidesZip({
        slides: project.slides,
        panoramicBg: project.panoramicBg,
        width: canvasWidth,
        height: canvasHeight,
        projectName: project.projectName,
        onProgress: (cur, tot) => setExportStatus(`Exporting ${cur}/${tot}…`),
      });
      showToast(`Exported ${project.slides.length} slides (.zip)`);
    } catch {
      showToast('Batch export failed');
    } finally {
      setExportStatus(null);
    }
  };

  const handleImportProjectJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectState;
        if (parsed.slides && parsed.slides.length > 0) {
          setProject(parsed);
          showToast(`Opened "${parsed.projectName}"`);
        }
      } catch {
        showToast('Invalid project file');
      }
    };
    reader.readAsText(file);
  };

  const aspectRatio = canvasWidth / canvasHeight;
  const isLandscape = canvasWidth > canvasHeight;

  const canvasBoxStyle = useMemo<React.CSSProperties>(() => {
    if (zoomScale === 'fit') {
      return isLandscape
        ? { width: 'min(88%, 740px)', aspectRatio: `${canvasWidth} / ${canvasHeight}` }
        : {
            height: 'min(62vh, 620px)',
            aspectRatio: `${canvasWidth} / ${canvasHeight}`,
          };
    }
    const baseHeight = isLandscape ? 400 : 680;
    const h = baseHeight * zoomScale;
    return {
      height: `${Math.round(h)}px`,
      width: `${Math.round(h * aspectRatio)}px`,
    };
  }, [zoomScale, isLandscape, canvasWidth, canvasHeight, aspectRatio]);

  const viewTabIndex = VIEW_TABS.findIndex((v) => v.id === viewMode);

  return (
    <>
      <div
        className={`apple-studio ${darkMat ? 'mat-dark' : 'mat-light'} ${
          templatesOpen ? 'sheet-pushed-back' : ''
        }`}
      >
      {/* Floating Translucent Top Toolbar */}
      <header className="apple-toolbar">
        <div className="toolbar-zone left">
          <div className="app-mark" aria-hidden="true">
            <Layers size={14} strokeWidth={2.2} />
          </div>
          <input
            type="text"
            className="project-title-input"
            value={project.projectName}
            onChange={(e) =>
              setProject((p) => ({ ...p, projectName: e.target.value }))
            }
            aria-label="Project Name"
          />
          <button
            className="toolbar-pill-btn"
            onClick={() => {
              setOpenPopover(null);
              setTemplatesOpen(true);
            }}
          >
            <LayoutGrid size={13} />
            <span>Templates</span>
          </button>
        </div>

        <div className="toolbar-zone center">
          <div
            className="apple-segmented-control compact"
            role="tablist"
            aria-label="Workspace View"
          >
            <div
              className="segmented-thumb"
              style={{
                width: `calc((100% - 6px) / ${VIEW_TABS.length})`,
                transform: `translateX(${viewTabIndex * 100}%)`,
              }}
            />
            {VIEW_TABS.map((vt) => (
              <button
                key={vt.id}
                role="tab"
                aria-selected={viewMode === vt.id}
                className={viewMode === vt.id ? 'active' : ''}
                onClick={() => setViewMode(vt.id)}
              >
                {vt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-zone right">
          {/* Format Popover Anchor */}
          <div className="popover-anchor">
            <button
              className={`toolbar-pill-btn ${openPopover === 'format' ? 'active' : ''}`}
              onClick={() =>
                setOpenPopover((p) => (p === 'format' ? null : 'format'))
              }
            >
              <span className="format-btn-label">{activeFormat.name}</span>
              <span className="format-btn-dims">
                {canvasWidth}×{canvasHeight}
              </span>
              <ChevronDown size={13} />
            </button>

            {renderedPopover === 'format' && (
              <div
                className={`apple-popover format-popover ${
                  closingPopover && openPopover === null ? 'closing' : 'opening'
                }`}
              >
                <div className="popover-title">Target Store Size</div>
                <div className="popover-list">
                  {STORE_FORMATS.map((fmt) => (
                    <button
                      key={fmt.id}
                      className={`popover-item ${
                        project.formatId === fmt.id ? 'selected' : ''
                      }`}
                      onClick={() =>
                        setProject((p) => ({ ...p, formatId: fmt.id }))
                      }
                    >
                      <div className="popover-item-main">
                        <strong>{fmt.name}</strong>
                        <span>{fmt.description}</span>
                      </div>
                      <span className="popover-item-dims">
                        {fmt.width}×{fmt.height}
                      </span>
                    </button>
                  ))}
                </div>

                {project.formatId === 'custom' && (
                  <div className="popover-custom-dims">
                    <label>
                      W
                      <input
                        type="number"
                        min={200}
                        max={4096}
                        value={project.customWidth}
                        onChange={(e) =>
                          setProject((p) => ({
                            ...p,
                            customWidth: parseInt(e.target.value, 10) || 1290,
                          }))
                        }
                      />
                    </label>
                    <span>×</span>
                    <label>
                      H
                      <input
                        type="number"
                        min={200}
                        max={4096}
                        value={project.customHeight}
                        onChange={(e) =>
                          setProject((p) => ({
                            ...p,
                            customHeight: parseInt(e.target.value, 10) || 2796,
                          }))
                        }
                      />
                    </label>
                  </div>
                )}

                <div className="popover-divider" />

                <label className="apple-switch-row">
                  <div>
                    <strong>Panoramic Background</strong>
                    <span>Flow gradients seamlessly across slides</span>
                  </div>
                  <input
                    type="checkbox"
                    className="apple-switch"
                    checked={project.panoramicBg}
                    onChange={(e) =>
                      setProject((p) => ({ ...p, panoramicBg: e.target.checked }))
                    }
                  />
                </label>
              </div>
            )}
          </div>

          {/* File / More Popover Anchor */}
          <div className="popover-anchor">
            <button
              className={`toolbar-icon-btn ${openPopover === 'more' ? 'active' : ''}`}
              onClick={() => setOpenPopover((p) => (p === 'more' ? null : 'more'))}
              title="Project File Options"
              aria-label="Project Options"
            >
              <MoreHorizontal size={16} />
            </button>

            {renderedPopover === 'more' && (
              <div
                className={`apple-popover compact-popover ${
                  closingPopover && openPopover === null ? 'closing' : 'opening'
                }`}
              >
                <button
                  className="popover-action"
                  onClick={() => {
                    setOpenPopover(null);
                    importJsonRef.current?.click();
                  }}
                >
                  <FolderOpen size={14} /> Open Project (.json)
                </button>
                <button
                  className="popover-action"
                  onClick={() => {
                    setOpenPopover(null);
                    exportProjectJson(project);
                    showToast('Saved project file');
                  }}
                >
                  <Save size={14} /> Save Project (.json)
                </button>
              </div>
            )}
          </div>

          <input
            ref={importJsonRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => handleImportProjectJson(e.target.files?.[0])}
          />

          {/* Primary Export Popover Anchor */}
          <div className="popover-anchor">
            <button
              className="apple-primary-btn"
              disabled={Boolean(exportStatus)}
              onClick={() =>
                setOpenPopover((p) => (p === 'export' ? null : 'export'))
              }
            >
              <Download size={13} />
              <span>{exportStatus ?? 'Export'}</span>
              <ChevronDown size={12} />
            </button>

            {renderedPopover === 'export' && (
              <div
                className={`apple-popover compact-popover align-right ${
                  closingPopover && openPopover === null ? 'closing' : 'opening'
                }`}
              >
                <button className="popover-action" onClick={handleExportCurrent}>
                  <Download size={14} />
                  <div>
                    <strong>Current Slide (PNG)</strong>
                    <span>
                      {canvasWidth} × {canvasHeight} px
                    </span>
                  </div>
                </button>
                <button className="popover-action" onClick={handleExportAllZip}>
                  <Download size={14} />
                  <div>
                    <strong>All {project.slides.length} Slides (.zip)</strong>
                    <span>Full store resolution pack</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Studio Workspace */}
      <div className="studio-workspace">
        {/* Left Floating Media Library */}
        <MediaPanel
          slide={activeSlide}
          mediaLibrary={mediaLibrary}
          onChange={updateActiveSlide}
          onAddMediaFiles={handleAddMediaFiles}
          onRemoveMediaItem={handleRemoveMediaItem}
          onAutoFillMediaToSlides={handleAutoFillMediaToSlides}
        />

        <div className="stage-area">
          {viewMode === 'canvas' && (
            <div key="view-canvas" className="view-stage-transition">
              <div className="canvas-viewport">
                <div
                  ref={artboardRef}
                  className="artboard-frame"
                  style={canvasBoxStyle}
                >
                  <SlideCanvas
                    slide={activeSlide}
                    width={canvasWidth}
                    height={canvasHeight}
                    slideIndex={activeSlideIndex}
                    totalSlides={project.slides.length}
                    panoramicBg={project.panoramicBg}
                    maxRenderWidth={1000}
                    interactive
                    className="artboard-canvas"
                    onUpdateSlide={updateActiveSlide}
                    onDropFiles={(files) => {
                      void handleAddMediaFiles(files, 'primary', activeSlide.id);
                    }}
                    onDropMediaUrl={(dataUrl) => {
                      updateActiveSlide({ primaryImage: dataUrl });
                      showToast('Applied screenshot from Media');
                    }}
                  />
                </div>
              </div>

              {/* Floating Zoom & Studio Mat Pill */}
              <div className="floating-stage-hud">
                <span className="hud-slide-info">
                  {activeSlideIndex + 1} / {project.slides.length} ·{' '}
                  <b>{activeSlide.label}</b>
                </span>
                <div className="hud-divider" />
                <div className="hud-zoom-group">
                  {(['fit', 0.5, 0.75, 1] as const).map((z) => (
                    <button
                      key={String(z)}
                      className={zoomScale === z ? 'active' : ''}
                      onClick={() => setZoomScale(z)}
                    >
                      {z === 'fit' ? 'Fit' : `${Math.round(z * 100)}%`}
                    </button>
                  ))}
                </div>
                <div className="hud-divider" />
                <button
                  className="hud-mat-btn"
                  onClick={() => setDarkMat((d) => !d)}
                  title={darkMat ? 'Switch to Light Studio Mat' : 'Switch to Dark Studio Mat'}
                  aria-label="Toggle Studio Mat Appearance"
                >
                  {darkMat ? <Sun size={13} /> : <Moon size={13} />}
                </button>
              </div>
            </div>
          )}

          {viewMode === 'strip' && (
            <div key="view-strip" className="overview-scroller view-stage-transition">
              <div className="overview-track">
                {project.slides.map((s, idx) => (
                  <div
                    key={s.id}
                    className={`overview-card ${
                      s.id === activeSlide.id ? 'active' : ''
                    }`}
                    onClick={() => {
                      selectSlide(s.id);
                      setViewMode('canvas');
                    }}
                  >
                    <div className="overview-card-header">
                      <span>
                        {idx + 1}. {s.label}
                      </span>
                    </div>
                    <div
                      className="overview-canvas-wrap"
                      style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
                    >
                      <SlideCanvas
                        slide={s}
                        width={canvasWidth}
                        height={canvasHeight}
                        slideIndex={idx}
                        totalSlides={project.slides.length}
                        panoramicBg={project.panoramicBg}
                        maxRenderWidth={560}
                        className="overview-canvas"
                        onDropFiles={(files) => {
                          void handleAddMediaFiles(files, 'primary', s.id);
                        }}
                        onDropMediaUrl={(dataUrl) => {
                          setProject((prev) => ({
                            ...prev,
                            slides: prev.slides.map((sl) =>
                              sl.id === s.id ? { ...sl, primaryImage: dataUrl } : sl
                            ),
                          }));
                          showToast(`Applied screenshot to Slide ${idx + 1}`);
                        }}
                      />
                    </div>
                  </div>
                ))}
                <button className="overview-add-btn" onClick={handleAddSlide}>
                  <Plus size={20} />
                  <span>New Slide</span>
                </button>
              </div>
            </div>
          )}

          {viewMode === 'store' && (
            <div key="view-store" className="view-stage-transition view-stage-scroll">
              <StoreListingPreview
                slides={project.slides}
                width={canvasWidth}
                height={canvasHeight}
                panoramicBg={project.panoramicBg}
                appMeta={project.appMeta}
                onUpdateMeta={(patch) =>
                  setProject((p) => ({
                    ...p,
                    appMeta: { ...p.appMeta, ...patch },
                  }))
                }
                onSelectSlide={(id) => {
                  selectSlide(id);
                  setViewMode('canvas');
                }}
              />
            </div>
          )}

          {/* Floating Bottom Slide Dock */}
          <div className="floating-slide-dock">
            <div className="slide-dock-track">
              {project.slides.map((s, idx) => {
                const isSelected = s.id === activeSlide.id;
                const isDropTarget = dragOverDockSlideId === s.id;
                return (
                  <div
                    key={s.id}
                    className={`dock-slide ${isSelected ? 'active' : ''} ${
                      isDropTarget ? 'drop-target' : ''
                    }`}
                    onClick={() => selectSlide(s.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverDockSlideId !== s.id) {
                        setDragOverDockSlideId(s.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverDockSlideId === s.id) {
                        setDragOverDockSlideId(null);
                      }
                    }}
                    onDrop={(e) => handleDockSlideDrop(e, s.id, idx)}
                  >
                    <div className="dock-thumb-frame">
                      <SlideCanvas
                        slide={s}
                        width={canvasWidth}
                        height={canvasHeight}
                        slideIndex={idx}
                        totalSlides={project.slides.length}
                        panoramicBg={project.panoramicBg}
                        maxRenderWidth={160}
                        className="dock-thumb-canvas"
                      />
                      <span className="dock-num">{idx + 1}</span>
                    </div>

                    <div className="dock-slide-meta">
                      <span className="dock-label">{s.label}</span>
                      <div
                        className="dock-mini-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          title="Move Left"
                          disabled={idx === 0}
                          onClick={() => handleMoveSlide(s.id, -1)}
                        >
                          <ChevronLeft size={11} />
                        </button>
                        <button
                          title="Move Right"
                          disabled={idx === project.slides.length - 1}
                          onClick={() => handleMoveSlide(s.id, 1)}
                        >
                          <ChevronRight size={11} />
                        </button>
                        <button
                          title="Duplicate"
                          onClick={() => handleDuplicateSlide(s)}
                        >
                          <Copy size={10} />
                        </button>
                        <button
                          title="Delete"
                          className="danger"
                          disabled={project.slides.length <= 1}
                          onClick={() => handleDeleteSlide(s.id)}
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                className="dock-add-btn"
                onClick={handleAddSlide}
                title="Add Slide"
                aria-label="Add Slide"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Translucent Inspector */}
        <InspectorPanel
          slide={activeSlide}
          onChange={updateActiveSlide}
          onApplyStyleToAll={handleApplyStyleToAll}
        />
      </div>
    </div>

      {/* Templates Sheet */}
      <TemplatesModal
        isOpen={templatesOpen}
        activeTemplateId={project.activeTemplateId}
        onClose={() => setTemplatesOpen(false)}
        onSelectTemplate={handleSelectTemplate}
      />

      {toast && (
        <div className={`apple-toast ${toastClosing ? 'closing' : ''}`}>
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
