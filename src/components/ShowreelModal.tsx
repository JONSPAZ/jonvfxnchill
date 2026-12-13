import type React from 'react';
import { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';

interface ShowreelModalProps {
  isOpen: boolean;
  embedUrl: string;
  onClose: () => void;
  onExploreShowcase: () => void;
  onOpenContact: () => void;
}

const MODAL_BEAM_GRADIENT =
  'conic-gradient(from 0deg, transparent 0deg, transparent 235deg, #2F7356 285deg, #D7F4E5 348deg, #2F7356 356deg, transparent 360deg)';

export function ShowreelModal({
  isOpen,
  embedUrl,
  onClose,
  onExploreShowcase,
  onOpenContact,
}: ShowreelModalProps) {
  const shellRef = useRef<HTMLDivElement>(null);

  const handleShellPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType === 'touch') return;
    const el = shellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty(
      '--cursor-x',
      `${(event.clientX - rect.left).toFixed(1)}px`,
    );
    el.style.setProperty(
      '--cursor-y',
      `${(event.clientY - rect.top).toFixed(1)}px`,
    );
  };

  const handleShellPointerLeave = () => {
    const el = shellRef.current;
    if (!el) return;
    el.style.setProperty('--cursor-x', '50%');
    el.style.setProperty('--cursor-y', '50%');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="showreel-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="showreel-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020705]/86 px-3 pt-[82px] pb-3 backdrop-blur-xl sm:px-6 sm:pt-[88px] sm:pb-6 md:px-8 md:pt-[92px] md:pb-8"
        >
          {/* Outer Orbiting Light-Beam Architectural Frame */}
          <motion.div
            ref={shellRef}
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onPointerMove={handleShellPointerMove}
            onPointerLeave={handleShellPointerLeave}
            className="glow-cta group/reel relative isolate w-full max-w-[1160px] overflow-hidden rounded-[22px] p-[1px] shadow-[0_40px_130px_rgba(0,0,0,0.92),0_0_72px_-16px_rgba(84,166,131,0.34)] sm:rounded-[28px]"
          >
            {/* Static Emerald Hairline Base */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-20 rounded-[22px] bg-[#A9DEC2]/16 sm:rounded-[28px]"
            />

            {/* Orbiting Conic Light-Beam Border matching Showcase & Contact */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[1900px] w-[1900px] -translate-x-1/2 -translate-y-1/2"
            >
              <span
                className="animate-beam-orbit-slow block h-full w-full"
                style={{ background: MODAL_BEAM_GRADIENT }}
              />
            </span>

            {/* Inner Obsidian-Emerald Screening Room Surface */}
            <div className="relative flex max-h-[calc(100vh-98px)] flex-col overflow-y-auto rounded-[21px] bg-[#040D0A] sm:max-h-[calc(100vh-116px)] sm:overflow-hidden sm:rounded-[27px]">
              {/* Subtle Atmospheric Emerald Radial Depth */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_66%_54%_at_14%_8%,rgba(22,88,65,0.30),transparent_68%),radial-gradient(ellipse_56%_50%_at_90%_94%,rgba(30,112,82,0.18),transparent_66%)]"
              />

              {/* Pointer-Driven Internal Optical Spotlight */}
              <div
                aria-hidden="true"
                className="modal-beam-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/reel:opacity-100"
              />

              {/* Top Editorial Screening Header */}
              <div className="relative z-10 flex items-center justify-between gap-4 px-5 pt-4 pb-3.5 sm:px-8 sm:pt-6 sm:pb-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-6 shrink-0 bg-gradient-to-r from-[#84c9a0]/80 to-[#84c9a0]/15"
                    />
                    <span className="truncate font-sans text-[10px] font-light tracking-[0.28em] text-[#84c9a0]/90 uppercase sm:text-[11px]">
                      Films &amp; Advertising
                    </span>
                  </div>
                  <h2
                    id="showreel-modal-title"
                    className="truncate bg-gradient-to-r from-[#F4FBF7] via-[#D4F1E0] to-[#7CC49E] bg-clip-text font-display text-[clamp(1.25rem,2.1vw,1.75rem)] font-normal leading-tight tracking-[-0.03em] text-transparent"
                  >
                    VFX Showreel
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden font-sans text-[10px] font-light tracking-[0.22em] text-[#668B79] uppercase sm:inline">
                    Esc
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close showreel"
                    className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#A9DEC2]/16 bg-[#06140F]/90 px-4 font-sans text-[11px] font-light tracking-[0.14em] text-[#A8CBB9] uppercase transition-all duration-200 hover:border-[#84c9a0]/60 hover:bg-[#0A2219] hover:text-[#F2FFF7] hover:shadow-[0_0_24px_-6px_rgba(124,198,164,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84c9a0]"
                  >
                    <span>Close</span>
                    <X className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              </div>

              {/* Main 16:9 Cinema Stage */}
              <div className="relative z-10 px-4 pb-4 sm:px-8 sm:pb-5">
                <div className="relative mx-auto aspect-video max-h-[58vh] w-full overflow-hidden rounded-[14px] border border-[#84c9a0]/20 bg-[#020705] shadow-[0_24px_70px_rgba(0,0,0,0.82),0_0_48px_-14px_rgba(92,188,140,0.22)] sm:rounded-[18px]">
                  <iframe
                    src={embedUrl}
                    title="VFX Showreel"
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>

              {/* Lower Architectural Screening Strip */}
              <div className="relative z-10 flex flex-col items-start justify-between gap-4 border-t border-[#A9DEC2]/12 px-5 py-4 sm:flex-row sm:items-center sm:px-8 sm:py-5">
                <p className="font-sans text-[11px] font-light tracking-[0.08em] text-[#7DA592] sm:text-[12px]">
                  <span>Compositing</span>
                  <span aria-hidden="true" className="mx-2.5 text-[#4B8A6D]">
                    ·
                  </span>
                  <span>Environment &amp; Lighting</span>
                  <span aria-hidden="true" className="mx-2.5 text-[#4B8A6D]">
                    ·
                  </span>
                  <span>AI Workflows</span>
                </p>

                <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:flex-nowrap sm:justify-end sm:gap-5">
                  <button
                    type="button"
                    onClick={onExploreShowcase}
                    className="group/link inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap bg-transparent font-sans text-[11px] font-light tracking-[0.16em] text-[#A8CBB9] uppercase transition-colors duration-200 hover:text-[#F2FFF7] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/75"
                  >
                    <span>Explore Showcase</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#84c9a0] transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                  </button>

                  <LightBeamButton
                    type="button"
                    onClick={onOpenContact}
                    aria-label="Inquire about a VFX project with Jon Chilling With VFX — Mexico, US, Canada, UK, Germany & Worldwide"
                    className="vfx-pill-btn !px-5 !py-2.5 text-[12px]"
                  >
                    <span className="whitespace-nowrap">Inquire</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9ae6be]" />
                  </LightBeamButton>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
