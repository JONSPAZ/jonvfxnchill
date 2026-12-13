import React, { useCallback, useRef } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export interface LightBeamButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  className?: string;
  beamColor?: string;
  gradientColors?: [string, string, string];
  ref?: React.Ref<HTMLButtonElement>;
}

export function LightBeamButton({
  children,
  variant = 'primary',
  className = '',
  onClick,
  beamColor: _beamColor,
  gradientColors: _gradientColors,
  onPointerMove,
  onPointerLeave,
  style,
  ref,
  ...props
}: LightBeamButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref && typeof ref === 'object') {
        (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }
    },
    [ref],
  );

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const el = buttonRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--cursor-x', `${(event.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--cursor-y', `${(event.clientY - rect.top).toFixed(1)}px`);
    }
    onPointerMove?.(event);
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    const el = buttonRef.current;
    if (el) {
      el.style.setProperty('--cursor-x', '50%');
      el.style.setProperty('--cursor-y', '50%');
    }
    onPointerLeave?.(event);
  };

  if (variant === 'secondary') {
    return (
      <motion.button
        ref={setRefs}
        type="button"
        whileHover={{ scale: 1.02, y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={style}
        className={`glow-cta group relative isolate inline-flex min-h-[34px] cursor-pointer items-center justify-center overflow-hidden rounded-[10px] p-[1px] shadow-[0_8px_24px_-10px_rgba(0,0,0,0.65),0_0_18px_-10px_rgba(104,196,154,0.28)] transition-shadow duration-300 hover:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.75),0_0_26px_-6px_rgba(132,216,174,0.44)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4] ${className}`}
        {...props}
      >
        {/* Base Subtle Emerald Hairline Border */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 rounded-[inherit] bg-gradient-to-br from-[#9ae6be]/34 via-[#84c9a0]/16 to-[#9ae6be]/28 transition-opacity duration-300 group-hover:opacity-60"
        />

        {/* Cursor-Tracking Luminous Edge Shimmer */}
        <span
          aria-hidden="true"
          className="glow-cta-border pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
        />

        {/* Frosted Translucent Obsidian-Emerald Glass Interior */}
        <span className="relative z-10 inline-flex h-full w-full items-center justify-center gap-2 overflow-hidden rounded-[9px] bg-[#04120D]/52 px-3.5 py-1.5 text-[10.5px] font-normal tracking-[0.13em] text-[#dcf6e6] backdrop-blur-md transition-colors duration-300 group-hover:bg-[#071E15]/68 group-hover:text-white sm:px-4 sm:text-[11px]">
          {/* Soft Cursor-Driven Internal Optical Spotlight */}
          <span
            aria-hidden="true"
            className="glow-cta-spotlight pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          />

          {/* Delicate Top Specular Glass Edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#c7f4dc]/35 to-transparent transition-opacity duration-300 group-hover:via-[#dcf6e6]/65"
          />

          <span className="relative z-10 flex items-center gap-2 whitespace-nowrap">
            {children}
          </span>
        </span>
      </motion.button>
    );
  }

  return (
    <motion.button
      ref={setRefs}
      type="button"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={style}
      className={`glow-cta group relative isolate inline-flex min-h-[44px] items-center justify-center overflow-hidden rounded-full border border-[#A9DEC2]/18 bg-[#06130E] px-7 py-3 text-xs font-medium tracking-[0.14em] text-[#E6F7EE] shadow-[0_0_24px_-6px_rgba(84,166,131,0.32)] transition-[border-color,box-shadow] duration-300 hover:border-[#7CC6A4]/55 hover:shadow-[0_0_32px_-4px_rgba(124,198,164,0.48)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4] ${className}`}
      {...props}
    >
      {/* Cursor-Driven Internal Emerald Spotlight */}
      <span
        aria-hidden="true"
        className="glow-cta-spotlight pointer-events-none absolute inset-0 z-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      <span className="relative z-10 flex items-center gap-3 whitespace-nowrap">
        {children}
      </span>
    </motion.button>
  );
}

export default LightBeamButton;
