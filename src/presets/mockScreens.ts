import { MockScreenId } from '../types';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (w <= 0 || h <= 0) return;
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStatusBar(ctx: CanvasRenderingContext2D, w: number, lightText: boolean) {
  ctx.save();
  ctx.fillStyle = lightText ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.88)';
  ctx.font = `600 ${Math.round(w * 0.036)}px Inter, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('9:41', w * 0.09, w * 0.068);

  // Signal + battery icons on right
  const rightX = w * 0.88;
  const barY = w * 0.056;
  const bw = w * 0.068;
  const bh = Math.max(3, w * 0.028);
  const pad = Math.max(0.6, bh * 0.16);
  ctx.strokeStyle = lightText ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.7)';
  ctx.lineWidth = Math.max(1, w * 0.004);
  roundRectPath(ctx, rightX - bw, barY, bw, bh, bh * 0.25);
  ctx.stroke();
  ctx.fillStyle = lightText ? '#4ade80' : '#16a34a';
  roundRectPath(
    ctx,
    rightX - bw + pad,
    barY + pad,
    Math.max(1, (bw - pad * 2) * 0.78),
    Math.max(1, bh - pad * 2),
    bh * 0.15
  );
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp procedural app UI screen inside (0, 0, w, h) so templates
 * look showcase-ready out of the box before the user uploads their own PNGs.
 */
export function drawMockScreen(
  ctx: CanvasRenderingContext2D,
  screenId: MockScreenId,
  w: number,
  h: number
) {
  ctx.save();

  switch (screenId) {
    case 'fintech': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#090d1a');
      bg.addColorStop(1, '#111827');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, true);

      // Header
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = `500 ${w * 0.036}px Inter, sans-serif`;
      ctx.fillText('Total Portfolio', w * 0.08, h * 0.13);

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${w * 0.105}px Plus Jakarta Sans, sans-serif`;
      ctx.fillText('$148,920.40', w * 0.08, h * 0.19);

      // Pill badge
      ctx.fillStyle = 'rgba(34,197,94,0.16)';
      roundRectPath(ctx, w * 0.08, h * 0.215, w * 0.34, h * 0.036, h * 0.018);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.font = `600 ${w * 0.032}px Inter, sans-serif`;
      ctx.fillText('▲ +14.8% this month', w * 0.105, h * 0.238);

      // Virtual Card
      const cardGrad = ctx.createLinearGradient(w * 0.08, h * 0.28, w * 0.92, h * 0.48);
      cardGrad.addColorStop(0, '#4f46e5');
      cardGrad.addColorStop(0.55, '#7c3aed');
      cardGrad.addColorStop(1, '#2563eb');
      ctx.fillStyle = cardGrad;
      roundRectPath(ctx, w * 0.08, h * 0.28, w * 0.84, h * 0.21, w * 0.05);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `700 ${w * 0.044}px Space Grotesk, sans-serif`;
      ctx.fillText('NOVA BLACK', w * 0.14, h * 0.33);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = `500 ${w * 0.042}px JetBrains Mono, monospace`;
      ctx.fillText('••••  ••••  ••••  4829', w * 0.14, h * 0.43);

      // Action buttons
      const actions = ['Send', 'Swap', 'Yield', 'More'];
      actions.forEach((label, idx) => {
        const bx = w * 0.08 + idx * w * 0.215;
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        roundRectPath(ctx, bx, h * 0.525, w * 0.185, h * 0.07, w * 0.035);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.font = `600 ${w * 0.032}px Inter, sans-serif`;
        ctx.fillText(label, bx + w * 0.092, h * 0.567);
      });
      ctx.textAlign = 'left';

      // Sparkline chart card
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      roundRectPath(ctx, w * 0.08, h * 0.625, w * 0.84, h * 0.17, w * 0.04);
      ctx.fill();
      ctx.beginPath();
      const pts = [0.76, 0.74, 0.75, 0.70, 0.71, 0.67, 0.68, 0.65];
      pts.forEach((py, i) => {
        const px = w * 0.13 + (i / (pts.length - 1)) * (w * 0.74);
        if (i === 0) ctx.moveTo(px, h * py);
        else ctx.lineTo(px, h * py);
      });
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = w * 0.01;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Recent list
      const rows = [
        { name: 'Apple Store', val: '-$1,199.00', col: '#f87171' },
        { name: 'Stripe Payout', val: '+$4,850.00', col: '#4ade80' },
        { name: 'Cloudflare', val: '-$42.00', col: '#f87171' },
      ];
      rows.forEach((row, i) => {
        const ry = h * 0.825 + i * h * 0.052;
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        roundRectPath(ctx, w * 0.08, ry, w * 0.84, h * 0.042, w * 0.02);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = `500 ${w * 0.034}px Inter, sans-serif`;
        ctx.fillText(row.name, w * 0.12, ry + h * 0.026);
        ctx.fillStyle = row.col;
        ctx.textAlign = 'right';
        ctx.fillText(row.val, w * 0.88, ry + h * 0.026);
        ctx.textAlign = 'left';
      });
      break;
    }

    case 'fitness': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071a12');
      bg.addColorStop(1, '#0c291d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, true);

      ctx.fillStyle = '#a7f3d0';
      ctx.font = `600 ${w * 0.036}px Inter, sans-serif`;
      ctx.fillText('TODAY’S ACTIVITY', w * 0.08, h * 0.13);

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${w * 0.085}px Outfit, sans-serif`;
      ctx.fillText('Daily Rings', w * 0.08, h * 0.18);

      // Concentric activity rings
      const cx = w * 0.5;
      const cy = h * 0.36;
      const rings = [
        { r: w * 0.27, color: '#a3e635', pct: 0.84 },
        { r: w * 0.20, color: '#34d399', pct: 0.72 },
        { r: w * 0.13, color: '#38bdf8', pct: 0.91 },
      ];
      rings.forEach((ring) => {
        ctx.beginPath();
        ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = w * 0.042;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, ring.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring.pct);
        ctx.strokeStyle = ring.color;
        ctx.lineCap = 'round';
        ctx.stroke();
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${w * 0.072}px Outfit, sans-serif`;
      ctx.fillText('684', cx, cy + h * 0.008);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = `600 ${w * 0.028}px Inter, sans-serif`;
      ctx.fillText('KCAL', cx, cy + h * 0.035);
      ctx.textAlign = 'left';

      // Metric cards
      const stats = [
        { title: 'Distance', val: '8.42 km', accent: '#a3e635' },
        { title: 'Heart Rate', val: '138 bpm', accent: '#fb7185' },
        { title: 'Zone 2', val: '42 min', accent: '#38bdf8' },
        { title: 'Streak', val: '24 Days', accent: '#fbbf24' },
      ];
      stats.forEach((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = w * 0.08 + col * w * 0.435;
        const sy = h * 0.56 + row * h * 0.135;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        roundRectPath(ctx, sx, sy, w * 0.405, h * 0.115, w * 0.045);
        ctx.fill();

        ctx.fillStyle = s.accent;
        ctx.beginPath();
        ctx.arc(sx + w * 0.055, sy + h * 0.035, w * 0.015, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = `500 ${w * 0.032}px Inter, sans-serif`;
        ctx.fillText(s.title, sx + w * 0.09, sy + h * 0.04);

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${w * 0.058}px Outfit, sans-serif`;
        ctx.fillText(s.val, sx + w * 0.05, sy + h * 0.088);
      });

      // CTA button
      ctx.fillStyle = '#a3e635';
      roundRectPath(ctx, w * 0.08, h * 0.855, w * 0.84, h * 0.068, h * 0.034);
      ctx.fill();
      ctx.fillStyle = '#052e16';
      ctx.textAlign = 'center';
      ctx.font = `700 ${w * 0.04}px Outfit, sans-serif`;
      ctx.fillText('Start Guided Run', w * 0.5, h * 0.896);
      ctx.textAlign = 'left';
      break;
    }

    case 'ai_chat': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#070b18');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, true);

      // Top bar
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${w * 0.052}px Space Grotesk, sans-serif`;
      ctx.fillText('Aether AI 4.0', w * 0.08, h * 0.135);
      ctx.fillStyle = '#38bdf8';
      roundRectPath(ctx, w * 0.65, h * 0.114, w * 0.27, h * 0.034, h * 0.017);
      ctx.fill();
      ctx.fillStyle = '#082f49';
      ctx.textAlign = 'center';
      ctx.font = `700 ${w * 0.028}px JetBrains Mono, monospace`;
      ctx.fillText('PRO MODEL', w * 0.785, h * 0.136);
      ctx.textAlign = 'left';

      // User bubble
      ctx.fillStyle = '#2563eb';
      roundRectPath(ctx, w * 0.24, h * 0.19, w * 0.68, h * 0.09, w * 0.045);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `500 ${w * 0.034}px Inter, sans-serif`;
      ctx.fillText('Summarize Q4 revenue &', w * 0.29, h * 0.228);
      ctx.fillText('highlight top 3 growth drivers.', w * 0.29, h * 0.256);

      // AI response card
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRectPath(ctx, w * 0.08, h * 0.31, w * 0.84, h * 0.44, w * 0.05);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.lineWidth = Math.max(1, w * 0.004);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = `700 ${w * 0.033}px JetBrains Mono, monospace`;
      ctx.fillText('✦ ANALYSIS COMPLETE • 0.4s', w * 0.13, h * 0.355);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = `500 ${w * 0.034}px Inter, sans-serif`;
      const lines = [
        'Q4 ARR grew +38% YoY to $12.4M,',
        'led by Enterprise expansion:',
        '',
        '1. Self-serve seats up +64%',
        '2. Net Dollar Retention at 132%',
        '3. APAC region doubled in Q4',
      ];
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, w * 0.13, h * 0.405 + idx * h * 0.038);
      });

      // Mini bar chart inside response
      const bars = [0.35, 0.52, 0.64, 0.92];
      bars.forEach((b, i) => {
        const bx = w * 0.15 + i * w * 0.18;
        const bh = h * 0.11 * b;
        const by = h * 0.72 - bh;
        ctx.fillStyle = i === 3 ? '#38bdf8' : 'rgba(148,163,184,0.35)';
        roundRectPath(ctx, bx, by, w * 0.11, bh, w * 0.02);
        ctx.fill();
      });

      // Prompt bar at bottom
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRectPath(ctx, w * 0.08, h * 0.85, w * 0.84, h * 0.068, h * 0.034);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = `400 ${w * 0.034}px Inter, sans-serif`;
      ctx.fillText('Ask anything or attach files…', w * 0.14, h * 0.89);
      break;
    }

    case 'music': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#2e1065');
      bg.addColorStop(0.55, '#1e1b4b');
      bg.addColorStop(1, '#09090b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, true);

      // Album artwork
      const artGrad = ctx.createLinearGradient(w * 0.12, h * 0.16, w * 0.88, h * 0.52);
      artGrad.addColorStop(0, '#ec4899');
      artGrad.addColorStop(0.5, '#8b5cf6');
      artGrad.addColorStop(1, '#06b6d4');
      ctx.fillStyle = artGrad;
      roundRectPath(ctx, w * 0.12, h * 0.15, w * 0.76, w * 0.76, w * 0.06);
      ctx.fill();

      // Inner vinyl glow
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.15 + w * 0.38, w * 0.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${w * 0.062}px Plus Jakarta Sans, sans-serif`;
      ctx.fillText('Midnight Frequencies', w * 0.12, h * 0.625);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = `500 ${w * 0.04}px Inter, sans-serif`;
      ctx.fillText('Solaris • Spatial Audio', w * 0.12, h * 0.668);

      // Progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRectPath(ctx, w * 0.12, h * 0.725, w * 0.76, h * 0.008, h * 0.004);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      roundRectPath(ctx, w * 0.12, h * 0.725, w * 0.48, h * 0.008, h * 0.004);
      ctx.fill();

      // Play button
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.82, w * 0.095, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.moveTo(w * 0.475, h * 0.798);
      ctx.lineTo(w * 0.54, h * 0.82);
      ctx.lineTo(w * 0.475, h * 0.842);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'analytics': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, false);

      ctx.fillStyle = '#0f172a';
      ctx.font = `800 ${w * 0.072}px Plus Jakarta Sans, sans-serif`;
      ctx.fillText('Workspace', w * 0.08, h * 0.14);
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${w * 0.036}px Inter, sans-serif`;
      ctx.fillText('3 sprints active • 94% on track', w * 0.08, h * 0.18);

      // Clean white cards
      const cards = [
        { tag: 'DESIGN', title: 'Mobile Checkout v3', pct: 0.86, col: '#6366f1' },
        { tag: 'BACKEND', title: 'Realtime Sync API', pct: 0.64, col: '#0ea5e9' },
        { tag: 'GROWTH', title: 'Onboarding Flow', pct: 0.94, col: '#10b981' },
      ];
      cards.forEach((c, i) => {
        const cy = h * 0.23 + i * h * 0.18;
        ctx.fillStyle = '#ffffff';
        roundRectPath(ctx, w * 0.08, cy, w * 0.84, h * 0.15, w * 0.045);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = Math.max(1, w * 0.003);
        ctx.stroke();

        ctx.fillStyle = c.col;
        ctx.font = `700 ${w * 0.028}px JetBrains Mono, monospace`;
        ctx.fillText(c.tag, w * 0.13, cy + h * 0.04);

        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${w * 0.046}px Plus Jakarta Sans, sans-serif`;
        ctx.fillText(c.title, w * 0.13, cy + h * 0.082);

        ctx.fillStyle = '#e2e8f0';
        roundRectPath(ctx, w * 0.13, cy + h * 0.11, w * 0.74, h * 0.012, h * 0.006);
        ctx.fill();
        ctx.fillStyle = c.col;
        roundRectPath(ctx, w * 0.13, cy + h * 0.11, w * 0.74 * c.pct, h * 0.012, h * 0.006);
        ctx.fill();
      });

      // Bottom summary dark card
      ctx.fillStyle = '#0f172a';
      roundRectPath(ctx, w * 0.08, h * 0.78, w * 0.84, h * 0.13, w * 0.045);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${w * 0.032}px Inter, sans-serif`;
      ctx.fillText('Team Velocity', w * 0.13, h * 0.825);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${w * 0.064}px Space Grotesk, sans-serif`;
      ctx.fillText('48 pts / wk', w * 0.13, h * 0.875);
      break;
    }

    case 'travel': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fff7ed');
      bg.addColorStop(1, '#ffedd5');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStatusBar(ctx, w, false);

      ctx.fillStyle = '#9a3412';
      ctx.font = `600 ${w * 0.034}px Inter, sans-serif`;
      ctx.fillText('UPCOMING TRIP', w * 0.08, h * 0.13);

      ctx.fillStyle = '#1c1917';
      ctx.font = `700 ${w * 0.08}px Playfair Display, serif`;
      ctx.fillText('Kyoto, Japan', w * 0.08, h * 0.19);

      // Hero photo card
      const photoGrad = ctx.createLinearGradient(w * 0.08, h * 0.23, w * 0.92, h * 0.56);
      photoGrad.addColorStop(0, '#fb7185');
      photoGrad.addColorStop(0.5, '#f97316');
      photoGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = photoGrad;
      roundRectPath(ctx, w * 0.08, h * 0.23, w * 0.84, h * 0.34, w * 0.055);
      ctx.fill();

      // Sun & mountains silhouette inside card
      ctx.fillStyle = 'rgba(254,240,138,0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.68, h * 0.34, w * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(28,25,23,0.45)';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.57);
      ctx.lineTo(w * 0.38, h * 0.41);
      ctx.lineTo(w * 0.65, h * 0.51);
      ctx.lineTo(w * 0.92, h * 0.39);
      ctx.lineTo(w * 0.92, h * 0.57);
      ctx.closePath();
      ctx.fill();

      // Itinerary cards
      const stops = [
        { time: '09:00 AM', place: 'Fushimi Inari Shrine' },
        { time: '01:30 PM', place: 'Nishiki Market Tasting' },
        { time: '06:00 PM', place: 'Gion Lantern Walk' },
      ];
      stops.forEach((s, i) => {
        const sy = h * 0.61 + i * h * 0.098;
        ctx.fillStyle = '#ffffff';
        roundRectPath(ctx, w * 0.08, sy, w * 0.84, h * 0.08, w * 0.035);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.font = `700 ${w * 0.028}px JetBrains Mono, monospace`;
        ctx.fillText(s.time, w * 0.13, sy + h * 0.03);
        ctx.fillStyle = '#1c1917';
        ctx.font = `600 ${w * 0.038}px DM Sans, sans-serif`;
        ctx.fillText(s.place, w * 0.13, sy + h * 0.06);
      });
      break;
    }
  }

  ctx.restore();
}
