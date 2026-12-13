import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, X } from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';
import {
  FILM_CREDITS_LIST,
  SHOWCASE_VIDEOS,
  type ShowcaseVideoItem,
} from '../data/showcaseCredits';

interface ShowcaseModalProps {
  isOpen: boolean;
  initialChapter?: 'credits' | 'videos';
  onClose: () => void;
  onStartProject: () => void;
  onOpenAbout: () => void;
}

interface VideoRowThumbnailProps {
  item: ShowcaseVideoItem;
  isActive: boolean;
}

function VideoRowThumbnail({ item, isActive }: VideoRowThumbnailProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isActive) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive]);

  return (
    <div
      className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-[6px] border bg-[#030c08] transition-all duration-300 sm:h-14 sm:w-24 ${
        isActive
          ? 'border-[#84c9a0]/55 shadow-[0_8px_22px_rgba(0,0,0,0.65),0_0_18px_rgba(132,201,160,0.18)]'
          : 'border-[#84c9a0]/18 group-hover:border-[#84c9a0]/45'
      }`}
    >
      {item.videoSrc ? (
        <video
          ref={videoRef}
          src={item.videoSrc}
          poster={item.posterSrc}
          muted
          loop
          playsInline
          preload="metadata"
          className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isActive ? 'scale-105' : 'scale-100 group-hover:scale-105'
          }`}
        />
      ) : item.posterSrc ? (
        <img
          src={item.posterSrc}
          alt={item.title}
          draggable={false}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isActive ? 'scale-105' : 'scale-100 group-hover:scale-105'
          }`}
        />
      ) : (
        <div
          style={{
            background:
              item.previewGradient ??
              'radial-gradient(115% 95% at 24% 24%, rgba(36, 120, 94, 0.42) 0%, rgba(10, 38, 28, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
          }}
          className="h-full w-full"
        />
      )}

      {/* Subtle Play Indicator Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#020805]/25"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border backdrop-blur-xs transition-all duration-300 ${
            isActive
              ? 'scale-105 border-[#84c9a0]/75 bg-[#09291d]/75 text-[#f1fcf5] shadow-[0_0_14px_rgba(132,201,160,0.35)]'
              : 'scale-100 border-[#84c9a0]/35 bg-[#030c08]/60 text-[#dcf6e6] group-hover:border-[#84c9a0]/65'
          }`}
        >
          <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
        </span>
      </div>
    </div>
  );
}

export function ShowcaseModal({
  isOpen,
  initialChapter = 'credits',
  onStartProject,
  onOpenAbout,
}: ShowcaseModalProps) {
  const totalCredits = FILM_CREDITS_LIST.length;
  const totalVideos = SHOWCASE_VIDEOS.length;

  const [chapter, setChapter] = useState<'credits' | 'videos'>(initialChapter);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedVideoRowIndex, setSelectedVideoRowIndex] = useState(0);
  const [hoveredVideoRowIndex, setHoveredVideoRowIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);

  // Ambient cursor light field
  const auraXRaw = useMotionValue(60);
  const auraYRaw = useMotionValue(44);

  const auraX = useSpring(auraXRaw, { stiffness: 105, damping: 24, mass: 0.85 });
  const auraY = useSpring(auraYRaw, { stiffness: 105, damping: 24, mass: 0.85 });

  const ambientCursorField = useMotionTemplate`radial-gradient(660px circle at ${auraX}% ${auraY}%, rgba(132, 201, 160, 0.085), rgba(32, 81, 57, 0.04) 42%, transparent 76%)`;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setChapter(initialChapter);
    } else {
      setActiveVideoIndex(null);
      setHoveredIndex(null);
      setSelectedIndex(0);
      setHoveredVideoRowIndex(null);
      setSelectedVideoRowIndex(0);
      setChapter('credits');
    }
  }, [isOpen, initialChapter]);

  // Video lightbox keyboard navigation (captures Escape before parent closes)
  useEffect(() => {
    if (activeVideoIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        setActiveVideoIndex(null);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveVideoIndex((prev) =>
          prev === null ? 0 : (prev + 1) % SHOWCASE_VIDEOS.length,
        );
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveVideoIndex((prev) =>
          prev === null
            ? 0
            : (prev - 1 + SHOWCASE_VIDEOS.length) % SHOWCASE_VIDEOS.length,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeVideoIndex]);

  // Keyboard Up/Down navigation for credits & motion reels lists
  useEffect(() => {
    if (!isOpen || activeVideoIndex !== null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (chapter === 'credits') {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setHoveredIndex(null);
          setSelectedIndex((prev) => (prev + 1) % totalCredits);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setHoveredIndex(null);
          setSelectedIndex((prev) => (prev - 1 + totalCredits) % totalCredits);
        }
      } else if (chapter === 'videos' && totalVideos > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setHoveredVideoRowIndex(null);
          setSelectedVideoRowIndex((prev) => (prev + 1) % totalVideos);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setHoveredVideoRowIndex(null);
          setSelectedVideoRowIndex(
            (prev) => (prev - 1 + totalVideos) % totalVideos,
          );
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, chapter, activeVideoIndex, totalCredits, totalVideos]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const nx = e.clientX / w;
    const ny = e.clientY / h;

    auraXRaw.set(nx * 100);
    auraYRaw.set(ny * 100);
  };

  // Intercept wheel inside the credits list so users can scroll freely without accidental scene jumps
  const handleCreditsListWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const canScroll = el.scrollHeight > el.clientHeight + 1;
    if (!canScroll) return;

    const atTop = el.scrollTop <= 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;

    if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
      e.stopPropagation();
    }
  };

  const activeCreditIndex = hoveredIndex !== null ? hoveredIndex : selectedIndex;
  const activeCredit =
    FILM_CREDITS_LIST[activeCreditIndex] ?? FILM_CREDITS_LIST[0];

  const activeVideoRowIndex =
    hoveredVideoRowIndex !== null ? hoveredVideoRowIndex : selectedVideoRowIndex;

  const activeLightboxVideo =
    activeVideoIndex !== null ? SHOWCASE_VIDEOS[activeVideoIndex] : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          key="showcase-credits-stage"
          role="region"
          aria-label="Showcase — Film & TV Credits"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          onPointerMove={handlePointerMove}
          className="fixed inset-0 z-40 flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#030906] md:h-screen"
        >
          {/* Ambient Obsidian-Emerald Atmosphere */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_54%_at_18%_22%,rgba(22,74,52,0.28),transparent_72%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_48%_at_84%_72%,rgba(16,58,42,0.24),transparent_70%)]" />
            <motion.div
              style={
                reducedMotion ? undefined : { background: ambientCursorField }
              }
              className="absolute inset-0"
            />
          </div>

          {/* Top Bar Clearing Persistent Navigation + Chapter Switcher */}
          <div className="relative z-20 mx-auto flex w-full max-w-[1360px] items-center justify-end px-[5.6vw] pt-[78px] sm:pt-[98px]">
            <div
              role="tablist"
              aria-label="Showcase chapters"
              className="flex items-center gap-5 sm:gap-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={chapter === 'credits'}
                onClick={() => setChapter('credits')}
                className={`cursor-pointer border-b pb-1 text-[10.5px] font-light whitespace-nowrap tracking-[0.16em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] sm:text-[11px] ${
                  chapter === 'credits'
                    ? 'border-[#84c9a0] text-[#f1fcf5]'
                    : 'border-transparent text-[#7c9988] hover:text-[#dcf6e6]'
                }`}
              >
                Film &amp; TV Credits
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chapter === 'videos'}
                onClick={() => setChapter('videos')}
                className={`cursor-pointer border-b pb-1 text-[10.5px] font-light whitespace-nowrap tracking-[0.16em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] sm:text-[11px] ${
                  chapter === 'videos'
                    ? 'border-[#84c9a0] text-[#f1fcf5]'
                    : 'border-transparent text-[#7c9988] hover:text-[#dcf6e6]'
                }`}
              >
                Commercials &amp; R&amp;D
              </button>
            </div>
          </div>

          {/* Main Editorial Stage */}
          <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 items-start overflow-y-auto px-[5.6vw] py-3 md:items-center lg:py-0">
            <AnimatePresence mode="wait">
              {chapter === 'credits' && activeCredit ? (
                <motion.div
                  key="editorial-credits-list"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="flex w-full min-w-0 flex-col"
                >
                  {/* Minimalist Editorial Header */}
                  <div className="border-b border-[#84c9a0]/14 pb-3 sm:pb-4">
                    <div className="inline-flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-block h-px w-[20px] shrink-0 bg-gradient-to-r from-[#84c9a0] to-[#84c9a0]/15"
                      />
                      <span className="text-[10px] font-light tracking-[0.3em] text-[#84c9a0] uppercase sm:text-[11px]">
                        Selected Filmography
                      </span>
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-4 sm:mt-2.5">
                      <h2 className="bg-gradient-to-r from-[#f1fcf5] via-[#d2f0de] to-[#7ec49c] bg-clip-text text-[clamp(1.5rem,3.3vw,3rem)] font-light leading-[1.06] tracking-[-0.03em] text-transparent">
                        Film &amp; TV Credits
                      </h2>

                      <span className="pb-0.5 font-mono text-[11px] tabular-nums tracking-[0.2em] text-[#8db89e]/80 sm:pb-1">
                        {String(activeCreditIndex + 1).padStart(2, '0')} /{' '}
                        {String(totalCredits).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Clean Internal Scrollable Credit List With Wheel Interception */}
                  <div
                    onWheel={handleCreditsListWheel}
                    onMouseLeave={() => setHoveredIndex(null)}
                    role="listbox"
                    aria-label="Film and TV production credits"
                    className="mt-2 max-h-[44vh] overflow-y-auto pr-1 [scrollbar-color:rgba(132,201,160,0.28)_transparent] [scrollbar-width:thin] sm:max-h-[56vh]"
                  >
                    <div className="divide-y divide-[#84c9a0]/10">
                      {FILM_CREDITS_LIST.map((credit, idx) => {
                        const isActive = idx === activeCreditIndex;
                        return (
                          <button
                            key={credit.id}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setHoveredIndex(idx)}
                            onFocus={() => setSelectedIndex(idx)}
                            onClick={() => {
                              setSelectedIndex(idx);
                              setHoveredIndex(null);
                            }}
                            className={`group relative flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#84c9a0] ${
                              isActive
                                ? 'translate-x-1 pl-3 opacity-100'
                                : 'pl-0 opacity-60 hover:translate-x-1 hover:pl-3 hover:opacity-100'
                            }`}
                          >
                            {/* Luminous Left Active Vertical Bar */}
                            <span
                              aria-hidden="true"
                              className={`absolute top-1/2 left-0 h-8 w-[2px] -translate-y-1/2 bg-[#84c9a0] shadow-[0_0_12px_rgba(132,201,160,0.65)] transition-all duration-300 ${
                                isActive
                                  ? 'scale-y-100 opacity-100'
                                  : 'scale-y-50 opacity-0 group-hover:scale-y-100 group-hover:opacity-100'
                              }`}
                            />

                            {/* Left Info: Miniature Production Thumbnail + Production Title & Role */}
                            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                              <div
                                className={`relative h-14 w-10 shrink-0 overflow-hidden rounded-[6px] border bg-[#030c08] transition-all duration-300 sm:h-16 sm:w-11 ${
                                  isActive
                                    ? 'border-[#84c9a0]/55 shadow-[0_8px_22px_rgba(0,0,0,0.65),0_0_18px_rgba(132,201,160,0.18)]'
                                    : 'border-[#84c9a0]/18 group-hover:border-[#84c9a0]/45'
                                }`}
                              >
                                {credit.previewImage ? (
                                  <img
                                    src={credit.previewImage}
                                    alt={credit.title}
                                    draggable={false}
                                    referrerPolicy="no-referrer"
                                    className={`h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                                      isActive
                                        ? 'scale-105'
                                        : 'scale-100 group-hover:scale-105'
                                    }`}
                                  />
                                ) : (
                                  <div
                                    style={{ background: credit.previewGradient }}
                                    className="h-full w-full"
                                  />
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-[16px] font-light tracking-[-0.025em] text-[#f1fcf5] sm:text-[18px]">
                                  {credit.title}
                                </p>
                                <p className="mt-0.5 truncate text-[12px] font-light tracking-[0.01em] text-[#7c9988] sm:text-[12.5px]">
                                  {credit.role}
                                </p>
                              </div>
                            </div>

                            {/* Right Info: Studio Uppercase */}
                            <div className="flex shrink-0 items-center">
                              <span className="hidden text-right text-[10.5px] font-light tracking-[0.16em] text-[#8db89e]/80 uppercase sm:inline">
                                {credit.studio}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="editorial-motion-reels-list"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="flex w-full min-w-0 flex-col"
                >
                  {/* Minimalist Editorial Header — Matching Film & TV Credits */}
                  <div className="border-b border-[#84c9a0]/14 pb-3 sm:pb-4">
                    <div className="inline-flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-block h-px w-[20px] shrink-0 bg-gradient-to-r from-[#84c9a0] to-[#84c9a0]/15"
                      />
                      <span className="text-[10px] font-light tracking-[0.3em] text-[#84c9a0] uppercase sm:text-[11px]">
                        Selected Reels
                      </span>
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-4 sm:mt-2.5">
                      <h2 className="bg-gradient-to-r from-[#f1fcf5] via-[#d2f0de] to-[#7ec49c] bg-clip-text text-[clamp(1.5rem,3.3vw,3rem)] font-light leading-[1.06] tracking-[-0.03em] text-transparent">
                        Commercials &amp; R&amp;D
                      </h2>

                      <span className="pb-0.5 font-mono text-[11px] tabular-nums tracking-[0.2em] text-[#8db89e]/80 sm:pb-1">
                        {String(activeVideoRowIndex + 1).padStart(2, '0')} /{' '}
                        {String(totalVideos).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Two-Column Editorial Split: Commercials (Left) & R&D (Right) */}
                  <div
                    onWheel={handleCreditsListWheel}
                    onMouseLeave={() => setHoveredVideoRowIndex(null)}
                    className="mt-3.5 grid max-h-[44vh] grid-cols-1 gap-5 overflow-y-auto pr-1 [scrollbar-color:rgba(132,201,160,0.28)_transparent] [scrollbar-width:thin] sm:mt-5 sm:max-h-[56vh] sm:gap-7 md:max-h-none md:grid-cols-2 md:gap-8 md:overflow-visible md:pr-0 lg:gap-12"
                  >
                    {[
                      {
                        label: 'Commercials',
                        items: SHOWCASE_VIDEOS.map((vid, idx) => ({
                          vid,
                          idx,
                        })).filter(
                          ({ vid }) => vid.category.toUpperCase() !== 'R&D',
                        ),
                      },
                      {
                        label: 'R&D',
                        items: SHOWCASE_VIDEOS.map((vid, idx) => ({
                          vid,
                          idx,
                        })).filter(
                          ({ vid }) => vid.category.toUpperCase() === 'R&D',
                        ),
                      },
                    ].map((group, colIdx) => (
                      <div
                        key={group.label}
                        className={`flex min-w-0 flex-col ${
                          colIdx === 1
                            ? 'md:border-l md:border-[#84c9a0]/12 md:pl-8 lg:pl-10'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between border-b border-[#84c9a0]/14 pb-2.5">
                          <div className="inline-flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="inline-block h-px w-[14px] shrink-0 bg-gradient-to-r from-[#84c9a0] to-[#84c9a0]/15"
                            />
                            <span className="text-[10px] font-light tracking-[0.26em] text-[#84c9a0] uppercase sm:text-[10.5px]">
                              {group.label}
                            </span>
                          </div>
                          <span className="font-mono text-[10.5px] tabular-nums tracking-[0.18em] text-[#8db89e]/75">
                            {String(group.items.length).padStart(2, '0')}
                          </span>
                        </div>

                        <div
                          onWheel={handleCreditsListWheel}
                          role="listbox"
                          aria-label={`${group.label} projects`}
                          className={`mt-1 divide-y divide-[#84c9a0]/10 md:overflow-y-auto md:pr-1 [scrollbar-color:rgba(132,201,160,0.28)_transparent] [scrollbar-width:thin] ${
                            colIdx === 0 ? 'md:max-h-[40vh]' : 'md:max-h-[47vh]'
                          }`}
                        >
                          {group.items.map(({ vid, idx }) => {
                            const isActive = idx === activeVideoRowIndex;
                            return (
                              <button
                                key={vid.id}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onMouseEnter={() => setHoveredVideoRowIndex(idx)}
                                onFocus={() => setSelectedVideoRowIndex(idx)}
                                onClick={() => {
                                  setSelectedVideoRowIndex(idx);
                                  setActiveVideoIndex(idx);
                                }}
                                className={`group relative flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#84c9a0] ${
                                  isActive
                                    ? 'translate-x-1 pl-3 opacity-100'
                                    : 'pl-0 opacity-60 hover:translate-x-1 hover:pl-3 hover:opacity-100'
                                }`}
                              >
                                {/* Luminous Left Active Vertical Bar */}
                                <span
                                  aria-hidden="true"
                                  className={`absolute top-1/2 left-0 h-8 w-[2px] -translate-y-1/2 bg-[#84c9a0] shadow-[0_0_12px_rgba(132,201,160,0.65)] transition-all duration-300 ${
                                    isActive
                                      ? 'scale-y-100 opacity-100'
                                      : 'scale-y-50 opacity-0 group-hover:scale-y-100 group-hover:opacity-100'
                                  }`}
                                />

                                {/* Left Info: Miniature 16:9 Video Frame + Reel Title & Role */}
                                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                                  <VideoRowThumbnail
                                    item={vid}
                                    isActive={isActive}
                                  />

                                  <div className="min-w-0">
                                    <p className="truncate text-[15px] font-light tracking-[-0.025em] text-[#f1fcf5] sm:text-[16.5px]">
                                      {vid.title}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11.5px] font-light tracking-[0.01em] text-[#7c9988] sm:text-[12px]">
                                      {vid.role}
                                    </p>
                                  </div>
                                </div>

                                {/* Right Info: Play Arrow */}
                                <div className="flex shrink-0 items-center gap-2.5">
                                  {(vid.duration || vid.year) && (
                                    <span className="rounded-full border border-[#84c9a0]/20 bg-[#05140e]/65 px-2.5 py-0.5 font-mono text-[11px] font-light tabular-nums tracking-[0.08em] text-[#dcf6e6]">
                                      {vid.duration ?? vid.year}
                                    </span>
                                  )}

                                  <ArrowUpRight
                                    className={`h-3.5 w-3.5 shrink-0 text-[#84c9a0] transition-transform duration-300 ${
                                      isActive
                                        ? 'translate-x-0.5 -translate-y-0.5'
                                        : 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                                    }`}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {colIdx === 0 && (
                          <p className="mt-3 border-t border-[#84c9a0]/12 pt-2.5 text-[11px] font-light leading-[1.55] tracking-[0.01em] text-[#7c9988]/85">
                            With the exception of Predator and FOOH Ad, I was
                            hired as part of the compositing team for these
                            campaigns. I am not the owner of this material and
                            do not hold any rights to its distribution or usage;
                            I am only showcasing the final published versions.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Bar Preserving Existing Primary Actions */}
          <div className="relative z-20 mx-auto w-full max-w-[1360px] px-[5.6vw] pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-[32px]">
            <div className="flex flex-col items-start justify-between gap-2.5 border-t border-[#84c9a0]/14 pt-3 sm:flex-row sm:items-center sm:gap-3.5 sm:pt-4">
              <div className="flex flex-wrap items-center gap-4 sm:gap-7">
                <LightBeamButton
                  type="button"
                  onClick={onStartProject}
                  aria-label="Start a Project with Jon Chilling With VFX — High-End Visual Effects, Senior Compositor, Lighting & Environment Artist"
                  className="vfx-pill-btn !px-5 !py-2 text-[11.5px] sm:!px-6 sm:!py-2.5 sm:text-[12px]"
                >
                  <span className="whitespace-nowrap">Start a Project</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#84c9a0]" />
                </LightBeamButton>

                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="group/about inline-flex cursor-pointer items-center gap-2 border-b border-[#84c9a0]/40 pb-1 text-[11px] font-light whitespace-nowrap tracking-[0.14em] text-[#dcf6e6] uppercase transition-colors duration-200 hover:border-[#f1fcf5] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]"
                >
                  <span className="whitespace-nowrap">About the Artist</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#84c9a0] transition-transform duration-200 group-hover/about:translate-x-0.5 group-hover/about:-translate-y-0.5" />
                </button>
              </div>

              <p className="text-[9.5px] font-light tracking-[0.14em] text-[#7c9988] uppercase sm:text-[10.5px] sm:tracking-[0.18em]">
                {chapter === 'credits'
                  ? 'Hover or Select Credit · Scroll Filmography'
                  : 'Selected Video Reels · Click Reel to Play'}
              </p>
            </div>
          </div>

          {/* Video Lightbox Modal */}
          <AnimatePresence>
            {activeLightboxVideo && (
              <motion.div
                key="showcase-video-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label={activeLightboxVideo.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setActiveVideoIndex(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#030906]/92 px-3 pt-[82px] pb-3 backdrop-blur-lg sm:px-8 sm:pt-[96px] sm:pb-8"
              >
                <motion.div
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96, y: 12 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.97, y: 8 }
                  }
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex max-h-[calc(100vh-98px)] w-full max-w-4xl flex-col overflow-y-auto border border-[#84c9a0]/20 bg-[#030c08] shadow-[0_36px_120px_rgba(0,0,0,0.85)] sm:max-h-[calc(100vh-124px)] sm:overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-[#84c9a0]/14 px-5 py-4 sm:px-7">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-light tracking-[0.2em] text-[#8db89e] uppercase">
                      <span className="font-mono tabular-nums text-[#84c9a0]">
                        {activeLightboxVideo.index}
                      </span>
                      <span aria-hidden="true" className="text-[#84c9a0]/40">
                        ·
                      </span>
                      <span>{activeLightboxVideo.category}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveVideoIndex(null)}
                      aria-label="Close viewer"
                      className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-light tracking-[0.14em] text-[#7c9988] uppercase transition-colors hover:text-[#f1fcf5] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]"
                    >
                      <span>Close</span>
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#030906] p-4 sm:p-6">
                    {activeLightboxVideo.youtubeEmbedUrl ? (
                      <iframe
                        src={activeLightboxVideo.youtubeEmbedUrl}
                        title={activeLightboxVideo.title}
                        className="aspect-video max-h-[56vh] w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : activeLightboxVideo.videoSrc ? (
                      <video
                        src={activeLightboxVideo.videoSrc}
                        poster={activeLightboxVideo.posterSrc}
                        controls
                        autoPlay
                        playsInline
                        className="max-h-[56vh] w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                        <span className="font-mono text-[11px] tabular-nums tracking-[0.28em] text-[#84c9a0]/75 uppercase">
                          Video Reel {activeLightboxVideo.index}
                        </span>
                        <p className="text-[clamp(1.4rem,2.6vw,2.1rem)] font-light text-[#f1fcf5]">
                          {activeLightboxVideo.title}
                        </p>
                        <p className="max-w-md text-[13.5px] font-light text-[#7c9988]">
                          {activeLightboxVideo.role}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#84c9a0]/14 px-5 py-4 sm:px-7">
                    <div className="flex flex-col gap-0.5">
                      <h4 className="text-[17px] font-light text-[#f1fcf5]">
                        {activeLightboxVideo.title}
                      </h4>
                      <p className="text-[12.5px] font-light text-[#7c9988]">
                        {activeLightboxVideo.role}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveVideoIndex((prev) =>
                            prev === null
                              ? 0
                              : (prev - 1 + SHOWCASE_VIDEOS.length) %
                                SHOWCASE_VIDEOS.length,
                          )
                        }
                        aria-label="Previous reel"
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-light tracking-[0.14em] text-[#7c9988] uppercase transition-colors hover:text-[#f1fcf5]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Prev</span>
                      </button>

                      <span
                        aria-hidden="true"
                        className="h-3 w-px bg-[#84c9a0]/25"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setActiveVideoIndex((prev) =>
                            prev === null
                              ? 0
                              : (prev + 1) % SHOWCASE_VIDEOS.length,
                          )
                        }
                        aria-label="Next reel"
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-light tracking-[0.14em] text-[#7c9988] uppercase transition-colors hover:text-[#f1fcf5]"
                      >
                        <span>Next</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
