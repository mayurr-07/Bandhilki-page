import { useMemo, useRef, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useExperienceMotion } from "../landing/animations/useExperienceMotion";
import { ConnectionChapter } from "../landing/components/ConnectionChapter";
import { CustomCursor } from "../landing/components/CustomCursor";
import { ExperiencesChapter } from "../landing/components/ExperiencesChapter";
import { Footer } from "../landing/components/Footer";
import { HeroChapter } from "../landing/components/HeroChapter";
import { ImpactChapter } from "../landing/components/ImpactChapter";
import { InvitationChapter } from "../landing/components/InvitationChapter";
import { MeaningChapter } from "../landing/components/MeaningChapter";
import { MemoriesChapter } from "../landing/components/MemoriesChapter";
import { Navigation } from "../landing/components/Navigation";
import { ProcessChapter } from "../landing/components/ProcessChapter";
import { TechnologyChapter } from "../landing/components/TechnologyChapter";
import "../landing/styles/landing.css";

/**
 * BANDHILKI — Complete Creative Redesign (`/`)
 *
 * Interactive 9-chapter storytelling experience with:
 * - Custom Three.js 3D woven Bandhilki Thread sculpture (Chapter 00)
 * - Scroll-drifting Marathi typography & opposing marquees (Chapter 01)
 * - Interactive Online ↔ In Life drag aperture curtain (Chapter 02)
 * - Exhibition poster stack & replaceable slots (Chapter 03)
 * - 3D-tilt analog contact-sheet Memory Wall + lightbox (Chapter 04)
 * - GSAP ScrollTrigger pinned horizontal journey theater (Chapter 05)
 * - Brutalist interactive platform specification index (Chapter 06)
 * - Monumental proportional verified impact showcase (Chapter 07)
 * - Full-bleed Electric Orange magnetic finale (Chapter 08)
 *
 * Preserves all existing authenticated routes, auth store, backend APIs,
 * dashboard, scanner, and single-file Vite build untouched.
 */
export function HomePage() {
  const { isAuthenticated, admin, isHydrated } = useAuthStore();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState("");
  const [introReveal, setIntroReveal] = useState(0);

  const portalRoute = useMemo(() => {
    if (!isHydrated || !isAuthenticated) return "/login";
    return admin?.role === "scanner" ? "/scanner" : "/dashboard";
  }, [isHydrated, isAuthenticated, admin]);

  const portalLabel = useMemo(() => {
    if (isHydrated && isAuthenticated) {
      return admin?.role === "scanner" ? "Open Scanner" : "Open Dashboard";
    }
    return "Organizer Login";
  }, [isHydrated, isAuthenticated, admin]);

  useExperienceMotion(rootRef, setActiveChapter);

  return (
    <div ref={rootRef} className="bk-experience">
      <a
        href="#meaning"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[130] focus:rounded-full focus:bg-[#FF681F] focus:px-5 focus:py-2.5 focus:text-xs focus:font-bold focus:uppercase focus:tracking-widest focus:text-[#0D0D0B]"
      >
        Skip to story
      </a>

      <CustomCursor />

      <Navigation
        portalRoute={portalRoute}
        portalLabel={portalLabel}
        activeChapter={activeChapter}
        introReveal={introReveal}
      />

      <main>
        <HeroChapter
          portalRoute={portalRoute}
          portalLabel={portalLabel}
          onIntroReveal={setIntroReveal}
        />
        <MeaningChapter />
        <ConnectionChapter />
        <ExperiencesChapter />
        <MemoriesChapter />
        <ProcessChapter />
        <TechnologyChapter portalRoute={portalRoute} portalLabel={portalLabel} />
        <ImpactChapter />
        <InvitationChapter portalRoute={portalRoute} portalLabel={portalLabel} />
      </main>

      <Footer portalRoute={portalRoute} portalLabel={portalLabel} />
    </div>
  );
}
