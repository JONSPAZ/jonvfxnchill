import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Upload } from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';
import {
  SHOWCASE_PROJECTS,
  type ShowcaseProject,
} from '../data/showcaseProjects';
import { getOrGenerateProjectMp4 } from '../utils/vfxSampleMp4';
import {
  loadAllCustomCardVideos,
  saveCustomCardVideo,
} from '../utils/customVideoStore';

interface ShowcaseStackProps {
  isSceneActive: boolean;
  activeCardIndex: number;
  onSelectCard: (index: number) => void;
  onStepCard: (delta: number) => void;
  onOpenMotionReels?: () => void;
}

interface FullscreenMediaLayerProps {
  project: ShowcaseProject;
  isCurrent: boolean;
  isSceneActive: boolean;
  videoUrl?: string;
  onLoadCustomFile: (projectId: string, file: File) => void;
  setLayerRef: (el: HTMLDivElement | null) => void;
  setMediaRef: (el: HTMLDivElement | null) => void;
}

function FullscreenMediaLayer({
  project,
  isCurrent,
  isSceneActive,
  videoUrl,
  onLoadCustomFile,
  setLayerRef,
  setMediaRef,
}: FullscreenMediaLayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [posterBroken, setPosterBroken] = useState(false);

  const shouldPlay = isSceneActive && isCurrent && Boolean(videoUrl);

  // Continuously loop only the active project's MP4 while Showcase is active
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const startPlayback = () => {
      video.muted = true;
      video.loop = true;
      if (video.ended) {
        video.currentTime = 0;
      }
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => {
          // Ignore autoplay interruption
        });
      }
    };

    if (shouldPlay) {
      startPlayback();

      const handleVisibilityChange = () => {
        if (!document.hidden && video.paused) {
          startPlayback();
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => {
        document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange,
        );
      };
    }

    video.pause();
    if (video.readyState >= 1 && video.currentTime !== 0) {
      try {
        video.currentTime = 0;
      } catch {
        // Ignore seek error before metadata is ready
      }
    }
  }, [shouldPlay, videoUrl]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('video/') || file.name.endsWith('.mp4'))) {
      onLoadCustomFile(project.id, file);
    }
  };

  return (
    <div
      ref={setLayerRef}
      aria-hidden={!isCurrent}
      onDragOver={(e) => {
        if (!isCurrent || !isSceneActive) return;
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
      className={`absolute inset-0 h-full w-full overflow-hidden bg-[#020906] will-change-[clip-path] ${
        isCurrent && isSceneActive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        ref={setMediaRef}
        className="absolute inset-0 h-full w-full will-change-transform"
      >
        {/* Background Still Poster (only when provided) */}
        {project.poster && !posterBroken ? (
          <img
            src={project.poster}
            alt={`${project.title} — ${project.categories.join(', ')}`}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setPosterBroken(true)}
            className="h-full w-full object-cover select-none"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#0e3226] via-[#04120d] to-[#020705]" />
        )}

        {/* Active Silent Continuous-Looping MP4 Video Layer */}
        {videoUrl && (
          <video
            ref={videoRef}
            key={videoUrl}
            src={videoUrl}
            poster={project.poster}
            preload="auto"
            muted
            loop
            playsInline
            onCanPlay={(e) => {
              if (shouldPlay && e.currentTarget.paused) {
                e.currentTarget.muted = true;
                e.currentTarget.loop = true;
                const p = e.currentTarget.play();
                if (p) p.catch(() => {});
              }
            }}
            onEnded={(e) => {
              if (shouldPlay) {
                e.currentTarget.currentTime = 0;
                const p = e.currentTarget.play();
                if (p) p.catch(() => {});
              }
            }}
            onPause={(e) => {
              if (shouldPlay && !document.hidden) {
                if (e.currentTarget.ended) {
                  e.currentTarget.currentTime = 0;
                }
                const p = e.currentTarget.play();
                if (p) p.catch(() => {});
              }
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>

      {/* Breakdown-style Legibility Overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(2,9,6,0.72)_0%,transparent_40%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(2,9,6,0.55)_0%,transparent_22%)]"
      />

      {/* Drag & Drop MP4 Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[#03100b]/82 backdrop-blur-sm">
          <Upload className="h-8 w-8 text-[#9ae6be]" />
          <p className="text-sm font-light tracking-[0.14em] uppercase text-[#f2fff7]">
            Drop MP4 Video for {project.title}
          </p>
        </div>
      )}
    </div>
  );
}

export function ShowcaseStack({
  isSceneActive,
  activeCardIndex,
  onSelectCard,
  onStepCard,
  onOpenMotionReels,
}: ShowcaseStackProps) {
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [customVideosHydrated, setCustomVideosHydrated] = useState(false);
  const [displayedIndex, setDisplayedIndex] = useState(activeCardIndex);

  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLDivElement | null)[]>([]);
  const captionInnerRef = useRef<HTMLDivElement | null>(null);
  const prevActiveIndexRef = useRef(activeCardIndex);
  const prevSceneActiveRef = useRef(isSceneActive);
  const hasInitializedRef = useRef(false);

  const loadingRef = useRef<Record<string, boolean>>({});
  const customVideoIdsRef = useRef<Set<string>>(new Set());
  const customObjectUrlsRef = useRef<string[]>([]);

  // Restore any manually loaded MP4 videos saved in IndexedDB
  useEffect(() => {
    let cancelled = false;
    void loadAllCustomCardVideos().then((saved) => {
      if (cancelled) return;
      const restoredUrls: Record<string, string> = {};
      SHOWCASE_PROJECTS.forEach((project) => {
        const storageKey = `${project.id}::${project.videoUrl ?? 'none'}`;
        const blob =
          saved[storageKey] ??
          (!project.videoUrl ? saved[project.id] : undefined);
        if (blob) {
          const objectUrl = URL.createObjectURL(blob);
          customObjectUrlsRef.current.push(objectUrl);
          customVideoIdsRef.current.add(project.id);
          restoredUrls[project.id] = objectUrl;
        }
      });
      if (Object.keys(restoredUrls).length > 0) {
        setVideoUrls((prev) => ({ ...prev, ...restoredUrls }));
      }
      setCustomVideosHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      customObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      gsap.killTweensOf([
        ...layerRefs.current.filter(Boolean),
        ...mediaRefs.current.filter(Boolean),
        captionInnerRef.current,
      ].filter(Boolean));
    };
  }, []);

  const syncLayersInstant = useCallback((targetIdx: number) => {
    for (let i = 0; i < SHOWCASE_PROJECTS.length; i++) {
      const layer = layerRefs.current[i];
      const media = mediaRefs.current[i];
      if (layer) {
        gsap.killTweensOf(layer);
        gsap.set(layer, {
          clipPath:
            i <= targetIdx
              ? 'inset(0% 0% 0% 0%)'
              : 'inset(0% 100% 0% 0%)',
        });
      }
      if (media) {
        gsap.killTweensOf(media);
        gsap.set(media, { scale: 1 });
      }
    }
    const inner = captionInnerRef.current;
    if (inner) {
      gsap.killTweensOf(inner);
      gsap.set(inner, { autoAlpha: 1, y: 0 });
    }
    setDisplayedIndex(targetIdx);
  }, []);

  // Breakdown-style full-screen clip-path wipe + media scale + caption swap
  useLayoutEffect(() => {
    const wasActive = prevSceneActiveRef.current;
    const prevIdx = prevActiveIndexRef.current;

    if (!hasInitializedRef.current || (!wasActive && isSceneActive)) {
      hasInitializedRef.current = true;
      syncLayersInstant(activeCardIndex);
      prevActiveIndexRef.current = activeCardIndex;
      prevSceneActiveRef.current = isSceneActive;
      return;
    }

    prevSceneActiveRef.current = isSceneActive;

    if (activeCardIndex === prevIdx) return;

    if (!isSceneActive) {
      syncLayersInstant(activeCardIndex);
      prevActiveIndexRef.current = activeCardIndex;
      return;
    }

    if (activeCardIndex > prevIdx) {
      for (let i = prevIdx + 1; i < activeCardIndex; i++) {
        const intermediateLayer = layerRefs.current[i];
        const intermediateMedia = mediaRefs.current[i];
        if (intermediateLayer) {
          gsap.killTweensOf(intermediateLayer);
          gsap.set(intermediateLayer, { clipPath: 'inset(0% 0% 0% 0%)' });
        }
        if (intermediateMedia) {
          gsap.killTweensOf(intermediateMedia);
          gsap.set(intermediateMedia, { scale: 1 });
        }
      }
      const layer = layerRefs.current[activeCardIndex];
      const media = mediaRefs.current[activeCardIndex];
      if (layer) {
        gsap.fromTo(
          layer,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.55,
            ease: 'power2.inOut',
            overwrite: true,
          },
        );
      }
      if (media) {
        gsap.fromTo(
          media,
          { scale: 1.07 },
          {
            scale: 1,
            duration: 0.9,
            ease: 'power2.out',
            overwrite: true,
          },
        );
      }
    } else {
      for (let i = prevIdx; i > activeCardIndex; i--) {
        const layer = layerRefs.current[i];
        if (layer) {
          gsap.to(layer, {
            clipPath: 'inset(0% 100% 0% 0%)',
            duration: 0.5,
            ease: 'power2.inOut',
            overwrite: true,
          });
        }
      }
    }

    const inner = captionInnerRef.current;
    if (inner) {
      gsap.killTweensOf(inner);
      gsap.to(inner, {
        autoAlpha: 0,
        y: -8,
        duration: 0.14,
        ease: 'power1.in',
        onComplete: () => {
          setDisplayedIndex(activeCardIndex);
          gsap.set(inner, { y: 10 });
          gsap.to(inner, {
            autoAlpha: 1,
            y: 0,
            duration: 0.3,
            ease: 'power2.out',
          });
        },
      });
    } else {
      setDisplayedIndex(activeCardIndex);
    }

    prevActiveIndexRef.current = activeCardIndex;
  }, [activeCardIndex, isSceneActive, syncLayersInstant]);

  const ensureProjectMp4 = useCallback(
    async (project: ShowcaseProject) => {
      if (
        project.videoUrl ||
        videoUrls[project.id] ||
        customVideoIdsRef.current.has(project.id) ||
        loadingRef.current[project.id]
      ) {
        return;
      }

      loadingRef.current[project.id] = true;
      try {
        const url = await getOrGenerateProjectMp4(project);
        setVideoUrls((prev) =>
          prev[project.id] || customVideoIdsRef.current.has(project.id)
            ? prev
            : { ...prev, [project.id]: url },
        );
      } catch {
        // Silently keep poster if browser cannot encode preview
      } finally {
        loadingRef.current[project.id] = false;
      }
    },
    [videoUrls],
  );

  // Load active project's MP4 immediately and pre-warm the next one in background
  useEffect(() => {
    if (!isSceneActive || !customVideosHydrated) return;

    const currentProject = SHOWCASE_PROJECTS[activeCardIndex];
    if (currentProject) {
      void ensureProjectMp4(currentProject);
    }

    const nextProject = SHOWCASE_PROJECTS[activeCardIndex + 1];
    if (nextProject) {
      const timer = window.setTimeout(() => {
        void ensureProjectMp4(nextProject);
      }, 400);
      return () => window.clearTimeout(timer);
    }
  }, [isSceneActive, customVideosHydrated, activeCardIndex, ensureProjectMp4]);

  // ArrowUp / ArrowDown keyboard support when Showcase is active
  useEffect(() => {
    if (!isSceneActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        onStepCard(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        onStepCard(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSceneActive, onStepCard]);

  const handleLoadCustomFile = useCallback((projectId: string, file: File) => {
    const objectUrl = URL.createObjectURL(file);
    customObjectUrlsRef.current.push(objectUrl);
    customVideoIdsRef.current.add(projectId);

    setVideoUrls((prev) => ({ ...prev, [projectId]: objectUrl }));
    const project = SHOWCASE_PROJECTS.find((p) => p.id === projectId);
    const storageKey = `${projectId}::${project?.videoUrl ?? 'none'}`;
    void saveCustomCardVideo(storageKey, file);
  }, []);

  const displayedProject =
    SHOWCASE_PROJECTS[displayedIndex] ?? SHOWCASE_PROJECTS[0];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020906]">
      {SHOWCASE_PROJECTS.map((project, idx) => (
        <FullscreenMediaLayer
          key={project.id}
          project={project}
          isCurrent={idx === activeCardIndex}
          isSceneActive={isSceneActive}
          videoUrl={videoUrls[project.id] ?? project.videoUrl}
          onLoadCustomFile={handleLoadCustomFile}
          setLayerRef={(el) => {
            layerRefs.current[idx] = el;
          }}
          setMediaRef={(el) => {
            mediaRefs.current[idx] = el;
          }}
        />
      ))}

      {/* Bottom-Left Caption (Breakdown Style, All Project Texts Preserved) */}
      <div
        data-showcase-chrome="true"
        className={`pointer-events-none absolute right-[5.7vw] left-[5.7vw] z-20 max-w-[540px] md:right-auto md:bottom-[7vh] md:pr-6 ${
          displayedIndex >= 2 && onOpenMotionReels
            ? 'bottom-[142px]'
            : 'bottom-[96px]'
        }`}
      >
        <div
          ref={captionInnerRef}
          className="will-change-[transform,opacity]"
        >
          <p className="text-[11px] font-light tracking-[0.16em] text-[#8db89e] uppercase tabular-nums">
            {displayedProject.format} ·{' '}
            {String(displayedIndex + 1).padStart(2, '0')} /{' '}
            {String(SHOWCASE_PROJECTS.length).padStart(2, '0')}
          </p>
          <h2 className="mt-2 font-light text-[clamp(1.6rem,3vw,3rem)] leading-[1.08] tracking-[-0.03em] text-[#e6f7ec]">
            {displayedProject.title}
          </h2>
          <p
            className={`mt-2 text-[clamp(0.76rem,0.94vw,0.9rem)] font-light text-[#b7dfc8] ${
              displayedProject.roleLine
                ? 'tracking-[0.03em]'
                : 'tracking-[0.14em] uppercase'
            }`}
          >
            {displayedProject.roleLine ??
              displayedProject.categories.join(' · ')}
          </p>
          {displayedProject.breakdown && (
            <p className="mt-2.5 text-[clamp(0.8rem,1vw,0.95rem)] font-light leading-[1.5] text-[#9bb8a8]">
              {displayedProject.breakdown}
            </p>
          )}
        </div>
      </div>

      {/* Bottom-Right View Showcase CTA (Videos 3–5 Only; Stacked Cleanly on Mobile) */}
      {onOpenMotionReels && (
        <div
          data-showcase-chrome="true"
          className="pointer-events-none absolute bottom-[84px] left-[5.7vw] z-20 md:right-[5.7vw] md:bottom-[7vh] md:left-auto"
        >
          {displayedIndex >= 2 && (
            <div
              className={
                isSceneActive ? 'pointer-events-auto' : 'pointer-events-none'
              }
            >
              <LightBeamButton
                type="button"
                tabIndex={isSceneActive ? 0 : -1}
                onClick={onOpenMotionReels}
                aria-label="View Showcase"
                className="vfx-pill-btn group/cta !px-5 !py-2 text-[11.5px] sm:!px-6 sm:!py-2.5 sm:text-[12px]"
              >
                <span className="whitespace-nowrap">View Showcase</span>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-[#9ae6be] transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                />
              </LightBeamButton>
            </div>
          )}
        </div>
      )}

      {/* Right-Side Vertical Index Progress List (Breakdown Style) */}
      <div className="pointer-events-none absolute top-1/2 right-[2.4vw] z-20 hidden -translate-y-1/2 md:block">
        <div
          data-showcase-chrome="true"
          role="tablist"
          aria-label="Select VFX project"
          className={`flex flex-col items-end gap-3 ${
            isSceneActive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {SHOWCASE_PROJECTS.map((project, idx) => {
            const selected = idx === activeCardIndex;
            return (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={`${String(idx + 1).padStart(2, '0')} — ${project.title}`}
                onClick={() => onSelectCard(idx)}
                className={`cursor-pointer border-0 bg-transparent p-0 text-[10px] font-light tracking-[0.14em] uppercase tabular-nums transition-colors duration-300 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 ${
                  idx <= activeCardIndex
                    ? 'text-[#dcf6e6]'
                    : 'text-[#3f5a4b] hover:text-[#8db89e]'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
