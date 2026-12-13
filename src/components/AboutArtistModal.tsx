import type React from 'react';
import { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';

interface AboutArtistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartProject: () => void;
  onOpenServices: () => void;
}

const ARTIST_PHOTO_SRC = '/assets/aistudio/Car_02_16_bd0d1598.jpg';

export function AboutArtistModal({
  isOpen,
  onStartProject,
  onOpenServices,
}: AboutArtistModalProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  // Homepage-style emerald-to-aqua optical cursor field + gentle full-bleed photo drift
  const auraXRaw = useMotionValue(62);
  const auraYRaw = useMotionValue(44);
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

  const ambientCursorField = useMotionTemplate`radial-gradient(640px circle at ${auraX}% ${auraY}%, rgba(148, 246, 238, 0.09), rgba(88, 198, 245, 0.04) 38%, rgba(47, 115, 86, 0.025) 62%, transparent 78%)`;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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
    photoParallaxXRaw.set((nx - 0.5) * -18);
    photoParallaxYRaw.set((ny - 0.5) * -12);
  };

  const handlePointerLeave = () => {
    photoParallaxXRaw.set(0);
    photoParallaxYRaw.set(0);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          key="about-artist-stage"
          role="region"
          aria-label="About the Artist"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="fixed inset-0 z-40 block h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#020806] md:flex md:h-screen md:flex-col md:justify-between md:overflow-hidden"
        >
          {/* Full-Bleed Atmospheric On-Set Photograph (Blended Into Darkroom Canvas) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 1.09,
                    }
              }
              animate={{
                opacity: 0.56,
                scale: 1.03,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.25,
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
                src={ARTIST_PHOTO_SRC}
                alt="Jon Chilling With VFX — Jonatan Paz VFX Creative Specialist and On-Set Supervisor on set in Mexico"
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[66%_30%] saturate-[0.82] contrast-[1.04] select-none"
              />
            </motion.div>

            {/* Emerald-Obsidian Atmospheric Color Wash Harmonizing Photo With Homepage */}
            <div className="absolute inset-0 bg-[#04140e]/38 mix-blend-multiply" />

            {/* Directional Editorial Scrim: Deep Contrast on Left, Photo Breathing on Right */}
            <div className="absolute inset-0 bg-[linear-gradient(96deg,rgba(2,8,6,0.96)_0%,rgba(2,8,6,0.88)_34%,rgba(2,8,6,0.58)_58%,rgba(2,8,6,0.22)_84%,rgba(2,8,6,0.34)_100%)]" />

            {/* Subtle Top & Bottom Cinema Legibility Gradients Matching Breakdown & Showcase */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,8,6,0.72)_0%,transparent_24%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(2,8,6,0.84)_0%,transparent_36%)]" />

            {/* Soft Emerald Ambient Glow Anchored Behind Editorial Copy */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_54%_52%_at_16%_28%,rgba(22,94,68,0.26),transparent_70%)]" />

            {/* Pointer-Driven Emerald-to-Aqua Optical Aura */}
            <motion.div
              style={
                reducedMotion ? undefined : { background: ambientCursorField }
              }
              className="absolute inset-0"
            />
          </div>

          {/* Asymmetric Full-Viewport Editorial Monograph Layout */}
          <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[1360px] flex-col justify-between px-[5.6vw] pt-[104px] pb-10 md:min-h-screen md:flex-1 md:pt-[124px] md:pb-[52px]">
            {/* Top-Left Anchor: Kicker + Monumental Opening Headline */}
            <div className="max-w-[760px]">
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="inline-flex items-center gap-3"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-px w-7 shrink-0 bg-gradient-to-r from-[#84c9a0]/90 to-[#84c9a0]/15"
                />
                <span className="font-sans text-[10px] font-light tracking-[0.32em] text-[#84c9a0]/90 uppercase sm:text-[11px]">
                  About the Artist
                </span>
              </motion.div>

              <motion.h2
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.72,
                  delay: 0.14,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="mt-4 text-balance bg-gradient-to-r from-[#F6FFFA] via-[#DCF6E6] to-[#7BC49D] bg-clip-text font-display text-[clamp(2.25rem,4.7vw,4.35rem)] font-normal leading-[1.03] tracking-[-0.038em] text-transparent"
              >
                Thanks for taking a look!
              </motion.h2>
            </div>

            {/* Lower Full-Width 3-Column Editorial Band + Bottom Action Row */}
            <div className="mt-10 flex flex-col gap-7 sm:mt-0 sm:gap-9">
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{
                  duration: 0.85,
                  delay: 0.24,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="h-px w-full origin-left bg-gradient-to-r from-[#84c9a0]/38 via-[#84c9a0]/16 to-[#84c9a0]/06"
              />

              {/* Proportional 3-Column Editorial Prose Strip (5 / 3 / 4) */}
              <div className="grid grid-cols-1 gap-y-6 md:grid-cols-12 md:gap-x-9 lg:gap-x-12">
                <motion.div
                  initial={
                    reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.26,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="flex flex-col gap-2.5 md:col-span-5"
                >
                  <span
                    aria-hidden="true"
                    className="font-sans text-[10px] font-light tabular-nums tracking-[0.24em] text-[#84c9a0]/65"
                  >
                    01
                  </span>
                  <p className="font-sans text-[15px] font-light leading-[1.64] tracking-[-0.008em] text-[#EAF8F0] lg:text-[16px]">
                    I collaborate closely with directors, agencies, and
                    production teams to elevate ideas into compelling visual
                    experiences built with detail, intention, and a strong sense
                    of visual identity.
                  </p>
                </motion.div>

                <motion.div
                  initial={
                    reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.62,
                    delay: 0.34,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="flex flex-col gap-2.5 md:col-span-3"
                >
                  <span
                    aria-hidden="true"
                    className="font-sans text-[10px] font-light tabular-nums tracking-[0.24em] text-[#84c9a0]/65"
                  >
                    02
                  </span>
                  <p className="font-sans text-[14px] font-light leading-[1.68] text-[#D0E9DC] lg:text-[14.5px]">
                    Delivering refined VFX with the focus, care, and creative
                    precision of an independent studio.
                  </p>
                </motion.div>

                <motion.div
                  initial={
                    reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.62,
                    delay: 0.42,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="flex flex-col gap-2.5 md:col-span-4"
                >
                  <span
                    aria-hidden="true"
                    className="font-sans text-[10px] font-light tabular-nums tracking-[0.24em] text-[#84c9a0]/65"
                  >
                    03
                  </span>
                  <p className="font-sans text-[14px] font-light leading-[1.68] text-[#B8D8C8] lg:text-[14.5px]">
                    My work is shaped by years of experience across film,
                    advertising, tv shows and digital content, blending
                    technical expertise with an artistic mindset.
                  </p>
                </motion.div>
              </div>

              {/* Footer Action Row + Right-Anchored Unboxed Photo Attribution */}
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.58,
                  delay: 0.48,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col items-start justify-between gap-7 pt-2 md:flex-row md:items-end md:gap-6"
              >
                <div className="flex flex-wrap items-center gap-5 sm:gap-7">
                  <LightBeamButton
                    type="button"
                    onClick={onStartProject}
                    aria-label="Start a Project with Jon Chilling With VFX — High-End Visual Effects, On-Set Supervision, Outsourcing & International Travel or Relocation"
                    className="vfx-pill-btn !px-6 !py-2.5 text-[12px]"
                  >
                    <span className="whitespace-nowrap">Start a Project</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9ae6be]" />
                  </LightBeamButton>

                  <button
                    type="button"
                    onClick={onOpenServices}
                    className="group/services inline-flex cursor-pointer items-center gap-2 border-b border-[#84c9a0]/40 pb-1 font-sans text-[11px] font-light tracking-[0.14em] text-[#DCEEE4] uppercase transition-colors duration-200 hover:border-[#dcf6e6] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0] sm:text-[11.5px]"
                  >
                    <span className="whitespace-nowrap">Explore Services</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#9ae6be] transition-transform duration-200 group-hover/services:translate-x-0.5 group-hover/services:-translate-y-0.5" />
                  </button>
                </div>

                <div className="mt-2 w-full border-t border-[#84c9a0]/16 pt-6 md:mt-0 md:w-auto md:border-t-0 md:pt-0">
                  {/* Mobile Architectural 2-Column + Full-Width Closing Row */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:hidden">
                    <div className="flex flex-col gap-1.5">
                      <p className="font-sans text-[10.5px] font-normal tracking-[0.2em] text-[#eefcf4] uppercase">
                        Jonatan Paz
                      </p>
                      <p className="font-sans text-[11px] font-light tracking-[0.06em] text-[#96d8b3]">
                        Based in Mexico
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5 text-right">
                      <p className="font-sans text-[10px] font-light tracking-[0.16em] text-[#cfeadd]/90 uppercase">
                        Available Worldwide
                      </p>
                      <p className="font-sans text-[11px] font-light leading-[1.45] text-[#9ec2b0]/85">
                        Remote across all time zones
                      </p>
                    </div>

                    <p className="col-span-2 border-t border-[#84c9a0]/10 pt-3.5 text-center font-sans text-[11.5px] font-light tracking-[0.025em] text-[#9ec2b0]/90">
                      Open to on-site &amp; international relocation
                    </p>
                  </div>

                  {/* Desktop Attribution (Unchanged) */}
                  <div className="hidden flex-col items-start gap-1.5 md:flex md:items-end md:text-right">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sans text-[10.5px] font-light tracking-[0.2em] text-[#cfeadd]/95 uppercase">
                      <span>Jonatan Paz</span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span className="text-[#96d8b3]">Based in Mexico</span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span>Available Worldwide</span>
                    </p>
                    <p className="font-sans text-[12px] font-light tracking-[0.015em] text-[#9ec2b0]/90">
                      Remote across all time zones
                      <span
                        aria-hidden="true"
                        className="mx-2 text-[#84c9a0]/45"
                      >
                        ·
                      </span>
                      Open to on-site &amp; international relocation
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Guaranteed Mobile Bottom Viewport Breathing Room */}
              <div aria-hidden="true" className="h-24 w-full shrink-0 md:hidden" />
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
