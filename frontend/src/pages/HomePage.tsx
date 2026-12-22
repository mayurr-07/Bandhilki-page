import { useRef, useState } from "react";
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
 * BANDHILKI — Standalone Living Community Experience (`/`)
 *
 * Interactive 9-chapter storytelling experience with:
 * - Five-hand Circle of Belonging 3D sculpture & Exhibition Bleed hero (Chapter 00)
 * - Scroll-drifting Marathi typography & opposing marquees (Chapter 01)
 * - Interactive Online ↔ In Life drag aperture curtain (Chapter 02)
 * - Exhibition poster stack & replaceable slots (Chapter 03)
 * - 3D-tilt analog contact-sheet Memory Wall + lightbox (Chapter 04)
 * - GSAP ScrollTrigger pinned horizontal journey theater (Chapter 05)
 * - Brutalist interactive platform specification index (Chapter 06)
 * - Monumental proportional verified impact showcase (Chapter 07)
 * - Full-bleed Electric Orange magnetic finale (Chapter 08)
 */
export function HomePage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState("");
  const [introReveal, setIntroReveal] = useState(0);
  const [introActive, setIntroActive] = useState(true);

  useExperienceMotion(rootRef, setActiveChapter);

  return (
    <div ref={rootRef} className="bk-experience">
      <a
        href="#meaning"
        inert={introActive}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[130] focus:rounded-full focus:bg-[#FF681F] focus:px-5 focus:py-2.5 focus:text-xs focus:font-bold focus:uppercase focus:tracking-widest focus:text-[#0D0D0B]"
      >
        Skip to story
      </a>

      <CustomCursor />

      <Navigation activeChapter={activeChapter} introReveal={introReveal} />

      <main>
        <HeroChapter
          onIntroReveal={setIntroReveal}
          onIntroActiveChange={setIntroActive}
        />
        <div inert={introActive}>
          <MeaningChapter />
          <ConnectionChapter />
          <ExperiencesChapter />
          <MemoriesChapter />
          <ProcessChapter />
          <TechnologyChapter />
          <ImpactChapter />
          <InvitationChapter />
        </div>
      </main>

      <div inert={introActive}>
        <Footer />
      </div>
    </div>
  );
}
