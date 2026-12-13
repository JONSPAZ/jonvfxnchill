import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import { ArrowUpRight, Play } from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';

interface ServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartProject: () => void;
  onWatchShowreel?: () => void;
  onExploreShowcase?: (cardIndex: number) => void;
}

const ON_SET_SUP_PHOTO_SRC = '/assets/aistudio/on_set_sup_0c79e560.jpg';

interface ServiceItem {
  id: string;
  index: string;
  title: string;
  scope: string;
  description: string;
  highlights: string[];
  workContext: string;
  actionLabel: string;
  showcaseCardIndex?: number;
}

const SERVICES: ServiceItem[] = [
  {
    id: 'compositing',
    index: '01',
    title: 'Compositing & Shot Finishing',
    scope: 'Nuke · Deep Comp · Shot Finishing',
    description:
      'Live-action plates, CG and 2D elements are brought together into a single image, with a photoreal, seamless finish where the VFX simply goes unnoticed. Complex shots are approached with close attention to detail, working hand in hand with supervisors and directors to bring each project to screen at the level of craft the story demands.',
    highlights: [],
    workContext: 'Selected Film & Series Shots',
    actionLabel: 'Watch Showreel',
  },
  {
    id: 'environment-lighting',
    index: '02',
    title: 'Environment Design & Lighting',
    scope: 'Layout · Matte Painting · LookDev · Lighting',
    description:
      'Photoreal digital environments: set extensions, digital matte painting and fully CG worlds, lit to blend seamlessly with the light and atmosphere of the plate. What was built and what was filmed read as one space, consistent, believable and visually intentional.',
    highlights: [
      'Full-CG Worlds & Terrain',
      'Layout & Set Dressing',
      'Architectural Extensions',
      'Digital Matte Painting',
    ],
    workContext: 'Automotive R&D · Environment & Lighting',
    actionLabel: 'View in Showcase',
    showcaseCardIndex: 2,
  },
  {
    id: 'product-visualization',
    index: '03',
    title: 'Product Visualization',
    scope: 'LookDev · Studio Lighting · Hero CG',
    description:
      'Photoreal CG product imagery and motion built with tactile materials, precision studio lighting, and cinematic camera movement—showcasing hardware, automotive, and flagship brand launches beyond what traditional shoots can capture.',
    highlights: [
      'Hero CG Product Shots',
      'Photoreal Materials & LookDev',
      'Studio & Automotive Lighting',
      'Launch Films & Key Visuals',
    ],
    workContext: 'Automotive R&D · Product & LookDev',
    actionLabel: 'View in Showcase',
    showcaseCardIndex: 2,
  },
  {
    id: 'supervision',
    index: '04',
    title: 'VFX Direction & On-Set Supervision',
    scope: 'Creative Direction · Supervision',
    description:
      'End-to-end visual direction from pre-production shot design and on-set data capture through final generalist delivery for films, series, and commercials.',
    highlights: [
      'VFX Creative Direction',
      'On-Set Supervision',
      'HDRI & Camera Data Capture',
      'Pre-Production Shot Breakdown',
    ],
    workContext: 'Predator Commercial · Director & Supervisor',
    actionLabel: 'View in Showcase',
    showcaseCardIndex: 4,
  },
];

export function ServicesModal({
  isOpen,
  onStartProject,
  onWatchShowreel,
  onExploreShowcase,
}: ServicesModalProps) {
  const wheelLockUntilRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Subtle homepage-style emerald-to-aqua cursor field + gentle darkroom backdrop parallax
  const auraXRaw = useMotionValue(60);
  const auraYRaw = useMotionValue(48);
  const photoParallaxXRaw = useMotionValue(0);
  const photoParallaxYRaw = useMotionValue(0);

  const auraX = useSpring(auraXRaw, { stiffness: 110, damping: 24, mass: 0.85 });
  const auraY = useSpring(auraYRaw, { stiffness: 110, damping: 24, mass: 0.85 });
  const photoParallaxX = useSpring(photoParallaxXRaw, {
    stiffness: 95,
    damping: 26,
    mass: 0.9,
  });
  const photoParallaxY = useSpring(photoParallaxYRaw, {
    stiffness: 95,
    damping: 26,
    mass: 0.9,
  });
  const ambientCursorField = useMotionTemplate`radial-gradient(620px circle at ${auraX}% ${auraY}%, rgba(148, 246, 238, 0.085), rgba(88, 198, 245, 0.038) 38%, rgba(47, 115, 86, 0.025) 62%, transparent 78%)`;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const selectService = useCallback((nextIdx: number) => {
    setActiveIndex((prev) => {
      if (prev === nextIdx) return prev;
      setStepDirection(nextIdx > prev ? 1 : -1);
      return nextIdx;
    });
  }, []);

  const stepService = useCallback((delta: 1 | -1) => {
    setStepDirection(delta);
    setActiveIndex((prev) => (prev + delta + SERVICES.length) % SERVICES.length);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepService(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepService(-1);
      } else if (e.key >= '1' && e.key <= String(SERVICES.length)) {
        selectService(Number(e.key) - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stepService, selectService]);

  const handleStickyWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaY) < 16) return;
    event.preventDefault();
    const now = performance.now();
    if (now < wheelLockUntilRef.current) return;
    wheelLockUntilRef.current = now + 360;
    stepService(event.deltaY > 0 ? 1 : -1);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = event.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dy = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(dy) < 42) return;
    const el = event.currentTarget;
    const canScroll = el.scrollHeight > el.clientHeight + 6;
    if (canScroll) {
      const atTop = el.scrollTop <= 2;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      if (dy > 0 && !atBottom) return;
      if (dy < 0 && !atTop) return;
    }
    stepService(dy > 0 ? 1 : -1);
  };

  useEffect(() => {
    if (!isOpen) {
      photoParallaxXRaw.set(0);
      photoParallaxYRaw.set(0);
    }
  }, [isOpen, photoParallaxXRaw, photoParallaxYRaw]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const nx = event.clientX / w;
    const ny = event.clientY / h;
    auraXRaw.set(nx * 100);
    auraYRaw.set(ny * 100);
    photoParallaxXRaw.set((nx - 0.5) * -14);
    photoParallaxYRaw.set((ny - 0.5) * -10);
  };

  const handlePointerLeave = () => {
    photoParallaxXRaw.set(0);
    photoParallaxYRaw.set(0);
  };

  const activeService = SERVICES[activeIndex] ?? SERVICES[0];

  const handleWorkAction = () => {
    if (activeService.showcaseCardIndex !== undefined && onExploreShowcase) {
      onExploreShowcase(activeService.showcaseCardIndex);
    } else if (onWatchShowreel) {
      onWatchShowreel();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          key="services-stage"
          role="region"
          aria-label="Services"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          onWheel={handleStickyWheel}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="fixed inset-0 z-40 flex h-screen w-full flex-col justify-start overflow-y-auto bg-[#020806] md:justify-center md:overflow-hidden"
        >
          {/* Full-Bleed Atmospheric On-Set Supervision Backdrop (Sculpted Darkroom Integration) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 1.07 }
              }
              animate={{
                opacity: activeService.id === 'supervision' ? 0.84 : 0.72,
                scale: 1.02,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={
                reducedMotion
                  ? undefined
                  : { x: photoParallaxX, y: photoParallaxY }
              }
              className="h-full w-full will-change-transform"
            >
              <img
                src={ON_SET_SUP_PHOTO_SRC}
                alt="Jon Chilling With VFX — VFX On-Set Supervision in Mexico and International Film Productions"
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[58%_50%] brightness-[1.02] contrast-[1.08] saturate-[0.72] select-none"
              />
            </motion.div>

            {/* Subtle Emerald-Obsidian Color Grade (Harmonizes Warm Wood & Keeps Chroma Green Alive) */}
            <div className="absolute inset-0 bg-[#03140e]/22 mix-blend-multiply" />
            <div className="absolute inset-0 bg-[#0b3022]/16 mix-blend-color" />

            {/* Asymmetric Editorial Scrim: Crisp Contrast Behind Left Spine, Photo Breathing Openly Across Right */}
            <div className="absolute inset-0 bg-[linear-gradient(96deg,rgba(2,8,6,0.88)_0%,rgba(2,8,6,0.72)_34%,rgba(2,8,6,0.42)_58%,rgba(2,8,6,0.16)_82%,rgba(2,8,6,0.34)_100%)]" />

            {/* Targeted Soft Contrast Pool Behind Center-Right Prose (Leaves Green Screen & Sony FX3 Monitor Visible) */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_48%_44%_at_64%_50%,rgba(2,8,6,0.52)_0%,rgba(2,8,6,0.22)_58%,transparent_88%)]" />

            {/* Restrained Top & Bottom Cinema Edge Vignettes */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,8,6,0.58)_0%,transparent_20%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(2,8,6,0.62)_0%,transparent_22%)]" />
          </div>

          {/* Ambient Atmospheric Depth Matching Homepage */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_56%_52%_at_16%_24%,rgba(19,82,60,0.28),transparent_70%),radial-gradient(ellipse_52%_48%_at_84%_78%,rgba(28,108,78,0.16),transparent_68%)]"
          />

          {/* Pointer-Driven Emerald-to-Aqua Optical Aura */}
          <motion.div
            aria-hidden="true"
            style={reducedMotion ? undefined : { background: ambientCursorField }}
            className="pointer-events-none fixed inset-0"
          />

          {/* Main Full-Viewport Editorial Composition (Clears Persistent Header) */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1260px] flex-col justify-center px-[5.6vw] pt-[82px] pb-[92px] sm:pt-[92px] sm:pb-[84px] md:pb-[76px]">
            {/* Mobile Compact Index Bar (< md) so Service Content is Immediately Visible */}
            <div
              role="tablist"
              aria-label="Services mobile selector"
              className="mb-4 flex items-center gap-4 border-b border-[#84c9a0]/14 pb-2.5 md:hidden"
            >
              {SERVICES.map((service, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={service.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectService(idx)}
                    className={`relative cursor-pointer pb-1.5 font-mono text-[11px] tabular-nums tracking-[0.18em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] ${
                      isActive ? 'text-[#f2fff7]' : 'text-[#6c9481]'
                    }`}
                  >
                    {service.index}
                    {isActive && (
                      <motion.span
                        layoutId="services-mobile-beam"
                        aria-hidden="true"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="pointer-events-none absolute right-0 -bottom-[13px] left-0 h-[1.5px] bg-[#9ae6be] shadow-[0_0_10px_rgba(154,230,190,0.9)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-12 lg:gap-16">
              {/* Left Column (Desktop/Tablet): Open Sculptural Chapter Spine */}
              <div className="hidden flex-col gap-7 md:col-span-5 md:flex">
                <div className="flex flex-col gap-2">
                  <div className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-6 shrink-0 bg-gradient-to-r from-[#84c9a0]/85 to-[#84c9a0]/15"
                    />
                    <span className="font-sans text-[10px] font-light tracking-[0.3em] text-[#84c9a0]/90 uppercase sm:text-[11px]">
                      Services · Films &amp; Advertising
                    </span>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="VFX Services"
                  className="flex flex-col"
                >
                  {SERVICES.map((service, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={service.id}
                        type="button"
                        role="tab"
                        id={`service-tab-${service.id}`}
                        aria-selected={isActive}
                        aria-controls={`service-panel-${service.id}`}
                        onClick={() => selectService(idx)}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'touch') {
                            selectService(idx);
                          }
                        }}
                        onFocus={() => selectService(idx)}
                        className={`group/spine relative flex w-full cursor-pointer items-baseline justify-between gap-4 border-b border-[#84c9a0]/14 py-5 text-left transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] ${
                          idx === 0 ? 'border-t border-[#84c9a0]/14' : ''
                        } ${
                          isActive
                            ? 'opacity-100'
                            : 'opacity-48 hover:opacity-86'
                        }`}
                      >
                        <motion.div
                          initial={false}
                          animate={{
                            x: !reducedMotion && isActive ? 8 : 0,
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 360,
                            damping: 28,
                          }}
                          className="flex min-w-0 items-baseline gap-4"
                        >
                          <span
                            className={`font-mono text-[11px] tabular-nums tracking-[0.2em] transition-colors duration-200 ${
                              isActive ? 'text-[#9ae6be]' : 'text-[#5b8772]'
                            }`}
                          >
                            {service.index}
                          </span>
                          <span
                            className={`font-display text-[clamp(1.05rem,1.45vw,1.35rem)] font-normal tracking-[-0.02em] transition-all duration-200 ${
                              isActive
                                ? 'bg-gradient-to-r from-[#F6FFFA] via-[#DCF6E6] to-[#84C9A0] bg-clip-text text-transparent'
                                : 'text-[#C6DDD0]'
                            }`}
                          >
                            {service.title}
                          </span>
                        </motion.div>

                        <motion.span
                          initial={false}
                          animate={{
                            x: !reducedMotion && isActive ? 2 : -2,
                            opacity: isActive ? 1 : 0,
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 26,
                          }}
                          className="shrink-0 text-[#9ae6be]"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </motion.span>

                        {isActive && (
                          <motion.span
                            layoutId="services-spine-beam"
                            aria-hidden="true"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="pointer-events-none absolute right-0 -bottom-px left-0 h-px bg-gradient-to-r from-[#9ae6be] via-[#dcf6e6] to-transparent shadow-[0_0_12px_rgba(154,230,190,0.88)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Open Editorial Monograph (Zero Nested Card, Instant Read) */}
              <div
                id={`service-panel-${activeService.id}`}
                role="tabpanel"
                aria-labelledby={`service-tab-${activeService.id}`}
                className="relative flex flex-col justify-center md:col-span-7 md:pl-4 lg:pl-8"
              >
                <AnimatePresence mode="wait" custom={stepDirection}>
                  <motion.div
                    key={activeService.id}
                    custom={stepDirection}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: stepDirection * 28 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: stepDirection * -20 }
                    }
                    transition={{
                      duration: 0.36,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex flex-col gap-4 sm:gap-7"
                  >
                    {/* Numeral + Scope Eyebrow */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-3.5">
                      <span className="font-mono text-[11px] tabular-nums tracking-[0.22em] text-[#9ae6be] sm:text-[12px]">
                        {activeService.index} /{' '}
                        {String(SERVICES.length).padStart(2, '0')}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-px w-6 bg-gradient-to-r from-[#84c9a0]/75 to-transparent sm:w-8"
                      />
                      <span className="font-sans text-[10.5px] font-light tracking-[0.15em] text-[#84c9a0]/90 uppercase sm:text-[11px] sm:tracking-[0.16em]">
                        {activeService.scope}
                      </span>
                    </div>

                    {/* Monumental Display Headline */}
                    <h2 className="text-balance bg-gradient-to-r from-[#F6FFFA] via-[#DCF6E6] to-[#7BC49D] bg-clip-text font-display text-[clamp(1.55rem,3.4vw,3.15rem)] font-normal leading-[1.08] tracking-[-0.035em] text-transparent">
                      {activeService.title}
                    </h2>

                    {/* Editorial Body Prose */}
                    <p className="max-w-[54ch] font-sans text-[14px] font-light leading-[1.64] text-[#C5E0D2] sm:text-[16.5px] sm:leading-[1.72]">
                      {activeService.description}
                    </p>

                    {/* Clean Unboxed Craft Highlights Strip (Rendered When Present) */}
                    {activeService.highlights.length > 0 ? (
                      <div className="grid grid-cols-1 gap-x-8 gap-y-2 border-y border-[#84c9a0]/14 py-3.5 sm:grid-cols-2 sm:gap-y-2.5 sm:py-5">
                        {activeService.highlights.map((item, idx) => (
                          <motion.div
                            key={item}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.28,
                              delay: 0.06 + idx * 0.045,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="flex items-center gap-3 font-sans text-[13px] font-light tracking-[0.02em] text-[#D7EDE1] sm:text-[13.5px]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-px w-3.5 shrink-0 bg-[#84c9a0]/65"
                            />
                            <span>{item}</span>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="h-px w-full bg-gradient-to-r from-[#84c9a0]/22 via-[#84c9a0]/10 to-transparent"
                      />
                    )}

                    {/* Action Bar: Primary Start a Project + Direct Work Link */}
                    <div className="flex flex-wrap items-center gap-5 pt-1 sm:gap-7">
                      <LightBeamButton
                        type="button"
                        onClick={onStartProject}
                        aria-label="Start a Project with Jon Chilling With VFX — VFX On-Set Supervision, Compositing, CG Environment, Lighting & Outsourcing"
                        className="vfx-pill-btn !px-6 !py-2.5 text-[12px]"
                      >
                        <span className="whitespace-nowrap">
                          Start a Project
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9ae6be]" />
                      </LightBeamButton>

                      <button
                        type="button"
                        onClick={handleWorkAction}
                        className="group/work inline-flex cursor-pointer items-center gap-2 border-b border-[#84c9a0]/40 pb-1 font-sans text-[11px] font-light tracking-[0.14em] text-[#DCEEE4] uppercase transition-colors duration-200 hover:border-[#dcf6e6] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] sm:text-[11.5px]"
                      >
                        {activeService.showcaseCardIndex === undefined ? (
                          <Play className="h-3 w-3 fill-current text-[#9ae6be]" />
                        ) : null}
                        <span className="whitespace-nowrap">
                          {activeService.actionLabel}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#9ae6be] transition-transform duration-200 group-hover/work:translate-x-0.5 group-hover/work:-translate-y-0.5" />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Right-Edge Minimal Sticky-Scroll Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-1/2 right-[2.2vw] z-20 hidden -translate-y-1/2 flex-col items-center gap-2.5 sm:flex"
          >
            {SERVICES.map((service, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={service.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => selectService(idx)}
                  className="pointer-events-auto flex cursor-pointer items-center justify-center p-1"
                >
                  <span
                    className={`block w-[2px] rounded-full transition-all duration-300 ${
                      active
                        ? 'h-7 bg-[#9ae6be] shadow-[0_0_10px_rgba(154,230,190,0.85)]'
                        : 'h-2.5 bg-[#A9DEC2]/25 hover:bg-[#A9DEC2]/55'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Bottom-Center Sticky-Scroll Cue Matching Homepage */}
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-[#020806] via-[#020806]/82 to-transparent pt-5 pb-2 sm:bottom-[3vh] sm:bg-none sm:p-0">
            <button
              type="button"
              onClick={() => stepService(1)}
              aria-label="Next service"
              className="pointer-events-auto group flex cursor-pointer flex-col items-center gap-1 bg-transparent p-1.5 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:gap-2 sm:p-2"
            >
              <span className="scroll-cue-pulse text-[9px] font-light tracking-[0.34em] text-[#98b8a6] uppercase transition-colors duration-200 group-hover:text-[#dcf6e6] sm:text-[10px]">
                Scroll
              </span>
              <span className="relative h-4 w-px overflow-hidden bg-[#84c9a0]/20 sm:h-6">
                <span className="scroll-hairline-flow absolute top-0 left-0 h-3 w-px bg-gradient-to-b from-transparent via-[#dcf6e6] to-transparent" />
              </span>
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
