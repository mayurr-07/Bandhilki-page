import { useEffect, useRef, useState } from "react";
import {
  buildCinematicIntroTimeline,
  createInitialIntroState,
  getIntroDurations,
  type IntroAnimState,
  type IntroFraming,
} from "../animations/cinematicIntroTimeline";
import { loadCircleSculpture, type CircleSculptureHandle } from "../three/circleRig";
import type { IntroPhase } from "../three/circleTypes";
import { buildStudioEnvironment, type StudioEnvironmentHandle } from "../three/studioEnvironment";

export interface HeroDomRefs {
  title: React.RefObject<HTMLHeadingElement | null>;
  marathi: React.RefObject<HTMLSpanElement | null>;
  eyebrow: React.RefObject<HTMLDivElement | null>;
  tagline: React.RefObject<HTMLParagraphElement | null>;
  body: React.RefObject<HTMLParagraphElement | null>;
  desktopCtas: React.RefObject<HTMLDivElement | null>;
  mobileCtas: React.RefObject<HTMLDivElement | null>;
  bottomBar: React.RefObject<HTMLDivElement | null>;
  emberBg: React.RefObject<HTMLDivElement | null>;
  backdrop: React.RefObject<HTMLDivElement | null>;
  foreground: React.RefObject<HTMLDivElement | null>;
}

export interface BandhilkiKnotSceneProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  domRefs: HeroDomRefs;
  onIntroState?: (state: { phase: IntroPhase; reveal: number }) => void;
}

const LOAD_TIMEOUT_MS = 18_000;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface HeroDebugInfo {
  mode: string;
  phase: IntroPhase;
  progress: number;
  isMobile: boolean;
  loadTimeMs: number;
  firstFrameMs: number;
  sharedGeometries: number;
  materialInstances: number;
  rendererGeometries: number;
  rendererTextures: number;
  drawCalls: number;
  triangles: number;
  avgFps: number;
  fallbackReason: string | null;
  sessionSkipped: boolean;
  scrollSkipped: boolean;
  reducedMotion: boolean;
  replayForced: boolean;
  durationSec: number;
  camDist: number;
  camAzimuth: number;
  keyAzimuth: number;
  titleMorph: number;
  heroBoundsPx: {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  } | null;
}

declare global {
  interface Window {
    __BK_HERO_DEBUG__?: HeroDebugInfo;
  }
}

const assetUrl = (relPath: string) => {
  const base =
    (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  return `${cleanBase}${relPath.replace(/^\/+/, "")}`;
};

function canCreateWebGL(forceDisabled: boolean): boolean {
  if (forceDisabled) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

interface TitleFlipMetrics {
  dx: number;
  dy: number;
  monScale: number;
}

/**
 * Measures the settled `<h1>BANDHILKI</h1>` resting rect once (with transforms
 * cleared) to compute the exact GPU-composited FLIP offset & monumental scale.
 */
function measureTitleFlip(titleEl: HTMLHeadingElement | null, isMobile: boolean): TitleFlipMetrics {
  if (!titleEl) return { dx: 0, dy: 0, monScale: 1 };
  const prevTransform = titleEl.style.transform;
  const prevTransition = titleEl.style.transition;
  titleEl.style.transition = "none";
  titleEl.style.transform = "none";
  const r = titleEl.getBoundingClientRect();
  titleEl.style.transform = prevTransform;
  titleEl.style.transition = prevTransition;

  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const settledCx = r.left + r.width / 2;
  const settledCy = r.top + r.height / 2;

  // Monumental centered target framed cleanly in the lower exhibition band below the sculpture
  const targetCx = vw * 0.5;
  const targetCy = isMobile ? vh * 0.79 : vh * 0.83;
  const maxWidth = isMobile ? vw * 0.78 : vw * 0.54;
  const rawScale = maxWidth / Math.max(r.width, 1);
  const monScale = isMobile
    ? Math.max(1.06, Math.min(1.24, rawScale))
    : Math.max(1.18, Math.min(1.62, rawScale));

  return {
    dx: targetCx - settledCx,
    dy: targetCy - settledCy,
    monScale,
  };
}

function setRevealStyle(el: HTMLElement | null, amount: number, liftPx = 18) {
  if (!el) return;
  const clamped = clamp01(amount);
  el.style.opacity = clamped.toFixed(3);
  if (clamped >= 0.999) {
    el.style.transform = "";
  } else {
    const y = (1 - clamped) * liftPx;
    el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
  }
}

/**
 * "THE CIRCLE OF BELONGING" — Production Cinematic Introduction & Persistent Scene
 *
 * One WebGLRenderer, one Scene, one PerspectiveCamera, one <canvas>, one locked
 * five-hand root group sharing a single master-hand GLB (`master_hand_final.glb`),
 * and ONE coordinated GSAP master timeline choreographing camera orbit, light sweep,
 * aperture ember, shared `<h1>BANDHILKI</h1>` monumental -> hero morph, and UI reveals.
 */
export function BandhilkiKnotScene({
  sectionRef,
  domRefs,
  onIntroState,
}: BandhilkiKnotSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const onIntroStateRef = useRef(onIntroState);
  onIntroStateRef.current = onIntroState;
  const domRefsRef = useRef(domRefs);
  domRefsRef.current = domRefs;

  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [isReducedFallback, setIsReducedFallback] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const [overlayMode, setOverlayMode] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const [skipAction, setSkipAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    const mountNode = containerRef.current;
    if (!mountNode) return;
    const hostNode: HTMLDivElement = mountNode;

    const params = new URLSearchParams(window.location.search);
    const replayForced = params.get("replayIntro") === "1";
    const simulateFail = params.get("simulateFail") === "1";
    const simulateNoWebGL = params.get("simulateNoWebGL") === "1";
    const simulateReduced = params.get("simulateReduced") === "1";

    const prefersReduced =
      simulateReduced ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    }

    const sessionAlreadySeen = false;
    const scrollAlreadyMoved = window.scrollY > 40;
    const isMobileInit = window.innerWidth < 768;
    const startSettled = !replayForced && scrollAlreadyMoved;
    const durations = getIntroDurations(isMobileInit);

    const debug: HeroDebugInfo = {
      mode: "webgl",
      phase: "preparing",
      progress: startSettled ? 1 : 0,
      isMobile: isMobileInit,
      loadTimeMs: 0,
      firstFrameMs: 0,
      sharedGeometries: 0,
      materialInstances: 0,
      rendererGeometries: 0,
      rendererTextures: 0,
      drawCalls: 0,
      triangles: 0,
      avgFps: 0,
      fallbackReason: null,
      sessionSkipped: sessionAlreadySeen,
      scrollSkipped: scrollAlreadyMoved,
      reducedMotion: prefersReduced,
      replayForced,
      durationSec: durations.heroEnd,
      camDist: 0,
      camAzimuth: 0,
      keyAzimuth: 0,
      titleMorph: startSettled ? 1 : 0,
      heroBoundsPx: null,
    };
    window.__BK_HERO_DEBUG__ = debug;

    const markSeen = () => {
      // Intro intentionally replays on every page load/refresh.
    };

    const emitState = (phase: IntroPhase, reveal: number) => {
      debug.phase = phase;
      onIntroStateRef.current?.({ phase, reveal });
    };

    const applyDomSettled = () => {
      const refs = domRefsRef.current;
      if (refs.title.current) {
        refs.title.current.style.opacity = "1";
        refs.title.current.style.transform = "";
        refs.title.current.style.textShadow = "";
        refs.title.current.style.transformOrigin = "";
      }
      setRevealStyle(refs.marathi.current, 1);
      setRevealStyle(refs.eyebrow.current, 1);
      setRevealStyle(refs.tagline.current, 1);
      setRevealStyle(refs.body.current, 1);
      setRevealStyle(refs.desktopCtas.current, 1);
      setRevealStyle(refs.mobileCtas.current, 1);
      setRevealStyle(refs.bottomBar.current, 1);
      if (refs.backdrop.current) refs.backdrop.current.style.opacity = "0";
      if (refs.emberBg.current) {
        const mob = window.innerWidth < 768;
        refs.emberBg.current.style.background = mob
          ? "radial-gradient(ellipse 72% 44% at 50% 49%, rgba(255,104,31,0.14) 0%, rgba(185,67,23,0.04) 48%, transparent 76%)"
          : "radial-gradient(ellipse 58% 62% at 75% 48%, rgba(255,104,31,0.16) 0%, rgba(185,67,23,0.05) 44%, transparent 74%)";
        refs.emberBg.current.style.opacity = "1";
        refs.emberBg.current.style.transform = "";
        refs.emberBg.current.style.position = "absolute";
        refs.emberBg.current.style.zIndex = "0";
      }
    };

    const applyDomVoid = () => {
      const refs = domRefsRef.current;
      if (refs.title.current) {
        refs.title.current.style.opacity = "0";
        refs.title.current.style.transformOrigin = "center center";
      }
      setRevealStyle(refs.marathi.current, 0);
      setRevealStyle(refs.eyebrow.current, 0);
      setRevealStyle(refs.tagline.current, 0);
      setRevealStyle(refs.body.current, 0);
      setRevealStyle(refs.desktopCtas.current, 0);
      setRevealStyle(refs.mobileCtas.current, 0);
      setRevealStyle(refs.bottomBar.current, 0);
      if (refs.backdrop.current) refs.backdrop.current.style.opacity = "1";
      if (refs.emberBg.current) {
        refs.emberBg.current.style.position = "fixed";
        refs.emberBg.current.style.zIndex = "75";
        refs.emberBg.current.style.opacity = "0.18";
      }
    };

    const enterFallback = (reason: string, reduced: boolean) => {
      debug.mode = reduced ? "reduced-motion-static" : "fallback-image";
      debug.fallbackReason = reason;
      setIsReducedFallback(reduced);
      setFallbackReason(reason);
      setShowSkip(false);
      setOverlayMode(false);
      markSeen();
      applyDomSettled();
      emitState("fallback", 1);
    };

    if (prefersReduced) {
      enterFallback("Reduced motion enabled", true);
      return;
    }

    if (!canCreateWebGL(simulateNoWebGL)) {
      enterFallback("WebGL unavailable — displaying static sculpture preview.", false);
      return;
    }

    let disposed = false;
    let rafId = 0;
    let cleanup = () => { };

    if (!startSettled) {
      setOverlayMode(true);
      setShowSkip(true);
      applyDomVoid();
      emitState("preparing", 0);
    } else {
      setOverlayMode(false);
      setShowSkip(false);
      applyDomSettled();
      emitState("settled", 1);
    }

    async function mount() {
      const t0 = performance.now();
      let envHandle: StudioEnvironmentHandle | null = null;
      let sculpture: CircleSculptureHandle | null = null;

      try {
        const THREE = await import("three");
        if (disposed || !containerRef.current) return;

        const computeFraming = (w: number, h: number): IntroFraming => {
          const mob = w < 768;
          const aspect = Math.max(0.45, w / Math.max(h, 1));
          const fov = mob ? 34 : 30;
          const vHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));

          if (mob) {
            const camZ = 4.90;
            const visH = 2 * camZ * vHalf;
            const visW = visH * aspect;
            // Deliberate art-book cover: generous, completely unclipped hands clear of top & bottom text
            const targetDiameter = Math.min(visW * 0.78, visH * 0.39);
            const settledScale = targetDiameter / 2.0;
            const settledY = visH * 0.032;
            const monumentScale = Math.min((visH * 1.18) / 2.0, (visW * 1.56) / 2.0);
            const connectionScale = monumentScale * 0.68;
            return {
              fov,
              camZSettled: camZ,
              camZVoid: 3.75,
              camZMonument: 4.18,
              camZConnection: 4.65,
              settledX: 0,
              settledY,
              settledScale,
              monumentScale,
              connectionScale,
            };
          }

          // Monumental Exhibition Bleed: breaks the conventional 50/50 split.
          // Sculpture dominates the right two-thirds and bleeds subtly past the far-right edge
          // while preserving full anatomical clarity and deep left-side editorial negative space.
          const isShortDesktop = h <= 780;
          const camZ = aspect < 1.5 ? 5.35 : 5.10;
          const visH = 2 * camZ * vHalf;
          const visW = visH * aspect;
          const targetDiameter = isShortDesktop ? visH * 0.84 : visH * 0.90;
          const settledScale = targetDiameter / 2.0;
          const settledX = isShortDesktop ? visW * 0.275 : visW * 0.258;
          const settledY = -visH * 0.015;
          const monumentScale = (visH * 1.24) / 2.0;
          const connectionScale = (visH * 0.76) / 2.0;
          return {
            fov,
            camZSettled: camZ,
            camZVoid: 3.65,
            camZMonument: 4.28,
            camZConnection: 4.90,
            settledX,
            settledY,
            settledScale,
            monumentScale,
            connectionScale,
          };
        };

        const width = window.innerWidth;
        const height = window.innerHeight;
        const isMobile = width < 768;
        let fr = computeFraming(width, height);
        let flip = measureTitleFlip(domRefsRef.current.title.current, isMobile);

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
        renderer.setSize(width, height);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = !isMobile;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x0d0d0b, 0);
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.setAttribute("aria-hidden", "true");
        hostNode.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        // Transparent canvas over Obsidian backdrop so the shared <h1> renders crisply above during Phase 04
        scene.background = null;

        const camera = new THREE.PerspectiveCamera(fr.fov, width / height, 0.05, 40);
        envHandle = buildStudioEnvironment(renderer, scene, isMobile);

        const ac = new AbortController();
        const timeoutId = window.setTimeout(() => ac.abort(), LOAD_TIMEOUT_MS);

        const glbUrl = simulateFail
          ? assetUrl("assets/models/nonexistent_master_hand.glb")
          : assetUrl("assets/models/master_hand_final.glb");
        const metaUrl = assetUrl("assets/models/circle_transforms.json");

        sculpture = await loadCircleSculpture(
          glbUrl,
          metaUrl,
          envHandle.microBump,
          !isMobile,
          ac.signal
        );
        window.clearTimeout(timeoutId);

        if (disposed) {
          sculpture.dispose();
          envHandle.dispose();
          renderer.dispose();
          return;
        }

        scene.add(sculpture.root);
        debug.loadTimeMs = Math.round(performance.now() - t0);
        debug.sharedGeometries = sculpture.sharedGeometryCount;
        debug.materialInstances = sculpture.materialInstanceCount;

        const animState: IntroAnimState = createInitialIntroState(fr, startSettled, isMobile);
        const vignetteEl = vignetteRef.current;

        const applyFrameToSceneAndDom = (
          s: IntroAnimState,
          idleElapsed: number,
          ptrX: number,
          ptrY: number,
          scrollP: number,
          settledMode: boolean
        ) => {
          if (!sculpture || !envHandle) return;

          // 1. Sculpture transform (ONE locked root assembly — never breaks wrist grips)
          const sx = settledMode ? fr.settledX - scrollP * (isMobile ? 0 : 0.14) : s.sculptureX;
          const sy = settledMode ? fr.settledY + scrollP * 0.24 : s.sculptureY;
          const sc = settledMode ? fr.settledScale * (1 + scrollP * 0.08) : s.sculptureScale;
          const rx = settledMode
            ? (isMobile ? 0.05 : 0.08) + ptrY * 0.14 + scrollP * 0.24
            : s.sculptureRx;
          const ry = settledMode
            ? (isMobile ? -0.06 : -0.13) + ptrX * 0.20 + scrollP * 0.36
            : s.sculptureRy;
          const rz = settledMode
            ? (isMobile ? 1.22 : 1.25) + idleElapsed * 0.042 + scrollP * 0.22
            : s.sculptureRz;

          sculpture.root.position.set(sx, sy, s.sculptureZ);
          sculpture.root.scale.setScalar(sc);
          sculpture.root.rotation.set(rx, ry, rz);

          // 2. Camera spherical orbit around origin
          const dist = settledMode ? fr.camZSettled : s.camDist;
          const az = settledMode ? (isMobile ? 0 : -0.05) : s.camAzimuth;
          const el = settledMode ? 0 : s.camElevation;
          const cx = dist * Math.sin(az) * Math.cos(el);
          const cy = dist * Math.sin(el);
          const cz = dist * Math.cos(az) * Math.cos(el);
          camera.position.set(cx, cy, cz);
          camera.lookAt(s.lookAtX, s.lookAtY, 0);

          // 3. Studio lighting sweep across Ivory, Orange, Gold surfaces
          scene.environmentIntensity = s.envIntensity;
          envHandle.lights.ambient.intensity = s.ambientIntensity;
          envHandle.lights.key.intensity = s.keyIntensity;
          envHandle.lights.key.position.set(
            Math.cos(s.keyAzimuth) * 7.2,
            Math.sin(s.keyElevation) * 6.8 + 1.5,
            Math.sin(s.keyAzimuth) * 6.4 + 3.2
          );
          envHandle.lights.rim.intensity = s.rimIntensity;
          envHandle.lights.fill.intensity = s.fillIntensity;
          envHandle.lights.ember.intensity = s.emberIntensity;
          envHandle.lights.ember.position.set(sx * 0.9, sy * 0.9, -2.5);

          // 4. DOM layers synchronized to the exact same master timeline frame
          const refs = domRefsRef.current;
          if (!settledMode) {
            if (refs.backdrop.current) {
              refs.backdrop.current.style.opacity = s.backdropOpacity.toFixed(3);
            }
            if (vignetteEl) {
              vignetteEl.style.opacity = s.vignetteOpacity.toFixed(3);
            }
            if (refs.emberBg.current) {
              const rxPct = Math.round(52 * s.emberGlowScale);
              const ryPct = Math.round(48 * s.emberGlowScale);
              const alpha = (0.19 * s.emberGlowOpacity).toFixed(3);
              const alphaOuter = (0.065 * s.emberGlowOpacity).toFixed(3);
              refs.emberBg.current.style.opacity = "1";
              refs.emberBg.current.style.background = `radial-gradient(ellipse ${rxPct}% ${ryPct}% at ${s.emberGlowX.toFixed(1)}% ${s.emberGlowY.toFixed(1)}%, rgba(255,104,31,${alpha}) 0%, rgba(185,67,23,${alphaOuter}) 48%, transparent 76%)`;
            }

            // Shared <h1> BANDHILKI monumental -> hero morph (single element, zero double title)
            const titleEl = refs.title.current;
            if (titleEl) {
              const m = s.titleMorph;
              const tx = lerp(flip.dx, 0, m);
              const ty = lerp(flip.dy, 0, m);
              const ts = lerp(flip.monScale, 1, m);
              titleEl.style.opacity = s.titleOpacity.toFixed(3);
              titleEl.style.transformOrigin = "center center";
              if (m >= 0.999) {
                titleEl.style.transform = "";
                titleEl.style.textShadow = "";
              } else {
                titleEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${ts.toFixed(4)})`;
                const shadowAlpha = (1 - m) * 0.85;
                titleEl.style.textShadow = `0 18px 54px rgba(13,13,11,${shadowAlpha.toFixed(3)})`;
              }
            }

            setRevealStyle(refs.marathi.current, s.marathiReveal, 16);
            setRevealStyle(refs.eyebrow.current, s.eyebrowReveal, 12);
            setRevealStyle(refs.tagline.current, s.taglineReveal, 16);
            setRevealStyle(refs.body.current, s.bodyReveal, 14);
            setRevealStyle(refs.desktopCtas.current, s.ctaReveal, 16);
            setRevealStyle(refs.mobileCtas.current, s.ctaReveal, 16);
            setRevealStyle(refs.bottomBar.current, s.bottomBarReveal, 12);
          }

          debug.progress = Number(s.progress.toFixed(3));
          debug.camDist = Number(dist.toFixed(3));
          debug.camAzimuth = Number(az.toFixed(3));
          debug.keyAzimuth = Number(s.keyAzimuth.toFixed(3));
          debug.titleMorph = Number(s.titleMorph.toFixed(3));
        };

        const updateBounds = () => {
          if (!sculpture) return;
          sculpture.root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sculpture.root);
          const corners = [
            new THREE.Vector3(box.min.x, box.min.y, box.min.z),
            new THREE.Vector3(box.min.x, box.min.y, box.max.z),
            new THREE.Vector3(box.min.x, box.max.y, box.min.z),
            new THREE.Vector3(box.min.x, box.max.y, box.max.z),
            new THREE.Vector3(box.max.x, box.min.y, box.min.z),
            new THREE.Vector3(box.max.x, box.min.y, box.max.z),
            new THREE.Vector3(box.max.x, box.max.y, box.min.z),
            new THREE.Vector3(box.max.x, box.max.y, box.max.z),
          ];
          let minX = Infinity,
            minY = Infinity,
            maxX = -Infinity,
            maxY = -Infinity;
          corners.forEach((c) => {
            c.project(camera);
            const sx = (c.x * 0.5 + 0.5) * window.innerWidth;
            const sy = (-c.y * 0.5 + 0.5) * window.innerHeight;
            minX = Math.min(minX, sx);
            minY = Math.min(minY, sy);
            maxX = Math.max(maxX, sx);
            maxY = Math.max(maxY, sy);
          });
          debug.heroBoundsPx = {
            left: Math.round(minX),
            top: Math.round(minY),
            right: Math.round(maxX),
            bottom: Math.round(maxY),
            width: Math.round(maxX - minX),
            height: Math.round(maxY - minY),
          };
        };

        // Pre-compile shaders & render warm-up frame before reveal
        applyFrameToSceneAndDom(animState, 0, 0, 0, 0, startSettled);
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        debug.firstFrameMs = Math.round(performance.now() - t0);
        debug.rendererGeometries = renderer.info.memory.geometries;
        debug.rendererTextures = renderer.info.memory.textures;
        debug.drawCalls = renderer.info.render.calls;
        debug.triangles = renderer.info.render.triangles;
        updateBounds();
        setCanvasReady(true);

        const scrolledDuringLoad = !replayForced && window.scrollY > 24;
        const effectiveStartSettled = startSettled || scrolledDuringLoad;
        if (scrolledDuringLoad) {
          debug.scrollSkipped = true;
          Object.assign(animState, createInitialIntroState(fr, true, debug.isMobile));
          setOverlayMode(false);
          setShowSkip(false);
          applyDomSettled();
          applyFrameToSceneAndDom(animState, 0, 0, 0, 0, true);
          renderer.render(scene, camera);
          updateBounds();
          emitState("settled", 1);
        }

        let introComplete = effectiveStartSettled;
        let idleStartPerf: number | null = effectiveStartSettled ? performance.now() : null;
        let ptrTargetX = 0,
          ptrTargetY = 0,
          ptrCurX = 0,
          ptrCurY = 0;
        let scrollP = 0;
        let lastNavEmit = effectiveStartSettled ? 1 : 0;

        let masterTl: ReturnType<typeof buildCinematicIntroTimeline> | null = null;

        const finishIntro = () => {
          if (introComplete) return;
          introComplete = true;
          masterTl?.kill();
          masterTl = null;
          Object.assign(animState, createInitialIntroState(fr, true, debug.isMobile));
          idleStartPerf = performance.now();
          markSeen();
          setShowSkip(false);
          setOverlayMode(false);
          if (vignetteEl) vignetteEl.style.opacity = "0.32";
          applyDomSettled();
          applyFrameToSceneAndDom(animState, 0, ptrCurX, ptrCurY, scrollP, true);
          renderer.render(scene, camera);
          updateBounds();
          emitState("settled", 1);
        };

        const updateScroll = () => {
          const el = sectionRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const vh = window.innerHeight || 1;
          scrollP = clamp01(-rect.top / Math.max(rect.height, vh));
          if (!introComplete && window.scrollY > 24) {
            debug.scrollSkipped = true;
            finishIntro();
          }
        };
        updateScroll();

        if (!effectiveStartSettled) {
          emitState("void", 0);
          masterTl = buildCinematicIntroTimeline({
            state: animState,
            framing: fr,
            isMobile,
            onPhaseChange: (phase) => {
              debug.phase = phase;
              if (phase !== "settled") {
                onIntroStateRef.current?.({ phase, reveal: animState.navReveal });
              }
            },
            onComplete: finishIntro,
          });
        } else {
          markSeen();
        }

        setSkipAction(() => finishIntro);

        const onKeyDown = (e: KeyboardEvent) => {
          if (e.key === "Escape" && !introComplete) {
            finishIntro();
          }
        };

        const onPointerMove = (e: PointerEvent) => {
          if (window.innerWidth < 768) return;
          ptrTargetX = (e.clientX / window.innerWidth) * 2 - 1;
          ptrTargetY = (e.clientY / window.innerHeight) * 2 - 1;
        };

        const onResize = () => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const mob = w < 768;
          fr = computeFraming(w, h);
          flip = measureTitleFlip(domRefsRef.current.title.current, mob);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
          renderer.setSize(w, h);
          camera.fov = fr.fov;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          debug.isMobile = mob;
          if (introComplete) {
            applyDomSettled();
            applyFrameToSceneAndDom(animState, 0, ptrCurX, ptrCurY, scrollP, true);
            renderer.render(scene, camera);
            updateBounds();
          }
        };

        let inViewport = true;
        let tabHidden = document.hidden;
        let lastPerf = performance.now();
        let tlTime = 0;
        const fpsSamples: number[] = [];

        const io =
          typeof IntersectionObserver !== "undefined" && sectionRef.current
            ? new IntersectionObserver(
              ([entry]) => {
                inViewport = entry.isIntersecting;
                lastPerf = performance.now();
              },
              { threshold: 0.01 }
            )
            : null;
        if (io && sectionRef.current) io.observe(sectionRef.current);

        const onVisibility = () => {
          tabHidden = document.hidden;
          lastPerf = performance.now();
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        window.addEventListener("scroll", updateScroll, { passive: true });
        window.addEventListener("resize", onResize);
        document.addEventListener("visibilitychange", onVisibility);

        const renderLoop = (now: number) => {
          if (disposed) return;
          rafId = window.requestAnimationFrame(renderLoop);
          if (tabHidden || (!inViewport && introComplete)) return;

          const dt = Math.min(0.05, Math.max(0.001, (now - lastPerf) / 1000));
          lastPerf = now;

          if (fpsSamples.length < 90) {
            const fps = 1 / dt;
            if (fps > 1 && fps < 240) {
              fpsSamples.push(fps);
              const avg = fpsSamples.reduce((a, b) => a + b, 0) / fpsSamples.length;
              debug.avgFps = Number(avg.toFixed(1));
            }
          }

          ptrCurX += (ptrTargetX - ptrCurX) * 0.06;
          ptrCurY += (ptrTargetY - ptrCurY) * 0.06;

          if (!introComplete && masterTl) {
            tlTime += dt;
            masterTl.time(tlTime);
            // Emit navReveal updates only when meaningfully changed to avoid churn
            if (Math.abs(animState.navReveal - lastNavEmit) > 0.04) {
              lastNavEmit = animState.navReveal;
              onIntroStateRef.current?.({
                phase: animState.phase,
                reveal: animState.navReveal,
              });
            }
            if (introComplete) return;
            applyFrameToSceneAndDom(animState, 0, ptrCurX, ptrCurY, scrollP, false);
            renderer.render(scene, camera);
          } else {
            const idleElapsed = idleStartPerf !== null ? (now - idleStartPerf) / 1000 : 0;
            applyFrameToSceneAndDom(animState, idleElapsed, ptrCurX, ptrCurY, scrollP, true);
            renderer.render(scene, camera);
          }
        };

        lastPerf = performance.now();
        rafId = window.requestAnimationFrame(renderLoop);

        cleanup = () => {
          window.cancelAnimationFrame(rafId);
          masterTl?.kill();
          io?.disconnect();
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("scroll", updateScroll);
          window.removeEventListener("resize", onResize);
          document.removeEventListener("visibilitychange", onVisibility);
          sculpture?.dispose();
          envHandle?.dispose();
          renderer.dispose();
          if (renderer.domElement.parentNode === hostNode) {
            hostNode.removeChild(renderer.domElement);
          }
        };
      } catch (err) {
        if (!disposed) {
          const detail = err instanceof Error ? err.message : "Unable to load 3D sculpture.";
          enterFallback("3D preview unavailable — displaying static sculpture preview.", false);
          debug.fallbackReason = detail;
        }
        sculpture?.dispose();
        envHandle?.dispose();
      }
    }

    void mount();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [sectionRef]);

  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const wrapperPositionClass =
    overlayMode && !fallbackReason ? "fixed inset-0 z-[85]" : "absolute inset-0 z-0";

  if (fallbackReason) {
    return (
      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden lg:justify-end">
        <img
          src={assetUrl("assets/models/circle-fallback.webp")}
          alt="Bandhilki — Five interconnected sculptural hands forming a circle"
          className="h-auto w-[min(80vw,350px)] select-none object-contain drop-shadow-[0_28px_64px_rgba(0,0,0,0.75)] lg:w-[min(56vw,780px)] lg:translate-x-[12%]"
          loading="eager"
          decoding="async"
        />
        {!isReducedFallback ? (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-24 left-5 right-5 z-20 mx-auto max-w-md rounded-md border border-[#F7F5EF]/15 bg-[#0D0D0B]/85 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-[#918B80] sm:left-8 sm:right-auto lg:bottom-28 lg:left-12"
          >
            {fallbackReason}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`pointer-events-none ${wrapperPositionClass}`}>
      <div
        ref={containerRef}
        className="h-full w-full transition-opacity duration-500 ease-out"
        style={{ opacity: canvasReady ? 1 : 0 }}
      />
      <div
        ref={vignetteRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0.32,
          background:
            "radial-gradient(ellipse 58% 54% at 50% 50%, rgba(13,13,11,0) 0%, rgba(13,13,11,0.34) 68%, rgba(13,13,11,0.90) 100%)",
        }}
      />
      {showSkip ? (
        <button
          ref={skipBtnRef}
          type="button"
          onClick={() => skipAction?.()}
          aria-label="Skip opening sculpture animation"
          className="pointer-events-auto fixed bottom-6 right-5 z-[110] rounded-full border border-[#F5F0E6]/30 bg-[#0D0D0B]/80 px-5 py-2.5 bk-font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F5F0E6] backdrop-blur-sm transition-colors hover:border-[#FF681F] hover:text-[#FF681F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF681F] sm:bottom-8 sm:right-10"
        >
          Skip Intro
        </button>
      ) : null}
    </div>
  );
}
