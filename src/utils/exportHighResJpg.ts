export type ExportResolution = '4k' | '5k';
export type ExportLayerMode = 'composite' | 'background' | 'text';

interface ResolutionSpec {
  width: number;
  height: number;
  label: string;
}

export const EXPORT_RESOLUTIONS: Record<ExportResolution, ResolutionSpec> = {
  '4k': {
    width: 3840,
    height: 2160,
    label: '4K · 3840 × 2160',
  },
  '5k': {
    width: 5120,
    height: 2880,
    label: '5K · 5120 × 2880',
  },
};

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingEm: number,
  fontSizePx: number
): number {
  const trackingPx = trackingEm * fontSizePx;
  const ctxWithSpacing = ctx as CanvasRenderingContext2D & {
    letterSpacing?: string;
  };

  if (typeof ctxWithSpacing.letterSpacing === 'string') {
    ctxWithSpacing.letterSpacing = `${trackingPx}px`;
    const width = ctx.measureText(text).width;
    ctxWithSpacing.letterSpacing = '0px';
    return width;
  }

  const chars = Array.from(text);
  const total = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0);
  return total + Math.max(0, chars.length - 1) * trackingPx;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingEm: number,
  fontSizePx: number,
  align: 'left' | 'right'
) {
  const trackingPx = trackingEm * fontSizePx;
  const ctxWithSpacing = ctx as CanvasRenderingContext2D & {
    letterSpacing?: string;
  };

  if (typeof ctxWithSpacing.letterSpacing === 'string') {
    ctxWithSpacing.letterSpacing = `${trackingPx}px`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctxWithSpacing.letterSpacing = '0px';
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * trackingPx;

  let cursorX = align === 'right' ? x - totalWidth : x;
  ctx.textAlign = 'left';

  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + trackingPx;
  }
}

function makeHorizontalGradient(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const grad = ctx.createLinearGradient(startX, 0, endX, 0);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

function drawBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const baseGrad = ctx.createLinearGradient(0, 0, width * 0.85, height);
  baseGrad.addColorStop(0, '#06130E');
  baseGrad.addColorStop(0.52, '#030806');
  baseGrad.addColorStop(1, '#05110C');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  const glowA = ctx.createRadialGradient(
    width * 0.14,
    height * 0.18,
    0,
    width * 0.14,
    height * 0.18,
    width * 0.56
  );
  glowA.addColorStop(0, 'rgba(18, 76, 56, 0.42)');
  glowA.addColorStop(1, 'rgba(3, 8, 6, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(
    width * 0.88,
    height * 0.82,
    0,
    width * 0.88,
    height * 0.82,
    width * 0.48
  );
  glowB.addColorStop(0, 'rgba(28, 114, 84, 0.28)');
  glowB.addColorStop(1, 'rgba(3, 8, 6, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  const glowC = ctx.createRadialGradient(
    width * 0.54,
    height * 0.48,
    0,
    width * 0.54,
    height * 0.48,
    width * 0.36
  );
  glowC.addColorStop(0, 'rgba(12, 48, 36, 0.24)');
  glowC.addColorStop(1, 'rgba(3, 8, 6, 0)');
  ctx.fillStyle = glowC;
  ctx.fillRect(0, 0, width, height);
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const scale = width / 1440;
  const sideMargin = 80 * scale;
  const leftEdge = sideMargin;
  const rightEdge = width - sideMargin;

  const displaySize = Math.round(121 * scale);
  const lineStep = Math.round(displaySize * 0.89);
  const subtitleSize = Math.round(24 * scale);
  const colophonSize = Math.round(12.2 * scale);

  const capHeight = displaySize * 0.72;
  const totalBlockHeight = capHeight + lineStep * 2;
  const line1Baseline = Math.round(height / 2 - totalBlockHeight / 2 + capHeight);
  const line2Baseline = line1Baseline + lineStep;
  const line3Baseline = line2Baseline + lineStep;

  ctx.textBaseline = 'alphabetic';

  // Left Monumental Multi-Tone Green Gradient Stack
  ctx.font = `500 ${displaySize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

  const vfxWidth = measureTrackedWidth(ctx, 'VFX', -0.055, displaySize);
  const creativeWidth = measureTrackedWidth(ctx, 'Creative', -0.055, displaySize);
  const specialistWidth = measureTrackedWidth(ctx, 'Specialist', -0.055, displaySize);
  const monolithSpan = Math.max(vfxWidth, creativeWidth, specialistWidth);

  ctx.fillStyle = makeHorizontalGradient(ctx, leftEdge, leftEdge + monolithSpan, [
    [0, '#F4FBF7'],
    [0.5, '#CBEAD9'],
    [1, '#7BC4A2'],
  ]);
  drawTrackedText(ctx, 'VFX', leftEdge, line1Baseline, -0.055, displaySize, 'left');

  ctx.fillStyle = makeHorizontalGradient(ctx, leftEdge, leftEdge + monolithSpan, [
    [0, '#E8F8EF'],
    [0.5, '#A6DCC0'],
    [1, '#4FA37F'],
  ]);
  drawTrackedText(ctx, 'Creative', leftEdge, line2Baseline, -0.055, displaySize, 'left');

  ctx.fillStyle = makeHorizontalGradient(ctx, leftEdge, leftEdge + monolithSpan, [
    [0, '#65B38F'],
    [0.5, '#387F60'],
    [1, '#1E4F3B'],
  ]);
  drawTrackedText(ctx, 'Specialist', leftEdge, line3Baseline, -0.055, displaySize, 'left');

  // Right Editorial Column locked to lower baseline
  const colophonBaseline = line3Baseline - Math.round(6 * scale);
  const subtitleBaseline = colophonBaseline - Math.round(26 * scale);

  ctx.font = `500 ${subtitleSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  const subWidth = measureTrackedWidth(
    ctx,
    'Films & Advertising',
    -0.025,
    subtitleSize
  );
  ctx.fillStyle = makeHorizontalGradient(ctx, rightEdge - subWidth, rightEdge, [
    [0, '#E6F7EE'],
    [1, '#86C7A8'],
  ]);
  drawTrackedText(
    ctx,
    'Films & Advertising',
    rightEdge,
    subtitleBaseline,
    -0.025,
    subtitleSize,
    'right'
  );

  // Flush-right capabilities line
  ctx.font = `300 ${colophonSize}px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif`;
  const segments = [
    { text: 'AI Workflows', color: '#83AC9A' },
    { text: '  ·  ', color: '#4B9B79' },
    { text: 'Environment & Lighting', color: '#83AC9A' },
    { text: '  ·  ', color: '#4B9B79' },
    { text: 'Compositing', color: '#83AC9A' },
  ];

  let rightCursor = rightEdge;
  for (const segment of segments) {
    ctx.fillStyle = segment.color;
    drawTrackedText(
      ctx,
      segment.text,
      rightCursor,
      colophonBaseline,
      0.14,
      colophonSize,
      'right'
    );
    rightCursor -= measureTrackedWidth(ctx, segment.text, 0.14, colophonSize);
  }
}

export async function exportLayerAsset(
  layer: ExportLayerMode,
  resolution: ExportResolution = '5k'
): Promise<void> {
  const { width, height } = EXPORT_RESOLUTIONS[resolution];
  const isTransparentPng = layer === 'text';

  if (layer !== 'background') {
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load('500 120px "DM Sans"'),
      document.fonts.load('300 40px "Manrope"'),
    ]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { alpha: isTransparentPng });
  if (!ctx) {
    throw new Error('Unable to initialize high-resolution export canvas.');
  }

  if (layer === 'background' || layer === 'composite') {
    await drawBackgroundLayer(ctx, width, height);
  }

  if (layer === 'text' || layer === 'composite') {
    drawTextLayer(ctx, width, height);
  }

  const mimeType = isTransparentPng ? 'image/png' : 'image/jpeg';
  const quality = isTransparentPng ? undefined : 1.0;
  const filename =
    layer === 'background'
      ? `vfx-background-layer-${resolution}.jpg`
      : layer === 'text'
      ? `vfx-text-layer-${resolution}.png`
      : `vfx-composite-${resolution}.jpg`;

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mimeType, quality)
  );

  if (!blob) {
    throw new Error('Failed to encode high-resolution layer asset.');
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}
