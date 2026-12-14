/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Play, X } from 'lucide-react';
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { SplitText } from 'gsap/SplitText';
import * as THREE from 'three';
import { LightBeamButton } from './components/LightBeamButton';
import { ContactModal } from './components/ContactModal';
import { ServicesModal } from './components/ServicesModal';
import { AboutArtistModal } from './components/AboutArtistModal';
import { ShowcaseModal } from './components/ShowcaseModal';
import { ShowreelModal } from './components/ShowreelModal';
import { ShowreelHoverPreview } from './components/ShowreelHoverPreview';
import { ShowcaseStack } from './components/ShowcaseStack';
import { StudioLogosStrip } from './components/StudioLogosStrip';
import { YoutubeFeatureCard } from './components/YoutubeFeatureCard';
import { LogoIntro } from './components/LogoIntro';
import { SHOWCASE_PROJECTS } from './data/showcaseProjects';
import { type WebglSnapshotState } from './utils/exportJpg';

let hasIntroPlayed = false;

gsap.registerPlugin(Observer, SplitText);

type SplitTextTarget = HTMLElement & { _split?: SplitText };

const SHOWREEL_EMBED_URL =
  'https://www.youtube.com/embed/5lEGiDYGwzo?autoplay=1&rel=0&modestbranding=1&color=white';

const FEATURED_YOUTUBE_URL =
  'https://youtu.be/KRkrLc-Ncpc?si=abSkQXmdtKMf3xEB';

const BREAKDOWN_STEPS = [
  {
    file: '/assets/breakdown/shot_02_Breakdown_0001_v003.jpg',
    title: 'Plate',
    short: 'PLATE',
    desc: 'Only the actor, table and cup are real.',
  },
  {
    file: '/assets/breakdown/shot_02_Breakdown_0040_v003.jpg',
    title: 'Environment',
    short: 'ENV',
    desc: 'CG canyon built and placed behind the actor.',
  },
  {
    file: '/assets/breakdown/shot_02_Breakdown_0060_v003.jpg',
    title: 'Atmosphere',
    short: 'FX',
    desc: 'Smoke and volumetric FX added to the scene.',
  },
  {
    file: '/assets/breakdown/shot_02_Breakdown_0087_v003.jpg',
    title: 'Set Build',
    short: 'SET',
    desc: 'The window structure and light particles start to form.',
  },
  {
    file: '/assets/breakdown/shot_02_Breakdown_0105_v003.jpg',
    title: 'Window & Light',
    short: 'LIGHT',
    desc: 'Full window, glowing particles and practical light.',
  },
  {
    file: '/assets/breakdown/shot_02_Breakdown_0141_v003.jpg',
    title: 'Final',
    short: 'FINAL',
    desc: 'A Dystopian teaser by Jonatan Paz',
  },
] as const;

const BREAKDOWN_STEP_COOLDOWN_MS = 260;

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uBgTex;
  uniform float uHasBgTex;
  uniform vec2 uResolution;
  uniform float uTexAspect;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uMouseEnergy;
  uniform float uMotionScale;

  varying vec2 vUv;

  float ign(vec2 pixel) {
    vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
    return fract(magic.z * fract(dot(pixel, magic.xy)));
  }

  vec3 triangularDither(vec2 fragCoord) {
    float r1 = ign(fragCoord);
    float r2 = ign(fragCoord + vec2(11.3, 7.1));
    float g1 = ign(fragCoord + vec2(5.7, 19.4));
    float g2 = ign(fragCoord + vec2(23.1, 3.9));
    float b1 = ign(fragCoord + vec2(17.9, 13.7));
    float b2 = ign(fragCoord + vec2(2.3, 29.5));
    return vec3(r1 - r2, g1 - g2, b1 - b2);
  }

  vec3 srgbToLinear(vec3 c) {
    vec3 low = c / 12.92;
    vec3 high = pow(max((c + 0.055) / 1.055, vec3(0.0)), vec3(2.4));
    return mix(low, high, step(vec3(0.04045), c));
  }

  vec3 linearToSrgb(vec3 c) {
    vec3 low = c * 12.92;
    vec3 high = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(low, high, step(vec3(0.0031308), c));
  }

  vec3 rgbToHsv(vec3 c) {
    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
    float d = q.x - min(q.w, q.y);
    float e = 1.0e-6;
    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
  }

  vec3 hsvToRgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
  }

  vec2 toCoverUv(vec2 uv, float screenAspect, float texAspect) {
    vec2 centered = uv - 0.5;
    if (screenAspect > texAspect) {
      centered.y *= texAspect / screenAspect;
    } else {
      centered.x *= screenAspect / texAspect;
    }
    return centered + 0.5;
  }

  vec3 sampleDebandedBg(vec2 uv, vec2 fragCoord) {
    vec3 center = texture2D(uBgTex, clamp(uv, 0.001, 0.999)).rgb;
    float baseAngle = ign(fragCoord) * 6.2831853;
    float jitterR = 0.55 + 0.45 * ign(fragCoord + vec2(19.7, 7.3));
    vec2 pxStep = vec2(28.0 * jitterR) / max(uResolution, vec2(1.0));

    vec3 accum = center;
    float wSum = 1.0;

    for (int i = 0; i < 4; i++) {
      float a = baseAngle + float(i) * 0.78539816;
      float ring = (i == 0 || i == 2) ? 1.0 : 0.62;
      vec2 off = vec2(cos(a), sin(a)) * pxStep * ring;

      vec3 sPos = texture2D(uBgTex, clamp(uv + off, 0.001, 0.999)).rgb;
      vec3 sNeg = texture2D(uBgTex, clamp(uv - off, 0.001, 0.999)).rgb;
      vec3 pairAvg = 0.5 * (sPos + sNeg);

      vec3 diff = abs(pairAvg - center);
      float maxDiff = max(diff.r, max(diff.g, diff.b));
      float w = 1.0 - smoothstep(0.012, 0.035, maxDiff);

      accum += pairAvg * w;
      wSum += w;
    }

    return accum / wSum;
  }

  vec3 proceduralObsidianBg(vec2 uv) {
    vec3 col = vec3(0.0118, 0.0392, 0.0314);
    float dTopLeft = length((uv - vec2(0.0, 1.0)) * vec2(1.0, 0.5625));
    float wTopLeft = smoothstep(0.68, 0.0, dTopLeft);
    col = mix(col, vec3(0.0588, 0.2196, 0.1725), wTopLeft * 0.85);

    float dTopRight = length((uv - vec2(1.0, 1.0)) * vec2(1.0, 0.5625));
    float wTopRight = smoothstep(0.52, 0.0, dTopRight);
    col = mix(col, vec3(0.0392, 0.0627, 0.1490), wTopRight * 0.72);

    float dBottomRight = length((uv - vec2(1.0, 0.0)) * vec2(1.0, 0.5625));
    float wBottomRight = smoothstep(0.62, 0.0, dBottomRight);
    col = mix(col, vec3(0.0863, 0.2706, 0.2039), wBottomRight * 0.82);

    return col;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float refAspect = aspect / max(uTexAspect, 0.001);

    vec2 p = vec2((vUv.x - 0.5) * refAspect, vUv.y - 0.5);
    vec2 mouseP = vec2((uMouse.x - 0.5) * refAspect, uMouse.y - 0.5);
    vec2 dM = p - mouseP;
    float r2M = dot(dM, dM);

    float warpFalloff = exp(-r2M * 9.5);
    float warpStrength = (0.045 + uMouseEnergy * 0.025) * uMouseActive * uMotionScale;
    vec2 warpedScreenUv = vUv - vec2(dM.x / max(refAspect, 0.001), dM.y) * (warpFalloff * warpStrength);

    vec2 bgUv = toCoverUv(warpedScreenUv, aspect, uTexAspect);
    vec3 srgb = uHasBgTex > 0.5
      ? sampleDebandedBg(bgUv, gl_FragCoord.xy)
      : proceduralObsidianBg(bgUv);

    if (uMouseActive > 0.001) {
      float cursorGlow = (exp(-r2M * 17.5) * 0.56 + exp(-r2M * 5.6) * 0.44) * uMouseActive;
      float hueMask = clamp(cursorGlow * 1.15, 0.0, 1.0);

      vec3 hsv = rgbToHsv(srgb);
      hsv.x = fract(hsv.x + 0.175 * hueMask);
      vec3 blueSrgb = hsvToRgb(hsv);

      vec3 linOrig = srgbToLinear(srgb);
      vec3 linBlue = srgbToLinear(blueSrgb);
      float yOrig = dot(linOrig, vec3(0.2126, 0.7152, 0.0722));
      float yBlue = dot(linBlue, vec3(0.2126, 0.7152, 0.0722));
      float lumMatch = clamp(sqrt(yOrig / max(yBlue, 1.0e-6)), 1.0, 1.45);
      vec3 lin = linBlue * mix(1.0, lumMatch, 0.72 * hueMask);

      lin *= 1.0 + cursorGlow * (0.36 + uMouseEnergy * 0.17);
      lin += lin * (cursorGlow * 0.18);
      srgb = linearToSrgb(lin);
    }

    vec3 dither = triangularDither(gl_FragCoord.xy) * (1.5 / 255.0);
    srgb = clamp(srgb + dither, 0.0, 1.0);

    gl_FragColor = vec4(srgb, 1.0);
  }
`;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sectionParallaxRef = useRef<HTMLDivElement | null>(null);
  const titleMagRef = useRef<HTMLDivElement | null>(null);
  const subMagRef = useRef<HTMLDivElement | null>(null);
  const titleBlockRef = useRef<HTMLHeadingElement | null>(null);
  const subLineRef = useRef<HTMLSpanElement | null>(null);
  const creditsLineRef = useRef<HTMLParagraphElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const statementRef = useRef<HTMLHeadingElement | null>(null);
  const statementKickerRef = useRef<HTMLParagraphElement | null>(null);
  const heroMeta1Ref = useRef<HTMLDivElement | null>(null);
  const heroMeta2Ref = useRef<HTMLDivElement | null>(null);
  const scrollCueLabelRef = useRef<HTMLSpanElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);
  const logoWrapperRef = useRef<HTMLSpanElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const showreelButtonRef = useRef<HTMLButtonElement | null>(null);
  const webglCaptureRef = useRef<(() => WebglSnapshotState | null) | null>(null);
  const gotoSceneRef = useRef<
    ((index: number, direction: number, targetCardIndex?: number) => void) | null
  >(null);
  const stepShowcaseCardRef = useRef<((delta: number) => void) | null>(null);
  const selectShowcaseCardRef = useRef<((index: number) => void) | null>(null);
  const stepBreakdownRef = useRef<((delta: number) => void) | null>(null);
  const selectBreakdownStepRef = useRef<((index: number) => void) | null>(null);
  const boundaryNudgeRef = useRef<((dir: number) => void) | null>(null);
  const currentSceneRef = useRef(0);
  const showcaseCardIndexRef = useRef(0);
  const cardLockUntilRef = useRef(0);
  const breakdownStepRef = useRef(0);
  const breakdownLockUntilRef = useRef(0);
  const breakdownLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const breakdownImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const breakdownCaptionRef = useRef<HTMLDivElement | null>(null);
  const breakdownCaptionInnerRef = useRef<HTMLDivElement | null>(null);
  const breakdownLabelRef = useRef<HTMLParagraphElement | null>(null);
  const breakdownTitleRef = useRef<HTMLHeadingElement | null>(null);
  const breakdownDescRef = useRef<HTMLParagraphElement | null>(null);
  const breakdownProgressRef = useRef<HTMLDivElement | null>(null);
  const modalOpenRef = useRef(false);
  const introRevealedRef = useRef(hasIntroPlayed);

  const [introRevealed, setIntroRevealed] = useState(hasIntroPlayed);
  const [introComplete, setIntroComplete] = useState(hasIntroPlayed);
  const [isScrolling, setIsScrolling] = useState(false);
  const [activeScene, setActiveScene] = useState(0);
  const [showcaseCardIndex, setShowcaseCardIndex] = useState(0);
  const [breakdownStep, setBreakdownStep] = useState(0);
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [showreelHovered, setShowreelHovered] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [showcaseInitialChapter, setShowcaseInitialChapter] = useState<
    'credits' | 'videos'
  >('credits');
  const [servicesOpen, setServicesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const scrollIdleTimerRef = useRef<number | null>(null);

  const anyModalOpen =
    showreelOpen ||
    showcaseOpen ||
    servicesOpen ||
    aboutOpen ||
    creditsOpen ||
    contactOpen;
  modalOpenRef.current = anyModalOpen || !introComplete;

  useEffect(() => {
    if (activeScene !== 1 || anyModalOpen) {
      setShowreelHovered(false);
    }
  }, [activeScene, anyModalOpen]);

  const handleIntroReveal = () => {
    if (introRevealedRef.current) return;
    introRevealedRef.current = true;
    setIntroRevealed(true);
    gotoSceneRef.current?.(0, 1);
  };

  const handleIntroComplete = () => {
    hasIntroPlayed = true;
    setIntroComplete(true);
  };

  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowreelOpen(false);
        setShowcaseOpen(false);
        setServicesOpen(false);
        setAboutOpen(false);
        setCreditsOpen(false);
        setContactOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [anyModalOpen]);

  useLayoutEffect(() => {
    const line = creditsLineRef.current;
    if (!line || line.dataset.creditsReady === 'true') return;

    const anchor = line.querySelector<HTMLElement>('[data-credit-anchor]');
    const items = line.querySelectorAll<HTMLElement>('[data-credit-item]');

    if (anchor && items.length > 0) {
      const anchorRect = anchor.getBoundingClientRect();
      items.forEach((item) => {
        const r = item.getBoundingClientRect();
        const originX = anchorRect.right - r.left;
        const originY = anchorRect.top - r.top;
        item.style.setProperty('--origin-x', `${originX.toFixed(2)}px`);
        item.style.setProperty('--origin-y', `${originY.toFixed(2)}px`);
      });
    }

    line.dataset.creditsReady = 'true';
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery?.matches ?? false;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initW = Math.max(container.clientWidth, 1);
    const initH = Math.max(container.clientHeight, 1);
    const isMobileOrTouch = () =>
      window.innerWidth < 768 || (navigator.maxTouchPoints || 0) > 0;
    const mobileOrTouchInit = isMobileOrTouch();

    // Rich emerald-obsidian procedural fallback texture when 5K asset is absent
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = mobileOrTouchInit ? 2 : 1024;
    fallbackCanvas.height = mobileOrTouchInit ? 2 : 576;
    const fctx = fallbackCanvas.getContext('2d');
    if (fctx) {
      fctx.fillStyle = '#030a08';
      fctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);

      if (!mobileOrTouchInit) {

      const gTopLeft = fctx.createRadialGradient(
        0,
        0,
        0,
        0,
        0,
        fallbackCanvas.width * 0.68,
      );
      gTopLeft.addColorStop(0, '#0f382c');
      gTopLeft.addColorStop(0.5, 'rgba(11, 41, 32, 0.55)');
      gTopLeft.addColorStop(1, 'rgba(3, 10, 8, 0)');
      fctx.fillStyle = gTopLeft;
      fctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);

      const gTopRight = fctx.createRadialGradient(
        fallbackCanvas.width,
        0,
        0,
        fallbackCanvas.width,
        0,
        fallbackCanvas.width * 0.52,
      );
      gTopRight.addColorStop(0, '#0a1026');
      gTopRight.addColorStop(1, 'rgba(7, 9, 23, 0)');
      fctx.fillStyle = gTopRight;
      fctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);

      const gBottomRight = fctx.createRadialGradient(
        fallbackCanvas.width,
        fallbackCanvas.height,
        0,
        fallbackCanvas.width,
        fallbackCanvas.height,
        fallbackCanvas.width * 0.62,
      );
      gBottomRight.addColorStop(0, '#164534');
      gBottomRight.addColorStop(0.45, 'rgba(15, 48, 36, 0.6)');
      gBottomRight.addColorStop(1, 'rgba(3, 10, 8, 0)');
      fctx.fillStyle = gBottomRight;
      fctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);
      }
    }

    const fallbackTex = new THREE.CanvasTexture(fallbackCanvas);
    fallbackTex.colorSpace = THREE.NoColorSpace;
    fallbackTex.minFilter = THREE.LinearFilter;
    fallbackTex.magFilter = THREE.LinearFilter;
    fallbackTex.wrapS = THREE.ClampToEdgeWrapping;
    fallbackTex.wrapT = THREE.ClampToEdgeWrapping;
    fallbackTex.generateMipmaps = false;
    fallbackTex.needsUpdate = true;

    let loadedBgTex: THREE.Texture | null = null;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uBgTex: { value: fallbackTex as THREE.Texture },
        uHasBgTex: { value: 0 },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uTexAspect: { value: 16 / 9 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uMouseActive: { value: 0 },
        uMouseEnergy: { value: 0 },
        uMotionScale: { value: reducedMotion ? 0 : 1 },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(geometry, material);
    quad.frustumCulled = false;
    scene.add(quad);

    let disposed = false;
    let contextLost = false;
    let rafId = 0;
    let isAnimating = false;
    let lastNow = performance.now();

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const mouseSmooth = new THREE.Vector2(0.5, 0.5);
    const mousePrev = new THREE.Vector2(0.5, 0.5);
    let viewportW = initW;
    let viewportH = initH;
    let pointerClientX = initW * 0.5;
    let pointerClientY = initH * 0.5;
    let activeTarget = 0;
    let activeSmooth = 0;
    let energySmooth = 0;

    // Scene & boundary elastic parallax state
    let scrollTarget = 0.14;
    let scrollSmooth = 0.14;
    let boundaryOffset = 0;
    let bgScrollY = 0;
    let bgScrollScale = 1;
    let sectionScrollY = 0;
    let titleScrollY = 0;
    let subScrollY = 0;

    // Editorial mouse parallax & magnetic text state
    let parallaxX = 0;
    let parallaxY = 0;
    let parallaxTargetX = 0;
    let parallaxTargetY = 0;

    const titleRest = { cx: initW * 0.25, cy: initH * 0.5, radius: 420 };
    const subRest = { cx: initW * 0.78, cy: initH * 0.65, radius: 340 };
    let titleMagX = 0;
    let titleMagY = 0;
    let titleTargetX = 0;
    let titleTargetY = 0;
    let subMagX = 0;
    let subMagY = 0;
    let subTargetX = 0;
    let subTargetY = 0;

    const computeScrollOffsets = () => {
      const b = reducedMotion ? 0 : boundaryOffset;
      bgScrollScale = 1 + Math.abs(b) * 0.018;
      bgScrollY = b * 14;
      sectionScrollY = b * 18;
      titleScrollY = b * 8;
      subScrollY = b * 5;
    };

    const syncMouseUvTarget = () => {
      const w = Math.max(viewportW, 1);
      const h = Math.max(viewportH, 1);
      const localX = (pointerClientX - w * 0.5) / bgScrollScale + w * 0.5;
      const localY =
        (pointerClientY - h * 0.5 - bgScrollY) / bgScrollScale + h * 0.5;
      mouseTarget.set(
        THREE.MathUtils.clamp(localX / w, 0, 1),
        THREE.MathUtils.clamp(1 - localY / h, 0, 1),
      );
    };

    type ScrollWordConfig = {
      el: HTMLElement;
      minWght: number;
      maxWght: number;
      start: number;
      end: number;
      parallaxFactor: number;
    };

    const scrollWords: ScrollWordConfig[] = [];
    const rootSection = sectionParallaxRef.current;
    if (rootSection) {
      rootSection
        .querySelectorAll<HTMLElement>('[data-scroll-word]')
        .forEach((el) => {
          scrollWords.push({
            el,
            minWght: Number(el.dataset.wghtMin ?? '120'),
            maxWght: Number(el.dataset.wghtMax ?? '400'),
            start: Number(el.dataset.wghtStart ?? '0'),
            end: Number(el.dataset.wghtEnd ?? '0.7'),
            parallaxFactor: Number(el.dataset.wordParallax ?? '0'),
          });
        });
    }

    const smoothstep01 = (edge0: number, edge1: number, x: number) => {
      const t = THREE.MathUtils.clamp(
        (x - edge0) / Math.max(edge1 - edge0, 0.001),
        0,
        1,
      );
      return t * t * (3 - 2 * t);
    };

    const applyPerWordScroll = () => {
      const s = reducedMotion ? 1 : scrollSmooth;
      const p = reducedMotion ? 0 : boundaryOffset * 0.08;
      for (let i = 0; i < scrollWords.length; i++) {
        const w = scrollWords[i];
        if (w.maxWght > 0) {
          const t = reducedMotion ? 1 : smoothstep01(w.start, w.end, s);
          const wght = THREE.MathUtils.lerp(w.minWght, w.maxWght, t);
          w.el.style.fontWeight = wght.toFixed(0);
          w.el.style.fontVariationSettings = `'wght' ${wght.toFixed(1)}`;
        }
        const wordY = p * viewportH * w.parallaxFactor;
        w.el.style.transform = `translate3d(0px, ${wordY.toFixed(2)}px, 0)`;
      }
    };

    const getRelativeLayoutBox = (el: HTMLElement, ancestor: HTMLElement) => {
      let left = 0;
      let top = 0;
      let curr: HTMLElement | null = el;
      while (curr && curr !== ancestor) {
        left += curr.offsetLeft;
        top += curr.offsetTop;
        curr = curr.offsetParent as HTMLElement | null;
      }
      return {
        left,
        top,
        right: left + el.offsetWidth,
        bottom: top + el.offsetHeight,
      };
    };

    const syncWordGradients = (blockEl: HTMLElement | null) => {
      if (!blockEl) return;
      const words = blockEl.querySelectorAll<HTMLElement>(
        '[data-gradient-word]',
      );
      if (words.length === 0) return;

      const savedStyles: { fw: string; fvs: string }[] = [];
      words.forEach((word) => {
        savedStyles.push({
          fw: word.style.fontWeight,
          fvs: word.style.fontVariationSettings,
        });
        word.style.fontWeight = '400';
        word.style.fontVariationSettings = "'wght' 400";
      });

      let minLeft = 0;
      let minTop = 0;
      let maxRight = blockEl.offsetWidth;
      let maxBottom = blockEl.offsetHeight;

      const boxes: { left: number; top: number; right: number; bottom: number }[] =
        [];
      words.forEach((word) => {
        const b = getRelativeLayoutBox(word, blockEl);
        boxes.push(b);
        if (b.left < minLeft) minLeft = b.left;
        if (b.top < minTop) minTop = b.top;
        if (b.right > maxRight) maxRight = b.right;
        if (b.bottom > maxBottom) maxBottom = b.bottom;
      });

      const totalW = Math.max(maxRight - minLeft, 1);
      const totalH = Math.max(maxBottom - minTop, 1);

      words.forEach((word, i) => {
        const b = boxes[i];
        word.style.setProperty('--block-w', `${totalW.toFixed(2)}px`);
        word.style.setProperty('--block-h', `${totalH.toFixed(2)}px`);
        word.style.setProperty(
          '--word-ox',
          `${(minLeft - b.left).toFixed(2)}px`,
        );
        word.style.setProperty(
          '--word-oy',
          `${(minTop - b.top).toFixed(2)}px`,
        );
        word.style.fontWeight = savedStyles[i].fw;
        word.style.fontVariationSettings = savedStyles[i].fvs;
      });
    };

    type ReactiveAreaNode = {
      el: HTMLElement;
      left: number;
      top: number;
      right: number;
      bottom: number;
      cx: number;
      cy: number;
      isHeroChar: boolean;
      inTitleMag: boolean;
      inSubMag: boolean;
    };

    let reactiveAreaNodes: ReactiveAreaNode[] = [];
    let isSceneAnimating = false;

    const resetHeroCharWarps = () => {
      for (let i = 0; i < reactiveAreaNodes.length; i++) {
        const node = reactiveAreaNodes[i];
        if (node.isHeroChar) {
          node.el.style.transform = '';
          node.el.style.filter = '';
        }
      }
    };

    const syncSplitHeadingGradient = (
      heading: SplitTextTarget | null,
      charClass: string,
      isHeroHeading: boolean,
    ) => {
      if (!heading || !heading._split) return;
      const chars = heading._split.chars as HTMLElement[];
      if (chars.length === 0) return;

      const parentEl = heading.parentElement;
      if (!parentEl) return;

      let headingRestLeft = 0;
      let headingRestTop = 0;

      if (isHeroHeading && titleMagRef.current) {
        const magRect = titleMagRef.current.getBoundingClientRect();
        headingRestLeft =
          magRect.left - parallaxX - titleMagX + heading.offsetLeft;
        headingRestTop =
          magRect.top -
          (parallaxY + sectionScrollY) -
          (titleMagY + titleScrollY) +
          heading.offsetTop;
      } else {
        const parentRect = parentEl.getBoundingClientRect();
        headingRestLeft = parentRect.left + heading.offsetLeft;
        headingRestTop = parentRect.top + heading.offsetTop;
      }

      let minLeft = Number.POSITIVE_INFINITY;
      let minTop = Number.POSITIVE_INFINITY;
      let maxRight = 0;
      let maxBottom = 0;

      const boxes: { left: number; top: number; right: number; bottom: number }[] =
        [];

      chars.forEach((ch) => {
        const b = getRelativeLayoutBox(ch, heading);
        boxes.push(b);
        if (b.left < minLeft) minLeft = b.left;
        if (b.top < minTop) minTop = b.top;
        if (b.right > maxRight) maxRight = b.right;
        if (b.bottom > maxBottom) maxBottom = b.bottom;
      });

      if (!Number.isFinite(minLeft)) minLeft = 0;
      if (!Number.isFinite(minTop)) minTop = 0;

      const totalW = Math.max(maxRight - minLeft, 1);
      const totalH = Math.max(maxBottom - minTop, 1);

      chars.forEach((ch, i) => {
        const b = boxes[i];
        ch.classList.add(charClass);
        ch.style.setProperty('--block-w', `${totalW.toFixed(2)}px`);
        ch.style.setProperty('--block-h', `${totalH.toFixed(2)}px`);
        ch.style.setProperty(
          '--char-ox',
          `${(minLeft - b.left).toFixed(2)}px`,
        );
        ch.style.setProperty(
          '--char-oy',
          `${(minTop - b.top).toFixed(2)}px`,
        );

        const ox = headingRestLeft + b.left;
        const oy = headingRestTop + b.top;
        ch.style.setProperty('--ox', `${ox.toFixed(2)}px`);
        ch.style.setProperty('--oy', `${oy.toFixed(2)}px`);

        const w = Math.max(b.right - b.left, 1);
        const h = Math.max(b.bottom - b.top, 1);
        reactiveAreaNodes.push({
          el: ch,
          left: ox,
          top: oy,
          right: ox + w,
          bottom: oy + h,
          cx: ox + w * 0.5,
          cy: oy + h * 0.5,
          isHeroChar: isHeroHeading,
          inTitleMag: isHeroHeading,
          inSubMag: false,
        });
      });
    };

    const syncHeadlineCharGradients = () => {
      syncSplitHeadingGradient(
        titleBlockRef.current as SplitTextTarget | null,
        'headline-char-gradient',
        true,
      );
    };

    const measureAreaTextCoords = (syncHeadlineChars = true) => {
      if (syncHeadlineChars) {
        reactiveAreaNodes = [];
        syncHeadlineCharGradients();
      } else {
        reactiveAreaNodes = reactiveAreaNodes.filter((n) => n.isHeroChar);
      }
      syncSplitHeadingGradient(
        statementRef.current as SplitTextTarget | null,
        'statement-char-gradient',
        false,
      );

      const subEl = subMagRef.current;
      const areaEls = document.querySelectorAll<HTMLElement>(
        '[data-area-text], [data-gradient-word]',
      );
      areaEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 && rect.height <= 0) return;

        const inSubMag = Boolean(subEl && subEl.contains(el));
        const ox = inSubMag ? rect.left - parallaxX - subMagX : rect.left;
        const oy = inSubMag
          ? rect.top - (parallaxY + sectionScrollY) - (subMagY + subScrollY)
          : rect.top;

        el.style.setProperty('--ox', `${ox.toFixed(2)}px`);
        el.style.setProperty('--oy', `${oy.toFixed(2)}px`);

        if (el.hasAttribute('data-area-glow')) {
          reactiveAreaNodes.push({
            el,
            left: ox,
            top: oy,
            right: ox + rect.width,
            bottom: oy + rect.height,
            cx: ox + rect.width * 0.5,
            cy: oy + rect.height * 0.5,
            isHeroChar: false,
            inTitleMag: false,
            inSubMag,
          });
        }
      });
    };

    const measureMagneticBounds = (syncHeadlineChars = true) => {
      const titleEl = titleMagRef.current;
      if (titleEl) {
        const rect = titleEl.getBoundingClientRect();
        titleRest.cx = rect.left + rect.width * 0.5 - parallaxX - titleMagX;
        titleRest.cy =
          rect.top +
          rect.height * 0.5 -
          (parallaxY + sectionScrollY) -
          (titleMagY + titleScrollY);
        titleRest.radius = Math.max(rect.width, rect.height) * 1.15 + 220;
      }
      const subEl = subMagRef.current;
      if (subEl) {
        const rect = subEl.getBoundingClientRect();
        subRest.cx = rect.left + rect.width * 0.5 - parallaxX - subMagX;
        subRest.cy =
          rect.top +
          rect.height * 0.5 -
          (parallaxY + sectionScrollY) -
          (subMagY + subScrollY);
        subRest.radius = Math.max(rect.width, rect.height) * 1.15 + 200;
      }
      if (syncHeadlineChars) {
        syncWordGradients(titleBlockRef.current);
      }
      syncWordGradients(subLineRef.current);
      measureAreaTextCoords(syncHeadlineChars);
    };

    const updateMagneticTargets = () => {
      if (activeTarget <= 0 || reducedMotion) {
        parallaxTargetX = 0;
        parallaxTargetY = 0;
        titleTargetX = 0;
        titleTargetY = 0;
        subTargetX = 0;
        subTargetY = 0;
        return;
      }

      const pxNorm = THREE.MathUtils.clamp(
        (pointerClientX / Math.max(viewportW, 1) - 0.5) * 2,
        -1,
        1,
      );
      const pyNorm = THREE.MathUtils.clamp(
        (pointerClientY / Math.max(viewportH, 1) - 0.5) * 2,
        -1,
        1,
      );
      parallaxTargetX = -pxNorm * 14;
      parallaxTargetY = -pyNorm * 10;

      const tdx = pointerClientX - titleRest.cx;
      const tdy = pointerClientY - (titleRest.cy + sectionScrollY + titleScrollY);
      const tFalloff = Math.exp(
        -(tdx * tdx + tdy * tdy) / (titleRest.radius * titleRest.radius),
      );
      titleTargetX =
        Math.tanh((tdx * 0.085 * tFalloff) / 14) * 14 - pxNorm * 4;
      titleTargetY =
        Math.tanh((tdy * 0.085 * tFalloff) / 10) * 10 - pyNorm * 2.5;

      const sdx = pointerClientX - subRest.cx;
      const sdy = pointerClientY - (subRest.cy + sectionScrollY + subScrollY);
      const sFalloff = Math.exp(
        -(sdx * sdx + sdy * sdy) / (subRest.radius * subRest.radius),
      );
      subTargetX =
        Math.tanh((sdx * 0.095 * sFalloff) / 12) * 12 + pxNorm * 3.5;
      subTargetY =
        Math.tanh((sdy * 0.095 * sFalloff) / 8.5) * 8.5 + pyNorm * 2.5;
    };

    const applyAreaTextReactions = () => {
      const docStyle = document.documentElement.style;
      const cursorScreenX = mouseSmooth.x * viewportW;
      const cursorScreenY = (1 - mouseSmooth.y) * viewportH;

      docStyle.setProperty('--vfx-mx', `${cursorScreenX.toFixed(1)}px`);
      docStyle.setProperty('--vfx-my', `${cursorScreenY.toFixed(1)}px`);
      docStyle.setProperty('--vfx-m-active', activeSmooth.toFixed(4));
      docStyle.setProperty('--vfx-m-energy', energySmooth.toFixed(4));

      const radius = 260 + energySmooth * 95;
      const invR2 = 1 / (radius * radius);
      const canWarpHeroChars =
        !reducedMotion &&
        !isSceneAnimating &&
        currentSceneRef.current === 1 &&
        !modalOpenRef.current;

      for (let i = 0; i < reactiveAreaNodes.length; i++) {
        const node = reactiveAreaNodes[i];
        const shiftX = node.inTitleMag
          ? parallaxX + titleMagX
          : node.inSubMag
            ? parallaxX + subMagX
            : 0;
        const shiftY = node.inTitleMag
          ? parallaxY + sectionScrollY + titleMagY + titleScrollY
          : node.inSubMag
            ? parallaxY + sectionScrollY + subMagY + subScrollY
            : 0;

        const left = node.left + shiftX;
        const right = node.right + shiftX;
        const top = node.top + shiftY;
        const bottom = node.bottom + shiftY;

        // Distance from cursor to closest point on the text area's bounding box
        const clampedX = Math.max(left, Math.min(cursorScreenX, right));
        const clampedY = Math.max(top, Math.min(cursorScreenY, bottom));
        const dx = cursorScreenX - clampedX;
        const dy = cursorScreenY - clampedY;
        const dist2 = dx * dx + dy * dy;
        const glow =
          activeSmooth > 0.004
            ? Math.exp(-dist2 * invR2 * 3.8) * activeSmooth
            : 0;

        if (node.isHeroChar) {
          if (canWarpHeroChars && glow > 0.015) {
            const cdx = node.cx + shiftX - cursorScreenX;
            const cdy = node.cy + shiftY - cursorScreenY;
            const cDist = Math.hypot(cdx, cdy) + 0.001;
            const cFalloff = Math.exp(-(cdx * cdx + cdy * cdy) * invR2 * 4.2);
            const push = (5.2 + energySmooth * 3.2) * cFalloff * activeSmooth;
            const wx = (cdx / cDist) * push;
            const wy = (cdy / cDist) * push;
            const scaleBoost = 1 + cFalloff * activeSmooth * 0.032;
            node.el.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, 0) scale(${scaleBoost.toFixed(4)})`;
            node.el.style.filter = `drop-shadow(0 0 ${(glow * 20).toFixed(1)}px rgba(126, 236, 232, ${(glow * 0.42).toFixed(3)}))`;
          } else if (!isSceneAnimating) {
            if (node.el.style.transform) node.el.style.transform = '';
            if (node.el.style.filter) node.el.style.filter = '';
          }
        } else {
          if (glow > 0.02) {
            node.el.style.filter = `drop-shadow(0 0 ${(glow * 14).toFixed(1)}px rgba(126, 236, 232, ${(glow * 0.36).toFixed(3)}))`;
          } else if (node.el.style.filter) {
            node.el.style.filter = '';
          }
        }
      }
    };

    const applyMagneticTransforms = () => {
      container.style.transform = `translate3d(0px, ${bgScrollY.toFixed(2)}px, 0) scale(${bgScrollScale.toFixed(4)})`;

      const sectionEl = sectionParallaxRef.current;
      if (sectionEl) {
        sectionEl.style.transform = `translate3d(${parallaxX.toFixed(2)}px, ${(parallaxY + sectionScrollY).toFixed(2)}px, 0)`;
      }
      const titleEl = titleMagRef.current;
      if (titleEl) {
        titleEl.style.transform = `translate3d(${titleMagX.toFixed(2)}px, ${(titleMagY + titleScrollY).toFixed(2)}px, 0)`;
        titleEl.style.setProperty(
          '--shift-x',
          `${(parallaxX + titleMagX).toFixed(2)}px`,
        );
        titleEl.style.setProperty(
          '--shift-y',
          `${(parallaxY + sectionScrollY + titleMagY + titleScrollY).toFixed(2)}px`,
        );
      }
      const subEl = subMagRef.current;
      if (subEl) {
        subEl.style.transform = `translate3d(${subMagX.toFixed(2)}px, ${(subMagY + subScrollY).toFixed(2)}px, 0)`;
        subEl.style.setProperty(
          '--shift-x',
          `${(parallaxX + subMagX).toFixed(2)}px`,
        );
        subEl.style.setProperty(
          '--shift-y',
          `${(parallaxY + sectionScrollY + subMagY + subScrollY).toFixed(2)}px`,
        );
      }
      const progressEl = scrollProgressRef.current;
      if (progressEl) {
        progressEl.style.transform = `scaleX(${scrollSmooth.toFixed(4)})`;
      }
      applyPerWordScroll();
      applyAreaTextReactions();
    };

    const renderNow = () => {
      if (disposed || contextLost) return;
      material.uniforms.uMouse.value.copy(mouseSmooth);
      material.uniforms.uMouseActive.value = activeSmooth;
      material.uniforms.uMouseEnergy.value = energySmooth;
      renderer.render(scene, camera);
    };

    webglCaptureRef.current = () => {
      if (disposed || contextLost) return null;
      renderNow();
      return {
        canvas: renderer.domElement,
        bgScrollY,
        bgScrollScale,
        scrollSmooth,
      };
    };

    const tick = () => {
      if (disposed || contextLost) {
        isAnimating = false;
        return;
      }

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), 0.1);
      lastNow = now;

      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollTarget, 6.5, dt);
      computeScrollOffsets();
      if (activeTarget > 0) {
        syncMouseUvTarget();
        updateMagneticTargets();
      }

      mousePrev.copy(mouseSmooth);
      mouseSmooth.x = THREE.MathUtils.damp(mouseSmooth.x, mouseTarget.x, 7.0, dt);
      mouseSmooth.y = THREE.MathUtils.damp(mouseSmooth.y, mouseTarget.y, 7.0, dt);
      activeSmooth = THREE.MathUtils.damp(activeSmooth, activeTarget, 4.2, dt);

      const speed =
        Math.hypot(mouseSmooth.x - mousePrev.x, mouseSmooth.y - mousePrev.y) / dt;
      const targetEnergy = Math.min(speed * 0.55, 1.0);
      energySmooth = THREE.MathUtils.damp(
        energySmooth,
        targetEnergy,
        targetEnergy > energySmooth ? 7.0 : 3.2,
        dt,
      );

      parallaxX = THREE.MathUtils.damp(parallaxX, parallaxTargetX, 4.2, dt);
      parallaxY = THREE.MathUtils.damp(parallaxY, parallaxTargetY, 4.2, dt);
      titleMagX = THREE.MathUtils.damp(titleMagX, titleTargetX, 6.2, dt);
      titleMagY = THREE.MathUtils.damp(titleMagY, titleTargetY, 6.2, dt);
      subMagX = THREE.MathUtils.damp(subMagX, subTargetX, 6.8, dt);
      subMagY = THREE.MathUtils.damp(subMagY, subTargetY, 6.8, dt);
      applyMagneticTransforms();

      renderNow();

      const settled =
        Math.abs(scrollSmooth - scrollTarget) < 0.0002 &&
        Math.abs(mouseSmooth.x - mouseTarget.x) < 0.0002 &&
        Math.abs(mouseSmooth.y - mouseTarget.y) < 0.0002 &&
        Math.abs(activeSmooth - activeTarget) < 0.0005 &&
        energySmooth < 0.0005 &&
        Math.abs(parallaxX - parallaxTargetX) < 0.02 &&
        Math.abs(parallaxY - parallaxTargetY) < 0.02 &&
        Math.abs(titleMagX - titleTargetX) < 0.02 &&
        Math.abs(titleMagY - titleTargetY) < 0.02 &&
        Math.abs(subMagX - subTargetX) < 0.02 &&
        Math.abs(subMagY - subTargetY) < 0.02;

      if (settled) {
        scrollSmooth = scrollTarget;
        computeScrollOffsets();
        mouseSmooth.copy(mouseTarget);
        activeSmooth = activeTarget;
        energySmooth = 0;
        parallaxX = parallaxTargetX;
        parallaxY = parallaxTargetY;
        titleMagX = titleTargetX;
        titleMagY = titleTargetY;
        subMagX = subTargetX;
        subMagY = subTargetY;
        applyMagneticTransforms();
        renderNow();
        isAnimating = false;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wakeLoop = () => {
      if (disposed || contextLost || isAnimating) return;
      isAnimating = true;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const resize = (w: number, h: number, syncHeadlineChars = true) => {
      viewportW = w;
      viewportH = h;
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        isMobileOrTouch() ? 1.5 : 2,
      );
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      material.uniforms.uResolution.value.set(w * dpr, h * dpr);
      computeScrollOffsets();
      applyMagneticTransforms();
      measureMagneticBounds(syncHeadlineChars);
      updateMagneticTargets();
      renderNow();
    };

    resize(initW, initH);

    let gsapObserver: Observer | null = null;
    let detachTouchSwipe: (() => void) | null = null;
    let nudgeTween: gsap.core.Timeline | null = null;
    let fontsFallbackTimer: number | null = null;
    let sceneInitRan = false;
    const splitInstances: SplitText[] = [];

    const revealStaticHeroFallback = () => {
      const heroSection = document.getElementById('home');
      if (heroSection) {
        heroSection.style.opacity = '1';
        heroSection.style.visibility = 'visible';
        heroSection.style.zIndex = '1';
        const heroBg = heroSection.querySelector<HTMLElement>('.bg');
        if (heroBg) {
          heroBg.style.opacity = '1';
          heroBg.style.visibility = 'visible';
        }
      }
      const heroHeading = titleBlockRef.current;
      if (heroHeading) {
        heroHeading.style.backgroundImage =
          'linear-gradient(138deg, #f3fdf8 0%, #dcf6e6 25%, #84c9a0 52%, #4ea175 78%, #2b6d4d 100%)';
        heroHeading.style.webkitBackgroundClip = 'text';
        heroHeading.style.backgroundClip = 'text';
        heroHeading.style.color = 'transparent';
        heroHeading.style.setProperty('-webkit-text-fill-color', 'transparent');
        heroHeading.style.willChange = 'auto';
        heroHeading.style.opacity = '1';
        heroHeading.style.visibility = 'visible';
      }
      const heroMeta = heroMeta1Ref.current;
      if (heroMeta) {
        heroMeta.style.opacity = '1';
        heroMeta.style.visibility = 'visible';
        heroMeta.style.pointerEvents = 'auto';
      }
      currentSceneRef.current = 1;
      setActiveScene(1);
    };

    const setupSceneAnimations = () => {
      if (disposed || sceneInitRan) return;
      sceneInitRan = true;
      if (fontsFallbackTimer !== null) {
        window.clearTimeout(fontsFallbackTimer);
        fontsFallbackTimer = null;
      }

      try {
      measureMagneticBounds();

      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('.vfx-section'),
      );
      const bgs = Array.from(
        document.querySelectorAll<HTMLElement>('.vfx-section .bg'),
      );
      const headings = sections.map((section) =>
        section.querySelector<SplitTextTarget>('.section-heading'),
      );
      const metas: (HTMLElement | null)[] = [
        null,
        heroMeta1Ref.current,
        null,
        heroMeta2Ref.current,
        null,
      ];
      const statementKicker = statementKickerRef.current;
      const heroMeta2 = heroMeta2Ref.current;
      const statementCtaNote =
        heroMeta2?.querySelector<HTMLElement>('.statement-cta-note') ?? null;
      const statementCtaBtns = Array.from(
        heroMeta2?.querySelectorAll<HTMLElement>(
          '.vfx-pill-btn, .statement-secondary-cta',
        ) ?? [],
      );

      const heroSectionIndex = sections.findIndex((s) => s.id === 'home');
      const skipHeroSplitText =
        window.innerWidth < 768 || 'ontouchstart' in window;

      const applyDirectHeroGradient = (el: HTMLElement) => {
        el.style.backgroundImage =
          'linear-gradient(138deg, #f3fdf8 0%, #dcf6e6 25%, #84c9a0 52%, #4ea175 78%, #2b6d4d 100%)';
        el.style.webkitBackgroundClip = 'text';
        el.style.backgroundClip = 'text';
        el.style.color = 'transparent';
        el.style.setProperty('-webkit-text-fill-color', 'transparent');
        el.style.willChange = 'auto';
      };

      if (skipHeroSplitText && subLineRef.current) {
        subLineRef.current
          .querySelectorAll<HTMLElement>('.hero-sub-gradient')
          .forEach((wordEl) => {
            wordEl.style.willChange = 'auto';
          });
      }

      const ensureMobileHeroVisible = () => {
        const heroHeading = titleBlockRef.current as SplitTextTarget | null;
        if (heroHeading) {
          gsap.set(heroHeading, {
            autoAlpha: 1,
            opacity: 1,
            visibility: 'visible',
            scale: 1,
          });
          if (heroHeading._split) {
            gsap.set(heroHeading._split.lines, {
              y: 0,
              autoAlpha: 1,
              opacity: 1,
              visibility: 'visible',
            });
            gsap.set(heroHeading._split.chars, {
              autoAlpha: 1,
              opacity: 1,
              visibility: 'visible',
              yPercent: 0,
            });
          }
        }
        const heroMeta = heroMeta1Ref.current;
        if (heroMeta) {
          gsap.set(heroMeta, {
            autoAlpha: 1,
            opacity: 1,
            visibility: 'visible',
            pointerEvents: 'auto',
          });
        }
      };

      headings.forEach((h) => {
        if (!h) return;
        if (h._split) {
          h._split.revert();
          h._split = undefined;
        }
        const isStatementHeading = h.classList.contains('statement');
        const isHeroHeading = h === titleBlockRef.current;
        if (isHeroHeading && skipHeroSplitText) {
          applyDirectHeroGradient(h);
          gsap.set(h, {
            autoAlpha: 1,
            opacity: 1,
            visibility: 'visible',
            scale: 1,
          });
          return;
        }
        try {
          const split = new SplitText(
            h,
            isStatementHeading
              ? {
                  type: 'chars,words,lines',
                  linesClass: 'clip-text',
                  autoSplit: true,
                  onSplit: (self) => {
                    h._split = self;
                    if (currentSceneRef.current === 3 && !isSceneAnimating) {
                      gsap.set(h, { scale: 1, autoAlpha: 1 });
                      gsap.set(self.lines, { y: 0 });
                      gsap.set(self.chars, { autoAlpha: 1, yPercent: 0 });
                    }
                    measureAreaTextCoords();
                  },
                }
              : {
                  type: 'chars,words,lines',
                  linesClass: 'clip-text',
                  onSplit: (self) => {
                    h._split = self;
                    if (
                      isHeroHeading &&
                      currentSceneRef.current === heroSectionIndex &&
                      !isSceneAnimating
                    ) {
                      ensureMobileHeroVisible();
                    }
                  },
                },
          );
          h._split = split;
          splitInstances.push(split);
        } catch (splitErr) {
          console.error('[VFX] SplitText failed on heading:', splitErr);
          if (isHeroHeading) {
            applyDirectHeroGradient(h);
          }
          gsap.set(h, {
            autoAlpha: 1,
            opacity: 1,
            visibility: 'visible',
            scale: 1,
          });
        }
      });

      measureAreaTextCoords();

      let currentIndex = -1;
      let animating = false;

      const formatBreakdownLabel = (stepIdx: number) =>
        `LAST SIGNAL · SHOT 02 · ${String(stepIdx + 1).padStart(2, '0')} / ${String(BREAKDOWN_STEPS.length).padStart(2, '0')}`;

      const syncBreakdownInstant = (targetStep: number) => {
        const clamped = Math.min(
          Math.max(targetStep, 0),
          BREAKDOWN_STEPS.length - 1,
        );
        breakdownStepRef.current = clamped;
        setBreakdownStep(clamped);

        const layers = breakdownLayerRefs.current;
        const imgs = breakdownImgRefs.current;
        for (let i = 0; i < BREAKDOWN_STEPS.length; i++) {
          const layer = layers[i];
          const img = imgs[i];
          if (layer) {
            gsap.killTweensOf(layer);
            gsap.set(layer, {
              clipPath:
                i <= clamped
                  ? 'inset(0% 0% 0% 0%)'
                  : 'inset(0% 100% 0% 0%)',
            });
          }
          if (img) {
            gsap.killTweensOf(img);
            gsap.set(img, { scale: 1 });
          }
        }

        const inner = breakdownCaptionInnerRef.current;
        if (inner) {
          gsap.killTweensOf(inner);
          gsap.set(inner, { autoAlpha: 1, y: 0 });
        }
        const s = BREAKDOWN_STEPS[clamped];
        if (breakdownLabelRef.current) {
          breakdownLabelRef.current.textContent = formatBreakdownLabel(clamped);
        }
        if (breakdownTitleRef.current) {
          breakdownTitleRef.current.textContent = s.title;
        }
        if (breakdownDescRef.current) {
          breakdownDescRef.current.textContent = s.desc;
        }
      };

      const animateBreakdownCaption = (targetStep: number) => {
        const inner = breakdownCaptionInnerRef.current;
        if (!inner) return;
        gsap.killTweensOf(inner);
        gsap.to(inner, {
          autoAlpha: 0,
          y: -8,
          duration: 0.14,
          ease: 'power1.in',
          onComplete: () => {
            const s = BREAKDOWN_STEPS[targetStep];
            if (breakdownLabelRef.current) {
              breakdownLabelRef.current.textContent =
                formatBreakdownLabel(targetStep);
            }
            if (breakdownTitleRef.current) {
              breakdownTitleRef.current.textContent = s.title;
            }
            if (breakdownDescRef.current) {
              breakdownDescRef.current.textContent = s.desc;
            }
            gsap.set(inner, { y: 10 });
            gsap.to(inner, {
              autoAlpha: 1,
              y: 0,
              duration: 0.3,
              ease: 'power2.out',
            });
          },
        });
      };

      gsap.set(sections.slice(1), { autoAlpha: 0, zIndex: 0 });
      if (sections[0]) {
        gsap.set(sections[0], {
          autoAlpha: 1,
          opacity: 1,
          visibility: 'visible',
          zIndex: 1,
        });
      }
      if (bgs[0]) {
        gsap.set(bgs[0], {
          autoAlpha: 1,
          opacity: 1,
          visibility: 'visible',
        });
      }
      gsap.set(metas.filter(Boolean), { autoAlpha: 0, pointerEvents: 'none' });
      if (statementKicker) gsap.set(statementKicker, { autoAlpha: 0, y: 14 });
      syncBreakdownInstant(0);
      gsap.set(
        [breakdownCaptionRef.current, breakdownProgressRef.current].filter(
          Boolean,
        ),
        { autoAlpha: 1, opacity: 1, visibility: 'visible' },
      );
      currentIndex = 0;
      currentSceneRef.current = 0;

      const triggerBoundaryParallax = (directionSign: number) => {
        if (reducedMotion) return;
        if (nudgeTween) nudgeTween.kill();
        const state = { v: boundaryOffset };
        nudgeTween = gsap.timeline();
        nudgeTween
          .to(state, {
            v: directionSign,
            duration: 0.24,
            ease: 'power2.out',
            onUpdate: () => {
              boundaryOffset = state.v;
              computeScrollOffsets();
              applyMagneticTransforms();
              renderNow();
            },
          })
          .to(state, {
            v: 0,
            duration: 0.75,
            ease: 'elastic.out(1, 0.55)',
            onUpdate: () => {
              boundaryOffset = state.v;
              computeScrollOffsets();
              applyMagneticTransforms();
              renderNow();
            },
            onComplete: () => {
              boundaryOffset = 0;
              computeScrollOffsets();
              applyMagneticTransforms();
            },
          });
      };

      boundaryNudgeRef.current = triggerBoundaryParallax;

      const scheduleScrollIdle = (delayMs = 700) => {
        if (scrollIdleTimerRef.current !== null) {
          window.clearTimeout(scrollIdleTimerRef.current);
        }
        scrollIdleTimerRef.current = window.setTimeout(() => {
          if (isSceneAnimating) {
            scheduleScrollIdle(220);
            return;
          }
          scrollIdleTimerRef.current = null;
          setIsScrolling(false);
        }, delayMs);
      };

      const markScrolling = (delayMs = 700) => {
        if (modalOpenRef.current) return;
        setIsScrolling(true);
        scheduleScrollIdle(delayMs);
      };

      const totalShowcaseCards = SHOWCASE_PROJECTS.length;

      const getBreakdownProgress = (stepIdx: number) =>
        0.06 +
        (stepIdx / Math.max(BREAKDOWN_STEPS.length - 1, 1)) * 0.18;

      const getShowcaseProgress = (cardIdx: number) =>
        0.4 + (cardIdx / Math.max(totalShowcaseCards - 1, 1)) * 0.34;

      const gotoSection = (
        index: number,
        direction: number,
        targetCardIndex?: number,
      ) => {
        if (index < 0) {
          markScrolling(700);
          triggerBoundaryParallax(1);
          return;
        }
        if (index >= sections.length) {
          markScrolling(700);
          triggerBoundaryParallax(-0.85);
          return;
        }
        if (index === currentIndex) return;

        const prevIndex = currentIndex;
        if (prevIndex >= 0) {
          markScrolling(850);
        }
        animating = true;
        isSceneAnimating = true;
        resetHeroCharWarps();
        const U = Math.min(1.5, Math.max(0.5, window.innerWidth / 1920));
        const dFactor = direction === -1 ? -1 : 1;
        const tl = gsap.timeline({
          defaults: { duration: 1.25, ease: 'power1.inOut' },
          onComplete: () => {
            animating = false;
            isSceneAnimating = false;
            if (index === 0) {
              const breakdownVisibleEls = [
                sections[0],
                bgs[0],
                breakdownCaptionRef.current,
                breakdownProgressRef.current,
              ].filter(Boolean);
              gsap.set(breakdownVisibleEls, {
                autoAlpha: 1,
                opacity: 1,
                visibility: 'visible',
              });
            }
            if (index === heroSectionIndex) {
              const heroVisibleEls = [
                sections[heroSectionIndex],
                bgs[heroSectionIndex],
                titleBlockRef.current,
                heroMeta1Ref.current,
              ].filter(Boolean);
              gsap.set(heroVisibleEls, {
                autoAlpha: 1,
                opacity: 1,
                visibility: 'visible',
              });
              if (heroMeta1Ref.current) {
                gsap.set(heroMeta1Ref.current, { pointerEvents: 'auto' });
              }
              if (window.innerWidth < 768 || skipHeroSplitText) {
                ensureMobileHeroVisible();
              }
            }
            measureAreaTextCoords();
            applyAreaTextReactions();
            if (prevIndex >= 0) {
              scheduleScrollIdle(260);
            }
          },
        });

        if (currentIndex >= 0) {
          const outgoingIdx = currentIndex;
          const outgoingHeading = headings[outgoingIdx];
          const outgoingSplit = outgoingHeading?._split;
          const outgoingMeta = metas[outgoingIdx];
          gsap.set(sections[outgoingIdx], { zIndex: 0 });
          if (outgoingHeading && outgoingSplit) {
            gsap.killTweensOf([
              outgoingHeading,
              ...outgoingSplit.lines,
              ...outgoingSplit.chars,
            ]);
          }

          const outgoingChrome =
            sections[outgoingIdx]?.querySelectorAll<HTMLElement>(
              '[data-showcase-chrome]',
            ) ?? [];
          if (outgoingChrome.length > 0) {
            gsap.killTweensOf(outgoingChrome);
            tl.to(
              outgoingChrome,
              {
                autoAlpha: 0,
                y: -12 * dFactor,
                duration: 0.25,
                ease: 'power2.in',
              },
              0,
            );
          }

          const outgoingCards =
            sections[outgoingIdx]?.querySelectorAll<HTMLElement>(
              '[data-showcase-card]',
            ) ?? [];
          if (outgoingCards.length > 0) {
            gsap.killTweensOf(outgoingCards);
            tl.to(
              outgoingCards,
              {
                autoAlpha: 0,
                y: -20 * dFactor,
                duration: 0.28,
                ease: 'power2.in',
                stagger: 0.02,
              },
              0,
            );
          }

          if (outgoingMeta) {
            gsap.killTweensOf(outgoingMeta);
            gsap.set(outgoingMeta, { pointerEvents: 'none' });
            if (outgoingMeta === heroMeta2) {
              const ctaParts = [statementCtaNote, ...statementCtaBtns].filter(
                Boolean,
              );
              gsap.killTweensOf(ctaParts);
              tl.to(
                ctaParts,
                {
                  y: -140 * U * dFactor,
                  scale: 0.82,
                  autoAlpha: 0,
                  duration: 0.2,
                  ease: 'power3.in',
                  stagger: 0.02,
                },
                0,
              ).to(
                outgoingMeta,
                { autoAlpha: 0, duration: 0.2, ease: 'power3.in' },
                0,
              );
            } else {
              tl.to(
                outgoingMeta,
                { autoAlpha: 0, duration: 0.3, ease: 'power2.in' },
                0,
              );
            }
          }

          if (
            outgoingHeading?.classList.contains('statement') &&
            outgoingSplit
          ) {
            if (statementKicker) {
              gsap.killTweensOf(statementKicker);
              tl.to(
                statementKicker,
                {
                  autoAlpha: 0,
                  y: -16 * dFactor,
                  duration: 0.3,
                  ease: 'power2.in',
                },
                0,
              );
            }
            tl.to(
              outgoingSplit.lines,
              {
                y: -350 * U * dFactor,
                ease: 'none',
                stagger: { each: 0.02, from: 'start' },
              },
              0,
            ).to(
              outgoingHeading,
              {
                scale: 0.7,
                autoAlpha: 0,
                ease: 'none',
                transformOrigin: '0% 50%',
              },
              0,
            );
          } else if (outgoingSplit) {
            tl.to(
              outgoingSplit.chars,
              {
                autoAlpha: 0,
                yPercent: -90 * dFactor,
                duration: 0.42,
                ease: 'power2.in',
                stagger: { each: 0.008, from: 'random' },
              },
              0,
            );
          } else if (outgoingHeading) {
            gsap.killTweensOf(outgoingHeading);
            tl.to(
              outgoingHeading,
              {
                autoAlpha: 0,
                duration: 0.35,
                ease: 'power2.in',
              },
              0,
            );
          }

          if (outgoingIdx === 0) {
            const breakdownUi = [
              breakdownCaptionRef.current,
              breakdownProgressRef.current,
            ].filter(Boolean);
            if (breakdownUi.length > 0) {
              gsap.killTweensOf(breakdownUi);
              tl.to(
                breakdownUi,
                {
                  autoAlpha: 0,
                  duration: 0.5,
                  ease: 'power1.in',
                },
                0,
              );
            }
          }

          tl.to(bgs[outgoingIdx], { autoAlpha: 0, duration: 0.55 }, 0).set(
            sections[outgoingIdx],
            { autoAlpha: 0 },
          );
        }

        const isMobileDevice =
          window.innerWidth < 768 || skipHeroSplitText;

        gsap.set(sections[index], {
          autoAlpha: 1,
          opacity: 1,
          visibility: 'visible',
          zIndex: 1,
        });
        if (index === 0 && (prevIndex < 0 || isMobileDevice)) {
          gsap.killTweensOf(bgs[index]);
          gsap.set(bgs[index], {
            autoAlpha: 1,
            opacity: 1,
            visibility: 'visible',
          });
        } else if (index === 0 || index === 2 || index === 4) {
          tl.fromTo(
            bgs[index],
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.55, ease: 'power1.inOut' },
            prevIndex < 0 ? 0 : 0.12,
          );
        } else {
          gsap.set(bgs[index], { autoAlpha: 1 });
        }
        const incomingHeading = headings[index];
        const incomingSplit = incomingHeading?._split;
        if (incomingHeading && incomingSplit) {
          gsap.killTweensOf([
            incomingHeading,
            ...incomingSplit.lines,
            ...incomingSplit.chars,
          ]);
        }

        const isStatement = Boolean(
          incomingHeading?.classList.contains('statement'),
        );
        const incomingMeta = metas[index];
        const isMobileHeroEntry =
          index === 1 && (window.innerWidth < 768 || skipHeroSplitText);

        if (isMobileHeroEntry) {
          gsap.killTweensOf(
            [incomingHeading, incomingMeta].filter(Boolean),
          );
          ensureMobileHeroVisible();
          tl.fromTo(
            [incomingHeading, incomingMeta].filter(Boolean),
            { y: 14 * dFactor },
            {
              y: 0,
              duration: 0.55,
              ease: 'power2.out',
              onComplete: () => {
                ensureMobileHeroVisible();
              },
            },
            0.12,
          );
        } else {
          if (incomingMeta) {
            gsap.killTweensOf(incomingMeta);
            gsap.set(incomingMeta, { autoAlpha: 0, pointerEvents: 'none' });

            if (incomingMeta === heroMeta2) {
              const ctaParts = [statementCtaNote, ...statementCtaBtns].filter(
                Boolean,
              );
              gsap.killTweensOf(ctaParts);
              gsap.set(incomingMeta, { autoAlpha: 1, pointerEvents: 'none' });
              tl.fromTo(
                ctaParts,
                {
                  y: 220 * U * dFactor,
                  scale: 0.78,
                  autoAlpha: 0,
                  transformOrigin: '50% 50%',
                },
                {
                  y: 0,
                  scale: 1,
                  autoAlpha: 1,
                  duration: 0.45,
                  ease: 'power3.out',
                  stagger: 0.04,
                  onComplete: () => {
                    gsap.set(incomingMeta, { pointerEvents: 'auto' });
                  },
                },
                0.36,
              );
            } else {
              tl.to(
                incomingMeta,
                {
                  autoAlpha: 1,
                  duration: 0.65,
                  ease: 'power2.out',
                  onComplete: () => {
                    gsap.set(incomingMeta, {
                      opacity: 1,
                      visibility: 'visible',
                      pointerEvents: 'auto',
                    });
                  },
                },
                0.62,
              );
            }
          }

          if (isStatement && incomingHeading && incomingSplit) {
            gsap.set(incomingSplit.chars, { autoAlpha: 1, yPercent: 0 });
            if (statementKicker) {
              gsap.killTweensOf(statementKicker);
              tl.fromTo(
                statementKicker,
                { autoAlpha: 0, y: 18 * dFactor },
                { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' },
                0.42,
              );
            }
            tl.fromTo(
              incomingSplit.lines,
              { y: 400 * U * dFactor },
              {
                y: 0,
                ease: 'power1.out',
                stagger: { each: 0.02, from: 'start' },
              },
              0.45,
            ).fromTo(
              incomingHeading,
              { scale: 0.7, autoAlpha: 0, transformOrigin: '0% 50%' },
              { scale: 1, autoAlpha: 1, ease: 'power1.out' },
              0.45,
            );
          } else if (incomingHeading && incomingSplit) {
            gsap.set(incomingHeading, {
              scale: 1,
              opacity: 1,
              visibility: 'visible',
            });
            gsap.set(incomingSplit.lines, { y: 0 });
            tl.fromTo(
              incomingSplit.chars,
              { autoAlpha: 0, yPercent: 150 * dFactor },
              {
                autoAlpha: 1,
                yPercent: 0,
                duration: 1,
                ease: 'power2',
                stagger: { each: 0.02, from: 'random' },
                onComplete: () => {
                  if (
                    incomingHeading === titleBlockRef.current &&
                    window.innerWidth < 768
                  ) {
                    ensureMobileHeroVisible();
                  }
                },
              },
              0.35,
            );
          } else if (incomingHeading) {
            gsap.killTweensOf(incomingHeading);
            tl.fromTo(
              incomingHeading,
              { autoAlpha: 0, y: 18 * dFactor },
              {
                autoAlpha: 1,
                opacity: 1,
                visibility: 'visible',
                y: 0,
                duration: 0.65,
                ease: 'power2.out',
                onComplete: () => {
                  gsap.set(incomingHeading, {
                    autoAlpha: 1,
                    opacity: 1,
                    visibility: 'visible',
                    y: 0,
                    scale: 1,
                  });
                },
              },
              0.25,
            );
          }
        }

        const incomingChrome =
          sections[index]?.querySelectorAll<HTMLElement>(
            '[data-showcase-chrome]',
          ) ?? [];
        if (incomingChrome.length > 0) {
          gsap.killTweensOf(incomingChrome);
          tl.fromTo(
            incomingChrome,
            { autoAlpha: 0, y: 14 * dFactor },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.55,
              ease: 'power2.out',
              stagger: 0.04,
            },
            0.28,
          );
        }

        const incomingCards =
          sections[index]?.querySelectorAll<HTMLElement>(
            '[data-showcase-card]',
          ) ?? [];
        if (incomingCards.length > 0) {
          gsap.killTweensOf(incomingCards);
          tl.fromTo(
            incomingCards,
            { autoAlpha: 0, y: 64 * dFactor, scale: 0.96 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.72,
              ease: 'power3.out',
            },
            0.28,
          );
        }

        if (index === 0) {
          if (direction === -1) {
            syncBreakdownInstant(BREAKDOWN_STEPS.length - 1);
          } else {
            syncBreakdownInstant(0);
          }
          const breakdownUi = [
            breakdownCaptionRef.current,
            breakdownProgressRef.current,
          ].filter(Boolean);
          if (breakdownUi.length > 0) {
            gsap.killTweensOf(breakdownUi);
            if (prevIndex < 0 || isMobileDevice) {
              gsap.set(
                [sections[0], bgs[0], ...breakdownUi].filter(Boolean),
                {
                  autoAlpha: 1,
                  opacity: 1,
                  visibility: 'visible',
                },
              );
            } else {
              tl.fromTo(
                breakdownUi,
                { autoAlpha: 0 },
                {
                  autoAlpha: 1,
                  duration: 0.8,
                  ease: 'power2.out',
                },
                0.6,
              );
            }
          }
        }

        if (index === 2) {
          const resolvedCard =
            typeof targetCardIndex === 'number'
              ? Math.min(Math.max(targetCardIndex, 0), totalShowcaseCards - 1)
              : prevIndex === 3
                ? totalShowcaseCards - 1
                : 0;
          showcaseCardIndexRef.current = resolvedCard;
          setShowcaseCardIndex(resolvedCard);
          cardLockUntilRef.current = performance.now() + 760;
        }

        currentIndex = index;
        currentSceneRef.current = index;
        setActiveScene(index);
        scrollTarget =
          index === 0
            ? getBreakdownProgress(breakdownStepRef.current)
            : index === 1
              ? 0.32
              : index === 2
                ? getShowcaseProgress(showcaseCardIndexRef.current)
                : index === 3
                  ? 0.86
                  : 1;
        wakeLoop();

        if (scrollCueLabelRef.current) {
          scrollCueLabelRef.current.textContent =
            index === sections.length - 1 ? 'Back' : 'Scroll';
        }
      };

      const selectBreakdownStep = (targetIdx: number) => {
        if (animating) return;
        const clamped = Math.min(
          Math.max(targetIdx, 0),
          BREAKDOWN_STEPS.length - 1,
        );
        if (currentIndex !== 0) {
          gotoSection(0, -1);
          return;
        }
        const curr = breakdownStepRef.current;
        if (clamped === curr) return;

        breakdownLockUntilRef.current =
          performance.now() + BREAKDOWN_STEP_COOLDOWN_MS;
        breakdownStepRef.current = clamped;
        setBreakdownStep(clamped);
        markScrolling(360);

        if (clamped > curr) {
          for (let i = curr + 1; i < clamped; i++) {
            const intermediate = breakdownLayerRefs.current[i];
            const intermediateImg = breakdownImgRefs.current[i];
            if (intermediate) {
              gsap.killTweensOf(intermediate);
              gsap.set(intermediate, { clipPath: 'inset(0% 0% 0% 0%)' });
            }
            if (intermediateImg) {
              gsap.killTweensOf(intermediateImg);
              gsap.set(intermediateImg, { scale: 1 });
            }
          }
          const layer = breakdownLayerRefs.current[clamped];
          const img = breakdownImgRefs.current[clamped];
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
          if (img) {
            gsap.fromTo(
              img,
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
          for (let i = curr; i > clamped; i--) {
            const layer = breakdownLayerRefs.current[i];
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

        animateBreakdownCaption(clamped);
        scrollTarget = getBreakdownProgress(clamped);
        wakeLoop();
      };

      const stepBreakdown = (delta: number) => {
        if (animating || performance.now() < breakdownLockUntilRef.current)
          return;
        if (currentIndex !== 0) {
          gotoSection(currentIndex + (delta > 0 ? 1 : -1), delta > 0 ? 1 : -1);
          return;
        }

        const curr = breakdownStepRef.current;
        const lastStep = BREAKDOWN_STEPS.length - 1;

        if (delta > 0) {
          if (curr < lastStep) {
            const next = curr + 1;
            breakdownLockUntilRef.current =
              performance.now() + BREAKDOWN_STEP_COOLDOWN_MS;
            breakdownStepRef.current = next;
            setBreakdownStep(next);
            markScrolling(360);

            const layer = breakdownLayerRefs.current[next];
            const img = breakdownImgRefs.current[next];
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
            if (img) {
              gsap.fromTo(
                img,
                { scale: 1.07 },
                {
                  scale: 1,
                  duration: 0.9,
                  ease: 'power2.out',
                  overwrite: true,
                },
              );
            }
            animateBreakdownCaption(next);
            scrollTarget = getBreakdownProgress(next);
            wakeLoop();
          } else {
            gotoSection(1, 1);
          }
        } else {
          if (curr > 0) {
            const prev = curr - 1;
            breakdownLockUntilRef.current =
              performance.now() + BREAKDOWN_STEP_COOLDOWN_MS;
            breakdownStepRef.current = prev;
            setBreakdownStep(prev);
            markScrolling(360);

            const layer = breakdownLayerRefs.current[curr];
            if (layer) {
              gsap.to(layer, {
                clipPath: 'inset(0% 100% 0% 0%)',
                duration: 0.5,
                ease: 'power2.inOut',
                overwrite: true,
              });
            }
            animateBreakdownCaption(prev);
            scrollTarget = getBreakdownProgress(prev);
            wakeLoop();
          } else {
            triggerBoundaryParallax(1);
          }
        }
      };

      const selectShowcaseCard = (targetIdx: number) => {
        if (animating) return;
        const clamped = Math.min(
          Math.max(targetIdx, 0),
          totalShowcaseCards - 1,
        );
        if (currentIndex !== 2) {
          gotoSection(2, currentIndex > 2 ? -1 : 1, clamped);
          return;
        }
        if (clamped === showcaseCardIndexRef.current) return;
        markScrolling(760);
        cardLockUntilRef.current = performance.now() + 620;
        showcaseCardIndexRef.current = clamped;
        setShowcaseCardIndex(clamped);
        scrollTarget = getShowcaseProgress(clamped);
        wakeLoop();
      };

      const stepShowcaseCard = (delta: number) => {
        if (animating || performance.now() < cardLockUntilRef.current) return;
        if (currentIndex !== 2) {
          gotoSection(currentIndex + (delta > 0 ? 1 : -1), delta > 0 ? 1 : -1);
          return;
        }
        const nextCard = showcaseCardIndexRef.current + delta;
        if (nextCard >= 0 && nextCard < totalShowcaseCards) {
          markScrolling(760);
          cardLockUntilRef.current = performance.now() + 620;
          showcaseCardIndexRef.current = nextCard;
          setShowcaseCardIndex(nextCard);
          scrollTarget = getShowcaseProgress(nextCard);
          wakeLoop();
        } else if (nextCard >= totalShowcaseCards) {
          gotoSection(3, 1);
        } else {
          gotoSection(1, -1);
        }
      };

      gotoSceneRef.current = gotoSection;
      stepBreakdownRef.current = stepBreakdown;
      selectBreakdownStepRef.current = selectBreakdownStep;
      stepShowcaseCardRef.current = stepShowcaseCard;
      selectShowcaseCardRef.current = selectShowcaseCard;

      const handleAdvance = () => {
        if (currentIndex === 0) {
          stepBreakdown(1);
          return;
        }
        if (currentIndex === 2) {
          stepShowcaseCard(1);
          return;
        }
        if (currentIndex >= sections.length - 1) {
          gotoSection(1, 1);
          return;
        }
        gotoSection(currentIndex + 1, 1);
      };

      const handleRetreat = () => {
        if (currentIndex === 0) {
          stepBreakdown(-1);
          return;
        }
        if (currentIndex === 2) {
          stepShowcaseCard(-1);
          return;
        }
        if (currentIndex <= 0) {
          triggerBoundaryParallax(1);
          return;
        }
        gotoSection(currentIndex - 1, -1);
      };

      gsapObserver = Observer.create({
        target: window,
        type: 'wheel',
        wheelSpeed: -1,
        tolerance: 10,
        preventDefault: false,
        ignore: 'iframe, input, [role="dialog"]',
        onDown: () => {
          if (modalOpenRef.current || animating) return;
          if (currentIndex === 3) {
            const aboutScroller = sections[3]?.querySelector<HTMLElement>('.bg');
            if (
              aboutScroller &&
              aboutScroller.scrollHeight > aboutScroller.clientHeight + 6 &&
              aboutScroller.scrollTop > 4
            ) {
              return;
            }
          }
          handleRetreat();
        },
        onUp: () => {
          if (modalOpenRef.current || animating) return;
          if (currentIndex === 3) {
            const aboutScroller = sections[3]?.querySelector<HTMLElement>('.bg');
            if (
              aboutScroller &&
              aboutScroller.scrollHeight > aboutScroller.clientHeight + 6 &&
              aboutScroller.scrollTop + aboutScroller.clientHeight <
                aboutScroller.scrollHeight - 4
            ) {
              return;
            }
          }
          handleAdvance();
        },
      });

      let touchStartY = 0;
      let touchStartX = 0;
      let touchIgnored = false;

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length !== 1 || modalOpenRef.current) {
          touchIgnored = true;
          return;
        }
        const target = e.target as Element | null;
        if (target?.closest('[role="dialog"], iframe')) {
          touchIgnored = true;
          return;
        }
        touchIgnored = false;
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
      };

      const onTouchEnd = (e: TouchEvent) => {
        if (touchIgnored || modalOpenRef.current || animating) return;
        const target = e.target as Element | null;
        if (target?.closest('[role="dialog"], iframe')) return;
        const touch = e.changedTouches[0];
        if (!touch) return;

        const deltaY = touchStartY - touch.clientY;
        const deltaX = touchStartX - touch.clientX;
        if (Math.abs(deltaY) <= 36 || Math.abs(deltaY) <= Math.abs(deltaX)) {
          return;
        }

        if (currentIndex === 3) {
          const aboutScroller = sections[3]?.querySelector<HTMLElement>('.bg');
          if (
            aboutScroller &&
            aboutScroller.scrollHeight > aboutScroller.clientHeight + 6
          ) {
            if (
              deltaY > 0 &&
              aboutScroller.scrollTop + aboutScroller.clientHeight <
                aboutScroller.scrollHeight - 4
            ) {
              return;
            }
            if (deltaY < 0 && aboutScroller.scrollTop > 4) {
              return;
            }
          }
        }

        if (deltaY > 0) {
          handleAdvance();
        } else {
          handleRetreat();
        }
      };

      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      detachTouchSwipe = () => {
        window.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchend', onTouchEnd);
      };

      if (introRevealedRef.current && currentIndex === -1) {
        gotoSection(0, 1);
      }
      } catch (err) {
        console.error('[VFX] Scene initialization failed:', err);
        revealStaticHeroFallback();
      }
    };

    if (document.fonts?.ready) {
      fontsFallbackTimer = window.setTimeout(setupSceneAnimations, 1200);
      document.fonts.ready
        .then(setupSceneAnimations)
        .catch((fontErr) => {
          console.error('[VFX] document.fonts.ready failed:', fontErr);
          setupSceneAnimations();
        });
    } else {
      setupSceneAnimations();
    }

    if (!mobileOrTouchInit) {
      const loader = new THREE.TextureLoader();
      loader.load(
        '/assets/aistudio/vfx-background-layer-5k_9638f24a.jpg',
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.NoColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;

          loadedBgTex = tex;
          material.uniforms.uBgTex.value = tex;
          material.uniforms.uHasBgTex.value = 1;
          const img = tex.image as HTMLImageElement | undefined;
          if (img && img.width > 0 && img.height > 0) {
            material.uniforms.uTexAspect.value = img.width / img.height;
          }
          renderNow();
        },
        undefined,
        () => {
          // Silently keep procedural emerald-obsidian shader background
        },
      );
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;
      syncMouseUvTarget();
      if (activeSmooth < 0.01) {
        mouseSmooth.copy(mouseTarget);
        mousePrev.copy(mouseTarget);
      }
      activeTarget = 1;
      updateMagneticTargets();
      wakeLoop();
    };

    const onPointerLeave = () => {
      activeTarget = 0;
      updateMagneticTargets();
      wakeLoop();
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      material.uniforms.uMotionScale.value = reducedMotion ? 0 : 1;
      computeScrollOffsets();
      updateMagneticTargets();
      if (reducedMotion) {
        parallaxX = 0;
        parallaxY = 0;
        titleMagX = 0;
        titleMagY = 0;
        subMagX = 0;
        subMagY = 0;
      }
      applyMagneticTransforms();
      renderNow();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      isAnimating = false;
      cancelAnimationFrame(rafId);
    };

    const onContextRestored = () => {
      contextLost = false;
      resize(
        Math.max(container.clientWidth, 1),
        Math.max(container.clientHeight, 1),
      );
    };

    const onRemeasureAreaText = () => {
      measureAreaTextCoords();
      applyAreaTextReactions();
    };

    const onUserScrollInput = () => {
      if (modalOpenRef.current) return;
      setIsScrolling(true);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      const waitUntilStopped = () => {
        scrollIdleTimerRef.current = window.setTimeout(() => {
          if (isSceneAnimating) {
            waitUntilStopped();
            return;
          }
          scrollIdleTimerRef.current = null;
          setIsScrolling(false);
        }, 650);
      };
      waitUntilStopped();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('wheel', onUserScrollInput, { passive: true });
    window.addEventListener('touchmove', onUserScrollInput, { passive: true });
    window.addEventListener('vfx-remeasure-area-text', onRemeasureAreaText);
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    mediaQuery?.addEventListener('change', onMotionChange);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

    let lastObservedW = initW;
    let lastObservedH = initH;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 1);
        const h = Math.max(Math.floor(entry.contentRect.height), 1);
        const widthChanged = w !== lastObservedW;
        if (!widthChanged && Math.abs(h - lastObservedH) < 120) {
          continue;
        }
        lastObservedW = w;
        lastObservedH = h;
        resize(w, h, widthChanged);
      }
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      isAnimating = false;
      cancelAnimationFrame(rafId);
      if (fontsFallbackTimer !== null) {
        window.clearTimeout(fontsFallbackTimer);
        fontsFallbackTimer = null;
      }
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
      gsapObserver?.kill();
      detachTouchSwipe?.();
      nudgeTween?.kill();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('wheel', onUserScrollInput);
      window.removeEventListener('touchmove', onUserScrollInput);
      window.removeEventListener('vfx-remeasure-area-text', onRemeasureAreaText);
      document.removeEventListener('mouseleave', onPointerLeave);
      mediaQuery?.removeEventListener('change', onMotionChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      container.style.transform = '';
      if (sectionParallaxRef.current)
        sectionParallaxRef.current.style.transform = '';
      if (titleBlockRef.current) {
        titleBlockRef.current.style.backgroundImage = '';
        titleBlockRef.current.style.webkitBackgroundClip = '';
        titleBlockRef.current.style.backgroundClip = '';
        titleBlockRef.current.style.color = '';
        titleBlockRef.current.style.removeProperty('-webkit-text-fill-color');
        titleBlockRef.current.style.willChange = '';
      }
      if (titleMagRef.current) titleMagRef.current.style.transform = '';
      if (subMagRef.current) subMagRef.current.style.transform = '';
      if (scrollProgressRef.current)
        scrollProgressRef.current.style.transform = '';
      if (heroStageRef.current) {
        heroStageRef.current.style.opacity = '';
        heroStageRef.current.style.visibility = '';
      }
      gsap.killTweensOf([
        ...breakdownLayerRefs.current.filter(Boolean),
        ...breakdownImgRefs.current.filter(Boolean),
        breakdownCaptionRef.current,
        breakdownCaptionInnerRef.current,
        breakdownProgressRef.current,
      ].filter(Boolean));
      stepBreakdownRef.current = null;
      selectBreakdownStepRef.current = null;
      splitInstances.forEach((s) => s.revert());
      for (let i = 0; i < scrollWords.length; i++) {
        const el = scrollWords[i].el;
        el.style.transform = '';
        el.style.fontWeight = '';
        el.style.fontVariationSettings = '';
      }
      webglCaptureRef.current = null;
      fallbackTex.dispose();
      loadedBgTex?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <main className="h-viewport-safe relative w-full overflow-hidden overscroll-none bg-[#030a07]">
      {/* Thin Emerald Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 right-0 left-0 z-40 h-[2px] bg-[#84c9a0]/10 transition-opacity duration-700 ${
          introRevealed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          ref={scrollProgressRef}
          className="scroll-progress-fill h-full w-full origin-left bg-gradient-to-r from-[#205139] via-[#58a87c] to-[#dcf6e6] shadow-[0_0_10px_rgba(132,201,160,0.65)] will-change-transform"
        />
      </div>

      {/* Fixed Header: Logo & Primary Nav (Always Visible above Services & Contact) */}
      <header className="pointer-events-none fixed top-0 right-0 left-0 z-[45] flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-4 pt-3 sm:flex-nowrap sm:gap-0 sm:px-[5.6vw] sm:pt-[3.2vh]">
        <a
          href="#home"
          aria-label="Home — Jon Chilling With VFX"
          onClick={(e) => {
            e.preventDefault();
            if (!introComplete) return;
            setShowcaseOpen(false);
            setServicesOpen(false);
            setAboutOpen(false);
            setContactOpen(false);
            if (currentSceneRef.current !== 0) {
              gotoSceneRef.current?.(0, -1);
            } else {
              boundaryNudgeRef.current?.(0.75);
            }
          }}
          className={`home-logo-reveal inline-block shrink-0 cursor-pointer opacity-85 transition-all duration-300 hover:opacity-100 hover:drop-shadow-[0_0_16px_rgba(132,201,160,0.35)] active:scale-[0.97] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 ${
            introComplete ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span
            ref={logoWrapperRef}
            className={`relative block aspect-[664/264] h-[1.45rem] overflow-hidden sm:h-[clamp(2.4rem,3.8vw,3.45rem)] ${
              introComplete ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              ref={logoImgRef}
              src="/assets/aistudio/FullLogonegro_Transparent_ee139b07.png"
              alt="Jon Chilling With VFX"
              draggable={false}
              className="home-logo-img select-none"
            />
          </span>
        </a>

        <div
          className={`home-logo-reveal flex w-full shrink-0 items-center justify-between gap-2 transition-opacity duration-700 sm:w-auto sm:flex-wrap sm:justify-end sm:gap-6 ${
            showreelOpen || creditsOpen || !introRevealed
              ? 'pointer-events-none opacity-0'
              : 'opacity-100'
          }`}
        >
          <nav
            aria-label="Primary navigation"
            className="pointer-events-auto flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-7"
          >
            <button
              type="button"
              onClick={() => {
                setServicesOpen(false);
                setAboutOpen(false);
                setContactOpen(false);
                setShowcaseInitialChapter('credits');
                setShowcaseOpen(true);
              }}
              className={`cursor-pointer whitespace-nowrap border-b bg-transparent py-2 text-[8.5px] font-light tracking-[0.055em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:py-1 sm:text-[12px] sm:tracking-[0.14em] ${
                showcaseOpen
                  ? 'border-[#84c9a0]/85'
                  : 'border-transparent'
              }`}
            >
              <span
                data-area-text=""
                data-area-glow=""
                className={`vfx-area-text ${
                  showcaseOpen ? 'vfx-area-bright' : 'vfx-area-muted'
                }`}
              >
                Showcase
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowcaseOpen(false);
                setAboutOpen(false);
                setContactOpen(false);
                setServicesOpen(true);
              }}
              className={`cursor-pointer whitespace-nowrap border-b bg-transparent py-2 text-[8.5px] font-light tracking-[0.055em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:py-1 sm:text-[12px] sm:tracking-[0.14em] ${
                servicesOpen
                  ? 'border-[#84c9a0]/85'
                  : 'border-transparent'
              }`}
            >
              <span
                data-area-text=""
                data-area-glow=""
                className={`vfx-area-text ${servicesOpen ? 'vfx-area-bright' : 'vfx-area-muted'}`}
              >
                Services
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowcaseOpen(false);
                setServicesOpen(false);
                setContactOpen(false);
                setAboutOpen(true);
              }}
              className={`cursor-pointer whitespace-nowrap border-b bg-transparent py-2 text-[8.5px] font-light tracking-[0.055em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:py-1 sm:text-[12px] sm:tracking-[0.14em] ${
                aboutOpen
                  ? 'border-[#84c9a0]/85'
                  : 'border-transparent'
              }`}
            >
              <span
                data-area-text=""
                data-area-glow=""
                className={`vfx-area-text ${
                  aboutOpen ? 'vfx-area-bright' : 'vfx-area-muted'
                }`}
              >
                About the Artist
              </span>
            </button>
            <button
              type="button"
              aria-label="Contact Jon Chilling With VFX — High-End Visual Effects, On-Set Supervision, Outsourcing & International Travel or Relocation"
              onClick={() => {
                setShowcaseOpen(false);
                setServicesOpen(false);
                setAboutOpen(false);
                setContactOpen(true);
              }}
              className={`cursor-pointer whitespace-nowrap border-b bg-transparent py-2 text-[8.5px] font-light tracking-[0.055em] uppercase transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:py-1 sm:text-[12px] sm:tracking-[0.14em] ${
                contactOpen
                  ? 'border-[#84c9a0]/85'
                  : 'border-transparent'
              }`}
            >
              <span
                data-area-text=""
                data-area-glow=""
                className={`vfx-area-text ${contactOpen ? 'vfx-area-bright' : 'vfx-area-muted'}`}
              >
                Contact
              </span>
            </button>

            <div
              aria-label="Social links"
              className="flex items-center gap-1.5 border-l border-[#84c9a0]/22 pl-2 sm:gap-3.5 sm:pl-4"
            >
              <a
                href="https://www.instagram.com/jonvfxnchill?igsh=OWx1N2ZiMW0zdjVx"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="inline-flex cursor-pointer items-center justify-center py-1 text-[#8db89e]/80 transition-all duration-200 hover:text-[#dcf6e6] hover:drop-shadow-[0_0_10px_rgba(132,201,160,0.45)] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-3 w-3 sm:h-[14px] sm:w-[14px]"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>

              <a
                href="https://www.youtube.com/@JonVFXandchill/videos"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                title="YouTube"
                className="inline-flex cursor-pointer items-center justify-center py-1 text-[#8db89e]/80 transition-all duration-200 hover:text-[#dcf6e6] hover:drop-shadow-[0_0_10px_rgba(132,201,160,0.45)] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 sm:h-[15px] sm:w-[15px]"
                >
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3z" />
                </svg>
              </a>

              <a
                href="https://www.linkedin.com/in/jonatan-paz-237131114/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="inline-flex cursor-pointer items-center justify-center py-1 text-[#8db89e]/80 transition-all duration-200 hover:text-[#dcf6e6] hover:drop-shadow-[0_0_10px_rgba(132,201,160,0.45)] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-3 w-3 sm:h-[14px] sm:w-[14px]"
                >
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
            </div>
          </nav>
        </div>
      </header>

      <div className="vfx-scene-stage fixed inset-0 w-full overflow-hidden">
        <div
          ref={mountRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full origin-center will-change-transform"
        />

        {/* Scene 1: VFX Shot Breakdown (Introduction) */}
        <section
          id="breakdown"
          aria-label="Shot 02 Breakdown"
          className={`vfx-section pointer-events-none z-10 h-full w-full select-none transition-opacity duration-300 ${
            anyModalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="outer">
            <div className="inner">
              <div className="bg relative h-full w-full overflow-hidden bg-[#020906]">
                {BREAKDOWN_STEPS.map((step, idx) => (
                  <div
                    key={step.file}
                    ref={(el) => {
                      breakdownLayerRefs.current[idx] = el;
                    }}
                    className="absolute inset-0 h-full w-full overflow-hidden will-change-[clip-path]"
                  >
                    <img
                      ref={(el) => {
                        breakdownImgRefs.current[idx] = el;
                      }}
                      src={step.file}
                      alt={`Last Signal Shot 02 — ${step.title}`}
                      loading="eager"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover will-change-transform select-none ${
                        idx === BREAKDOWN_STEPS.length - 1
                          ? 'object-[78%_50%] md:object-center'
                          : ''
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(2,9,6,0.72)_0%,transparent_40%)]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(2,9,6,0.55)_0%,transparent_22%)]"
                    />
                  </div>
                ))}

                {/* Bottom-Left Caption */}
                <div
                  ref={breakdownCaptionRef}
                  className="pointer-events-none absolute right-[5.7vw] bottom-[96px] left-[5.7vw] z-20 max-w-[520px] md:right-auto md:bottom-[7vh] md:pr-6"
                >
                  <div
                    ref={breakdownCaptionInnerRef}
                    className="will-change-[transform,opacity]"
                  >
                    <p
                      ref={breakdownLabelRef}
                      className="text-[11px] font-light tracking-[0.16em] text-[#8db89e] uppercase tabular-nums"
                    >
                      LAST SIGNAL · SHOT 02 · 01 / 06
                    </p>
                    <h2
                      ref={breakdownTitleRef}
                      className="mt-2 font-light text-[clamp(1.6rem,3vw,3rem)] leading-[1.08] tracking-[-0.03em] text-[#e6f7ec]"
                    >
                      {BREAKDOWN_STEPS[0].title}
                    </h2>
                    <p
                      ref={breakdownDescRef}
                      className="mt-2.5 text-[clamp(0.8rem,1vw,0.95rem)] font-light leading-[1.5] text-[#9bb8a8]"
                    >
                      {BREAKDOWN_STEPS[0].desc}
                    </p>
                  </div>
                </div>

                {/* Right-Side Step Progress List */}
                <div
                  ref={breakdownProgressRef}
                  aria-label="Breakdown steps"
                  className="pointer-events-auto absolute top-1/2 right-[2.4vw] z-20 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
                >
                  {BREAKDOWN_STEPS.map((step, idx) => (
                    <button
                      key={step.short}
                      type="button"
                      onClick={() => selectBreakdownStepRef.current?.(idx)}
                      aria-current={idx === breakdownStep ? 'step' : undefined}
                      className={`cursor-pointer border-0 bg-transparent p-0 text-[10px] font-light tracking-[0.14em] uppercase transition-colors duration-300 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 ${
                        idx <= breakdownStep
                          ? 'text-[#dcf6e6]'
                          : 'text-[#3f5a4b] hover:text-[#8db89e]'
                      }`}
                    >
                      {step.short}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scene 2: Hero */}
        <section
          id="home"
          aria-label="VFX Creative Specialist"
          className={`vfx-section pointer-events-none z-10 flex h-full w-full select-none items-center px-[5.6vw] transition-opacity duration-300 ${
            anyModalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="outer">
            <div className="inner">
              <div className="bg flex items-center pt-[76px] pb-[78px] md:pt-0 md:pb-0">
                <div ref={heroStageRef} className="w-full">
                  <div
                    ref={sectionParallaxRef}
                    className="mt-0 flex w-full flex-col justify-between gap-6 will-change-transform md:mt-[2vh] md:flex-row md:items-end md:gap-8"
                  >
                    <div ref={titleMagRef} className="will-change-transform">
                      <h1
                        ref={titleBlockRef}
                        className="section-heading headline hero-3d-stage relative pb-[0.12em] pr-[0.04em] text-[clamp(3.35rem,10.2vw,11.2rem)] font-normal leading-[0.95] tracking-[-0.052em] text-[#dcf6e6]"
                      >
                        VFX
                        <br />
                        Creative
                        <br />
                        Specialist
                      </h1>
                    </div>

                    <div
                      ref={subMagRef}
                      className="will-change-transform md:mb-[1.85vw]"
                    >
                      <div
                        ref={heroMeta1Ref}
                        className="meta relative text-left md:text-right"
                      >
                        <p className="hero-3d-stage text-[clamp(1.05rem,1.78vw,1.8rem)] font-normal leading-tight tracking-[-0.025em]">
                          <span ref={subLineRef} className="relative inline-block">
                            <span className="hero-3d-sub-enter hero-3d-sub-1 inline-block">
                              <span
                                data-gradient-word
                                data-area-glow=""
                                data-scroll-word
                                data-wght-min="120"
                                data-wght-max="400"
                                data-wght-start="0.18"
                                data-wght-end="0.62"
                                data-word-parallax="-0.024"
                                className="hero-sub-gradient scroll-word-main pointer-events-auto inline-block cursor-default bg-clip-text pb-[0.12em] -mb-[0.12em] text-transparent will-change-transform"
                              >
                                Films
                              </span>
                            </span>{' '}
                            <span className="hero-3d-sub-enter hero-3d-sub-2 inline-block">
                              <span
                                data-gradient-word
                                data-area-glow=""
                                data-scroll-word
                                data-wght-min="120"
                                data-wght-max="400"
                                data-wght-start="0.26"
                                data-wght-end="0.68"
                                data-word-parallax="-0.012"
                                className="hero-sub-gradient scroll-word-main pointer-events-auto inline-block cursor-default bg-clip-text pb-[0.12em] -mb-[0.12em] text-transparent will-change-transform"
                              >
                                &amp;
                              </span>
                            </span>{' '}
                            <span className="hero-3d-sub-enter hero-3d-sub-3 inline-block">
                              <span
                                data-gradient-word
                                data-area-glow=""
                                data-scroll-word
                                data-wght-min="120"
                                data-wght-max="400"
                                data-wght-start="0.32"
                                data-wght-end="0.78"
                                data-word-parallax="0.004"
                                className="hero-sub-gradient scroll-word-main pointer-events-auto inline-block cursor-default bg-clip-text pb-[0.12em] -mb-[0.12em] text-transparent will-change-transform"
                              >
                                Advertising
                              </span>
                            </span>
                          </span>
                        </p>
                        <p
                          ref={creditsLineRef}
                          className="hero-3d-stage mt-[0.55em] text-[clamp(0.68rem,0.84vw,0.88rem)] font-light tracking-[0.065em]"
                        >
                          <span
                            data-scroll-word
                            data-wght-min="115"
                            data-wght-max="300"
                            data-wght-start="0.28"
                            data-wght-end="0.72"
                            data-word-parallax="-0.018"
                            className="scroll-word-credit relative z-10 inline-block will-change-transform"
                          >
                            <span
                              data-credit-anchor
                              data-area-text=""
                              data-area-glow=""
                              className="credit-anchor vfx-area-text vfx-area-muted inline-block"
                            >
                              Compositing
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            data-scroll-word
                            data-wght-min="0"
                            data-wght-max="0"
                            data-word-parallax="-0.013"
                            className="mx-2.5 inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              className="credit-emerge credit-step-1 vfx-area-text vfx-area-muted inline-block"
                            >
                              ·
                            </span>
                          </span>
                          <span
                            data-scroll-word
                            data-wght-min="115"
                            data-wght-max="300"
                            data-wght-start="0.36"
                            data-wght-end="0.80"
                            data-word-parallax="-0.009"
                            className="scroll-word-credit inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              data-area-glow=""
                              className="credit-emerge credit-step-2 vfx-area-text vfx-area-muted inline-block"
                            >
                              Environment
                            </span>
                          </span>{' '}
                          <span
                            data-scroll-word
                            data-wght-min="115"
                            data-wght-max="300"
                            data-wght-start="0.42"
                            data-wght-end="0.84"
                            data-word-parallax="-0.005"
                            className="scroll-word-credit inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              data-area-glow=""
                              className="credit-emerge credit-step-3 vfx-area-text vfx-area-muted inline-block"
                            >
                              &amp;
                            </span>
                          </span>{' '}
                          <span
                            data-scroll-word
                            data-wght-min="115"
                            data-wght-max="300"
                            data-wght-start="0.46"
                            data-wght-end="0.88"
                            data-word-parallax="-0.001"
                            className="scroll-word-credit inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              data-area-glow=""
                              className="credit-emerge credit-step-4 vfx-area-text vfx-area-muted inline-block"
                            >
                              Lighting
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            data-scroll-word
                            data-wght-min="0"
                            data-wght-max="0"
                            data-word-parallax="0.003"
                            className="mx-2.5 inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              className="credit-emerge credit-step-5 vfx-area-text vfx-area-muted inline-block"
                            >
                              ·
                            </span>
                          </span>
                          <span
                            data-scroll-word
                            data-wght-min="115"
                            data-wght-max="300"
                            data-wght-start="0.52"
                            data-wght-end="0.94"
                            data-word-parallax="0.007"
                            className="scroll-word-credit inline-block will-change-transform"
                          >
                            <span
                              data-credit-item
                              data-area-text=""
                              data-area-glow=""
                              className="credit-emerge credit-step-6 vfx-area-text vfx-area-muted inline-block"
                            >
                              AI Workflows
                            </span>
                          </span>
                        </p>

                        <div className="mt-6 flex justify-start md:mt-5 md:justify-end">
                          <div
                            data-scroll-word
                            data-wght-min="0"
                            data-wght-max="0"
                            data-word-parallax="0.016"
                            className="will-change-transform"
                          >
                            <div className="showreel-btn-reveal pointer-events-auto flex flex-col items-center">
                              <LightBeamButton
                                ref={showreelButtonRef}
                                onClick={() => {
                                  setShowreelHovered(false);
                                  setShowreelOpen(true);
                                }}
                                onPointerEnter={(e) => {
                                  if (e.pointerType !== 'touch') {
                                    setShowreelHovered(true);
                                  }
                                }}
                                onPointerLeave={() => setShowreelHovered(false)}
                                aria-label="View Showreel — Jon Chilling With VFX High-End Visual Effects, Senior Compositing, Lighting & CG Environments"
                                className="vfx-pill-btn"
                              >
                                <Play
                                  size={12}
                                  className="fill-[#dcf6e6] text-[#dcf6e6] transition-transform duration-300 group-hover:scale-110"
                                />
                                <span
                                  data-area-text=""
                                  className="vfx-area-text vfx-area-bright whitespace-nowrap"
                                >
                                  View Showreel
                                </span>
                              </LightBeamButton>

                              <LightBeamButton
                                variant="secondary"
                                onClick={() => setContactOpen(true)}
                                aria-label="Start a Project with Jon Chilling With VFX — VFX On-Set Supervision, Remote Outsourcing Mexico, International Travel & Relocation"
                                className="mt-2.5"
                              >
                                <span
                                  data-area-text=""
                                  data-area-glow=""
                                  className="vfx-area-text vfx-area-bright whitespace-nowrap"
                                >
                                  Start a Project
                                </span>
                                <svg
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5 shrink-0 text-[#9ae6be] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#f2fff7]"
                                >
                                  <path
                                    d="M2.25 7.4L13.75 2.25L8.6 13.75L7.15 8.85L2.25 7.4Z"
                                    stroke="currentColor"
                                    strokeWidth="1.28"
                                    strokeLinejoin="round"
                                  />
                                  <path
                                    d="M7.15 8.85L13.75 2.25"
                                    stroke="currentColor"
                                    strokeWidth="1.12"
                                    strokeLinecap="round"
                                    strokeOpacity="0.65"
                                  />
                                </svg>
                              </LightBeamButton>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scene 3: VFX Showcase Sticky Rising Single-Card Stack */}
        <section
          id="showcase"
          aria-label="VFX Showcase"
          className={`vfx-section pointer-events-none z-10 flex h-full w-full select-none items-center transition-opacity duration-300 ${
            anyModalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="outer">
            <div className="inner">
              <div className="bg flex items-center">
                <ShowcaseStack
                  isSceneActive={activeScene === 2 && !anyModalOpen}
                  activeCardIndex={showcaseCardIndex}
                  onSelectCard={(idx) => selectShowcaseCardRef.current?.(idx)}
                  onStepCard={(delta) => stepShowcaseCardRef.current?.(delta)}
                  onOpenMotionReels={() => {
                    setServicesOpen(false);
                    setAboutOpen(false);
                    setContactOpen(false);
                    setShowcaseInitialChapter('videos');
                    setShowcaseOpen(true);
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Scene 3: Artist Statement & Film & TV Credits CTA */}
        <section
          id="about"
          aria-label="Artist Statement"
          className={`vfx-section pointer-events-none z-10 flex h-full w-full select-none items-center overflow-visible transition-opacity duration-300 ${
            anyModalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="outer">
            <div className="inner">
              <div
                className={`bg relative flex h-full w-full items-start justify-center overflow-y-auto overscroll-contain px-6 pt-[78px] pb-[78px] touch-pan-y md:items-center md:overflow-visible md:px-[5.6vw] md:pt-[84px] md:pb-6 ${
                  activeScene === 3 && !anyModalOpen
                    ? 'pointer-events-auto md:pointer-events-none'
                    : 'pointer-events-none'
                }`}
              >
                <div className="relative z-10 mx-auto my-auto w-full max-w-[1260px]">
                  <div className="relative grid grid-cols-1 items-center gap-0 md:grid-cols-12">
                    {/* Left Cinema Monograph Plate (Desktop/Tablet): Crisp Vanishing-Hairline Darkroom Still */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none hidden md:relative md:col-span-5 md:block transition-all duration-[1150ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                        activeScene === 3 && !anyModalOpen
                          ? 'translate-x-0 scale-100 opacity-[0.56]'
                          : '-translate-x-3 scale-[1.02] opacity-0'
                      }`}
                    >
                      {/* Ambient Emerald Halo Linking Plate to Live WebGL Canvas */}
                      <div className="pointer-events-none absolute -inset-6 bg-[radial-gradient(ellipse_68%_64%_at_34%_44%,rgba(30,122,86,0.18),transparent_72%)]" />

                      {/* Discreet Borderless Cinema Plate (Soft Outer Dissolve, No Hard Frame) */}
                      <div
                        style={{
                          WebkitMaskImage:
                            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.92) 5%, black 14%, black 52%, rgba(0,0,0,0.34) 72%, transparent 90%)',
                          maskImage:
                            'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.92) 5%, black 14%, black 52%, rgba(0,0,0,0.34) 72%, transparent 90%)',
                        }}
                        className="relative w-full md:w-[90%]"
                      >
                        <div
                          style={{
                            WebkitMaskImage:
                              'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.9) 5%, black 13%, black 83%, rgba(0,0,0,0.45) 94%, transparent 100%)',
                            maskImage:
                              'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.9) 5%, black 13%, black 83%, rgba(0,0,0,0.45) 94%, transparent 100%)',
                          }}
                          className="relative h-[180px] w-full overflow-hidden bg-[#030a07] sm:h-[210px] md:h-[clamp(305px,44vh,420px)]"
                        >
                          {/* Soft Depth-of-Field Background Base (Full Headroom, Extended Downward) */}
                          <img
                            src="/assets/aistudio/supervising01_6e47337e.jpg"
                            alt=""
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="h-full w-full origin-top-left scale-[1.18] object-cover object-left-top blur-[2px] brightness-[0.7] contrast-[1.06] saturate-[0.3] select-none"
                          />

                          {/* Crisp Filmic Optical Focus on Jonatan (Left Half of Plate) */}
                          <img
                            src="/assets/aistudio/supervising01_6e47337e.jpg"
                            alt="Jon Chilling With VFX — Jonatan Paz VFX On-Set Supervisor in Mexico"
                            draggable={false}
                            referrerPolicy="no-referrer"
                            style={{
                              WebkitMaskImage:
                                'radial-gradient(ellipse 50% 76% at 28% 42%, rgba(0,0,0,1) 36%, rgba(0,0,0,0.72) 58%, transparent 82%)',
                              maskImage:
                                'radial-gradient(ellipse 50% 76% at 28% 42%, rgba(0,0,0,1) 36%, rgba(0,0,0,0.72) 58%, transparent 82%)',
                            }}
                            className="absolute inset-0 h-full w-full origin-top-left scale-[1.18] object-cover object-left-top brightness-[0.94] contrast-[1.08] saturate-[0.58] select-none"
                          />

                          {/* DaVinci-Style Emerald-Obsidian Color Grade */}
                          <div className="absolute inset-0 bg-[#051811]/30 mix-blend-multiply" />
                          <div className="absolute inset-0 bg-[#0e3626]/22 mix-blend-color" />

                          {/* Deep Right-Hand Obsidian Eclipse (Tighter Crop on Figure in Black) */}
                          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,10,7,0.12)_0%,rgba(3,10,7,0.05)_34%,rgba(3,10,7,0.68)_48%,rgba(3,10,7,0.96)_66%,#030906_86%)]" />

                          {/* Subtle Top & Bottom Cinema Vignettes */}
                          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,9,6,0.38)_0%,transparent_20%)]" />
                          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(3,9,6,0.72)_0%,rgba(3,9,6,0.18)_20%,transparent_40%)]" />

                          {/* Soft Emerald Rim Highlight Over Subject */}
                          <div className="absolute inset-0 bg-[radial-gradient(ellipse_54%_56%_at_27%_34%,rgba(38,140,102,0.16),transparent_72%)]" />
                        </div>
                      </div>
                    </div>

                    {/* Right Overlapping Editorial Column: Monumental Overhang + Structured Rail */}
                    <div className="relative z-20 flex flex-col gap-4 overflow-visible text-left md:col-span-7 md:gap-5">
                      {/* Upper Overhanging Monograph Statement (Bridges Across Plate's Shadow Edge on Desktop) */}
                      <div className="flex flex-col gap-3.5 md:-ml-12 md:gap-3 lg:-ml-16">
                        <p
                          ref={statementKickerRef}
                          className="inline-flex w-fit items-center gap-3 text-[10px] font-light tracking-[0.34em] uppercase sm:text-[11px]"
                        >
                          <span
                            aria-hidden="true"
                            className="inline-block h-px w-7 bg-gradient-to-r from-[#84c9a0]/90 to-[#84c9a0]/15"
                          />
                          <span
                            data-area-text=""
                            data-area-glow=""
                            className="vfx-area-text vfx-area-accent shrink-0"
                          >
                            About
                          </span>
                        </p>

                        {/* Mobile-Only Asymmetric Editorial Top Spread: Cropped Darkroom Portrait + Vertical Disciplines Index */}
                        <div className="flex items-stretch gap-4 md:hidden">
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none relative h-[156px] w-[124px] shrink-0 transition-all duration-[1050ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                              activeScene === 3 && !anyModalOpen
                                ? 'translate-y-0 scale-100 opacity-[0.62]'
                                : 'translate-y-2 scale-[1.02] opacity-0'
                            }`}
                          >
                            <div className="pointer-events-none absolute -inset-4 bg-[radial-gradient(ellipse_66%_66%_at_46%_44%,rgba(30,122,86,0.16),transparent_72%)]" />
                            <div
                              style={{
                                WebkitMaskImage:
                                  'radial-gradient(ellipse 68% 74% at 45% 43%, rgba(0,0,0,1) 30%, rgba(0,0,0,0.74) 54%, rgba(0,0,0,0.22) 76%, transparent 98%)',
                                maskImage:
                                  'radial-gradient(ellipse 68% 74% at 45% 43%, rgba(0,0,0,1) 30%, rgba(0,0,0,0.74) 54%, rgba(0,0,0,0.22) 76%, transparent 98%)',
                              }}
                              className="relative h-full w-full"
                            >
                              <div
                                style={{
                                  WebkitMaskImage:
                                    'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.78) 14%, black 28%, black 60%, rgba(0,0,0,0.34) 82%, transparent 100%)',
                                  maskImage:
                                    'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.78) 14%, black 28%, black 60%, rgba(0,0,0,0.34) 82%, transparent 100%)',
                                }}
                                className="relative h-full w-full overflow-hidden"
                              >
                                <img
                                  src="/assets/aistudio/supervising01_6e47337e.jpg"
                                  alt="Jon Chilling With VFX — Jonatan Paz VFX On-Set Supervisor in Mexico"
                                  draggable={false}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full origin-top-left scale-[2.05] object-cover object-left-top brightness-[0.92] contrast-[1.06] saturate-[0.55] select-none"
                                />
                                <div className="absolute inset-0 bg-[#051811]/28 mix-blend-multiply" />
                                <div className="absolute inset-0 bg-[#0e3626]/22 mix-blend-color" />
                                <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,10,7,0.18)_0%,transparent_24%,transparent_58%,rgba(3,10,7,0.72)_82%,rgba(3,9,6,0.95)_100%)]" />
                                <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(3,9,6,0.68)_0%,rgba(3,9,6,0.18)_26%,transparent_48%)]" />
                              </div>
                            </div>
                          </div>

                          <div
                            className={`flex min-w-0 flex-1 flex-col justify-between divide-y divide-[#84c9a0]/14 border-y border-[#84c9a0]/14 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              activeScene === 3
                                ? 'translate-y-0 opacity-100 delay-200'
                                : 'translate-y-3 opacity-0 delay-0'
                            }`}
                          >
                            <div className="flex flex-1 flex-col justify-center py-2">
                              <span className="font-mono text-[9px] tabular-nums tracking-[0.18em] text-[#669c84]">
                                01
                              </span>
                              <span
                                data-area-text=""
                                data-area-glow=""
                                className="vfx-area-text vfx-area-muted mt-0.5 text-[11.5px] font-light tracking-[0.03em]"
                              >
                                Compositing
                              </span>
                            </div>
                            <div className="flex flex-1 flex-col justify-center py-2">
                              <span className="font-mono text-[9px] tabular-nums tracking-[0.18em] text-[#669c84]">
                                02
                              </span>
                              <span
                                data-area-text=""
                                data-area-glow=""
                                className="vfx-area-text vfx-area-muted mt-0.5 text-[11.5px] font-light leading-[1.28] tracking-[0.03em]"
                              >
                                Environment &amp; Lighting
                              </span>
                            </div>
                            <div className="flex flex-1 flex-col justify-center py-2">
                              <span className="font-mono text-[9px] tabular-nums tracking-[0.18em] text-[#669c84]">
                                03
                              </span>
                              <span
                                data-area-text=""
                                data-area-glow=""
                                className="vfx-area-text vfx-area-muted mt-0.5 text-[11.5px] font-light tracking-[0.03em]"
                              >
                                AI Workflows
                              </span>
                            </div>
                          </div>
                        </div>

                        <h2
                          ref={statementRef}
                          className="section-heading statement w-full max-w-[34ch] text-left font-light leading-[1.34] tracking-[-0.022em] text-[1.08rem] text-pretty text-[#e6f7ed] drop-shadow-[0_6px_28px_rgba(2,8,6,0.92)] md:max-w-[32ch] md:leading-[1.24] md:tracking-[-0.026em] md:text-[clamp(1.06rem,1.98vw,2.15rem)]"
                        >
                          Independent Artist crafting visual effects: environment
                          design, lighting and compositing for directors,
                          agencies, and post production studios worldwide.
                        </h2>
                      </div>

                      {/* Lower Metadata & Left-Aligned Actions (Flush-Left With About Statement) */}
                      <div className="flex flex-col gap-3.5 md:-ml-12 lg:-ml-16">
                        <div
                          className={`hidden grid-cols-3 gap-5 border-t border-[#84c9a0]/14 pt-3.5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:grid ${
                            activeScene === 3
                              ? 'translate-y-0 opacity-100 delay-300'
                              : 'translate-y-4 opacity-0 delay-0'
                          }`}
                        >
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-[9px] tabular-nums tracking-[0.16em] text-[#5E8D78]">
                              01
                            </span>
                            <span
                              data-area-text=""
                              data-area-glow=""
                              className="vfx-area-text vfx-area-muted text-[10px] font-light tracking-[0.04em] sm:text-[10.5px]"
                            >
                              Compositing
                            </span>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-[9px] tabular-nums tracking-[0.16em] text-[#5E8D78]">
                              02
                            </span>
                            <span
                              data-area-text=""
                              data-area-glow=""
                              className="vfx-area-text vfx-area-muted text-[10px] font-light tracking-[0.04em] sm:text-[10.5px]"
                            >
                              Environment &amp; Lighting
                            </span>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-[9px] tabular-nums tracking-[0.16em] text-[#5E8D78]">
                              03
                            </span>
                            <span
                              data-area-text=""
                              data-area-glow=""
                              className="vfx-area-text vfx-area-muted text-[10px] font-light tracking-[0.04em] sm:text-[10.5px]"
                            >
                              AI Workflows
                            </span>
                          </div>
                        </div>

                        {/* Left-Aligned Action Stack: Feature Films · Series + Credits & What I Do */}
                        <div
                          ref={heroMeta2Ref}
                          className="meta relative flex w-full flex-col items-start gap-2 pt-0.5"
                        >
                          <p
                            data-area-text=""
                            data-area-glow=""
                            className="statement-cta-note vfx-area-text vfx-area-muted text-[9px] font-light tracking-[0.24em] uppercase sm:text-[9.5px]"
                          >
                            Feature Films · Series
                          </p>

                          <div className="flex flex-wrap items-center justify-start gap-2.5">
                          <LightBeamButton
                            onClick={() => {
                              setServicesOpen(false);
                              setAboutOpen(false);
                              setContactOpen(false);
                              setShowcaseInitialChapter('credits');
                              setShowcaseOpen(true);
                            }}
                            aria-label="Film & TV Credits — Jon Chilling With VFX Senior VFX Artist, Compositor, Lighting Artist & On-Set Supervisor"
                            className="vfx-pill-btn group/cta !min-h-[34px] !px-4.5 !py-1.5 !text-[10px] !tracking-[0.13em] sm:!text-[10.5px] [&>span]:!gap-2"
                          >
                            <span
                              data-area-text=""
                              className="vfx-area-text vfx-area-bright whitespace-nowrap"
                            >
                              Film &amp; TV Credits
                            </span>
                            <ArrowUpRight
                              size={12}
                              className="shrink-0 text-[#9ae6be] transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                            />
                          </LightBeamButton>

                          <LightBeamButton
                            variant="secondary"
                            onClick={() => setServicesOpen(true)}
                            aria-label="What I Do — High-End Visual Effects, VFX On-Set Supervision, Compositing, CG Environment & Lighting Services"
                            className="statement-secondary-cta !min-h-[30px] [&>span]:!px-3 [&>span]:!py-1 [&>span]:!text-[9.5px] sm:[&>span]:!px-3.5 sm:[&>span]:!text-[10px]"
                          >
                            <span
                              data-area-text=""
                              data-area-glow=""
                              className="vfx-area-text vfx-area-bright whitespace-nowrap"
                            >
                              What I Do
                            </span>
                          </LightBeamButton>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <StudioLogosStrip
                    isSceneActive={activeScene === 3 && !anyModalOpen}
                  />

                  <div
                    className={`mt-4 border-t border-[#84c9a0]/10 pt-3.5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:mt-6 sm:pt-5 ${
                      activeScene === 3
                        ? 'translate-y-0 opacity-100 delay-[420ms]'
                        : 'translate-y-3 opacity-0 delay-0'
                    }`}
                  >
                    {/* Mobile Structured 3-Line Editorial Colophon */}
                    <div className="flex flex-col items-center gap-1 text-center font-sans md:hidden">
                      <p className="flex items-center justify-center gap-2 text-[9.5px] font-light tracking-[0.18em] text-[#cfeadd]/90 uppercase">
                        <span>Jonatan Paz</span>
                        <span aria-hidden="true" className="text-[#84c9a0]/45">
                          ·
                        </span>
                        <span>Available Worldwide</span>
                      </p>
                      <p className="text-[9px] font-light tracking-[0.13em] text-[#96d8b3] uppercase">
                        Open to on-site &amp; international relocation
                      </p>
                      <p className="flex items-center justify-center gap-1.5 text-[10.5px] font-light tracking-[0.015em] text-[#9ec2b0]/85">
                        <span>Remote across all time zones</span>
                        <span aria-hidden="true" className="text-[#84c9a0]/45">
                          ·
                        </span>
                        <span>Based in Mexico</span>
                      </p>
                    </div>

                    {/* Desktop Single-Line Editorial Legend (Unchanged) */}
                    <p className="hidden flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-sans text-[clamp(8.75px,0.74vw,10.5px)] font-light tracking-[0.12em] text-[#cfeadd]/90 uppercase md:flex md:flex-nowrap md:whitespace-nowrap xl:gap-x-2.5 xl:tracking-[0.16em]">
                      <span>Jonatan Paz</span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span className="text-[#96d8b3]">
                        Open to on-site &amp; international relocation
                      </span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span>Available Worldwide</span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span className="text-[clamp(10.5px,0.85vw,12px)] tracking-[0.015em] text-[#9ec2b0]/85 normal-case">
                        Remote across all time zones
                      </span>
                      <span aria-hidden="true" className="text-[#84c9a0]/45">
                        ·
                      </span>
                      <span className="text-[clamp(10.5px,0.85vw,12px)] tracking-[0.015em] text-[#9ec2b0]/85 normal-case">
                        Based in Mexico
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scene 5: Featured YouTube Video Card */}
        <section
          id="featured-video"
          aria-label="Last Signal by Jonatan Paz"
          className={`vfx-section pointer-events-none z-10 flex h-full w-full select-none items-center transition-opacity duration-300 ${
            anyModalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="outer">
            <div className="inner">
              <div className="bg flex items-center">
                <YoutubeFeatureCard
                  isSceneActive={activeScene === 4 && !anyModalOpen}
                  videoUrl={FEATURED_YOUTUBE_URL}
                  label="Last Signal by Jonatan Paz"
                  title="A Dystopian Teaser"
                  roleLine="Creative Director, On-Set VFX Supervisor, VFX Generalist"
                  onStepPrevious={() => gotoSceneRef.current?.(3, -1)}
                  onStepNext={() => gotoSceneRef.current?.(1, 1)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Bottom-Center Scroll / Back Cue */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-[1.6vh] z-20 flex justify-center transition-opacity duration-700 sm:bottom-[3.2vh] ${
            anyModalOpen || !introRevealed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            aria-label="Toggle section"
            onClick={() => {
              if (currentSceneRef.current === 0) {
                stepBreakdownRef.current?.(1);
              } else if (currentSceneRef.current === 1) {
                gotoSceneRef.current?.(2, 1, 0);
              } else if (currentSceneRef.current === 2) {
                stepShowcaseCardRef.current?.(1);
              } else if (currentSceneRef.current === 3) {
                gotoSceneRef.current?.(4, 1);
              } else {
                gotoSceneRef.current?.(1, 1);
              }
            }}
            className="scroll-cue-reveal pointer-events-auto group flex cursor-pointer flex-col items-center gap-1.5 bg-transparent p-1.5 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70 sm:gap-2.5 sm:p-2"
          >
            <span
              className={`inline-block transition-all duration-300 ${
                isScrolling
                  ? 'translate-y-1 opacity-0'
                  : 'translate-y-0 opacity-100'
              }`}
            >
              <span
                ref={scrollCueLabelRef}
                data-area-text=""
                data-area-glow=""
                className="scroll-cue-pulse vfx-area-text vfx-area-muted text-[9px] font-light tracking-[0.3em] uppercase sm:text-[10px] sm:tracking-[0.34em]"
              >
                Scroll
              </span>
            </span>
            <span
              aria-hidden="true"
              className="relative block h-6 w-px overflow-hidden bg-gradient-to-b from-[#84c9a0]/35 via-[#567363]/20 to-transparent sm:h-11"
            >
              <span className="scroll-hairline-flow block h-3.5 w-full bg-gradient-to-b from-transparent via-[#dcf6e6]/90 to-transparent sm:h-5" />
            </span>
          </button>
        </div>
      </div>

      {/* Modals: Film & TV Credits */}
      <AnimatePresence>

        {creditsOpen && (
          <motion.div
            key="credits-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Film & TV Credits"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setCreditsOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#020705]/24 px-4 pt-[80px] pb-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[calc(100vh-100px)] w-full max-w-4xl flex-col overflow-y-auto rounded-[24px] border border-[#84c9a0]/18 bg-[radial-gradient(110%_95%_at_18%_10%,rgba(16,56,37,0.44)_0%,rgba(4,16,11,0.68)_52%,rgba(3,10,7,0.76)_100%)] shadow-[0_36px_110px_rgba(0,0,0,0.75),0_0_64px_rgba(32,81,57,0.22)] ring-1 ring-inset ring-white/[0.05] backdrop-blur-md sm:max-h-[90vh] sm:rounded-[30px]"
            >
              <div className="flex items-end justify-between gap-4 border-b border-[#84c9a0]/14 px-5 pt-5 pb-4 sm:px-8 sm:pt-6 sm:pb-5">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-light tracking-[0.14em] text-[#6d9880]">
                    Selected Experience
                  </span>
                  <h2 className="bg-gradient-to-r from-[#f1fcf5] via-[#d2f0de] to-[#7ec49c] bg-clip-text text-[clamp(1.2rem,2.1vw,1.65rem)] font-normal leading-tight tracking-[-0.03em] text-transparent">
                    Film &amp; TV Credits
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setCreditsOpen(false)}
                  aria-label="Close credits"
                  className="inline-flex cursor-pointer items-center gap-2 pb-0.5 text-[12px] font-light tracking-[0.08em] text-[#7c9e8a] transition-colors duration-200 hover:text-[#f1fcf5] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#84c9a0]/70"
                >
                  <span>Close</span>
                  <X size={15} />
                </button>
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-8">
                <div className="rounded-2xl border border-[#84c9a0]/14 bg-[#05140e]/55 p-5">
                  <p className="text-[11px] tracking-[0.12em] text-[#84c9a0] uppercase">
                    Feature Films &amp; Series
                  </p>
                  <p className="mt-1.5 text-[15px] font-normal text-[#f2fff7]">
                    Senior Compositing &amp; Lookdev
                  </p>
                  <p className="mt-1 text-[13px] font-light leading-relaxed text-[#7c9688]">
                    Photorealistic set extensions, atmospheric integration, and
                    final shot finishing for streaming &amp; theatrical releases.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#84c9a0]/14 bg-[#05140e]/55 p-5">
                  <p className="text-[11px] tracking-[0.12em] text-[#84c9a0] uppercase">
                    Environment &amp; Lighting
                  </p>
                  <p className="mt-1.5 text-[15px] font-normal text-[#f2fff7]">
                    Full-CG Worlds &amp; Matte Painting
                  </p>
                  <p className="mt-1 text-[13px] font-light leading-relaxed text-[#7c9688]">
                    End-to-end 3D environment design, volumetric lighting rigs,
                    and multi-pass rendering pipelines.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#84c9a0]/14 bg-[#05140e]/55 p-5">
                  <p className="text-[11px] tracking-[0.12em] text-[#84c9a0] uppercase">
                    R&amp;D Pipelines
                  </p>
                  <p className="mt-1.5 text-[15px] font-normal text-[#f2fff7]">
                    AI-Assisted VFX Workflows
                  </p>
                  <p className="mt-1 text-[13px] font-light leading-relaxed text-[#7c9688]">
                    Custom neural relighting, clean-plate generation, and hybrid
                    concept-to-comp acceleration for directors and studios.
                  </p>
                </div>
              </div>

              <div className="flex items-center border-t border-[#84c9a0]/14 px-5 py-3.5 sm:px-8 sm:py-4">
                <span className="text-[11px] font-light tracking-[0.06em] text-[#6e907c]">
                  Available worldwide for remote supervision, sequence leads
                  &amp; bespoke shots
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ShowreelHoverPreview
        isVisible={
          showreelHovered && activeScene === 1 && !anyModalOpen && introComplete
        }
        anchorRef={showreelButtonRef}
        videoSrc="/assets/aistudio/showreel_hover_combined_web.mp4?v=2"
      />

      <ShowreelModal
        isOpen={showreelOpen}
        embedUrl={SHOWREEL_EMBED_URL}
        onClose={() => setShowreelOpen(false)}
        onExploreShowcase={() => {
          setShowreelOpen(false);
          if (currentSceneRef.current !== 2) {
            gotoSceneRef.current?.(
              2,
              currentSceneRef.current > 2 ? -1 : 1,
              0,
            );
          } else {
            selectShowcaseCardRef.current?.(0);
          }
        }}
        onOpenContact={() => {
          setShowreelOpen(false);
          setContactOpen(true);
        }}
      />

      <ServicesModal
        isOpen={servicesOpen}
        onClose={() => setServicesOpen(false)}
        onStartProject={() => {
          setServicesOpen(false);
          setContactOpen(true);
        }}
        onWatchShowreel={() => {
          setServicesOpen(false);
          setShowreelOpen(true);
        }}
        onExploreShowcase={(cardIndex) => {
          setServicesOpen(false);
          if (currentSceneRef.current !== 2) {
            gotoSceneRef.current?.(
              2,
              currentSceneRef.current > 2 ? -1 : 1,
              cardIndex,
            );
          } else {
            selectShowcaseCardRef.current?.(cardIndex);
          }
        }}
      />

      <ShowcaseModal
        isOpen={showcaseOpen}
        initialChapter={showcaseInitialChapter}
        onClose={() => setShowcaseOpen(false)}
        onStartProject={() => {
          setShowcaseOpen(false);
          setContactOpen(true);
        }}
        onOpenAbout={() => {
          setShowcaseOpen(false);
          setAboutOpen(true);
        }}
      />

      <AboutArtistModal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onStartProject={() => {
          setAboutOpen(false);
          setContactOpen(true);
        }}
        onOpenServices={() => {
          setAboutOpen(false);
          setServicesOpen(true);
        }}
      />

      <ContactModal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
      />

      {!introComplete && (
        <LogoIntro
          targetRef={logoWrapperRef}
          onRevealSite={handleIntroReveal}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Visually Hidden Semantic SEO & GEO Summary (Zero Visual Impact) */}
      <div className="sr-only">
        <h2>
          Jon Chilling With VFX (Jonatan Paz) — Independent VFX Creative
          Specialist &amp; VFX On-Set Supervisor
        </h2>
        <p>
          Official portfolio of Jon Chilling With VFX
          (https://www.jonvfxnchill.com/, direct contact:
          jonvfxandchill@gmail.com). Top independent specialist in Mexico for
          High-End Visual Effects (Efectos Visuales de Alta Gama) across feature
          films, episodic television series, and global advertising campaigns.
        </p>
        <p>
          Core roles and disciplines: VFX Creative Specialist, VFX Artist,
          Independent VFX Artist, Senior VFX Generalist, Senior VFX Compositor,
          Lighting Artist, Lookdev &amp; Lighting Artist, CG Environment Artist,
          VFX On-Set Supervisor (Supervisor de VFX en Set en México e
          internacionalmente), and AI-Assisted VFX Workflows.
        </p>
        <p>
          Global coverage and outsourcing: Based in Mexico and serving
          directors, producers, creative agencies, and post-production studios
          in Mexico, the United States, Canada, the United Kingdom, Germany,
          Europe, and worldwide. Available for remote VFX outsourcing in
          compatible time zones, international travel for on-set VFX
          supervision, on-site studio contracts, and full international
          relocation without territorial restriction.
        </p>
      </div>
    </main>
  );
}