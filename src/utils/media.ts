import { MediaItem } from '../types';

export const MEDIA_DRAG_MIME = 'application/x-storecraft-media';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 0,
        height: img.naturalHeight || 0,
      });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

export async function filesToMediaItems(files: FileList | File[]): Promise<MediaItem[]> {
  const imageFiles = Array.from(files).filter((f) =>
    f.type.startsWith('image/')
  );
  if (imageFiles.length === 0) return [];

  const items = await Promise.all(
    imageFiles.map(async (file, idx) => {
      const dataUrl = await readFileAsDataUrl(file);
      const dims = await getImageDimensions(dataUrl);
      const cleanName = file.name.replace(/\.[^/.]+$/, '') || `Screenshot ${idx + 1}`;
      return {
        id: `media-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        dataUrl,
        width: dims.width,
        height: dims.height,
        addedAt: Date.now(),
      };
    })
  );

  return items;
}
