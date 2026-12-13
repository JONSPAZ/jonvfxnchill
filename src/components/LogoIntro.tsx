import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';

interface LogoIntroProps {
  targetRef: RefObject<HTMLElement | null>;
  onRevealSite: () => void;
  onComplete: () => void;
}

const LOGO_SRC = '/assets/aistudio/FullLogonegro_Transparent_ee139b07.png';

export function LogoIntro({
  targetRef,
  onRevealSite,
  onComplete,
}: LogoIntroProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const ambientGlowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const flareRef = useRef<HTMLDivElement | null>(null);
  const glintRef = useRef<HTMLDivElement | null>(null);
  const logoStageRef = useRef<HTMLDivElement | null>(null);
  const mainLogoRef = useRef<HTMLDivElement | null>(null);
  const echoLeftRef = useRef<HTMLDivElement | null>(null);
  const echoRightRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const onRevealRef = useRef(onRevealSite);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onRevealSite;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (prefersReducedMotion) {
      onRevealRef.current();
      onCompleteRef.current();
      return;
    }

    const overlay = overlayRef.current;
    const backdrop = backdropRef.current;
    const ambientGlow = ambientGlowRef.current;
    const ring = ringRef.current;
    const flare = flareRef.current;
    const glint = glintRef.current;
    const logoStage = logoStageRef.current;
    const mainLogo = mainLogoRef.current;
    const echoLeft = echoLeftRef.current;
    const echoRight = echoRightRef.current;
    const sheen = sheenRef.current;

    if (
      !overlay ||
      !backdrop ||
      !ambientGlow ||
      !ring ||
      !flare ||
      !glint ||
      !logoStage ||
      !mainLogo ||
      !echoLeft ||
      !echoRight ||
      !sheen
    ) {
      onRevealRef.current();
      onCompleteRef.current();
      return;
    }

    const computeDockTransform = () => {
      const targetEl = targetRef.current;
      const stageRect = logoStage.getBoundingClientRect();
      if (!targetEl || stageRect.width <= 0) {
        return { x: 0, y: 0, scale: 0.25 };
      }
      const targetRect = targetEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dx = targetRect.left + targetRect.width * 0.5 - vw * 0.5;
      const dy = targetRect.top + targetRect.height * 0.5 - vh * 0.5;
      const scale = targetRect.width / stageRect.width;
      return { x: dx, y: dy, scale };
    };

    let revealed = false;
    const triggerReveal = () => {
      if (revealed) return;
      revealed = true;
      onRevealRef.current();
    };

    const ctx = gsap.context(() => {
      // Initial cinematic setup
      gsap.set(backdrop, { autoAlpha: 1 });
      gsap.set(ambientGlow, { scale: 0.35, autoAlpha: 0 });
      gsap.set(ring, { scale: 0.55, autoAlpha: 0 });
      gsap.set(flare, { scaleX: 0, autoAlpha: 0 });
      gsap.set(glint, { scale: 0, rotation: 0, autoAlpha: 0 });
      gsap.set(logoStage, { x: 0, y: 0, scale: 1, opacity: 1 });
      gsap.set(mainLogo, {
        opacity: 0,
        scale: 1.24,
        y: 12,
        rotateX: 16,
        clipPath: 'inset(0% 50% 0% 50%)',
        filter: 'blur(18px) brightness(2.2)',
      });
      gsap.set(echoLeft, {
        opacity: 0,
        x: -36,
        scale: 1.26,
        filter: 'blur(7px) hue-rotate(-38deg) saturate(2.2)',
      });
      gsap.set(echoRight, {
        opacity: 0,
        x: 36,
        scale: 1.26,
        filter: 'blur(7px) hue-rotate(42deg) saturate(2.2)',
      });
      gsap.set(sheen, { xPercent: -140, opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          triggerReveal();
          onCompleteRef.current();
        },
      });

      // Beat 1: Optical ignition & anamorphic lens flare
      tl.to(
        ambientGlow,
        {
          scale: 1.12,
          autoAlpha: 0.9,
          duration: 0.65,
          ease: 'power2.out',
        },
        0.05,
      )
        .to(
          flare,
          {
            scaleX: 1.15,
            autoAlpha: 1,
            duration: 0.34,
            ease: 'expo.out',
          },
          0.08,
        )
        .to(
          glint,
          {
            scale: 1,
            rotation: 45,
            autoAlpha: 0.95,
            duration: 0.32,
            ease: 'power2.out',
          },
          0.1,
        )
        .to(
          [flare, glint],
          {
            autoAlpha: 0,
            scaleX: 0.35,
            duration: 0.42,
            ease: 'power2.inOut',
          },
          0.42,
        );

      // Beat 2: Chromatic VFX channel convergence & optical focus reveal
      tl.to(
        [echoLeft, echoRight],
        {
          opacity: 0.62,
          duration: 0.24,
          ease: 'power2.out',
        },
        0.24,
      )
        .to(
          [echoLeft, echoRight],
          {
            x: 0,
            scale: 1,
            opacity: 0,
            filter: 'blur(0px) hue-rotate(0deg) saturate(1)',
            duration: 0.72,
            ease: 'expo.out',
          },
          0.32,
        )
        .to(
          mainLogo,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            rotateX: 0,
            clipPath: 'inset(0% 0% 0% 0%)',
            filter: 'blur(0px) brightness(1)',
            duration: 0.88,
            ease: 'expo.out',
          },
          0.26,
        );

      // Beat 3: Single volumetric emerald ring pulse & diagonal light sweep across logo
      tl.to(
        ring,
        {
          scale: 1.55,
          autoAlpha: 0.45,
          duration: 0.45,
          ease: 'power2.out',
        },
        0.78,
      )
        .to(
          ring,
          {
            scale: 2.05,
            autoAlpha: 0,
            duration: 0.58,
            ease: 'power2.out',
          },
          1.12,
        )
        .to(
          sheen,
          {
            opacity: 0.9,
            duration: 0.14,
            ease: 'power1.out',
          },
          0.95,
        )
        .to(
          sheen,
          {
            xPercent: 165,
            duration: 0.62,
            ease: 'power2.inOut',
          },
          0.95,
        )
        .to(
          sheen,
          {
            opacity: 0,
            duration: 0.16,
            ease: 'power1.in',
          },
          1.42,
        );

      // Beat 4: Reveal live site & glide logo seamlessly into exact top-left original position
      tl.call(triggerReveal, [], 1.66)
        .to(
          [ambientGlow, backdrop],
          {
            autoAlpha: 0,
            duration: 0.78,
            ease: 'power2.inOut',
          },
          1.62,
        )
        .to(
          logoStage,
          {
            x: () => computeDockTransform().x,
            y: () => computeDockTransform().y,
            scale: () => computeDockTransform().scale,
            opacity: 0.85,
            duration: 0.92,
            ease: 'expo.inOut',
          },
          1.62,
        );
    }, overlay);

    return () => {
      ctx.revert();
    };
  }, [targetRef]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none"
      style={{ perspective: '1000px' }}
    >
      {/* Obsidian-Emerald Backdrop that dissolves to reveal the live WebGL canvas */}
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-[#030a07]"
      />

      {/* Volumetric Emerald Ignition Glow */}
      <div
        ref={ambientGlowRef}
        className="pointer-events-none absolute h-[min(56vw,540px)] w-[min(78vw,760px)] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(98,194,146,0.28)_0%,rgba(28,104,70,0.14)_42%,transparent_72%)] blur-2xl"
      />

      {/* Subtle Single-Pulse Emerald Ring */}
      <div
        ref={ringRef}
        className="pointer-events-none absolute h-[min(42vw,340px)] w-[min(42vw,340px)] rounded-full border border-[#9ae6be]/35 shadow-[0_0_48px_rgba(132,201,160,0.22)]"
      />

      {/* Anamorphic Horizontal Lens Flare Streak */}
      <div
        ref={flareRef}
        className="pointer-events-none absolute h-[2px] w-[min(76vw,780px)] bg-gradient-to-r from-transparent via-[#dcf8e8] to-transparent shadow-[0_0_24px_rgba(165,238,198,0.85)]"
      />

      {/* Center Anamorphic Glint */}
      <div
        ref={glintRef}
        className="pointer-events-none absolute h-3 w-3 bg-[#f2fff7] shadow-[0_0_26px_8px_rgba(165,238,198,0.85)]"
      />

      {/* Kinetic Logo Stage (exact 664/264 crop parity with header logo) */}
      <div
        ref={logoStageRef}
        className="relative aspect-[664/264] w-[clamp(220px,34vw,440px)] will-change-transform"
      >
        {/* Chromatic Convergence Echoes (VFX channel snap) */}
        <div
          ref={echoLeftRef}
          className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen will-change-transform"
        >
          <img
            src={LOGO_SRC}
            alt=""
            draggable={false}
            className="home-logo-img"
          />
        </div>

        <div
          ref={echoRightRef}
          className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen will-change-transform"
        >
          <img
            src={LOGO_SRC}
            alt=""
            draggable={false}
            className="home-logo-img"
          />
        </div>

        {/* Primary Crisp Logo + Specular Sweep */}
        <div
          ref={mainLogoRef}
          className="relative h-full w-full overflow-hidden drop-shadow-[0_0_28px_rgba(132,201,160,0.32)] will-change-transform"
        >
          <img
            src={LOGO_SRC}
            alt="Jon Chilling With VFX"
            draggable={false}
            className="home-logo-img"
          />

          {/* Diagonal Specular Light Sweep across the Logo */}
          <div
            ref={sheenRef}
            className="pointer-events-none absolute inset-y-[-25%] left-0 w-[42%] skew-x-[-24deg] bg-gradient-to-r from-transparent via-[#f2fff7]/65 to-transparent mix-blend-overlay blur-[4px]"
          />
        </div>
      </div>
    </div>
  );
}
