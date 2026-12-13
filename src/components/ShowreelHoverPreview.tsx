import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface ShowreelHoverPreviewProps {
  isVisible: boolean;
  anchorRef: RefObject<HTMLButtonElement | null>;
  videoSrc: string;
}

const PREVIEW_WIDTH = 276;
const PREVIEW_HEIGHT = Math.round((PREVIEW_WIDTH * 9) / 16); // 155px
const OFFSET_Y = 14;
const VIEWPORT_MARGIN = 16;

export function ShowreelHoverPreview({
  isVisible,
  anchorRef,
  videoSrc,
}: ShowreelHoverPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    placement: 'left' | 'below' | 'above';
  } | null>(null);

  useLayoutEffect(() => {
    if (!isVisible) return;
    const anchor = anchorRef.current;
    if (!anchor) return;

    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // On desktop, sit gracefully to the left of View Showreel so Start a Project below stays unobstructed
      if (vw >= 1024 && rect.left >= PREVIEW_WIDTH + 32) {
        const left = rect.left - PREVIEW_WIDTH - 18;
        const idealTop = rect.top + rect.height * 0.5 - PREVIEW_HEIGHT * 0.5;
        const top = Math.min(
          Math.max(idealTop, 76),
          Math.max(76, vh - PREVIEW_HEIGHT - VIEWPORT_MARGIN),
        );
        setCoords({ left, top, placement: 'left' });
        return;
      }

      const isRightAligned = rect.left > vw * 0.45;
      const idealLeft = isRightAligned ? rect.right - PREVIEW_WIDTH : rect.left;
      const left = Math.min(
        Math.max(idealLeft, VIEWPORT_MARGIN),
        Math.max(VIEWPORT_MARGIN, vw - PREVIEW_WIDTH - VIEWPORT_MARGIN),
      );

      // Leave clearance for the stacked Start a Project button directly below View Showreel
      const belowStackOffset = 74;
      const spaceBelow = vh - (rect.bottom + belowStackOffset);
      const placeBelow = spaceBelow >= PREVIEW_HEIGHT + VIEWPORT_MARGIN;
      const top = placeBelow
        ? rect.bottom + belowStackOffset
        : Math.max(76, rect.top - PREVIEW_HEIGHT - OFFSET_Y);

      setCoords({ left, top, placement: placeBelow ? 'below' : 'above' });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [isVisible, anchorRef]);

  useEffect(() => {
    if (!isVisible) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const p = video.play();
    if (p) p.catch(() => {});
  }, [isVisible, coords]);

  return (
    <AnimatePresence>
      {isVisible && coords && (
        <motion.div
          key="showreel-hover-preview"
          aria-hidden="true"
          initial={{
            opacity: 0,
            scale: 0.92,
            x: coords.placement === 'left' ? 10 : 0,
            y:
              coords.placement === 'left'
                ? 0
                : coords.placement === 'below'
                  ? -8
                  : 8,
            filter: 'blur(4px)',
          }}
          animate={{
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            filter: 'blur(0px)',
          }}
          exit={{
            opacity: 0,
            scale: 0.94,
            x: coords.placement === 'left' ? 8 : 0,
            y:
              coords.placement === 'left'
                ? 0
                : coords.placement === 'below'
                  ? -6
                  : 6,
            filter: 'blur(3px)',
          }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          style={{
            left: `${coords.left}px`,
            top: `${coords.top}px`,
            width: `${PREVIEW_WIDTH}px`,
          }}
          className="pointer-events-none fixed z-30 will-change-transform"
        >
          <div className="relative overflow-hidden rounded-[14px] border border-[#84c9a0]/32 bg-[#04100b]/62 p-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.72),0_0_38px_-10px_rgba(110,205,156,0.34)] backdrop-blur-md">
            <div className="relative aspect-video w-full overflow-hidden rounded-[12px] bg-[#030d09]/72 ring-1 ring-inset ring-white/[0.07]">
              <video
                ref={videoRef}
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="h-full w-full object-cover opacity-[0.76]"
              />
              {/* Subtle Emerald Atmospheric Veil & Edge Vignette */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,64,44,0.08)_36%,rgba(3,11,8,0.62)_100%)]" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030c08]/55 via-transparent to-[#082419]/22" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
