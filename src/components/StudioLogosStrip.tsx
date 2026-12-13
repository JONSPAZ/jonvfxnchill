import { useEffect, useState, type PointerEvent } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

interface StudioLogo {
  id: string;
  name: string;
  src: string;
  heightClass: string;
  colorOnHover?: boolean;
}

const STUDIO_LOGOS: StudioLogo[] = [
  {
    id: 'folks',
    name: 'FOLKS VFX',
    src: '/assets/aistudio/logo_folks_clean.png',
    heightClass: 'h-[14px] sm:h-[22px] lg:h-[26px]',
  },
  {
    id: 'rayonfx',
    name: 'Rayon FX',
    src: '/assets/aistudio/logo_rayonfx_clean.png',
    heightClass: 'h-[24px] sm:h-[38px] lg:h-[44px]',
    colorOnHover: true,
  },
  {
    id: 'redefine',
    name: 'ReDefine',
    src: '/assets/aistudio/logo_redefine_clean.png',
    heightClass: 'h-[13px] sm:h-[20px] lg:h-[22px]',
  },
  {
    id: 'mavericks',
    name: 'Mavericks VFX',
    src: '/assets/aistudio/logo_mavericks_clean.png?v=2',
    heightClass: 'h-[11px] sm:h-[16px] lg:h-[18px]',
  },
  {
    id: 'redrum',
    name: 'Redrum Post',
    src: '/assets/aistudio/logo_redrum_clean.png',
    heightClass: 'h-[18px] sm:h-[28px] lg:h-[32px]',
  },
  {
    id: 'sismica',
    name: 'Sismica Studio',
    src: '/assets/aistudio/logo_sismica_clean.png',
    heightClass: 'h-[9.5px] sm:h-[12px] lg:h-[14px]',
  },
  {
    id: 'psyop',
    name: 'PSYOP',
    src: '/assets/aistudio/logo_psyop_clean.png',
    heightClass: 'h-[19px] sm:h-[30px] lg:h-[34px]',
  },
];

interface InteractiveLogoItemProps {
  logo: StudioLogo;
  index: number;
  hoveredIndex: number | null;
  isSceneActive: boolean;
  reducedMotion: boolean;
  onHoverStart: (index: number) => void;
  onHoverEnd: () => void;
}

function InteractiveLogoItem({
  logo,
  index,
  hoveredIndex,
  isSceneActive,
  reducedMotion,
  onHoverStart,
  onHoverEnd,
}: InteractiveLogoItemProps) {
  const [imgBroken, setImgBroken] = useState(false);

  const isHovered = hoveredIndex === index;
  const hasAnyHover = hoveredIndex !== null;
  const distance = hoveredIndex === null ? 0 : index - hoveredIndex;
  const absDistance = Math.abs(distance);

  // Magnetic pull + 3D perspective tilt springs
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 18, mass: 0.55 };
  const magX = useSpring(rawX, springCfg);
  const magY = useSpring(rawY, springCfg);
  const rotateX = useSpring(rawRotateX, springCfg);
  const rotateY = useSpring(rawRotateY, springCfg);

  const resetSprings = () => {
    rawX.set(0);
    rawY.set(0);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  useEffect(() => {
    if (!isSceneActive || !isHovered) {
      resetSprings();
    }
  }, [isSceneActive, isHovered]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !isSceneActive || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1

    rawX.set(nx * 10);
    rawY.set(ny * 7);
    rawRotateY.set(nx * 18);
    rawRotateX.set(-ny * 15);
  };

  const handlePointerEnter = () => {
    if (!isSceneActive) return;
    onHoverStart(index);
  };

  const handlePointerLeave = () => {
    resetSprings();
    onHoverEnd();
  };

  // Sympathetic dock-wave physics for neighbors when another logo is hovered
  const siblingShiftX =
    !reducedMotion && hasAnyHover && !isHovered
      ? Math.sign(distance) * (absDistance === 1 ? 6 : 3)
      : 0;
  const targetScale = reducedMotion
    ? 1
    : isHovered
      ? 1.15
      : hasAnyHover
        ? absDistance === 1
          ? 0.96
          : 0.92
        : 1;
  const targetY = !reducedMotion && isHovered ? -5 : 0;
  const targetOpacity = !isSceneActive
    ? 0
    : isHovered
      ? 1
      : hasAnyHover
        ? absDistance === 1
          ? 0.44
          : 0.28
        : 0.64;

  return (
    <motion.div
      initial={false}
      animate={{
        opacity: isSceneActive ? 1 : 0,
        y: isSceneActive ? 0 : 14,
      }}
      transition={{
        duration: 0.58,
        delay: isSceneActive ? 0.28 + index * 0.06 : 0,
        ease: [0.16, 1, 0.3, 1],
      }}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: '700px' }}
      className={`group relative flex cursor-pointer items-center justify-center px-1 py-1 sm:px-2 sm:py-2.5 lg:px-3 lg:py-3 ${
        index < 4 ? 'col-span-3' : 'col-span-4'
      }`}
    >
      {/* Dynamic Emerald Radial Bloom behind Hovered Logo */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isHovered ? 1 : 0,
          scale: isHovered ? 1.15 : 0.65,
        }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute -inset-x-3 -inset-y-2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(132,201,160,0.28)_0%,rgba(47,115,86,0.1)_48%,transparent_74%)] blur-[12px]"
      />

      {/* 3D Magnetic + Wave Motion Wrapper */}
      <motion.div
        initial={false}
        animate={{
          x: siblingShiftX,
          y: targetY,
          scale: targetScale,
          opacity: targetOpacity,
        }}
        transition={{
          type: 'spring',
          stiffness: 320,
          damping: 22,
          mass: 0.6,
        }}
        style={{
          transformStyle: 'preserve-3d',
        }}
        className="relative flex items-center justify-center will-change-transform"
      >
        <motion.div
          style={
            reducedMotion
              ? undefined
              : {
                  x: magX,
                  y: magY,
                  rotateX,
                  rotateY,
                  transformStyle: 'preserve-3d',
                }
          }
          className="relative flex items-center justify-center will-change-transform"
        >
          {!imgBroken ? (
            <img
              src={logo.src}
              alt={logo.name}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgBroken(true)}
              className={`${logo.heightClass} w-auto object-contain select-none transition-[filter] duration-300 ease-out sm:max-w-[175px] ${
                index < 4 ? 'max-w-[72px]' : 'max-w-[92px]'
              } ${
                logo.colorOnHover
                  ? isHovered
                    ? 'grayscale-0 brightness-110 saturate-125 drop-shadow-[0_0_18px_rgba(255,146,72,0.45)]'
                    : 'grayscale brightness-[1.45] contrast-110'
                  : isHovered
                    ? 'brightness-110 drop-shadow-[0_0_16px_rgba(148,232,190,0.58)]'
                    : 'brightness-95'
              }`}
            />
          ) : (
            <span className="font-sans text-[11px] font-light tracking-[0.22em] text-[#dcf6e6]/80 uppercase">
              {logo.name}
            </span>
          )}
        </motion.div>
      </motion.div>

      {/* Spring-Gliding Luminous Emerald Hairline Indicator */}
      {isHovered && (
        <motion.span
          layoutId="about-studio-logo-beam"
          aria-hidden="true"
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 30,
          }}
          className="pointer-events-none absolute right-2 bottom-0 left-2 h-px bg-gradient-to-r from-transparent via-[#9ae6be] to-transparent shadow-[0_0_10px_rgba(154,230,190,0.85)]"
        />
      )}
    </motion.div>
  );
}

interface StudioLogosStripProps {
  isSceneActive: boolean;
}

export function StudioLogosStrip({ isSceneActive }: StudioLogosStripProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isSceneActive) {
      setHoveredIndex(null);
    }
  }, [isSceneActive]);

  return (
    <div
      aria-label="Collaborating studios"
      onPointerLeave={() => setHoveredIndex(null)}
      className={`mt-5 border-t border-[#84c9a0]/14 pt-4 sm:mt-11 sm:pt-6 ${
        isSceneActive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div className="grid grid-cols-12 items-center gap-x-2 gap-y-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-5 sm:gap-y-2 lg:flex-nowrap lg:justify-between lg:gap-x-4">
        {STUDIO_LOGOS.map((logo, idx) => (
          <InteractiveLogoItem
            key={logo.id}
            logo={logo}
            index={idx}
            hoveredIndex={hoveredIndex}
            isSceneActive={isSceneActive}
            reducedMotion={reducedMotion}
            onHoverStart={setHoveredIndex}
            onHoverEnd={() =>
              setHoveredIndex((prev) => (prev === idx ? null : prev))
            }
          />
        ))}
      </div>
    </div>
  );
}
