import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { WebglSnapshotState } from './exportJpg';

export interface ExportMp4Options {
  getWebglState: () => WebglSnapshotState | null;
  gotoScene: (index: number, direction: number) => void;
  getCurrentScene: () => number;
  logoWrapperEl: HTMLElement | null;
  logoImgEl: HTMLImageElement | null;
  scrollProgressEl: HTMLElement | null;
  titleBlockEl: HTMLElement | null;
  heroMeta1El: HTMLElement | null;
  subLineEl: HTMLElement | null;
  creditsLineEl: HTMLElement | null;
  showreelButtonEl: HTMLButtonElement | null;
  statementKickerEl: HTMLElement | null;
  statementEl: HTMLElement | null;
  heroMeta2El: HTMLElement | null;
  scrollCueLabelEl: HTMLElement | null;
  onProgress?: (percent: number) => void;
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

function getEffectiveOpacity(el: HTMLElement | null): number {
  if (!el) return 0;
  const cs = window.getComputedStyle(el);
  if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
  return Number.parseFloat(cs.opacity) || 0;
}

function getTransformScale(el: HTMLElement): number {
  const tf = window.getComputedStyle(el).transform;
  if (!tf || tf === 'none') return 1;
  try {
    const m = new DOMMatrix(tf);
    const sx = Math.hypot(m.a, m.b);
    return Number.isFinite(sx) && sx > 0.01 ? sx : 1;
  } catch {
    return 1;
  }
}

function getSectionEffectiveOpacity(el: HTMLElement | null): number {
  if (!el) return 0;
  const section = el.closest<HTMLElement>('.vfx-section');
  if (!section) return 1;
  const secAlpha = getEffectiveOpacity(section);
  if (secAlpha <= 0.004) return 0;
  const bg = section.querySelector<HTMLElement>('.bg');
  const bgAlpha = bg ? getEffectiveOpacity(bg) : 1;
  return secAlpha * bgAlpha;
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

function drawPillButton(
  ctx: CanvasRenderingContext2D,
  btnEl: HTMLElement,
  alpha: number,
  withPlayIcon: boolean,
) {
  const rect = btnEl.getBoundingClientRect();
  if (rect.width <= 1 || rect.height <= 1 || alpha <= 0.005) return;

  const scale = getTransformScale(btnEl);
  const label = (btnEl.innerText || '').trim();
  const cs = window.getComputedStyle(btnEl);
  const fontSize = (parseFloat(cs.fontSize) || 12) * scale;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Ambient emerald glow
  ctx.shadowColor = 'rgba(82, 182, 134, 0.32)';
  ctx.shadowBlur = 24 * scale;

  roundedRect(
    ctx,
    rect.left,
    rect.top,
    rect.width,
    rect.height,
    rect.height / 2,
  );
  ctx.fillStyle = 'rgba(4, 18, 13, 0.9)';
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1, 1.25 * scale);
  ctx.strokeStyle = 'rgba(120, 205, 165, 0.52)';
  ctx.stroke();

  ctx.font = `400 ${fontSize.toFixed(2)}px ${cs.fontFamily}`;
  ctx.fillStyle = '#f2fff7';
  ctx.textBaseline = 'middle';

  const centerY = rect.top + rect.height / 2;

  if (withPlayIcon) {
    const iconSize = Math.max(6, 10 * scale);
    const gap = 8 * scale;
    const textW = ctx.measureText(label).width;
    const totalW = iconSize + gap + textW;
    const startX = rect.left + (rect.width - totalW) / 2;

    // Play triangle
    ctx.beginPath();
    ctx.moveTo(startX, centerY - iconSize * 0.55);
    ctx.lineTo(startX + iconSize, centerY);
    ctx.lineTo(startX, centerY + iconSize * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#dcf6e6';
    ctx.fill();

    ctx.fillStyle = '#f2fff7';
    ctx.textAlign = 'left';
    ctx.fillText(label, startX + iconSize + gap, centerY + 0.5);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.left + rect.width / 2, centerY + 0.5);
  }

  ctx.restore();
}

function drawLiveFrame(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  opts: ExportMp4Options,
  elapsedMs: number,
) {
  // 1. Live WebGL Background
  const webgl = opts.getWebglState();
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

  // 2. Top 2px Emerald Scroll Progress Bar
  if (opts.scrollProgressEl) {
    const rect = opts.scrollProgressEl.getBoundingClientRect();
    ctx.save();
    ctx.fillStyle = 'rgba(132, 201, 160, 0.1)';
    ctx.fillRect(0, 0, vw, 2);
    if (rect.width > 0.5) {
      const grad = ctx.createLinearGradient(0, 0, vw, 0);
      grad.addColorStop(0, '#205139');
      grad.addColorStop(0.5, '#58a87c');
      grad.addColorStop(1, '#dcf6e6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, Math.max(2, rect.height));
    }
    ctx.restore();
  }

  // 3. Cropped Top-Left Brand Logo
  if (
    opts.logoWrapperEl &&
    opts.logoImgEl &&
    opts.logoImgEl.complete &&
    opts.logoImgEl.naturalWidth > 0
  ) {
    const wrapRect = opts.logoWrapperEl.getBoundingClientRect();
    const imgRect = opts.logoImgEl.getBoundingClientRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(wrapRect.left, wrapRect.top, wrapRect.width, wrapRect.height);
    ctx.clip();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(
      opts.logoImgEl,
      imgRect.left,
      imgRect.top,
      imgRect.width,
      imgRect.height,
    );
    ctx.restore();
  }

  // 4. Scene 1: Hero (SplitText chars + right meta)
  const heroAlpha = getSectionEffectiveOpacity(opts.titleBlockEl);
  if (heroAlpha > 0.005 && opts.titleBlockEl) {
    const titleEl = opts.titleBlockEl;
    const titleAlpha = heroAlpha * getEffectiveOpacity(titleEl);
    if (titleAlpha > 0.005) {
      const titleCs = window.getComputedStyle(titleEl);
      const fontSize = parseFloat(titleCs.fontSize) || 96;
      const fontStr = `${titleCs.fontWeight || '400'} ${fontSize.toFixed(2)}px ${titleCs.fontFamily}`;
      const lineEls = Array.from(
        titleEl.querySelectorAll<HTMLElement>('.clip-text'),
      );

      ctx.save();
      ctx.font = fontStr;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#dcf6e6';

      if (lineEls.length > 0) {
        for (const lineEl of lineEls) {
          const lineRect = lineEl.getBoundingClientRect();
          const lineAlpha = titleAlpha * getEffectiveOpacity(lineEl);
          if (lineAlpha <= 0.005 || lineRect.width <= 0 || lineRect.height <= 0) {
            continue;
          }

          ctx.save();
          ctx.beginPath();
          ctx.rect(
            lineRect.left - 8,
            lineRect.top - 4,
            lineRect.width + 20,
            lineRect.height + 8,
          );
          ctx.clip();

          // Collect leaf character elements produced by GSAP SplitText
          const allDivs = Array.from(lineEl.querySelectorAll<HTMLElement>('div'));
          const charEls = allDivs.filter(
            (el) => el.children.length === 0 && (el.textContent?.length ?? 0) > 0,
          );

          if (charEls.length > 0) {
            for (const charEl of charEls) {
              const charAlpha = lineAlpha * getEffectiveOpacity(charEl);
              if (charAlpha <= 0.005) continue;
              const charRect = charEl.getBoundingClientRect();
              const ch = charEl.textContent || '';
              if (!ch.trim()) continue;
              ctx.globalAlpha = charAlpha;
              ctx.fillText(ch, charRect.left, charRect.top);
            }
          } else {
            ctx.globalAlpha = lineAlpha;
            ctx.fillText((lineEl.innerText || '').trim(), lineRect.left, lineRect.top);
          }

          ctx.restore();
        }
      } else {
        const rect = titleEl.getBoundingClientRect();
        const lineHeight = parseFloat(titleCs.lineHeight) || fontSize * 0.95;
        ctx.globalAlpha = titleAlpha;
        (titleEl.innerText || '')
          .split('\n')
          .forEach((line, i) => ctx.fillText(line, rect.left, rect.top + i * lineHeight));
      }
      ctx.restore();
    }

    // Hero Right Meta (Films & Advertising, Credits, View Showreel)
    const meta1Alpha = heroAlpha * getEffectiveOpacity(opts.heroMeta1El);
    if (meta1Alpha > 0.005) {
      if (opts.subLineEl) {
        const rect = opts.subLineEl.getBoundingClientRect();
        const cs = window.getComputedStyle(opts.subLineEl);
        const fontSize = parseFloat(cs.fontSize) || 24;
        const text = (opts.subLineEl.innerText || 'Films & Advertising').trim();
        if (text && rect.width > 0) {
          ctx.save();
          ctx.globalAlpha = meta1Alpha;
          ctx.font = `${cs.fontWeight || '400'} ${fontSize.toFixed(2)}px ${cs.fontFamily}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const grad = ctx.createLinearGradient(rect.left, rect.top, rect.right, rect.top);
          grad.addColorStop(0, '#f3fdf7');
          grad.addColorStop(0.46, '#daf4e5');
          grad.addColorStop(1, '#7bc098');
          ctx.fillStyle = grad;
          ctx.fillText(text, rect.left, rect.top);
          ctx.restore();
        }
      }

      if (opts.creditsLineEl) {
        const rect = opts.creditsLineEl.getBoundingClientRect();
        const cs = window.getComputedStyle(opts.creditsLineEl);
        const fontSize = parseFloat(cs.fontSize) || 12;
        const text = (opts.creditsLineEl.innerText || '')
          .replace(/\s+/g, ' ')
          .trim();
        if (text && rect.width > 0) {
          ctx.save();
          ctx.globalAlpha = meta1Alpha;
          ctx.font = `${cs.fontWeight || '300'} ${fontSize.toFixed(2)}px ${cs.fontFamily}`;
          ctx.fillStyle = 'rgba(124, 153, 136, 0.85)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(text, rect.left, rect.top);
          ctx.restore();
        }
      }

      if (opts.showreelButtonEl) {
        drawPillButton(ctx, opts.showreelButtonEl, meta1Alpha, true);
      }
    }
  }

  // 5. Scene 2: Artist Statement (About Kicker + SplitText lines + Film & TV Credits CTA)
  const stmtSectionAlpha = getSectionEffectiveOpacity(opts.statementEl);
  if (stmtSectionAlpha > 0.005) {
    // About Kicker
    if (opts.statementKickerEl) {
      const kickerAlpha =
        stmtSectionAlpha * getEffectiveOpacity(opts.statementKickerEl);
      if (kickerAlpha > 0.005) {
        const rect = opts.statementKickerEl.getBoundingClientRect();
        const cs = window.getComputedStyle(opts.statementKickerEl);
        const fontSize = parseFloat(cs.fontSize) || 13;
        ctx.save();
        ctx.globalAlpha = kickerAlpha;
        // Hairline dash
        const lineGrad = ctx.createLinearGradient(
          rect.left,
          0,
          rect.left + 24,
          0,
        );
        lineGrad.addColorStop(0, '#84c9a0');
        lineGrad.addColorStop(1, 'rgba(132, 201, 160, 0.15)');
        ctx.fillStyle = lineGrad;
        ctx.fillRect(rect.left, rect.top + rect.height / 2 - 0.5, 24, 1);

        ctx.font = `300 ${fontSize.toFixed(2)}px ${cs.fontFamily}`;
        ctx.fillStyle = '#84c9a0';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('ABOUT', rect.left + 34, rect.top + rect.height / 2);
        ctx.restore();
      }
    }

    // Statement Heading Lines (live scale 0.7 -> 1 & line y travel)
    if (opts.statementEl) {
      const stmtEl = opts.statementEl;
      const stmtAlpha = stmtSectionAlpha * getEffectiveOpacity(stmtEl);
      if (stmtAlpha > 0.005) {
        const cs = window.getComputedStyle(stmtEl);
        const baseFontSize = parseFloat(cs.fontSize) || 38;
        const scale = getTransformScale(stmtEl);
        const scaledFontSize = baseFontSize * scale;
        const lineEls = Array.from(
          stmtEl.querySelectorAll<HTMLElement>('.clip-text'),
        );

        ctx.save();
        ctx.font = `${cs.fontWeight || '300'} ${scaledFontSize.toFixed(2)}px ${cs.fontFamily}`;
        ctx.fillStyle = '#dff4e7';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        if (lineEls.length > 0) {
          for (const lineEl of lineEls) {
            const lineAlpha = stmtAlpha * getEffectiveOpacity(lineEl);
            if (lineAlpha <= 0.005) continue;
            const lineRect = lineEl.getBoundingClientRect();
            const lineText = (lineEl.textContent || '')
              .replace(/\s+/g, ' ')
              .trim();
            if (!lineText) continue;
            ctx.globalAlpha = lineAlpha;
            ctx.fillText(lineText, lineRect.left, lineRect.top);
          }
        } else {
          const rect = stmtEl.getBoundingClientRect();
          ctx.globalAlpha = stmtAlpha;
          ctx.fillText((stmtEl.innerText || '').trim(), rect.left, rect.top);
        }
        ctx.restore();
      }
    }

    // Statement Right Meta (Feature Films · Series + Film & TV Credits button)
    if (opts.heroMeta2El) {
      const meta2Alpha =
        stmtSectionAlpha * getEffectiveOpacity(opts.heroMeta2El);
      if (meta2Alpha > 0.005) {
        const noteEl =
          opts.heroMeta2El.querySelector<HTMLElement>('.statement-cta-note');
        if (noteEl) {
          const noteAlpha = meta2Alpha * getEffectiveOpacity(noteEl);
          if (noteAlpha > 0.005) {
            const rect = noteEl.getBoundingClientRect();
            const cs = window.getComputedStyle(noteEl);
            const scale = getTransformScale(noteEl);
            const fontSize = (parseFloat(cs.fontSize) || 12) * scale;
            ctx.save();
            ctx.globalAlpha = noteAlpha;
            ctx.font = `${cs.fontWeight || '300'} ${fontSize.toFixed(2)}px ${cs.fontFamily}`;
            ctx.fillStyle = '#6d8579';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              (noteEl.innerText || 'Feature Films · Series').trim(),
              rect.left + rect.width / 2,
              rect.top + rect.height / 2,
            );
            ctx.restore();
          }
        }

        const btnEl =
          opts.heroMeta2El.querySelector<HTMLElement>('.vfx-pill-btn');
        if (btnEl) {
          const btnAlpha = meta2Alpha * getEffectiveOpacity(btnEl);
          drawPillButton(ctx, btnEl, btnAlpha, false);
        }
      }
    }
  }

  // 6. Bottom-Center Scroll / Back Cue
  if (opts.scrollCueLabelEl) {
    const labelRect = opts.scrollCueLabelEl.getBoundingClientRect();
    const cs = window.getComputedStyle(opts.scrollCueLabelEl);
    const pulse = 0.48 + 0.44 * (0.5 + 0.5 * Math.sin((elapsedMs / 3200) * Math.PI * 2));
    const text = (opts.scrollCueLabelEl.textContent || 'Scroll')
      .trim()
      .toUpperCase();

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.font = `300 ${parseFloat(cs.fontSize) || 10}px ${cs.fontFamily}`;
    ctx.fillStyle = 'rgba(141, 184, 158, 0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      text.split('').join(' '),
      labelRect.left + labelRect.width / 2,
      labelRect.top + labelRect.height / 2,
    );

    // Subtle hairline thread below label
    const lineX = labelRect.left + labelRect.width / 2;
    const lineTop = labelRect.bottom + 10;
    const lineH = 44;
    ctx.globalAlpha = 1;
    const trackGrad = ctx.createLinearGradient(0, lineTop, 0, lineTop + lineH);
    trackGrad.addColorStop(0, 'rgba(132, 201, 160, 0.35)');
    trackGrad.addColorStop(0.6, 'rgba(86, 115, 99, 0.2)');
    trackGrad.addColorStop(1, 'rgba(86, 115, 99, 0)');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(lineX - 0.5, lineTop, 1, lineH);

    // Animated glowing flow segment
    const flowPhase = (elapsedMs % 2400) / 2400;
    const flowY = lineTop + flowPhase * (lineH + 20) - 20;
    ctx.beginPath();
    ctx.rect(lineX - 1, lineTop, 2, lineH);
    ctx.clip();
    const flowGrad = ctx.createLinearGradient(0, flowY, 0, flowY + 20);
    flowGrad.addColorStop(0, 'rgba(220, 246, 230, 0)');
    flowGrad.addColorStop(0.5, 'rgba(220, 246, 230, 0.9)');
    flowGrad.addColorStop(1, 'rgba(220, 246, 230, 0)');
    ctx.fillStyle = flowGrad;
    ctx.fillRect(lineX - 0.5, flowY, 1, 20);
    ctx.restore();
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

async function pickSupportedAvcCodec(
  width: number,
  height: number,
  fps: number,
): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  const candidates = ['avc1.640028', 'avc1.4d002a', 'avc1.42001f'];
  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 12_000_000,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {
      // Try next codec profile
    }
  }
  return null;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function exportScrollAnimationAsMp4(
  opts: ExportMp4Options,
): Promise<void> {
  await document.fonts?.ready;

  // Ensure we start cleanly on Scene 0 (Hero) before recording
  if (opts.getCurrentScene() !== 0) {
    opts.gotoScene(0, -1);
    await waitMs(1400);
  }

  const vw = Math.max(window.innerWidth, 1);
  const vh = Math.max(window.innerHeight, 1);

  // Scale up to crisp 1920px wide max while keeping even H.264 dimensions
  const rawScale = Math.min(Math.max(window.devicePixelRatio || 1, 1), 1920 / vw, 2);
  const width = Math.max(2, Math.floor((vw * rawScale) / 2) * 2);
  const height = Math.max(2, Math.floor((vh * rawScale) / 2) * 2);
  const scaleX = width / vw;
  const scaleY = height / vh;
  const fps = 60;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not initialize 2D recording canvas.');
  }

  // Choreography timeline (total 6.4s):
  // 0.00s -> Hold Hero
  // 0.90s -> Fake scroll down to Scene 2 (About Statement + Film & TV Credits)
  // 3.70s -> Fake scroll up back to Scene 1 (Hero)
  // 6.40s -> Finish seamless loop
  const TOTAL_DURATION_MS = 6400;
  const SCROLL_DOWN_AT_MS = 900;
  const SCROLL_UP_AT_MS = 3700;

  const codec = await pickSupportedAvcCodec(width, height, fps);

  if (codec) {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
      },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let encoderError: Error | null = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    encoder.configure({
      codec,
      width,
      height,
      bitrate: 12_000_000,
      framerate: fps,
      avc: { format: 'avc' },
    });

    const startTime = performance.now();
    let scrolledDown = false;
    let scrolledUp = false;
    let frameIndex = 0;
    let lastTimestampUs = -1;

    await new Promise<void>((resolve, reject) => {
      const step = (now: number) => {
        if (encoderError) {
          reject(encoderError);
          return;
        }

        const elapsedMs = now - startTime;

        if (!scrolledDown && elapsedMs >= SCROLL_DOWN_AT_MS) {
          scrolledDown = true;
          opts.gotoScene(1, 1);
        }
        if (!scrolledUp && elapsedMs >= SCROLL_UP_AT_MS) {
          scrolledUp = true;
          opts.gotoScene(0, -1);
        }

        ctx.save();
        ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        drawLiveFrame(ctx, vw, vh, opts, elapsedMs);
        ctx.restore();

        let timestampUs = Math.round(elapsedMs * 1000);
        if (timestampUs <= lastTimestampUs) {
          timestampUs = lastTimestampUs + Math.round(1_000_000 / fps);
        }
        lastTimestampUs = timestampUs;

        const frame = new VideoFrame(canvas, {
          timestamp: timestampUs,
          duration: Math.round(1_000_000 / fps),
        });
        encoder.encode(frame, { keyFrame: frameIndex % 60 === 0 });
        frame.close();
        frameIndex++;

        opts.onProgress?.(
          Math.min(99, Math.round((elapsedMs / TOTAL_DURATION_MS) * 100)),
        );

        if (elapsedMs < TOTAL_DURATION_MS) {
          window.requestAnimationFrame(step);
        } else {
          resolve();
        }
      };

      window.requestAnimationFrame(step);
    });

    await encoder.flush();
    encoder.close();
    muxer.finalize();

    opts.onProgress?.(100);
    const mp4Blob = new Blob([target.buffer], { type: 'video/mp4' });
    triggerDownload(mp4Blob, 'jon-chilling-vfx-scroll.mp4');
    return;
  }

  // Fallback: MediaRecorder (prefers native video/mp4, falls back to webm)
  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(
    stream,
    mimeType
      ? { mimeType, videoBitsPerSecond: 12_000_000 }
      : { videoBitsPerSecond: 12_000_000 },
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(100);

  const startTime = performance.now();
  let scrolledDown = false;
  let scrolledUp = false;

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const elapsedMs = now - startTime;
      if (!scrolledDown && elapsedMs >= SCROLL_DOWN_AT_MS) {
        scrolledDown = true;
        opts.gotoScene(1, 1);
      }
      if (!scrolledUp && elapsedMs >= SCROLL_UP_AT_MS) {
        scrolledUp = true;
        opts.gotoScene(0, -1);
      }

      ctx.save();
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      drawLiveFrame(ctx, vw, vh, opts, elapsedMs);
      ctx.restore();

      opts.onProgress?.(
        Math.min(99, Math.round((elapsedMs / TOTAL_DURATION_MS) * 100)),
      );

      if (elapsedMs < TOTAL_DURATION_MS) {
        window.requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    window.requestAnimationFrame(step);
  });

  recorder.stop();
  await stopPromise;
  stream.getTracks().forEach((t) => t.stop());

  opts.onProgress?.(100);
  const isMp4 = mimeType.includes('mp4');
  const blob = new Blob(chunks, {
    type: isMp4 ? 'video/mp4' : 'video/webm',
  });
  triggerDownload(
    blob,
    isMp4 ? 'jon-chilling-vfx-scroll.mp4' : 'jon-chilling-vfx-scroll.webm',
  );
}
