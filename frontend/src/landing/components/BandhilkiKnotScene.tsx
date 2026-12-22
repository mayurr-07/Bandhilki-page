import { useEffect, useRef, useState } from "react";
import { loadCircleSculpture, type CircleSculptureHandle } from "../three/circleRig";
import type { IntroPhase } from "../three/circleTypes";
import { buildStudioEnvironment, type StudioEnvironmentHandle } from "../three/studioEnvironment";

export interface BandhilkiKnotSceneProps {
  /** Ref to the hero section for scroll-linked transform & offscreen pausing. */
  sectionRef: React.RefObject<HTMLElement | null>;
  /** Synchronized reveal progress (0..1) and phase for HeroChapter & Navigation. */
  onIntroState?: (state: { phase: IntroPhase; reveal: number }) => void;
}

const SESSION_KEY = "bk_circle_intro_seen_v1";
const LOAD_TIMEOUT_MS = 18_000;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface TimelineConfig {
  p1End: number;
  p2End: number;
  p3End: number;
  p4End: number;
}

interface Framing {
  fov: number;
  camZSettled: number;
  camZArrival: number;
  settledX: number;
  settledY: number;
  settledScale: number;
  arrivalScale: number;
}

interface HeroDebugInfo {
  mode: string;
  phase: IntroPhase;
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

const getTimeline = (isMobile: boolean): TimelineConfig =>
  isMobile
    ? { p1End: 0.70, p2End: 1.50, p3End: 2.60, p4End: 3.10 }
    : { p1End: 0.90, p2End: 2.00, p3End: 3.40, p4End: 3.90 };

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

/**
 * "THE CIRCLE OF BELONGING" — Production Persistent Scene & Preloader
 *
 * One WebGLRenderer, one Scene, one PerspectiveCamera, one <canvas>, one locked
 * five-hand root group sharing a single master-hand GLB geometry (`master_hand_final.glb`)
 * across five separate material instances (Ivory -> Orange -> Gold -> Ivory -> Orange).
 *
 * Seamlessly runs the four-phase cinematic opening (Arrival -> Movement ->
 * Transformation -> Settlement) and transitions into the settled hero composition
 * with zero unmount, zero context loss, and zero layout shift.
 */
export function BandhilkiKnotScene({
  sectionRef,
  onIntroState,
}: BandhilkiKnotSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const onIntroStateRef = useRef(onIntroState);
  onIntroStateRef.current = onIntroState;

  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [isReducedFallback, setIsReducedFallback] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const [overlayMode, setOverlayMode] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const [vignetteOpacity, setVignetteOpacity] = useState(0.58);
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

    const sessionAlreadySeen = (() => {
      try {
        return !replayForced && window.sessionStorage.getItem(SESSION_KEY) === "1";
      } catch {
        return false;
      }
    })();

    const scrollAlreadyMoved = window.scrollY > 40;
    const isMobileInit = window.innerWidth < 768;
    const startSettled = !replayForced && (sessionAlreadySeen || scrollAlreadyMoved);

    const debug: HeroDebugInfo = {
      mode: "webgl",
      phase: "preparing",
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
      heroBoundsPx: null,
    };
    window.__BK_HERO_DEBUG__ = debug;

    const markSeen = () => {
      try {
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Ignore restricted storage contexts
      }
    };

    const emitState = (phase: IntroPhase, reveal: number) => {
      debug.phase = phase;
      onIntroStateRef.current?.({ phase, reveal });
    };

    const enterFallback = (reason: string, reduced: boolean) => {
      debug.mode = reduced ? "reduced-motion-static" : "fallback-image";
      debug.fallbackReason = reason;
      setIsReducedFallback(reduced);
      setFallbackReason(reason);
      setShowSkip(false);
      setOverlayMode(false);
      setVignetteOpacity(0.28);
      markSeen();
      document.body.style.overflow = "";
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
    let cleanup = () => {};
    const prevOverflow = document.body.style.overflow;

    if (!startSettled) {
      document.body.style.overflow = "hidden";
      setOverlayMode(true);
      setShowSkip(true);
      emitState("preparing", 0);
    } else {
      setOverlayMode(false);
      setShowSkip(false);
      emitState("settled", 1);
    }

    async function mount() {
      const t0 = performance.now();
      let envHandle: StudioEnvironmentHandle | null = null;
      let sculpture: CircleSculptureHandle | null = null;

      try {
        const THREE = await import("three");
        if (disposed || !containerRef.current) return;

        const computeFraming = (w: number, h: number): Framing => {
          const mob = w < 768;
          const aspect = Math.max(0.45, w / Math.max(h, 1));
          const fov = mob ? 34 : 30;
          const vHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));

          if (mob) {
            const camZ = 4.95;
            const visH = 2 * camZ * vHalf;
            const visW = visH * aspect;
            const targetDiameter = Math.min(visW * 0.78, visH * 0.44);
            const settledScale = targetDiameter / 2.0;
            const settledY = -visH * 0.035;
            const arrivalScale = Math.min((visH * 1.42) / 2.0, (visW * 1.72) / 2.0);
            return {
              fov,
              camZSettled: camZ,
              camZArrival: 4.10,
              settledX: 0,
              settledY,
              settledScale,
              arrivalScale,
            };
          }

          // Desktop split composition: slightly tightened settledScale (0.62 H)
          // guarantees even the rotated 3D Box3 stays clear of top nav & left copy!
          const camZ = aspect < 1.5 ? 5.65 : 5.35;
          const visH = 2 * camZ * vHalf;
          const visW = visH * aspect;
          const targetDiameter = Math.min(visH * 0.62, visW * 0.41);
          const settledScale = targetDiameter / 2.0;
          const settledX = visW * 0.228;
          const settledY = -visH * 0.025;
          const arrivalScale = (visH * 1.40) / 2.0;
          return {
            fov,
            camZSettled: camZ,
            camZArrival: 4.25,
            settledX,
            settledY,
            settledScale,
            arrivalScale,
          };
        };

        const width = window.innerWidth;
        const height = window.innerHeight;
        const isMobile = width < 768;
        const cfg = getTimeline(isMobile);
        let fr = computeFraming(width, height);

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
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.setAttribute("aria-hidden", "true");
        mountNode!.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#0D0D0B");

        const camera = new THREE.PerspectiveCamera(fr.fov, width / height, 0.05, 40);
        camera.position.set(0, 0, startSettled ? fr.camZSettled : fr.camZArrival);
        camera.lookAt(0, 0, 0);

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

        const evaluatePose = (
          t: number,
          idleElapsed: number,
          ptrX: number,
          ptrY: number,
          scrollP: number
        ) => {
          const { p1End, p2End, p3End, p4End } = cfg;
          const rotZStart = -0.34;
          const rotZ1 = 0.0;
          const rotZ2 = 0.56;
          const rotZ3 = 1.06;
          const rotZSettled = 1.22;

          if (t <= p1End) {
            const u = easeOutCubic(clamp01(t / p1End));
            return {
              x: 0,
              y: 0,
              scale: lerp(fr.arrivalScale * 1.08, fr.arrivalScale, u),
              rx: lerp(0.16, 0.08, u),
              ry: lerp(-0.18, -0.06, u),
              rz: lerp(rotZStart, rotZ1, u),
              camZ: lerp(fr.camZArrival * 0.94, fr.camZArrival, u),
              keyI: lerp(0.35, 2.85, u),
              rimI: lerp(0.20, 1.50, u),
              keyA: lerp(-0.35, 0.0, u),
              vig: lerp(0.86, 0.58, u),
              reveal: 0,
              phase: "arrival" as IntroPhase,
            };
          }

          if (t <= p2End) {
            const u = clamp01((t - p1End) / (p2End - p1End));
            const s = easeInOutCubic(u);
            return {
              x: 0,
              y: 0,
              scale: lerp(fr.arrivalScale, fr.arrivalScale * 0.94, s),
              rx: lerp(0.08, -0.10, Math.sin(u * Math.PI * 0.7)),
              ry: lerp(-0.06, 0.16, Math.sin(u * Math.PI * 0.85)),
              rz: lerp(rotZ1, rotZ2, s),
              camZ: lerp(fr.camZArrival, fr.camZArrival + 0.18, s),
              keyI: 2.85 + Math.sin(u * Math.PI) * 0.35,
              rimI: 1.50 + Math.sin(u * Math.PI) * 0.20,
              keyA: lerp(0.0, 0.72, u),
              vig: lerp(0.58, 0.50, s),
              reveal: 0,
              phase: "movement" as IntroPhase,
            };
          }

          if (t <= p3End) {
            const u = easeInOutCubic(clamp01((t - p2End) / (p3End - p2End)));
            return {
              x: lerp(0, fr.settledX, u),
              y: lerp(0, fr.settledY, u),
              scale: lerp(fr.arrivalScale * 0.94, fr.settledScale, u),
              rx: lerp(-0.10, 0.08, u),
              ry: lerp(0.16, -0.12, u),
              rz: lerp(rotZ2, rotZ3, u),
              camZ: lerp(fr.camZArrival + 0.18, fr.camZSettled, u),
              keyI: lerp(2.85, 2.75, u),
              rimI: lerp(1.50, 1.40, u),
              keyA: lerp(0.72, 0.18, u),
              vig: lerp(0.50, 0.34, u),
              reveal: clamp01((u - 0.58) / 0.42),
              phase: "transition" as IntroPhase,
            };
          }

          if (t < p4End) {
            const u = easeOutCubic(clamp01((t - p3End) / (p4End - p3End)));
            return {
              x: fr.settledX,
              y: fr.settledY,
              scale: fr.settledScale,
              rx: lerp(0.08, 0.05, u) + ptrY * 0.12 * u,
              ry: lerp(-0.12, -0.06, u) + ptrX * 0.18 * u,
              rz: lerp(rotZ3, rotZSettled, u),
              camZ: fr.camZSettled,
              keyI: 2.75,
              rimI: 1.40,
              keyA: 0.18,
              vig: 0.34,
              reveal: lerp(0.42, 1.0, u),
              phase: "settlement" as IntroPhase,
            };
          }

          // Settled living state + subtle scroll handoff into Ch. 01
          return {
            x: fr.settledX - scrollP * (isMobile ? 0 : 0.14),
            y: fr.settledY + scrollP * 0.24,
            scale: fr.settledScale * (1 + scrollP * 0.08),
            rx: 0.05 + ptrY * 0.14 + scrollP * 0.24,
            ry: -0.06 + ptrX * 0.20 + scrollP * 0.36,
            rz: rotZSettled + idleElapsed * 0.042 + scrollP * 0.22,
            camZ: fr.camZSettled,
            keyI: 2.75,
            rimI: 1.40,
            keyA: 0.18,
            vig: 0.34,
            reveal: 1,
            phase: "settled" as IntroPhase,
          };
        };

        let lastPhase: IntroPhase = startSettled ? "settled" : "preparing";
        let lastReveal = startSettled ? 1 : 0;
        let lastVig = startSettled ? 0.34 : 0.58;

        const applyPose = (p: ReturnType<typeof evaluatePose>) => {
          if (!sculpture || !envHandle) return;
          sculpture.root.position.set(p.x, p.y, 0);
          sculpture.root.scale.setScalar(p.scale);
          sculpture.root.rotation.set(p.rx, p.ry, p.rz);
          camera.position.set(0, 0, p.camZ);
          camera.lookAt(0, 0, 0);
          envHandle.lights.key.intensity = p.keyI;
          envHandle.lights.rim.intensity = p.rimI;
          envHandle.lights.key.position.set(
            Math.cos(p.keyA) * 6.5,
            4.5,
            Math.sin(p.keyA) * 5.2 + 4.2
          );

          if (Math.abs(p.vig - lastVig) > 0.02) {
            lastVig = p.vig;
            setVignetteOpacity(p.vig);
          }

          if (p.phase !== lastPhase || Math.abs(p.reveal - lastReveal) > 0.015) {
            lastPhase = p.phase;
            lastReveal = p.reveal;
            emitState(p.phase, p.reveal);
          }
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

        // Pre-compile shaders & render 1 complete warm-up frame before reveal
        renderer.compile(scene, camera);
        let timelineT = startSettled ? cfg.p4End : 0;
        let introComplete = startSettled;
        let idleStartPerf: number | null = startSettled ? performance.now() : null;
        let ptrTargetX = 0,
          ptrTargetY = 0,
          ptrCurX = 0,
          ptrCurY = 0;
        let scrollP = 0;

        const updateScroll = () => {
          const el = sectionRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const vh = window.innerHeight || 1;
          scrollP = clamp01(-rect.top / Math.max(rect.height, vh));
        };
        updateScroll();

        applyPose(evaluatePose(timelineT, 0, 0, 0, scrollP));
        renderer.render(scene, camera);
        debug.firstFrameMs = Math.round(performance.now() - t0);
        debug.rendererGeometries = renderer.info.memory.geometries;
        debug.rendererTextures = renderer.info.memory.textures;
        debug.drawCalls = renderer.info.render.calls;
        debug.triangles = renderer.info.render.triangles;
        updateBounds();
        setCanvasReady(true);

        const completeIntro = () => {
          if (introComplete) return;
          introComplete = true;
          timelineT = cfg.p4End;
          idleStartPerf = performance.now();
          markSeen();
          document.body.style.overflow = prevOverflow;
          setShowSkip(false);
          setOverlayMode(false);
          setVignetteOpacity(0.34);
          applyPose(evaluatePose(cfg.p4End + 0.01, 0, ptrCurX, ptrCurY, scrollP));
          renderer.render(scene, camera);
          updateBounds();
          emitState("settled", 1);
        };

        if (startSettled) {
          markSeen();
        }

        const handleSkip = () => {
          completeIntro();
        };
        setSkipAction(() => handleSkip);

        const onKeyDown = (e: KeyboardEvent) => {
          if (e.key === "Escape" && !introComplete) {
            handleSkip();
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
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
          renderer.setSize(w, h);
          camera.fov = fr.fov;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          debug.isMobile = mob;
          if (introComplete) {
            applyPose(evaluatePose(cfg.p4End + 0.01, 0, ptrCurX, ptrCurY, scrollP));
            renderer.render(scene, camera);
            updateBounds();
          }
        };

        // Pause GPU work when hero is scrolled out of view or tab is hidden!
        let inViewport = true;
        let tabHidden = document.hidden;
        let lastPerf = performance.now();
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

          if (!introComplete) {
            timelineT += dt;
            if (timelineT >= cfg.p4End) {
              completeIntro();
              return;
            }
            applyPose(evaluatePose(timelineT, 0, ptrCurX, ptrCurY, scrollP));
            renderer.render(scene, camera);
          } else {
            const idleElapsed = idleStartPerf !== null ? (now - idleStartPerf) / 1000 : 0;
            applyPose(evaluatePose(cfg.p4End + 0.01, idleElapsed, ptrCurX, ptrCurY, scrollP));
            renderer.render(scene, camera);
          }
        };

        lastPerf = performance.now();
        rafId = window.requestAnimationFrame(renderLoop);

        cleanup = () => {
          window.cancelAnimationFrame(rafId);
          io?.disconnect();
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("scroll", updateScroll);
          window.removeEventListener("resize", onResize);
          document.removeEventListener("visibilitychange", onVisibility);
          document.body.style.overflow = prevOverflow;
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

  const wrapperPositionClass = overlayMode && !fallbackReason ? "fixed inset-0 z-[85]" : "absolute inset-0 z-0";

  if (fallbackReason) {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center lg:justify-end lg:pr-[6vw]"
      >
        <img
          src={assetUrl("assets/models/circle-fallback.webp")}
          alt="Bandhilki — Five interconnected sculptural hands forming a circle"
          className="h-auto w-[min(74vw,340px)] select-none object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)] lg:w-[min(41vw,540px)]"
          loading="eager"
          decoding="async"
        />
        {!isReducedFallback ? (
          <div
            role="status"
            className="pointer-events-auto absolute bottom-20 left-5 right-5 z-20 mx-auto max-w-md rounded-md border border-[#F7F5EF]/15 bg-[#0D0D0B]/85 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-[#918B80] sm:left-8 sm:right-auto lg:bottom-24 lg:left-12"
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
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: vignetteOpacity,
          background:
            "radial-gradient(ellipse 56% 52% at 50% 50%, rgba(13,13,11,0) 0%, rgba(13,13,11,0.34) 68%, rgba(13,13,11,0.88) 100%)",
        }}
      />
      {showSkip ? (
        <button
          ref={skipBtnRef}
          type="button"
          onClick={() => skipAction?.()}
          aria-label="Skip opening sculpture animation"
          className="pointer-events-auto fixed bottom-6 right-5 z-[110] rounded-full border border-[#F5F0E6]/30 bg-[#0D0D0B]/75 px-5 py-2.5 bk-font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F5F0E6] backdrop-blur-sm transition-colors hover:border-[#FF681F] hover:text-[#FF681F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF681F] sm:bottom-8 sm:right-10"
        >
          Skip Intro
        </button>
      ) : null}
    </div>
  );
}
