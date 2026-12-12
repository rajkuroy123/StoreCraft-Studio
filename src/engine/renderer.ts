import {
  BadgeIcon,
  DeviceFinish,
  DeviceFrameType,
  FloatingBadge,
  SlideConfig,
} from '../types';
import { drawMockScreen } from '../presets/mockScreens';

const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function preloadSlideImages(slides: SlideConfig[]): Promise<void> {
  const urls = new Set<string>();
  slides.forEach((s) => {
    if (s.primaryImage) urls.add(s.primaryImage);
    if (s.secondaryImage) urls.add(s.secondaryImage);
  });
  await Promise.all(
    Array.from(urls).map((u) => loadImage(u).catch(() => null))
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (w <= 0 || h <= 0) return;
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getFinishPalette(finish: DeviceFinish): {
  outer1: string;
  outer2: string;
  rim: string;
  button: string;
} {
  switch (finish) {
    case 'natural_titanium':
      return {
        outer1: '#9ca3af',
        outer2: '#4b5563',
        rim: 'rgba(255,255,255,0.45)',
        button: '#6b7280',
      };
    case 'silver':
      return {
        outer1: '#e5e7eb',
        outer2: '#9ca3af',
        rim: 'rgba(255,255,255,0.75)',
        button: '#cbd5e1',
      };
    case 'gold':
      return {
        outer1: '#f3d9b1',
        outer2: '#b08952',
        rim: 'rgba(255,248,220,0.65)',
        button: '#cfa96e',
      };
    case 'white':
      return {
        outer1: '#ffffff',
        outer2: '#d4d4d8',
        rim: 'rgba(255,255,255,0.9)',
        button: '#e4e4e7',
      };
    case 'space_black':
    default:
      return {
        outer1: '#3f3f46',
        outer2: '#18181b',
        rim: 'rgba(255,255,255,0.22)',
        button: '#27272a',
      };
  }
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  slide: SlideConfig,
  w: number,
  h: number,
  slideIndex: number,
  totalSlides: number,
  panoramicBg: boolean
) {
  ctx.save();
  const totalW = panoramicBg ? w * Math.max(1, totalSlides) : w;
  const offsetX = panoramicBg ? -slideIndex * w : 0;

  ctx.translate(offsetX, 0);

  if (slide.backgroundType === 'solid') {
    ctx.fillStyle = slide.bgColor1;
    ctx.fillRect(0, 0, totalW, h);
  } else if (slide.backgroundType === 'linear') {
    const rad = ((slide.bgAngle - 90) * Math.PI) / 180;
    const cx = totalW / 2;
    const cy = h / 2;
    const len = Math.hypot(totalW, h) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    );
    grad.addColorStop(0, slide.bgColor1);
    grad.addColorStop(0.55, slide.bgColor2);
    grad.addColorStop(1, slide.bgColor3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, totalW, h);
  } else if (slide.backgroundType === 'radial') {
    ctx.fillStyle = slide.bgColor1;
    ctx.fillRect(0, 0, totalW, h);
    const rg = ctx.createRadialGradient(
      totalW * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.05,
      totalW * 0.5,
      h * 0.48,
      Math.max(totalW, h) * 0.72
    );
    rg.addColorStop(0, slide.bgColor3);
    rg.addColorStop(0.45, slide.bgColor2);
    rg.addColorStop(1, slide.bgColor1);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, totalW, h);
  } else {
    // Aurora multi-blob mesh
    ctx.fillStyle = slide.bgColor1;
    ctx.fillRect(0, 0, totalW, h);

    const drawGlow = (gx: number, gy: number, gr: number, col: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, totalW, h);
      ctx.restore();
    };

    drawGlow(totalW * 0.22, h * 0.2, Math.max(w, h) * 0.75, slide.bgColor2, 0.85);
    drawGlow(totalW * 0.78, h * 0.35, Math.max(w, h) * 0.7, slide.bgColor3, 0.55);
    drawGlow(totalW * 0.48, h * 0.86, Math.max(w, h) * 0.85, slide.bgColor2, 0.75);
    if (panoramicBg && totalSlides > 1) {
      drawGlow(totalW * 0.52, h * 0.28, Math.max(w, h) * 0.65, slide.bgColor3, 0.42);
    }
  }

  // Pattern overlay
  if (slide.pattern !== 'none' && slide.patternOpacity > 0) {
    ctx.save();
    const isLightBg = isColorLight(slide.bgColor1);
    const strokeCol = isLightBg
      ? `rgba(15, 23, 42, ${slide.patternOpacity * 0.38})`
      : `rgba(255, 255, 255, ${slide.patternOpacity * 0.45})`;
    const fillCol = isLightBg
      ? `rgba(15, 23, 42, ${slide.patternOpacity * 0.42})`
      : `rgba(255, 255, 255, ${slide.patternOpacity * 0.5})`;

    const unit = Math.max(28, Math.round(Math.min(w, h) * 0.045));

    if (slide.pattern === 'grid') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = Math.max(1, unit * 0.025);
      for (let x = 0; x <= totalW; x += unit) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += unit) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(totalW, y);
        ctx.stroke();
      }
    } else if (slide.pattern === 'dots') {
      ctx.fillStyle = fillCol;
      const r = Math.max(1.5, unit * 0.055);
      for (let x = unit * 0.5; x < totalW; x += unit * 0.85) {
        for (let y = unit * 0.5; y < h; y += unit * 0.85) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (slide.pattern === 'diagonal') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = Math.max(1, unit * 0.03);
      const step = unit * 1.1;
      for (let x = -h; x < totalW + h; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.65, h);
        ctx.stroke();
      }
    } else if (slide.pattern === 'orbs') {
      ctx.fillStyle = fillCol;
      const orbs = [
        [0.14, 0.16, 0.12],
        [0.86, 0.24, 0.09],
        [0.12, 0.74, 0.15],
        [0.88, 0.82, 0.11],
      ];
      for (let s = 0; s < (panoramicBg ? totalSlides : 1); s++) {
        orbs.forEach(([ox, oy, or]) => {
          ctx.beginPath();
          ctx.arc(s * w + w * ox, h * oy, Math.min(w, h) * or, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

function isColorLight(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return false;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

interface StyledToken {
  text: string;
  accent: boolean;
}

function parseHeadlineTokens(headline: string): StyledToken[][] {
  const lines = headline.split('\n');
  return lines.map((line) => {
    const tokens: StyledToken[] = [];
    const regex = /(\*[^*]+\*)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        const plain = line.slice(lastIndex, match.index);
        plain.split(/(\s+)/).forEach((part) => {
          if (part) tokens.push({ text: part, accent: false });
        });
      }
      const accented = match[0].slice(1, -1);
      accented.split(/(\s+)/).forEach((part) => {
        if (part) tokens.push({ text: part, accent: true });
      });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      line
        .slice(lastIndex)
        .split(/(\s+)/)
        .forEach((part) => {
          if (part) tokens.push({ text: part, accent: false });
        });
    }
    return tokens;
  });
}

function wrapTokenLines(
  ctx: CanvasRenderingContext2D,
  paragraphs: StyledToken[][],
  maxWidth: number
): StyledToken[][] {
  const wrapped: StyledToken[][] = [];
  paragraphs.forEach((tokens) => {
    let currentLine: StyledToken[] = [];
    let currentWidth = 0;

    tokens.forEach((tok) => {
      const tw = ctx.measureText(tok.text).width;
      const isSpace = /^\s+$/.test(tok.text);
      if (currentLine.length > 0 && !isSpace && currentWidth + tw > maxWidth) {
        // Trim trailing whitespace
        while (
          currentLine.length > 0 &&
          /^\s+$/.test(currentLine[currentLine.length - 1].text)
        ) {
          currentLine.pop();
        }
        wrapped.push(currentLine);
        currentLine = [tok];
        currentWidth = tw;
      } else {
        if (currentLine.length === 0 && isSpace) return;
        currentLine.push(tok);
        currentWidth += tw;
      }
    });

    if (currentLine.length > 0) {
      wrapped.push(currentLine);
    }
  });
  return wrapped;
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  return lines;
}

function drawTextBlock(
  ctx: CanvasRenderingContext2D,
  slide: SlideConfig,
  boxX: number,
  boxY: number,
  boxW: number,
  isLandscape: boolean,
  verticalAnchor: 'top' | 'bottom' | 'middle'
) {
  ctx.save();
  const baseScale = isLandscape ? Math.min(boxW * 1.15, 780) : boxW;
  const eyebrowSize = Math.round(baseScale * 0.028 * Math.min(1.15, slide.headlineScale));
  const headlineSize = Math.round(
    baseScale * (isLandscape ? 0.095 : 0.092) * slide.headlineScale
  );
  const subtitleSize = Math.round(
    baseScale * (isLandscape ? 0.042 : 0.038) * Math.min(1.15, Math.max(0.85, slide.headlineScale))
  );

  // Measure headline lines
  ctx.font = `800 ${headlineSize}px "${slide.fontFamily}", Inter, sans-serif`;
  const paragraphs = parseHeadlineTokens(slide.headline || '');
  const headlineLines = wrapTokenLines(ctx, paragraphs, boxW);
  const headlineLineHeight = headlineSize * 1.12;

  // Measure subtitle lines
  ctx.font = `500 ${subtitleSize}px "${slide.fontFamily}", Inter, sans-serif`;
  const subtitleLines = slide.subtitle
    ? wrapPlainText(ctx, slide.subtitle, boxW * (isLandscape ? 0.96 : 0.9))
    : [];
  const subtitleLineHeight = subtitleSize * 1.4;

  const hasEyebrow = Boolean(slide.eyebrow.trim());
  const eyebrowH = hasEyebrow ? eyebrowSize * 2.1 : 0;
  const gap1 = hasEyebrow ? headlineSize * 0.35 : 0;
  const headlineBlockH = headlineLines.length * headlineLineHeight;
  const gap2 = subtitleLines.length > 0 ? subtitleSize * 0.75 : 0;
  const subtitleBlockH = subtitleLines.length * subtitleLineHeight;

  const totalH = eyebrowH + gap1 + headlineBlockH + gap2 + subtitleBlockH;

  let cursorY = boxY;
  if (verticalAnchor === 'bottom') {
    cursorY = boxY - totalH;
  } else if (verticalAnchor === 'middle') {
    cursorY = boxY - totalH / 2;
  }

  const anchorX =
    slide.textAlign === 'left'
      ? boxX
      : slide.textAlign === 'right'
      ? boxX + boxW
      : boxX + boxW / 2;

  // Draw Eyebrow
  if (hasEyebrow) {
    ctx.font = `700 ${eyebrowSize}px "${slide.fontFamily}", Inter, sans-serif`;
    const padX = eyebrowSize * 0.9;
    const textW = ctx.measureText(slide.eyebrow.toUpperCase()).width;
    const pillW = textW + padX * 2;
    const pillX =
      slide.textAlign === 'left'
        ? anchorX
        : slide.textAlign === 'right'
        ? anchorX - pillW
        : anchorX - pillW / 2;

    ctx.fillStyle = slide.eyebrowBg;
    roundRect(ctx, pillX, cursorY, pillW, eyebrowH, eyebrowH / 2);
    ctx.fill();

    ctx.fillStyle = slide.eyebrowColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      slide.eyebrow.toUpperCase(),
      pillX + pillW / 2,
      cursorY + eyebrowH / 2 + 1
    );
    cursorY += eyebrowH + gap1;
  }

  // Draw Headline
  ctx.font = `800 ${headlineSize}px "${slide.fontFamily}", Inter, sans-serif`;
  ctx.textBaseline = 'top';
  headlineLines.forEach((tokens) => {
    const lineWidth = tokens.reduce(
      (sum, t) => sum + ctx.measureText(t.text).width,
      0
    );
    let lx =
      slide.textAlign === 'left'
        ? anchorX
        : slide.textAlign === 'right'
        ? anchorX - lineWidth
        : anchorX - lineWidth / 2;

    ctx.textAlign = 'left';
    tokens.forEach((tok) => {
      ctx.fillStyle = tok.accent ? slide.accentColor : slide.textColor;
      ctx.fillText(tok.text, lx, cursorY);
      lx += ctx.measureText(tok.text).width;
    });
    cursorY += headlineLineHeight;
  });

  cursorY += gap2;

  // Draw Subtitle
  if (subtitleLines.length > 0) {
    ctx.font = `500 ${subtitleSize}px "${slide.fontFamily}", Inter, sans-serif`;
    ctx.fillStyle = slide.textColor;
    ctx.globalAlpha = 0.76;
    ctx.textAlign = slide.textAlign;
    ctx.textBaseline = 'top';
    subtitleLines.forEach((ln) => {
      ctx.fillText(ln, anchorX, cursorY);
      cursorY += subtitleLineHeight;
    });
  }

  ctx.restore();
}

function drawDeviceMockup(
  ctx: CanvasRenderingContext2D,
  opts: {
    frame: DeviceFrameType;
    finish: DeviceFinish;
    centerX: number;
    centerY: number;
    targetWidth: number;
    rotationDeg: number;
    shadowIntensity: number;
    screenRadius: number;
    imageSrc: string | null;
    mockScreen: SlideConfig['mockScreen'];
    imageFit: 'cover' | 'contain';
  }
) {
  const {
    frame,
    finish,
    centerX,
    centerY,
    targetWidth,
    rotationDeg,
    shadowIntensity,
    screenRadius,
    imageSrc,
    mockScreen,
    imageFit,
  } = opts;

  // Aspect ratios by device type
  const aspect =
    frame === 'ipad_pro'
      ? 1.34
      : frame === 'android_pixel'
      ? 2.12
      : 2.08; // iPhone aspect
  const devW = targetWidth;
  const devH = devW * aspect;

  const isFrameless = frame === 'frameless' || frame === 'none';
  const bezel =
    frame === 'none'
      ? 0
      : frame === 'frameless'
      ? devW * 0.012
      : frame === 'ipad_pro'
      ? devW * 0.036
      : devW * 0.044;

  const outerRadius =
    frame === 'none'
      ? screenRadius * (devW / 500)
      : frame === 'frameless'
      ? screenRadius * (devW / 440)
      : frame === 'ipad_pro'
      ? devW * 0.065
      : devW * 0.145;

  const innerW = devW - bezel * 2;
  const innerH = devH - bezel * 2;
  const innerRadius = Math.max(4, outerRadius - bezel * 0.78);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  const x = -devW / 2;
  const y = -devH / 2;

  // Ambient + contact drop shadow
  if (shadowIntensity > 0) {
    ctx.save();
    ctx.shadowColor = `rgba(2, 6, 23, ${0.48 * shadowIntensity})`;
    ctx.shadowBlur = devW * 0.18 * shadowIntensity;
    ctx.shadowOffsetX = devW * 0.02 * Math.sin((rotationDeg * Math.PI) / 180);
    ctx.shadowOffsetY = devW * 0.08 * shadowIntensity;
    ctx.fillStyle = '#000000';
    roundRect(ctx, x, y, devW, devH, outerRadius);
    ctx.fill();
    ctx.restore();
  }

  const palette = getFinishPalette(finish);

  // Side hardware buttons for realistic phone/tablet chassis
  if (!isFrameless) {
    ctx.fillStyle = palette.button;
    const btnW = devW * 0.014;
    if (frame === 'ipad_pro') {
      roundRect(ctx, x + devW * 0.75, y - btnW * 0.7, devW * 0.1, btnW, 3);
      ctx.fill();
    } else {
      // Left volume buttons
      roundRect(ctx, x - btnW * 0.75, y + devH * 0.2, btnW, devH * 0.065, 3);
      ctx.fill();
      roundRect(ctx, x - btnW * 0.75, y + devH * 0.28, btnW, devH * 0.065, 3);
      ctx.fill();
      // Right power button
      roundRect(ctx, x + devW - btnW * 0.25, y + devH * 0.25, btnW, devH * 0.095, 3);
      ctx.fill();
    }
  }

  // Outer metallic chassis
  if (frame !== 'none') {
    if (frame === 'frameless') {
      ctx.fillStyle =
        finish === 'white' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.22)';
      roundRect(ctx, x, y, devW, devH, outerRadius);
      ctx.fill();
    } else {
      const chassisGrad = ctx.createLinearGradient(x, y, x + devW, y + devH);
      chassisGrad.addColorStop(0, palette.outer1);
      chassisGrad.addColorStop(0.5, palette.outer2);
      chassisGrad.addColorStop(1, palette.outer1);
      ctx.fillStyle = chassisGrad;
      roundRect(ctx, x, y, devW, devH, outerRadius);
      ctx.fill();

      // Inner dark bezel plate
      const midInset = bezel * 0.26;
      ctx.fillStyle = '#09090b';
      roundRect(
        ctx,
        x + midInset,
        y + midInset,
        devW - midInset * 2,
        devH - midInset * 2,
        outerRadius - midInset * 0.6
      );
      ctx.fill();

      // Subtle metallic rim specular
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = Math.max(1.2, devW * 0.004);
      roundRect(ctx, x + 0.5, y + 0.5, devW - 1, devH - 1, outerRadius);
      ctx.stroke();
    }
  }

  // Screen clip area
  const sx = x + bezel;
  const sy = y + bezel;
  ctx.save();
  roundRect(ctx, sx, sy, innerW, innerH, innerRadius);
  ctx.clip();

  // Fill dark screen base
  ctx.fillStyle = '#090d16';
  ctx.fillRect(sx, sy, innerW, innerH);

  const cachedImg = imageSrc ? imageCache.get(imageSrc) : undefined;
  if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
    const iw = cachedImg.naturalWidth;
    const ih = cachedImg.naturalHeight;
    const scale =
      imageFit === 'cover'
        ? Math.max(innerW / iw, innerH / ih)
        : Math.min(innerW / iw, innerH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(
      cachedImg,
      sx + (innerW - dw) / 2,
      sy + (innerH - dh) / 2,
      dw,
      dh
    );
  } else {
    ctx.save();
    ctx.translate(sx, sy);
    drawMockScreen(ctx, mockScreen, innerW, innerH);
    ctx.restore();
  }

  // Subtle screen glass reflection on top-left corner
  const sheen = ctx.createLinearGradient(sx, sy, sx + innerW * 0.65, sy + innerH * 0.45);
  sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.015)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(sx, sy, innerW, innerH);

  // Camera / Dynamic Island / Notch cutouts
  if (frame === 'iphone_16_pro') {
    const islandW = innerW * 0.29;
    const islandH = innerW * 0.082;
    const ix = sx + (innerW - islandW) / 2;
    const iy = sy + innerW * 0.032;
    ctx.fillStyle = '#000000';
    roundRect(ctx, ix, iy, islandW, islandH, islandH / 2);
    ctx.fill();
    // Subtle lens glint
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(ix + islandW * 0.76, iy + islandH / 2, islandH * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (frame === 'iphone_classic') {
    const notchW = innerW * 0.44;
    const notchH = innerW * 0.075;
    const nx = sx + (innerW - notchW) / 2;
    ctx.fillStyle = '#09090b';
    roundRect(ctx, nx, sy - 4, notchW, notchH + 4, notchH * 0.42);
    ctx.fill();
  } else if (frame === 'android_pixel') {
    const holeR = innerW * 0.024;
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(sx + innerW / 2, sy + innerW * 0.055, holeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(sx + innerW / 2, sy + innerW * 0.055, holeR * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end screen clip

  // iPad Pro front camera dot in bezel
  if (frame === 'ipad_pro') {
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.arc(0, y + bezel * 0.5, bezel * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end rotation/translation
}

function drawBadgeIcon(
  ctx: CanvasRenderingContext2D,
  icon: BadgeIcon,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  if (icon === 'none') return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = size * 0.45;
  if (icon === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'sparkles') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.fill();
  } else if (icon === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.35);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.7, cy + r * 0.35);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.55);
    ctx.closePath();
    ctx.stroke();
  } else if (icon === 'zap') {
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.15, cy - r);
    ctx.lineTo(cx - r * 0.65, cy + r * 0.1);
    ctx.lineTo(cx, cy + r * 0.1);
    ctx.lineTo(cx - r * 0.15, cy + r);
    ctx.lineTo(cx + r * 0.65, cy - r * 0.1);
    ctx.lineTo(cx, cy - r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'check') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.32);
    ctx.lineTo(cx + r * 0.45, cy - r * 0.32);
    ctx.stroke();
  } else if (icon === 'award') {
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.2, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.32, cy + r * 0.35);
    ctx.lineTo(cx - r * 0.45, cy + r);
    ctx.lineTo(cx, cy + r * 0.75);
    ctx.lineTo(cx + r * 0.45, cy + r);
    ctx.lineTo(cx + r * 0.32, cy + r * 0.35);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFloatingBadges(
  ctx: CanvasRenderingContext2D,
  badges: FloatingBadge[],
  w: number,
  h: number,
  fontFamily: string
) {
  const unit = Math.min(w, h);
  badges.forEach((b) => {
    if (!b.text.trim()) return;
    ctx.save();
    const fontSize = Math.round(unit * 0.028);
    ctx.font = `700 ${fontSize}px "${fontFamily}", Inter, sans-serif`;
    const hasIcon = b.icon !== 'none';
    const iconW = hasIcon ? fontSize * 1.45 : 0;
    const padX = fontSize * 0.95;
    const padY = fontSize * 0.6;
    const textW = ctx.measureText(b.text).width;
    const pillW = padX * 2 + iconW + textW;
    const pillH = fontSize + padY * 2;

    const px = Math.max(
      12,
      Math.min(w - pillW - 12, (b.x / 100) * w - pillW / 2)
    );
    const py = Math.max(
      12,
      Math.min(h - pillH - 12, (b.y / 100) * h - pillH / 2)
    );

    ctx.shadowColor = 'rgba(2, 6, 23, 0.32)';
    ctx.shadowBlur = unit * 0.035;
    ctx.shadowOffsetY = unit * 0.012;

    if (b.style === 'outline') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      roundRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(1.5, fontSize * 0.09);
      ctx.stroke();
    } else {
      ctx.fillStyle = b.color;
      roundRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      if (b.style === 'glass') {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = Math.max(1, fontSize * 0.06);
        ctx.stroke();
      }
    }

    ctx.shadowColor = 'transparent';
    if (hasIcon) {
      drawBadgeIcon(
        ctx,
        b.icon,
        px + padX + fontSize * 0.48,
        py + pillH / 2,
        fontSize * 0.95,
        b.textColor
      );
    }

    ctx.fillStyle = b.textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, px + padX + iconW, py + pillH / 2 + 1);
    ctx.restore();
  });
}

export interface RenderOptions {
  slide: SlideConfig;
  width: number;
  height: number;
  slideIndex: number;
  totalSlides: number;
  panoramicBg: boolean;
}

export function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { slide, width, height, slideIndex, totalSlides, panoramicBg } = opts;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  ctx.clearRect(0, 0, width, height);

  // 1. Background + pattern
  drawBackground(ctx, slide, width, height, slideIndex, totalSlides, panoramicBg);

  const isLandscape = width > height * 1.15 || slide.layout === 'feature_banner';

  // 2. Layout geometry for Text & Device(s)
  if (isLandscape) {
    // Landscape / Google Play Feature Graphic (e.g. 1024x500)
    const padX = width * 0.065;
    const textW = width * 0.44;
    drawTextBlock(ctx, slide, padX, height * 0.5, textW, true, 'middle');

    const devBaseW = height * (slide.deviceFrame === 'ipad_pro' ? 0.56 : 0.46);
    const devW = devBaseW * slide.deviceScale;
    const cx = width * 0.76 + (slide.deviceOffsetX / 100) * width;
    const cy = height * 0.72 + (slide.deviceOffsetY / 100) * height;

    // Secondary background device in banner
    drawDeviceMockup(ctx, {
      frame: slide.deviceFrame,
      finish: slide.deviceFinish,
      centerX: cx + devW * 0.48,
      centerY: cy + height * 0.08,
      targetWidth: devW * 0.86,
      rotationDeg: slide.deviceRotation + 11,
      shadowIntensity: slide.deviceShadow * 0.8,
      screenRadius: slide.screenRadius,
      imageSrc: slide.secondaryImage,
      mockScreen: slide.secondaryMockScreen,
      imageFit: slide.imageFit,
    });

    // Primary foreground device
    drawDeviceMockup(ctx, {
      frame: slide.deviceFrame,
      finish: slide.deviceFinish,
      centerX: cx - devW * 0.18,
      centerY: cy,
      targetWidth: devW,
      rotationDeg: slide.deviceRotation,
      shadowIntensity: slide.deviceShadow,
      screenRadius: slide.screenRadius,
      imageSrc: slide.primaryImage,
      mockScreen: slide.mockScreen,
      imageFit: slide.imageFit,
    });
  } else {
    // Portrait Store Screenshot
    const padX = width * 0.085;
    const textW = width - padX * 2;
    const isBottomText = slide.layout === 'bottom_text';

    const baseDeviceWidth =
      width * (slide.deviceFrame === 'ipad_pro' ? 0.74 : 0.67);
    const devW = baseDeviceWidth * slide.deviceScale;

    let defaultCenterY = height * 0.695;
    if (isBottomText) {
      defaultCenterY = height * 0.345;
    } else if (slide.layout === 'zoom_bleed') {
      defaultCenterY = height * 0.78;
    }

    const cx = width * 0.5 + (slide.deviceOffsetX / 100) * width;
    const cy = defaultCenterY + (slide.deviceOffsetY / 100) * height;

    if (slide.layout === 'dual_overlap') {
      // Secondary device behind on right
      drawDeviceMockup(ctx, {
        frame: slide.deviceFrame,
        finish: slide.deviceFinish,
        centerX: cx + width * 0.16,
        centerY: cy + height * 0.035,
        targetWidth: devW * 0.84,
        rotationDeg: slide.deviceRotation + 8,
        shadowIntensity: slide.deviceShadow * 0.75,
        screenRadius: slide.screenRadius,
        imageSrc: slide.secondaryImage,
        mockScreen: slide.secondaryMockScreen,
        imageFit: slide.imageFit,
      });

      // Primary device in front on left
      drawDeviceMockup(ctx, {
        frame: slide.deviceFrame,
        finish: slide.deviceFinish,
        centerX: cx - width * 0.1,
        centerY: cy,
        targetWidth: devW * 0.9,
        rotationDeg: slide.deviceRotation - 5,
        shadowIntensity: slide.deviceShadow,
        screenRadius: slide.screenRadius,
        imageSrc: slide.primaryImage,
        mockScreen: slide.mockScreen,
        imageFit: slide.imageFit,
      });
    } else {
      drawDeviceMockup(ctx, {
        frame: slide.deviceFrame,
        finish: slide.deviceFinish,
        centerX: cx,
        centerY: cy,
        targetWidth: devW,
        rotationDeg: slide.deviceRotation,
        shadowIntensity: slide.deviceShadow,
        screenRadius: slide.screenRadius,
        imageSrc: slide.primaryImage,
        mockScreen: slide.mockScreen,
        imageFit: slide.imageFit,
      });
    }

    // Draw Headline Text Block
    if (isBottomText) {
      drawTextBlock(ctx, slide, padX, height * 0.935, textW, false, 'bottom');
    } else {
      drawTextBlock(ctx, slide, padX, height * 0.068, textW, false, 'top');
    }
  }

  // 3. Floating Badges
  drawFloatingBadges(ctx, slide.badges, width, height, slide.fontFamily);
}
