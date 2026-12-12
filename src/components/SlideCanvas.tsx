import React, { useEffect, useRef, useState } from 'react';
import { SlideConfig } from '../types';
import { loadImage, renderSlideToCanvas } from '../engine/renderer';
import { animateSpring, clampWithRubberband } from '../utils/physics';
import { MEDIA_DRAG_MIME } from '../utils/media';

interface SlideCanvasProps {
  slide: SlideConfig;
  width: number;
  height: number;
  slideIndex: number;
  totalSlides: number;
  panoramicBg: boolean;
  maxRenderWidth?: number;
  interactive?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onDropImage?: (dataUrl: string) => void;
  onDropFiles?: (files: FileList) => void;
  onDropMediaUrl?: (dataUrl: string) => void;
  onUpdateSlide?: (patch: Partial<SlideConfig>) => void;
  onClick?: () => void;
}

type DragTarget =
  | { kind: 'device'; startClientX: number; startClientY: number; startOffsetX: number; startOffsetY: number }
  | { kind: 'badge'; badgeId: string; startClientX: number; startClientY: number; startX: number; startY: number };

export const SlideCanvas: React.FC<SlideCanvasProps> = React.memo(({
  slide,
  width,
  height,
  slideIndex,
  totalSlides,
  panoramicBg,
  maxRenderWidth = 900,
  interactive = false,
  className,
  style,
  onDropImage,
  onDropFiles,
  onDropMediaUrl,
  onUpdateSlide,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageTick, setImageTick] = useState(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isDraggingItem, setIsDraggingItem] = useState(false);

  const dragRef = useRef<DragTarget | null>(null);
  const cancelSpringRef = useRef<(() => void) | null>(null);
  const latestPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    let cancelled = false;
    const sources = [slide.primaryImage, slide.secondaryImage].filter(
      (x): x is string => Boolean(x)
    );
    if (sources.length === 0) return;

    Promise.all(sources.map((s) => loadImage(s).catch(() => null))).then(() => {
      if (!cancelled) setImageTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [slide.primaryImage, slide.secondaryImage]);

  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) setImageTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [slide.fontFamily]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scale = Math.min(1, maxRenderWidth / Math.max(width, 1));
    const renderW = Math.max(120, Math.round(width * scale));
    const renderH = Math.max(120, Math.round(height * scale));

    renderSlideToCanvas(canvas, {
      slide,
      width: renderW,
      height: renderH,
      slideIndex,
      totalSlides,
      panoramicBg,
    });
  }, [slide, width, height, slideIndex, totalSlides, panoramicBg, maxRenderWidth, imageTick]);

  const canDrop = Boolean(onDropImage || onDropFiles || onDropMediaUrl);

  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    if (!canDrop) return;
    e.preventDefault();
    setIsDraggingOver(false);

    // 1. Check if dragged from our in-app Media Library
    const mediaPayload = e.dataTransfer.getData(MEDIA_DRAG_MIME);
    if (mediaPayload) {
      try {
        const parsed = JSON.parse(mediaPayload) as { dataUrl?: string };
        if (parsed.dataUrl) {
          onDropMediaUrl?.(parsed.dataUrl);
          onDropImage?.(parsed.dataUrl);
          return;
        }
      } catch {
        // Fall through
      }
    }

    // 2. Check OS image files dropped onto canvas
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (onDropFiles) {
        onDropFiles(e.dataTransfer.files);
        return;
      }
      const file = e.dataTransfer.files[0];
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onDropImage?.(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 1:1 Pointer Events direct manipulation for badges & device mockup
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !onUpdateSlide) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Interrupt any active spring immediately
    cancelSpringRef.current?.();
    cancelSpringRef.current = null;

    const rect = canvas.getBoundingClientRect();
    const pctX = ((e.clientX - rect.left) / rect.width) * 100;
    const pctY = ((e.clientY - rect.top) / rect.height) * 100;

    // Hit-test floating badges first (reverse order = top-most first)
    const hitBadge = [...slide.badges].reverse().find((b) => {
      return Math.abs(pctX - b.x) < 15 && Math.abs(pctY - b.y) < 5.5;
    });

    canvas.setPointerCapture(e.pointerId);
    setIsDraggingItem(true);

    if (hitBadge) {
      dragRef.current = {
        kind: 'badge',
        badgeId: hitBadge.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startX: hitBadge.x,
        startY: hitBadge.y,
      };
      latestPosRef.current = { x: hitBadge.x, y: hitBadge.y };
    } else {
      dragRef.current = {
        kind: 'device',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: slide.deviceOffsetX,
        startOffsetY: slide.deviceOffsetY,
      };
      latestPosRef.current = {
        x: slide.deviceOffsetX,
        y: slide.deviceOffsetY,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || !onUpdateSlide) return;

    const rect = canvas.getBoundingClientRect();
    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;

    if (drag.kind === 'badge') {
      const nextX = Math.round(clampWithRubberband(drag.startX + dxPct, 6, 94, 25));
      const nextY = Math.round(clampWithRubberband(drag.startY + dyPct, 6, 94, 25));
      latestPosRef.current = { x: nextX, y: nextY };
      onUpdateSlide({
        badges: slide.badges.map((b) =>
          b.id === drag.badgeId ? { ...b, x: nextX, y: nextY } : b
        ),
      });
    } else {
      const rawX = drag.startOffsetX + dxPct;
      const rawY = drag.startOffsetY + dyPct;
      // Soft center magnet when passing near X=0
      const snappedX = Math.abs(rawX) < 1.6 ? 0 : rawX;
      const nextX = Math.round(clampWithRubberband(snappedX, -35, 35, 30) * 10) / 10;
      const nextY = Math.round(clampWithRubberband(rawY, -35, 35, 30) * 10) / 10;
      latestPosRef.current = { x: nextX, y: nextY };
      onUpdateSlide({
        deviceOffsetX: nextX,
        deviceOffsetY: nextY,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || !onUpdateSlide) return;

    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setIsDraggingItem(false);

    // Spring back inside hard bounds if user rubber-banded past edge
    if (drag.kind === 'device') {
      const curX = latestPosRef.current.x;
      const curY = latestPosRef.current.y;
      const clampedX = Math.max(-35, Math.min(35, curX));
      const clampedY = Math.max(-35, Math.min(35, curY));

      if (curX !== clampedX || curY !== clampedY) {
        const stopX = animateSpring({
          from: curX,
          to: clampedX,
          dampingRatio: 1.0,
          response: 0.28,
          onUpdate: (v) =>
            onUpdateSlide({ deviceOffsetX: Math.round(v * 10) / 10 }),
        });
        const stopY = animateSpring({
          from: curY,
          to: clampedY,
          dampingRatio: 1.0,
          response: 0.28,
          onUpdate: (v) =>
            onUpdateSlide({ deviceOffsetY: Math.round(v * 10) / 10 }),
        });
        cancelSpringRef.current = () => {
          stopX();
          stopY();
        };
      } else {
        onUpdateSlide({
          deviceOffsetX: Math.round(clampedX),
          deviceOffsetY: Math.round(clampedY),
        });
      }
    } else if (drag.kind === 'badge') {
      const clampedX = Math.max(8, Math.min(92, latestPosRef.current.x));
      const clampedY = Math.max(8, Math.min(92, latestPosRef.current.y));
      onUpdateSlide({
        badges: slide.badges.map((b) =>
          b.id === drag.badgeId ? { ...b, x: clampedX, y: clampedY } : b
        ),
      });
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={onClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragOver={
        canDrop
          ? (e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }
          : undefined
      }
      onDragLeave={canDrop ? () => setIsDraggingOver(false) : undefined}
      onDrop={canDrop ? handleDrop : undefined}
      className={`${className ?? ''} ${isDraggingOver ? 'canvas-drop-active' : ''} ${
        interactive ? (isDraggingItem ? 'canvas-grabbing' : 'canvas-interactive') : ''
      }`}
      style={style}
    />
  );
});
