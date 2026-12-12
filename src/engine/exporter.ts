import JSZip from 'jszip';
import { ProjectState, SlideConfig } from '../types';
import { preloadSlideImages, renderSlideToCanvas } from './renderer';

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'slide';
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate PNG blob'));
    }, 'image/png');
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSingleSlidePng(params: {
  slide: SlideConfig;
  slideIndex: number;
  totalSlides: number;
  panoramicBg: boolean;
  width: number;
  height: number;
  projectName: string;
}): Promise<void> {
  await document.fonts.ready;
  await preloadSlideImages([params.slide]);

  const canvas = document.createElement('canvas');
  renderSlideToCanvas(canvas, {
    slide: params.slide,
    width: params.width,
    height: params.height,
    slideIndex: params.slideIndex,
    totalSlides: params.totalSlides,
    panoramicBg: params.panoramicBg,
  });

  const blob = await canvasToBlob(canvas);
  const prefix = sanitizeFilename(params.projectName);
  const label = sanitizeFilename(params.slide.label);
  const filename = `${prefix}-${String(params.slideIndex + 1).padStart(2, '0')}-${label}-${params.width}x${params.height}.png`;
  triggerDownload(blob, filename);
}

export async function exportAllSlidesZip(params: {
  slides: SlideConfig[];
  panoramicBg: boolean;
  width: number;
  height: number;
  projectName: string;
  onProgress?: (current: number, total: number) => void;
}): Promise<void> {
  await document.fonts.ready;
  await preloadSlideImages(params.slides);

  const zip = new JSZip();
  const folder = zip.folder(`${sanitizeFilename(params.projectName)}-${params.width}x${params.height}`) ?? zip;
  const canvas = document.createElement('canvas');

  for (let i = 0; i < params.slides.length; i++) {
    params.onProgress?.(i + 1, params.slides.length);
    renderSlideToCanvas(canvas, {
      slide: params.slides[i],
      width: params.width,
      height: params.height,
      slideIndex: i,
      totalSlides: params.slides.length,
      panoramicBg: params.panoramicBg,
    });
    const blob = await canvasToBlob(canvas);
    const label = sanitizeFilename(params.slides[i].label);
    const filename = `${String(i + 1).padStart(2, '0')}-${label}-${params.width}x${params.height}.png`;
    folder.file(filename, blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(
    zipBlob,
    `${sanitizeFilename(params.projectName)}-showcase-${params.width}x${params.height}.zip`
  );
}

export function exportProjectJson(project: ProjectState): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  triggerDownload(blob, `${sanitizeFilename(project.projectName)}.storecraft.json`);
}
