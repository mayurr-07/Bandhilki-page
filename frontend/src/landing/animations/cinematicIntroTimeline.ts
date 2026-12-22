import gsap from "gsap";
import type { IntroPhase } from "../three/circleTypes";

export interface IntroTimelineDurations {
  voidEnd: number;
  monumentEnd: number;
  connectionEnd: number;
  identityEnd: number;
  heroEnd: number;
}

export const getIntroDurations = (isMobile: boolean): IntroTimelineDurations =>
  isMobile
    ? {
        voidEnd: 0.55,
        monumentEnd: 1.55,
        connectionEnd: 2.45,
        identityEnd: 3.35,
        heroEnd: 4.00,
      }
    : {
        voidEnd: 0.80,
        monumentEnd: 2.20,
        connectionEnd: 3.50,
        identityEnd: 4.80,
        heroEnd: 5.60,
      };

export interface IntroFraming {
  fov: number;
  camZSettled: number;
  camZVoid: number;
  camZMonument: number;
  camZConnection: number;
  settledX: number;
  settledY: number;
  settledScale: number;
  monumentScale: number;
  connectionScale: number;
}

/**
 * Plain mutable state driven exclusively by ONE GSAP master timeline.
 * Three.js reads these values every rAF frame with zero React re-renders.
 */
export interface IntroAnimState {
  phase: IntroPhase;
  progress: number;

  // Sculpture root group (locked five-hand assembly)
  sculptureX: number;
  sculptureY: number;
  sculptureZ: number;
  sculptureScale: number;
  sculptureRx: number;
  sculptureRy: number;
  sculptureRz: number;

  // Camera choreography (spherical orbit around origin)
  camDist: number;
  camAzimuth: number;
  camElevation: number;
  lookAtX: number;
  lookAtY: number;

  // Museum lighting sweep
  envIntensity: number;
  ambientIntensity: number;
  keyIntensity: number;
  keyAzimuth: number;
  keyElevation: number;
  rimIntensity: number;
  fillIntensity: number;
  emberIntensity: number;

  // Atmospheric aperture halo & intro backdrop (CSS layers)
  emberGlowOpacity: number;
  emberGlowScale: number;
  emberGlowX: number; // viewport %
  emberGlowY: number; // viewport %
  backdropOpacity: number;
  vignetteOpacity: number;

  // Shared <h1> BANDHILKI monumental -> hero transform (0 = monumental center, 1 = settled slot)
  titleOpacity: number;
  titleMorph: number;

  // Coordinated editorial reveals (0..1)
  marathiReveal: number;
  eyebrowReveal: number;
  taglineReveal: number;
  bodyReveal: number;
  ctaReveal: number;
  bottomBarReveal: number;
  navReveal: number;
}

export function createInitialIntroState(
  fr: IntroFraming,
  startSettled: boolean,
  isMobile: boolean
): IntroAnimState {
  if (startSettled) {
    return {
      phase: "settled",
      progress: 1,
      sculptureX: fr.settledX,
      sculptureY: fr.settledY,
      sculptureZ: 0,
      sculptureScale: fr.settledScale,
      sculptureRx: isMobile ? 0.05 : 0.08,
      sculptureRy: isMobile ? -0.06 : -0.13,
      sculptureRz: isMobile ? 1.22 : 1.25,
      camDist: fr.camZSettled,
      camAzimuth: isMobile ? 0 : -0.05,
      camElevation: 0,
      lookAtX: 0,
      lookAtY: 0,
      envIntensity: 0.88,
      ambientIntensity: 0.12,
      keyIntensity: 2.85,
      keyAzimuth: 0.62,
      keyElevation: 0.58,
      rimIntensity: 1.58,
      fillIntensity: 0.36,
      emberIntensity: 2.55,
      emberGlowOpacity: 0.94,
      emberGlowScale: 1.05,
      emberGlowX: isMobile ? 50 : 75,
      emberGlowY: isMobile ? 45 : 48,
      backdropOpacity: 0,
      vignetteOpacity: 0.30,
      titleOpacity: 1,
      titleMorph: 1,
      marathiReveal: 1,
      eyebrowReveal: 1,
      taglineReveal: 1,
      bodyReveal: 1,
      ctaReveal: 1,
      bottomBarReveal: 1,
      navReveal: 1,
    };
  }

  return {
    phase: "void",
    progress: 0,
    sculptureX: 0,
    sculptureY: 0,
    sculptureZ: 0,
    sculptureScale: fr.monumentScale * 1.08,
    sculptureRx: 0.14,
    sculptureRy: -0.18,
    sculptureRz: -0.32,
    camDist: fr.camZVoid,
    camAzimuth: isMobile ? -0.18 : -0.30,
    camElevation: isMobile ? 0.12 : 0.18,
    lookAtX: 0,
    lookAtY: 0,
    envIntensity: 0.04,
    ambientIntensity: 0.01,
    keyIntensity: 0.0,
    keyAzimuth: -2.15,
    keyElevation: 0.35,
    rimIntensity: 0.06,
    fillIntensity: 0.0,
    emberIntensity: 0.45,
    emberGlowOpacity: 0.16,
    emberGlowScale: 0.62,
    emberGlowX: 50,
    emberGlowY: 50,
    backdropOpacity: 1,
    vignetteOpacity: 0.92,
    titleOpacity: 0,
    titleMorph: 0,
    marathiReveal: 0,
    eyebrowReveal: 0,
    taglineReveal: 0,
    bodyReveal: 0,
    ctaReveal: 0,
    bottomBarReveal: 0,
    navReveal: 0,
  };
}

export interface BuildIntroTimelineOptions {
  state: IntroAnimState;
  framing: IntroFraming;
  isMobile: boolean;
  onPhaseChange?: (phase: IntroPhase) => void;
  onComplete?: () => void;
}

/**
 * Builds the SINGLE coordinated GSAP master timeline orchestrating:
 *   Phase 01 — The Void        (0.0 – 0.8s D / 0.0 – 0.55s M)
 *   Phase 02 — The Monument    (0.8 – 2.2s D / 0.55 – 1.55s M)
 *   Phase 03 — The Connection  (2.2 – 3.5s D / 1.55 – 2.45s M)
 *   Phase 04 — The Identity    (3.5 – 4.8s D / 2.45 – 3.35s M)
 *   Phase 05 — The Hero        (4.8 – 5.6s D / 3.35 – 4.0s M)
 *
 * Notice: strictly one unified `CircleOfBelonging_Root` group moves as a whole;
 * individual hands are never animated independently.
 */
export function buildCinematicIntroTimeline({
  state,
  framing: fr,
  isMobile,
  onPhaseChange,
  onComplete,
}: BuildIntroTimelineOptions): gsap.core.Timeline {
  const d = getIntroDurations(isMobile);
  let lastPhase: IntroPhase = "void";

  const tl = gsap.timeline({
    paused: true,
    onUpdate: () => {
      const t = tl.time();
      state.progress = Math.min(1, t / d.heroEnd);
      const next: IntroPhase =
        t < d.voidEnd
          ? "void"
          : t < d.monumentEnd
            ? "monument"
            : t < d.connectionEnd
              ? "connection"
              : t < d.identityEnd
                ? "identity"
                : t < d.heroEnd
                  ? "hero"
                  : "settled";
      if (next !== lastPhase) {
        lastPhase = next;
        state.phase = next;
        onPhaseChange?.(next);
      }
    },
    onComplete: () => {
      state.phase = "settled";
      state.progress = 1;
      onPhaseChange?.("settled");
      onComplete?.();
    },
  });

  // ── PHASE 01 — THE VOID (0 -> voidEnd) ─────────────────────────────────────
  // Restrained anticipation: dark Obsidian, soft warm depth ember awakens,
  // sculpture contour barely whispers into existence with zero pop or flash.
  tl.to(
    state,
    {
      emberGlowOpacity: 0.62,
      emberGlowScale: 0.92,
      emberIntensity: 1.55,
      rimIntensity: 0.72,
      envIntensity: 0.24,
      ambientIntensity: 0.05,
      vignetteOpacity: 0.76,
      duration: d.voidEnd,
      ease: "power2.inOut",
    },
    0
  );

  // ── PHASE 02 — THE MONUMENT (voidEnd -> monumentEnd) ───────────────────────
  // Monumental centered five-hand sculpture emerges from darkness.
  // Deliberate perspective camera orbit + traveling key-light sweep across
  // Ivory Ceramic, Satin Orange, and Brushed Champagne Gold finishes.
  const monDur = d.monumentEnd - d.voidEnd;
  tl.to(
    state,
    {
      camDist: fr.camZMonument,
      camAzimuth: isMobile ? 0.14 : 0.22,
      camElevation: isMobile ? -0.02 : -0.04,
      sculptureScale: fr.monumentScale,
      sculptureRx: 0.06,
      sculptureRy: 0.08,
      sculptureRz: 0.16,
      duration: monDur,
      ease: "power2.inOut",
    },
    d.voidEnd
  );

  // Light sweep travels across the sculpture form (no harsh strobe)
  tl.to(
    state,
    {
      keyAzimuth: 0.92,
      keyElevation: 0.56,
      keyIntensity: 3.15,
      envIntensity: 0.88,
      ambientIntensity: 0.14,
      rimIntensity: 1.65,
      fillIntensity: 0.36,
      emberIntensity: 2.65,
      emberGlowOpacity: 0.96,
      emberGlowScale: 1.24,
      vignetteOpacity: 0.56,
      duration: monDur,
      ease: "sine.inOut",
    },
    d.voidEnd
  );

  // ── PHASE 03 — THE CONNECTION (monumentEnd -> connectionEnd) ───────────────
  // Emotional center: sculpture pulls gracefully back with controlled rotation,
  // warm aperture halo converges behind the open center ring, and the Marathi
  // identity `बांधिलकी` whispers softly as connection builds.
  const conDur = d.connectionEnd - d.monumentEnd;
  tl.to(
    state,
    {
      camDist: fr.camZConnection,
      camAzimuth: isMobile ? 0.05 : 0.08,
      camElevation: isMobile ? 0.03 : 0.05,
      sculptureScale: fr.connectionScale,
      sculptureY: isMobile ? 0.24 : 0.28,
      sculptureRx: 0.02,
      sculptureRy: -0.04,
      sculptureRz: 0.62,
      keyAzimuth: 0.42,
      keyIntensity: 2.95,
      rimIntensity: 1.50,
      fillIntensity: 0.44,
      emberIntensity: 2.9,
      emberGlowOpacity: 1.0,
      emberGlowScale: 0.82,
      vignetteOpacity: 0.46,
      duration: conDur,
      ease: "power2.inOut",
    },
    d.monumentEnd
  );

  // Subtle lead-in for shared BANDHILKI monumental identity right at end of Phase 03
  tl.to(
    state,
    {
      titleOpacity: 1,
      duration: isMobile ? 0.42 : 0.56,
      ease: "power2.out",
    },
    d.connectionEnd - (isMobile ? 0.24 : 0.34)
  );

  // ── PHASE 04 — THE IDENTITY (connectionEnd -> identityEnd) ─────────────────
  // Shared <h1> BANDHILKI stands monumental, then smoothly transforms together
  // with the sculpture moving into its final editorial hero anchor.
  const idDur = d.identityEnd - d.connectionEnd;
  const morphStart = d.connectionEnd + idDur * (isMobile ? 0.24 : 0.28);
  const morphDur = d.identityEnd - morphStart;

  tl.to(
    state,
    {
      titleMorph: 1,
      duration: morphDur,
      ease: "power3.inOut",
    },
    morphStart
  );

  tl.to(
    state,
    {
      sculptureX: fr.settledX,
      sculptureY: fr.settledY,
      sculptureScale: fr.settledScale,
      sculptureRx: isMobile ? 0.07 : 0.10,
      sculptureRy: isMobile ? -0.09 : -0.15,
      sculptureRz: 1.12,
      camDist: fr.camZSettled,
      camAzimuth: isMobile ? 0 : -0.05,
      camElevation: 0,
      keyAzimuth: 0.62,
      keyElevation: 0.58,
      keyIntensity: 2.85,
      envIntensity: 0.88,
      rimIntensity: 1.58,
      fillIntensity: 0.36,
      emberIntensity: 2.55,
      emberGlowX: isMobile ? 50 : 75,
      emberGlowY: isMobile ? 45 : 48,
      emberGlowScale: 1.05,
      emberGlowOpacity: 0.94,
      vignetteOpacity: 0.34,
      duration: morphDur + (isMobile ? 0.14 : 0.20),
      ease: "power3.inOut",
    },
    morphStart - (isMobile ? 0.06 : 0.10)
  );

  // ── PHASE 05 — THE HERO (identityEnd -> heroEnd) ───────────────────────────
  // Final seamless settlement: sculpture decelerates smoothly into idle rest,
  // backdrop dissolves, editorial hero elements and navigation arrive together.
  const heroDur = d.heroEnd - d.identityEnd;
  tl.to(
    state,
    {
      sculptureRx: isMobile ? 0.05 : 0.08,
      sculptureRy: isMobile ? -0.06 : -0.13,
      sculptureRz: isMobile ? 1.22 : 1.25,
      backdropOpacity: 0,
      vignetteOpacity: 0.30,
      duration: heroDur,
      ease: "power3.out",
    },
    d.identityEnd
  );

  // Choreographed editorial cascade synced seamlessly around Phase 04 -> 05
  const lead = d.identityEnd - (isMobile ? 0.18 : 0.26);
  tl.to(state, { marathiReveal: 1, duration: 0.52, ease: "power3.out" }, lead);
  tl.to(state, { eyebrowReveal: 1, duration: 0.46, ease: "power3.out" }, lead + 0.08);
  tl.to(state, { taglineReveal: 1, duration: 0.52, ease: "power3.out" }, lead + 0.14);
  tl.to(state, { bodyReveal: 1, duration: 0.48, ease: "power3.out" }, lead + 0.20);
  tl.to(state, { ctaReveal: 1, duration: 0.50, ease: "power3.out" }, lead + 0.24);
  tl.to(state, { navReveal: 1, duration: 0.52, ease: "power2.out" }, lead + 0.18);
  tl.to(state, { bottomBarReveal: 1, duration: 0.48, ease: "power2.out" }, lead + 0.28);

  return tl;
}
