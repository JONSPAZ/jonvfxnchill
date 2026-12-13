import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { ShowcaseProject } from '../data/showcaseProjects';

const mp4UrlCache = new Map<string, Promise<string>>();

const VIDEO_WIDTH = 1024;
const VIDEO_HEIGHT = 576;
const VIDEO_FPS = 30;
const TOTAL_FRAMES = 105; // 3.5 seconds smooth seamless loop

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Renders a clean, seamless looping cinematic frame with subtle anamorphic camera drift
 * and delicate edge vignette (no moving wipe lines or overlays).
 */
function renderLoopFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  frameIdx: number,
  totalFrames: number,
) {
  const progress = frameIdx / Math.max(1, totalFrames);
  const w = VIDEO_WIDTH;
  const h = VIDEO_HEIGHT;

  // Seamless cyclic camera breathing & subtle parallax drift
  const angle = progress * Math.PI * 2;
  const zoom = 1.035 + 0.03 * Math.sin(angle);
  const panX = Math.sin(angle) * 10;
  const panY = Math.cos(angle) * 4;

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = w / h;
  let drawW = w * zoom;
  let drawH = h * zoom;
  if (imgAspect > canvasAspect) {
    drawH = h * zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgAspect;
  }
  const dx = (w - drawW) * 0.5 + panX;
  const dy = (h - drawH) * 0.5 + panY;

  ctx.save();
  ctx.fillStyle = '#020806';
  ctx.fillRect(0, 0, w, h);

  ctx.filter = 'contrast(105%) saturate(108%)';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.filter = 'none';

  // Subtle cinematic edge vignette
  const vignette = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    w * 0.28,
    w * 0.5,
    h * 0.5,
    w * 0.72,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(2, 7, 5, 0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

async function encodeWithWebCodecs(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
): Promise<string> {
  const codecCandidates = ['avc1.4d0028', 'avc1.42001f', 'avc1.640028'];
  let selectedCodec: string | null = null;

  for (const codec of codecCandidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        bitrate: 4_500_000,
        framerate: VIDEO_FPS,
      });
      if (support.supported) {
        selectedCodec = codec;
        break;
      }
    } catch {
      // Try next codec profile
    }
  }

  if (!selectedCodec) {
    throw new Error('No supported H.264 VideoEncoder profile');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure({
    codec: selectedCodec,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    bitrate: 4_500_000,
    framerate: VIDEO_FPS,
  });

  const frameDurationUs = Math.round(1_000_000 / VIDEO_FPS);

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    if (encodeError) throw encodeError;
    renderLoopFrame(ctx, img, i, TOTAL_FRAMES);

    const frame = new VideoFrame(canvas, {
      timestamp: i * frameDurationUs,
      duration: frameDurationUs,
    });
    encoder.encode(frame, { keyFrame: i % 30 === 0 });
    frame.close();

    if (i % 10 === 9) {
      await new Promise<void>((r) => setTimeout(r, 0));
    }
  }

  await encoder.flush();
  encoder.close();
  if (encodeError) throw encodeError;

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  return URL.createObjectURL(blob);
}

async function encodeWithMediaRecorder(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
): Promise<string> {
  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  const stream = canvas.captureStream(VIDEO_FPS);
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType, videoBitsPerSecond: 4_000_000 } : undefined,
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () =>
      resolve(new Blob(chunks, { type: mimeType || 'video/mp4' }));
  });

  recorder.start();

  const stepMs = 1000 / VIDEO_FPS;
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    renderLoopFrame(ctx, img, i, TOTAL_FRAMES);
    await new Promise<void>((r) => setTimeout(r, stepMs));
  }

  recorder.stop();
  const blob = await done;
  return URL.createObjectURL(blob);
}

/**
 * Returns a clean looping MP4 URL for the given VFX project.
 * If the project defines a hosted `videoUrl`, that URL is returned directly.
 */
export function getOrGenerateProjectMp4(
  project: ShowcaseProject,
): Promise<string> {
  if (project.videoUrl) {
    return Promise.resolve(project.videoUrl);
  }

  const cached = mp4UrlCache.get(project.id);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    if (!project.poster) {
      throw new Error('Project has neither videoUrl nor poster');
    }
    const img = await loadImage(project.poster);
    const canvas = document.createElement('canvas');
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }

    if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
      try {
        return await encodeWithWebCodecs(canvas, ctx, img);
      } catch {
        // Fallback to MediaRecorder if WebCodecs H.264 fails in the browser
      }
    }

    return await encodeWithMediaRecorder(canvas, ctx, img);
  })();

  mp4UrlCache.set(project.id, promise);
  promise.catch(() => {
    mp4UrlCache.delete(project.id);
  });

  return promise;
}
