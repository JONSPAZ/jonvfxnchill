import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export const DEFAULT_YOUTUBE_VIDEO_URL =
  'https://youtu.be/KRkrLc-Ncpc?si=abSkQXmdtKMf3xEB';

export function extractYouTubeVideoId(input: string): string {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id) return id;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((seg) =>
        ['embed', 'shorts', 'live', 'v'].includes(seg),
      );
      if (markerIdx !== -1 && segments[markerIdx + 1]) {
        return segments[markerIdx + 1];
      }
    }
  } catch {
    // Fallback to raw input regex below
  }

  const match = trimmed.match(
    /(?:v=|\/embed\/|\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  return match?.[1] ?? 'KRkrLc-Ncpc';
}

interface YoutubeFeatureCardProps {
  isSceneActive: boolean;
  videoUrl?: string;
  label?: string;
  title?: string;
  roleLine?: string;
  onStepPrevious: () => void;
  onStepNext?: () => void;
}

export function YoutubeFeatureCard({
  isSceneActive,
  videoUrl = DEFAULT_YOUTUBE_VIDEO_URL,
  label = 'Last Signal by Jonatan Paz',
  title = 'A Dystopian Teaser',
  roleLine = 'Creative Director, On-Set VFX Supervisor, VFX Generalist',
  onStepPrevious,
  onStepNext,
}: YoutubeFeatureCardProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const iframeLoadedRef = useRef(false);
  const pendingUnmuteRef = useRef(false);

  const [shouldRenderIframe, setShouldRenderIframe] = useState(isSceneActive);
  const [controlsUnlocked, setControlsUnlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const videoId = useMemo(() => extractYouTubeVideoId(videoUrl), [videoUrl]);

  const embedSrc = useMemo(() => {
    const params = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      loop: '1',
      playlist: videoId,
      enablejsapi: '1',
      rel: '0',
      modestbranding: '1',
      color: 'white',
      playsinline: '1',
    });
    if (typeof window !== 'undefined' && window.location.origin) {
      params.set('origin', window.location.origin);
    }
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  }, [videoId]);

  const postPlayerCommand = (
    func: 'playVideo' | 'pauseVideo' | 'mute' | 'unMute' | 'setVolume',
    args: unknown[] = [],
  ) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*',
    );
  };

  // Mount iframe on scene entry for immediate autoplay; pause & cleanly unmount after exit fade
  useEffect(() => {
    if (isSceneActive) {
      iframeLoadedRef.current = false;
      pendingUnmuteRef.current = false;
      setShouldRenderIframe(true);
      setControlsUnlocked(false);
      setIsMuted(true);
      return;
    }

    pendingUnmuteRef.current = false;
    postPlayerCommand('pauseVideo');
    setControlsUnlocked(false);
    setIsMuted(true);

    const unmountTimer = window.setTimeout(() => {
      setShouldRenderIframe(false);
    }, 340);
    return () => window.clearTimeout(unmountTimer);
  }, [isSceneActive]);

  // Keyboard navigation: ArrowUp / PageUp goes back to Statement, ArrowDown / PageDown loops to VFX Creative Specialist
  useEffect(() => {
    if (!isSceneActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        onStepPrevious();
      } else if ((e.key === 'ArrowDown' || e.key === 'PageDown') && onStepNext) {
        e.preventDefault();
        onStepNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSceneActive, onStepPrevious, onStepNext]);

  const unmutePlayer = () => {
    setIsMuted(false);
    if (iframeLoadedRef.current) {
      postPlayerCommand('unMute');
      postPlayerCommand('setVolume', [100]);
      postPlayerCommand('playVideo');
    } else {
      pendingUnmuteRef.current = true;
    }
  };

  const unmuteAndUnlock = () => {
    setControlsUnlocked(true);
    unmutePlayer();
  };

  const handleToggleMute = () => {
    if (isMuted) {
      unmutePlayer();
    } else {
      setIsMuted(true);
      postPlayerCommand('mute');
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020906]">
      {/* Full-Screen Edge-to-Edge YouTube Video Layer */}
      <div className="absolute inset-0 h-full w-full overflow-hidden bg-[#020906]">
        {shouldRenderIframe && (
          <iframe
            ref={iframeRef}
            key={embedSrc}
            src={embedSrc}
            title={`${label} — ${title}`}
            onLoad={() => {
              iframeLoadedRef.current = true;
              if (pendingUnmuteRef.current) {
                pendingUnmuteRef.current = false;
                postPlayerCommand('unMute');
                postPlayerCommand('setVolume', [100]);
              }
              postPlayerCommand('playVideo');
            }}
            className={
              controlsUnlocked
                ? 'pointer-events-auto absolute inset-0 h-full w-full border-0'
                : 'pointer-events-none absolute top-1/2 left-1/2 h-[max(100vh,56.25vw)] w-[max(100vw,177.78vh)] -translate-x-1/2 -translate-y-1/2 border-0'
            }
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}

        {/* Pre-Interaction Scroll-Friendly Shield: autoplays full-bleed while keeping scroll fluid; click unmutes & unlocks player */}
        {!controlsUnlocked && isSceneActive && (
          <button
            type="button"
            aria-label={`Unmute and control ${label} — ${title}`}
            onClick={unmuteAndUnlock}
            className="pointer-events-auto absolute inset-0 z-10 cursor-pointer border-0 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#84c9a0]"
          />
        )}
      </div>

      {/* Breakdown / Showcase Legibility Overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(0deg,rgba(2,9,6,0.72)_0%,transparent_40%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(2,9,6,0.55)_0%,transparent_22%)]"
      />

      {/* Bottom-Left Caption (Breakdown / Showcase Style, All Texts Preserved) */}
      <div
        data-showcase-chrome="true"
        className="pointer-events-none absolute right-[5.7vw] bottom-[96px] left-[5.7vw] z-20 max-w-[540px] md:right-auto md:bottom-[7vh] md:pr-6"
      >
        <p className="text-[11px] font-light tracking-[0.16em] text-[#8db89e] uppercase">
          {label}
        </p>
        <h2 className="mt-2 font-light text-[clamp(1.6rem,3vw,3rem)] leading-[1.08] tracking-[-0.03em] text-[#e6f7ec]">
          {title}
        </h2>
        {roleLine && (
          <p className="mt-2.5 text-[clamp(0.8rem,1vw,0.95rem)] font-light leading-[1.5] text-[#9bb8a8]">
            {roleLine}
          </p>
        )}
      </div>

      {/* Right-Edge Minimal Sound Toggle */}
      <div className="pointer-events-none absolute top-[82px] right-[4.5vw] z-20 md:top-1/2 md:right-[2.4vw] md:-translate-y-1/2">
        <div data-showcase-chrome="true">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-0 bg-transparent p-0 text-[10px] font-light tracking-[0.14em] uppercase transition-colors duration-300 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 ${
              isSceneActive ? 'pointer-events-auto' : 'pointer-events-none'
            } ${
              isMuted
                ? 'text-[#8db89e] hover:text-[#dcf6e6]'
                : 'text-[#dcf6e6]'
            }`}
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{isMuted ? 'Sound On' : 'Mute'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
