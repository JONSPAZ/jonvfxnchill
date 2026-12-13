export interface WebglSnapshotState {
  canvas: HTMLCanvasElement;
  bgScrollY: number;
  bgScrollScale: number;
  scrollSmooth: number;
}

export interface ExportViewportOptions {
  getWebglState: () => WebglSnapshotState | null;
  logoWrapperEl: HTMLElement | null;
  logoImgEl: HTMLImageElement | null;
  titleBlockEl: HTMLElement | null;
  subLineEl: HTMLElement | null;
  creditsLineEl: HTMLElement | null;
  showreelButtonEl: HTMLButtonElement | null;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFallbackEmeraldBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  const base = ctx.createLinearGradient(0, 0, w * 0.85, h);
  base.addColorStop(0, '#06130e');
  base.addColorStop(0.52, '#030906');
  base.addColorStop(1, '#05110c');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const g1 = ctx.createRadialGradient(
    w * 0.14,
    h * 0.18,
    0,
    w * 0.14,
    h * 0.18,
    w * 0.56,
  );
  g1.addColorStop(0, 'rgba(18, 76, 56, 0.45)');
  g1.addColorStop(1, 'rgba(3, 9, 6, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(
    w * 0.88,
    h * 0.82,
    0,
    w * 0.88,
    h * 0.82,
    w * 0.48,
  );
  g2.addColorStop(0, 'rgba(28, 114, 84, 0.3)');
  g2.addColorStop(1, 'rgba(3, 9, 6, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

export async function exportViewportAsJpg({
  getWebglState,
  logoWrapperEl,
  logoImgEl,
  titleBlockEl,
  subLineEl,
  creditsLineEl,
  showreelButtonEl,
}: ExportViewportOptions): Promise<void> {
  await document.fonts?.ready;

  const vw = Math.max(window.innerWidth, 1);
  const vh = Math.max(window.innerHeight, 1);
  const scale = Math.min(Math.max(window.devicePixelRatio || 2, 2), 3);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vw * scale);
  canvas.height = Math.round(vh * scale);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not initialize 2D export canvas.');
  }

  ctx.scale(scale, scale);

  // 1. Draw live WebGL background snapshot (or procedural fallback)
  const webgl = getWebglState();
  if (webgl?.canvas) {
    ctx.fillStyle = '#030a07';
    ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.translate(vw / 2, vh / 2 + webgl.bgScrollY);
    ctx.scale(webgl.bgScrollScale, webgl.bgScrollScale);
    ctx.drawImage(webgl.canvas, -vw / 2, -vh / 2, vw, vh);
    ctx.restore();
  } else {
    drawFallbackEmeraldBg(ctx, vw, vh);
  }

  // 2. Draw cropped Home logo
  if (
    logoWrapperEl &&
    logoImgEl &&
    logoImgEl.complete &&
    logoImgEl.naturalWidth > 0
  ) {
    const wrapRect = logoWrapperEl.getBoundingClientRect();
    const imgRect = logoImgEl.getBoundingClientRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(wrapRect.left, wrapRect.top, wrapRect.width, wrapRect.height);
    ctx.clip();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(
      logoImgEl,
      imgRect.left,
      imgRect.top,
      imgRect.width,
      imgRect.height,
    );
    ctx.restore();
  }

  // 3. Draw Hero Title Block
  if (titleBlockEl) {
    const rect = titleBlockEl.getBoundingClientRect();
    const cs = window.getComputedStyle(titleBlockEl);
    const fontSize = parseFloat(cs.fontSize) || 96;
    const lineHeight = parseFloat(cs.lineHeight) || fontSize * 0.95;
    const text = (titleBlockEl.innerText || 'VFX\nCreative\nSpecialist').trim();

    if (text && rect.width > 0 && rect.height > 0) {
      ctx.save();
      ctx.font = `${cs.fontWeight || '400'} ${fontSize}px ${cs.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const grad = ctx.createLinearGradient(
        rect.left,
        rect.top,
        rect.left + rect.width * 0.75,
        rect.top + rect.height,
      );
      grad.addColorStop(0, '#f1fcf5');
      grad.addColorStop(0.28, '#dcf6e6');
      grad.addColorStop(0.54, '#84c9a0');
      grad.addColorStop(0.78, '#438e66');
      grad.addColorStop(1, '#205139');
      ctx.fillStyle = grad;

      const lines = wrapTextLines(ctx, text, Math.max(rect.width + 24, 240));
      lines.forEach((line, idx) => {
        ctx.fillText(line, rect.left, rect.top + idx * lineHeight);
      });
      ctx.restore();
    }
  }

  // 4. Draw Subtitle Line
  if (subLineEl) {
    const rect = subLineEl.getBoundingClientRect();
    const cs = window.getComputedStyle(subLineEl);
    const fontSize = parseFloat(cs.fontSize) || 24;
    const text = (subLineEl.innerText || 'Films & Advertising').trim();

    if (text && rect.width > 0) {
      ctx.save();
      ctx.font = `${cs.fontWeight || '400'} ${fontSize}px ${cs.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const grad = ctx.createLinearGradient(
        rect.left,
        rect.top,
        rect.right,
        rect.top,
      );
      grad.addColorStop(0, '#f3fdf7');
      grad.addColorStop(0.46, '#daf4e5');
      grad.addColorStop(1, '#7bc098');
      ctx.fillStyle = grad;
      ctx.fillText(text, rect.left, rect.top);
      ctx.restore();
    }
  }

  // 5. Draw Credits Line
  if (creditsLineEl) {
    const rect = creditsLineEl.getBoundingClientRect();
    const cs = window.getComputedStyle(creditsLineEl);
    const fontSize = parseFloat(cs.fontSize) || 12;
    const text = (
      creditsLineEl.innerText ||
      'Compositing · Environment & Lighting · AI Workflows'
    )
      .replace(/\s+/g, ' ')
      .trim();

    if (text && rect.width > 0) {
      ctx.save();
      ctx.font = `${cs.fontWeight || '300'} ${fontSize}px ${cs.fontFamily}`;
      ctx.fillStyle = 'rgba(124, 153, 136, 0.85)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(text, rect.left, rect.top);
      ctx.restore();
    }
  }

  // 6. Draw Showreel Button
  if (showreelButtonEl) {
    const rect = showreelButtonEl.getBoundingClientRect();
    const label = (showreelButtonEl.innerText || 'View Showreel').trim();
    if (rect.width > 0 && rect.height > 0) {
      ctx.save();
      roundedRect(
        ctx,
        rect.left,
        rect.top,
        rect.width,
        rect.height,
        rect.height / 2,
      );
      ctx.fillStyle = '#04120d';
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(120, 205, 165, 0.48)';
      ctx.stroke();

      ctx.font = '500 12px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#f2fff7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.left + rect.width / 2, rect.top + rect.height / 2);
      ctx.restore();
    }
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.96),
  );
  if (!blob) {
    throw new Error('Failed to encode JPG export.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'jon-chilling-vfx-viewport.jpg';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
