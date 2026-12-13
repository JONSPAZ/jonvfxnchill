import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ScrollWeightTextProps {
  children: React.ReactNode;
  as?: 'span' | 'p' | 'div' | 'h1' | 'h2';
  className?: string;
  /** Lightest starting variable weight (default: 100) */
  minWeight?: number;
  /** Optional explicit end weight; if omitted, dynamically reads computed CSS font-weight */
  maxWeight?: number;
  /** Shared scroll container that drives ScrollTrigger progress */
  triggerRef?: React.RefObject<HTMLElement | null>;
  /** ScrollTrigger scrub value (true or smoothing seconds) */
  scrub?: number | boolean;
  /** Prevent line wrapping while locking width at final weight */
  lockSingleLine?: boolean;
}

function parseComputedWeight(rawWeight: string): number {
  const numeric = parseFloat(rawWeight);
  if (!Number.isNaN(numeric)) return numeric;
  if (rawWeight === 'bold') return 700;
  return 400;
}

export function ScrollWeightText({
  children,
  as: Tag = 'span',
  className = '',
  minWeight = 100,
  maxWeight,
  triggerRef,
  scrub = 0.25,
  lockSingleLine = false,
}: ScrollWeightTextProps) {
  const textRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;

    let isCancelled = false;
    let ctx: gsap.Context | null = null;
    let resizeTimeout: number | undefined;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const applyWeight = (w: number) => {
      const clamped = Number(w.toFixed(2));
      el.style.fontWeight = String(clamped);
      el.style.fontVariationSettings = `'wght' ${clamped}`;
    };

    const setupAnimation = () => {
      if (isCancelled || !el) return;

      // Clear previous overrides to measure true CSS state
      ctx?.revert();
      el.style.removeProperty('font-weight');
      el.style.removeProperty('font-variation-settings');
      el.style.removeProperty('min-width');
      el.style.removeProperty('width');
      el.style.removeProperty('white-space');

      // Determine target end weight (explicit maxWeight or dynamic computed CSS font-weight)
      const computed = window.getComputedStyle(el);
      const targetWeight =
        maxWeight ?? parseComputedWeight(computed.fontWeight);
      const startWeight = Math.min(minWeight, targetWeight);

      if (prefersReducedMotion || startWeight >= targetWeight) {
        applyWeight(targetWeight);
        return;
      }

      // Measure and lock exact final width at targetWeight to prevent any reflow or line jump
      applyWeight(targetWeight);
      const finalWidth = Math.ceil(el.getBoundingClientRect().width);
      if (finalWidth > 0) {
        el.style.minWidth = `${finalWidth}px`;
      }
      if (lockSingleLine) {
        el.style.whiteSpace = 'nowrap';
      }

      const triggerEl = triggerRef?.current ?? el;

      ctx = gsap.context(() => {
        const proxy = { weight: startWeight };

        const tween = gsap.fromTo(
          proxy,
          { weight: startWeight },
          {
            weight: targetWeight,
            ease: 'none',
            immediateRender: true,
            onUpdate: () => applyWeight(proxy.weight),
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top top',
              end: 'bottom bottom',
              scrub,
              invalidateOnRefresh: true,
              onRefresh: (self) => {
                const synced =
                  startWeight + (targetWeight - startWeight) * self.progress;
                proxy.weight = synced;
                applyWeight(synced);
              },
            },
          }
        );

        const initialProgress = tween.scrollTrigger?.progress ?? 0;
        const initialWeight =
          startWeight + (targetWeight - startWeight) * initialProgress;
        proxy.weight = initialWeight;
        applyWeight(initialWeight);
      }, el);
    };

    const handleResize = () => {
      window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        setupAnimation();
        ScrollTrigger.refresh();
      }, 120);
    };

    document.fonts.ready.then(() => {
      if (!isCancelled) {
        setupAnimation();
        ScrollTrigger.refresh();
      }
    });

    window.addEventListener('resize', handleResize);

    return () => {
      isCancelled = true;
      window.clearTimeout(resizeTimeout);
      window.removeEventListener('resize', handleResize);
      ctx?.revert();
      el.style.removeProperty('font-weight');
      el.style.removeProperty('font-variation-settings');
      el.style.removeProperty('min-width');
      el.style.removeProperty('width');
      el.style.removeProperty('white-space');
    };
  }, [minWeight, maxWeight, triggerRef, scrub, lockSingleLine]);

  return (
    <Tag ref={textRef as React.RefObject<never>} className={className}>
      {children}
    </Tag>
  );
}
