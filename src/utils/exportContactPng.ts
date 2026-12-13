import { ExportResolution } from './exportHighResJpg';

export interface ContactExportData {
  discipline?: string;
  budget?: string;
  name?: string;
  email?: string;
  message?: string;
  resolution?: ExportResolution;
}

const DISCIPLINES = ['Films & Episodic', 'Advertising Campaign'] as const;
const BUDGET_RANGES = [
  'Under $10k',
  '$10k – $25k',
  '$25k – $75k',
  '$75k+',
  'Custom / TBD',
] as const;

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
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

function measureTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingEm: number,
  fontSize: number
): number {
  const spacing = trackingEm * fontSize;
  const extended = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (typeof extended.letterSpacing === 'string') {
    extended.letterSpacing = `${spacing}px`;
    const width = ctx.measureText(text).width;
    extended.letterSpacing = '0px';
    return width;
  }
  const chars = Array.from(text);
  return (
    chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
    Math.max(0, chars.length - 1) * spacing
  );
}

function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingEm: number,
  fontSize: number,
  align: 'left' | 'right' | 'center' = 'left'
) {
  const spacing = trackingEm * fontSize;
  const extended = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (typeof extended.letterSpacing === 'string') {
    extended.letterSpacing = `${spacing}px`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    extended.letterSpacing = '0px';
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * spacing;

  let cursor =
    align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + spacing;
  }
}

function makeLinearGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  stops: Array<[number, string]>
) {
  const grad = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const result: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      result.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        result.push(current);
        current = words[i];
      }
    }
    result.push(current);
  }

  return result;
}

/**
 * Exports the Contact section as a high-resolution transparent PNG using native Canvas 2D
 * (matching the exact DM Sans + Manrope emerald-obsidian editorial card design).
 */
export async function exportContactPng(
  data: ContactExportData = {}
): Promise<void> {
  const discipline = data.discipline ?? 'Films & Episodic';
  const budget = data.budget ?? '$25k – $75k';
  const nameValue = data.name?.trim() ?? '';
  const emailValue = data.email?.trim() ?? '';
  const messageValue = data.message?.trim() ?? '';
  const resolution = data.resolution ?? '5k';

  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('500 28px "DM Sans"'),
    document.fonts.load('300 14px "Manrope"'),
    document.fonts.load('400 14px "Manrope"'),
    document.fonts.load('500 14px "Manrope"'),
  ]);

  const cardW = 880;
  const cardH = 604;
  const pad = 64;
  const logicalW = cardW + pad * 2;
  const logicalH = cardH + pad * 2;
  const scale = resolution === '5k' ? 4 : 3;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    throw new Error('Unable to initialize Contact PNG export canvas.');
  }

  ctx.scale(scale, scale);

  const cardX = pad;
  const cardY = pad;
  const cardRadius = 28;

  // Ambient emerald outer halo + deep elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = '#050F0B';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(84, 166, 131, 0.24)';
  ctx.shadowBlur = 32;
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = '#050F0B';
  ctx.fill();
  ctx.restore();

  // Outer 1px frame border with subtle emerald-mint specular sheen
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  const borderGrad = ctx.createLinearGradient(
    cardX,
    cardY,
    cardX + cardW,
    cardY + cardH
  );
  borderGrad.addColorStop(0, 'rgba(169, 222, 194, 0.24)');
  borderGrad.addColorStop(0.32, 'rgba(169, 222, 194, 0.14)');
  borderGrad.addColorStop(0.68, 'rgba(169, 222, 194, 0.12)');
  borderGrad.addColorStop(1, 'rgba(141, 211, 178, 0.34)');
  ctx.fillStyle = borderGrad;
  ctx.fill();

  // Clip inner obsidian-forest surface (inset 1px)
  ctx.save();
  roundedRectPath(ctx, cardX + 1, cardY + 1, cardW - 2, cardH - 2, cardRadius - 1);
  ctx.clip();

  ctx.fillStyle = '#050F0B';
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Subtle ambient emerald radial depth matching ContactModal
  const glowTopLeft = ctx.createRadialGradient(
    cardX + cardW * 0.12,
    cardY + cardH * 0.14,
    0,
    cardX + cardW * 0.12,
    cardY + cardH * 0.14,
    cardW * 0.56
  );
  glowTopLeft.addColorStop(0, 'rgba(22, 88, 65, 0.28)');
  glowTopLeft.addColorStop(1, 'rgba(5, 15, 11, 0)');
  ctx.fillStyle = glowTopLeft;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  const glowBottomRight = ctx.createRadialGradient(
    cardX + cardW * 0.92,
    cardY + cardH * 0.88,
    0,
    cardX + cardW * 0.92,
    cardY + cardH * 0.88,
    cardW * 0.48
  );
  glowBottomRight.addColorStop(0, 'rgba(34, 122, 90, 0.18)');
  glowBottomRight.addColorStop(1, 'rgba(5, 15, 11, 0)');
  ctx.fillStyle = glowBottomRight;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Column geometry (5/12 left, 7/12 right)
  const leftColW = Math.round((cardW * 5) / 12);
  const splitX = cardX + leftColW;

  // Vertical hairline divider
  ctx.fillStyle = 'rgba(169, 222, 194, 0.10)';
  ctx.fillRect(splitX, cardY, 1, cardH);

  // ── Left Editorial Column ──
  const leftPad = 36;
  const lx = cardX + leftPad;
  const lw = leftColW - leftPad * 2;
  let ly = cardY + 46;

  ctx.textBaseline = 'alphabetic';

  // Kicker: Films & Advertising
  ctx.font = '300 11px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#7CC6A4';
  drawTracked(ctx, 'Films & Advertising', lx, ly, 0.2, 11, 'left');

  // 3-line Editorial Headline
  const headSize = 24.3;
  ctx.font = `500 ${headSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

  ly += 38;
  const line1W = measureTracked(ctx, 'Got a project in mind?', -0.035, headSize);
  ctx.fillStyle = makeLinearGrad(ctx, lx, lx + line1W, [
    [0, '#F4FBF7'],
    [0.5, '#CBEAD9'],
    [1, '#7BC4A2'],
  ]);
  drawTracked(ctx, 'Got a project in mind?', lx, ly, -0.035, headSize, 'left');

  ly += 32;
  const line2W = measureTracked(
    ctx,
    'Would you like to hire me?',
    -0.035,
    headSize
  );
  ctx.fillStyle = makeLinearGrad(ctx, lx, lx + line2W, [
    [0, '#E2F5EB'],
    [0.5, '#9FD7BA'],
    [1, '#5AA986'],
  ]);
  drawTracked(
    ctx,
    'Would you like to hire me?',
    lx,
    ly,
    -0.035,
    headSize,
    'left'
  );

  ly += 44;
  const line3W = measureTracked(ctx, 'Drop me a message', -0.035, headSize);
  ctx.fillStyle = makeLinearGrad(ctx, lx, lx + line3W, [
    [0, '#6FB897'],
    [0.52, '#EBF9F2'],
    [1, '#6FB897'],
  ]);
  drawTracked(ctx, 'Drop me a message', lx, ly, -0.035, headSize, 'left');

  // Helper copy
  ctx.font = '400 13px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#7CA593';
  const helperLines = wrapLines(
    ctx,
    'Share your scope, estimated budget, and production timeline.',
    lw - 10
  );
  ly += 34;
  for (const hLine of helperLines) {
    ctx.textAlign = 'left';
    ctx.fillText(hLine, lx, ly);
    ly += 21;
  }

  // Baseline-anchored live selection summary
  const summaryTopY = cardY + cardH - 134;
  ctx.fillStyle = 'rgba(169, 222, 194, 0.10)';
  ctx.fillRect(lx, summaryTopY, lw, 1);

  const row1Y = summaryTopY + 34;
  const row2Y = row1Y + 26;

  ctx.font = '400 12px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#638C7B';
  ctx.textAlign = 'left';
  ctx.fillText('Focus', lx, row1Y);
  ctx.fillText('Budget', lx, row2Y);

  ctx.font = '500 12px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#DFF4E8';
  ctx.textAlign = 'right';
  ctx.fillText(discipline, lx + lw, row1Y);
  ctx.fillText(budget, lx + lw, row2Y);

  ctx.font = '400 11px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#5E8675';
  ctx.textAlign = 'left';
  ctx.fillText(
    'Compositing · Environment & Lighting · AI Workflows',
    lx,
    cardY + cardH - 38
  );

  // ── Right Structured Form Column ──
  const rightPad = 36;
  const rx = splitX + rightPad;
  const rw = cardX + cardW - splitX - rightPad * 2;
  let ry = cardY + 50;

  const drawSectionLegend = (num: string, title: string, yPos: number) => {
    ctx.font = '400 11px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#5E8B78';
    ctx.textAlign = 'left';
    ctx.fillText(num, rx, yPos);

    ctx.font = '500 12px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#C9E5D7';
    ctx.fillText(title, rx + 21, yPos);
  };

  const drawPillRow = (
    items: readonly string[],
    selectedItem: string,
    startY: number
  ): number => {
    const pillH = 40;
    const pillPadX = 16;
    const gap = 8;
    let cx = rx;
    let cy = startY;

    ctx.font = '500 12px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';

    for (const label of items) {
      const textW = ctx.measureText(label).width;
      const pillW = Math.ceil(textW + pillPadX * 2);

      if (cx > rx && cx + pillW > rx + rw) {
        cx = rx;
        cy += pillH + gap;
      }

      const isSelected = label === selectedItem;

      if (isSelected) {
        ctx.save();
        ctx.shadowColor = 'rgba(124, 198, 164, 0.34)';
        ctx.shadowBlur = 18;
        roundedRectPath(ctx, cx, cy, pillW, pillH, pillH / 2);
        ctx.fillStyle = '#0D2A1F';
        ctx.fill();
        ctx.restore();
      }

      roundedRectPath(ctx, cx, cy, pillW, pillH, pillH / 2);
      ctx.fillStyle = isSelected ? '#0D2A1F' : '#06130E';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = isSelected
        ? 'rgba(141, 211, 178, 0.70)'
        : 'rgba(169, 222, 194, 0.14)';
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#EEF7F2' : '#83AC9A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx + pillW / 2, cy + pillH / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';

      cx += pillW + gap;
    }

    return cy + pillH;
  };

  // 01. Project Focus
  drawSectionLegend('01', 'Project Focus', ry);
  const focusEndY = drawPillRow(DISCIPLINES, discipline, ry + 12);

  // 02. Estimated Budget
  ry = focusEndY + 32;
  drawSectionLegend('02', 'Estimated Budget', ry);
  const budgetMatch = BUDGET_RANGES.includes(
    budget as (typeof BUDGET_RANGES)[number]
  )
    ? budget
    : 'Custom / TBD';
  const budgetEndY = drawPillRow(BUDGET_RANGES, budgetMatch, ry + 12);

  // 03. Contact Details
  ry = budgetEndY + 32;
  drawSectionLegend('03', 'Contact Details', ry);

  const fieldGap = 14;
  const fieldW = (rw - fieldGap) / 2;
  const labelY = ry + 22;
  const inputY = labelY + 8;
  const inputH = 42;

  ctx.font = '400 11px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#7DA694';
  ctx.textAlign = 'left';
  ctx.fillText('Name', rx, labelY);
  ctx.fillText('Email', rx + fieldW + fieldGap, labelY);

  const drawInput = (
    x: number,
    y: number,
    w: number,
    h: number,
    value: string,
    placeholder: string
  ) => {
    roundedRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(4, 12, 9, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(169, 222, 194, 0.14)';
    ctx.stroke();

    ctx.font = '400 13.5px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = value ? '#EEF7F2' : '#4B6B5C';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(value || placeholder, x + 16, y + h / 2 + 0.5, w - 32);
    ctx.textBaseline = 'alphabetic';
  };

  drawInput(rx, inputY, fieldW, inputH, nameValue, 'Your name');
  drawInput(
    rx + fieldW + fieldGap,
    inputY,
    fieldW,
    inputH,
    emailValue,
    'you@studio.com'
  );

  // 04. Project Brief
  ry = inputY + inputH + 30;
  drawSectionLegend('04', 'Project Brief', ry);

  const textAreaY = ry + 12;
  const textAreaH = 88;
  roundedRectPath(ctx, rx, textAreaY, rw, textAreaH, 12);
  ctx.fillStyle = 'rgba(4, 12, 9, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(169, 222, 194, 0.14)';
  ctx.stroke();

  ctx.font = '400 13.5px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = messageValue ? '#EEF7F2' : '#4B6B5C';
  ctx.textAlign = 'left';
  const briefLines = wrapLines(
    ctx,
    messageValue || 'Delivery dates, shot count, or creative notes.',
    rw - 32
  ).slice(0, 3);
  briefLines.forEach((line, idx) => {
    ctx.fillText(line, rx + 16, textAreaY + 26 + idx * 20);
  });

  // Footer hairline + Submit button
  const footerDividerY = textAreaY + textAreaH + 22;
  ctx.fillStyle = 'rgba(169, 222, 194, 0.10)';
  ctx.fillRect(rx, footerDividerY, rw, 1);

  const btnW = 148;
  const btnH = 44;
  const btnX = rx + rw - btnW;
  const btnY = footerDividerY + 18;

  ctx.save();
  ctx.shadowColor = 'rgba(84, 166, 131, 0.34)';
  ctx.shadowBlur = 22;
  roundedRectPath(ctx, btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fillStyle = '#06130E';
  ctx.fill();
  ctx.restore();

  roundedRectPath(ctx, btnX, btnY, btnW, btnH, btnH / 2);
  ctx.fillStyle = '#06130E';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(169, 222, 194, 0.22)';
  ctx.stroke();

  ctx.font = '500 12px "Manrope", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#E6F7EE';
  ctx.textBaseline = 'middle';
  drawTracked(ctx, 'Submit', btnX + 28, btnY + btnH / 2 + 0.5, 0.14, 12, 'left');

  // Vector right arrow inside Submit button
  const arrowX = btnX + btnW - 40;
  const arrowY = btnY + btnH / 2;
  ctx.strokeStyle = '#8DD3B2';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(arrowX, arrowY);
  ctx.lineTo(arrowX + 12, arrowY);
  ctx.moveTo(arrowX + 7.5, arrowY - 4.5);
  ctx.lineTo(arrowX + 12, arrowY);
  ctx.lineTo(arrowX + 7.5, arrowY + 4.5);
  ctx.stroke();

  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );

  if (!blob) {
    throw new Error('Failed to encode Contact section PNG.');
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `vfx-contact-section-${resolution}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}
