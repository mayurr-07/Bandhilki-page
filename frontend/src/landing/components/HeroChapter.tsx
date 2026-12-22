import { ArrowDown } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import type { IntroPhase } from "../three/circleTypes";
import { BandhilkiKnotScene, type HeroDomRefs } from "./BandhilkiKnotScene";
import { MagneticButton } from "./MagneticButton";

interface HeroChapterProps {
  onIntroReveal?: (reveal: number) => void;
  onIntroActiveChange?: (active: boolean) => void;
}

/**
 * CHAPTER 00 — THE OPENING ("The Exhibition Bleed")
 * Asymmetric museum-poster composition breaking the conventional 50/50 split:
 * - Sculptural mass dominates the right two-thirds and bleeds subtly past the right edge.
 * - Top-left editorial placard annotates Chapter 00 & `बांधिलकी` with restraint.
 * - Monumental shared `<h1>BANDHILKI</h1>` & primary editorial headline command the
 *   deep dark negative space opposite the sculpture.
 * - Bottom hairline rail anchors supporting copy, gallery CTA, and Marathi signature.
 */
export function HeroChapter({
  onIntroReveal,
  onIntroActiveChange,
}: HeroChapterProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const marathiRef = useRef<HTMLSpanElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const desktopCtasRef = useRef<HTMLDivElement | null>(null);
  const mobileCtasRef = useRef<HTMLDivElement | null>(null);
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
  const emberBgRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const foregroundRef = useRef<HTMLDivElement | null>(null);

  const [introActive, setIntroActive] = useState(true);

  const domRefs: HeroDomRefs = useMemo(
    () => ({
      title: titleRef,
      marathi: marathiRef,
      eyebrow: eyebrowRef,
      tagline: taglineRef,
      body: bodyRef,
      desktopCtas: desktopCtasRef,
      mobileCtas: mobileCtasRef,
      bottomBar: bottomBarRef,
      emberBg: emberBgRef,
      backdrop: backdropRef,
      foreground: foregroundRef,
    }),
    []
  );

  const handleIntroState = useCallback(
    ({ phase, reveal }: { phase: IntroPhase; reveal: number }) => {
      const active = phase !== "settled" && phase !== "fallback";
      setIntroActive(active);
      onIntroReveal?.(reveal);
      onIntroActiveChange?.(active);
    },
    [onIntroReveal, onIntroActiveChange]
  );

  return (
    <section
      id="opening"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#0D0D0B] pt-20 text-[#F5F0E6] lg:pt-24"
    >
      {/* Solid Obsidian intro backdrop sits beneath sculpture canvas during intro */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[70] bg-[#0D0D0B]"
        style={{ opacity: 0 }}
      />

      {/* Controlled warm amber illumination behind the open central aperture */}
      <div
        ref={emberBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 will-change-[transform,opacity]"
        style={{
          background:
            "radial-gradient(ellipse 58% 62% at 75% 48%, rgba(255,104,31,0.16) 0%, rgba(185,67,23,0.05) 44%, transparent 74%)",
        }}
      />

      {/* Subtle architectural margin hairline echoing the Bandhilki Thread */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-6 top-20 z-[1] hidden w-[1px] bg-gradient-to-b from-[#F5F0E6]/10 via-[#F5F0E6]/5 to-transparent lg:left-12 lg:block"
      />

      {/* Subtle editorial static grain */}
      <div
        aria-hidden="true"
        className="bk-film-grain pointer-events-none absolute inset-0 z-0 opacity-[0.055]"
      />

      {/* Persistent Five-Hand Circle of Belonging Scene & Master Timeline */}
      <BandhilkiKnotScene
        sectionRef={sectionRef}
        domRefs={domRefs}
        onIntroState={handleIntroState}
      />

      {/* Foreground asymmetric editorial composition */}
      <div
        ref={foregroundRef}
        className={`relative mx-auto flex w-full max-w-[1680px] flex-1 flex-col justify-between px-5 pb-6 pt-3 sm:px-8 lg:px-14 lg:pb-8 lg:pt-5 ${
          introActive ? "z-[90] pointer-events-none" : "z-10"
        }`}
      >
        {/* Top-left subtle museum placard annotation */}
        <div className="flex items-start justify-between lg:pl-4">
          <div className="flex flex-col gap-1.5">
            <div
              ref={eyebrowRef}
              className="flex items-center gap-3 will-change-[transform,opacity]"
            >
              <span className="h-[1px] w-6 bg-[#FF681F]" aria-hidden="true" />
              <span className="font-mono text-[9.5px] uppercase tracking-[0.28em] text-[#F5F0E6]/62 sm:text-[10px]">
                00 · A Community Experience
              </span>
            </div>
            <span
              ref={marathiRef}
              lang="mr"
              className="bk-font-mr-display text-[clamp(1.35rem,2.4vw,2.15rem)] leading-none text-[#FF681F] will-change-[transform,opacity]"
            >
              बांधिलकी
            </span>
          </div>

          {/* Clean open right margin on desktop */}
          <span aria-hidden="true" className="hidden lg:inline-block" />
        </div>

        {/* Monumental mid-left exhibition typography opposite the bleeding sculpture */}
        <div className="flex flex-col gap-3 lg:my-auto lg:max-w-[50%] lg:pl-4 lg:pt-4">
          {/* Single shared monumental -> hero <h1> (zero duplicate title) */}
          <h1
            ref={titleRef}
            className="bk-font-display w-fit select-none font-bold uppercase leading-[0.84] tracking-[-0.052em] text-[clamp(2.85rem,6.9vw,6.9rem)] text-[#F5F0E6] will-change-[transform,opacity]"
          >
            Band<span className="bk-stroke-light">hilki</span>
          </h1>

          {/* Primary editorial headline — high-contrast rhythm */}
          <p
            ref={taglineRef}
            className="bk-font-display mt-1 hidden font-medium leading-[1.04] tracking-[-0.032em] text-[clamp(1.9rem,3.35vw,3.25rem)] text-[#F5F0E6]/96 will-change-[transform,opacity] lg:block"
          >
            Some connections
            <br />
            deserve to be{" "}
            <span className="font-normal text-[#FF681F]">experienced.</span>
          </p>
        </div>

        {/* Bottom architectural rail: supporting copy + minimal gallery CTAs + Marathi whisper */}
        <div className="mt-auto lg:pl-4">
          {/* Desktop editorial bottom rail — breaks stacked-card symmetry */}
          <div
            ref={bottomBarRef}
            className="flex flex-col gap-4 pt-3 will-change-[transform,opacity] lg:flex-row lg:items-end lg:justify-between lg:border-t lg:border-[#F5F0E6]/12 lg:pt-5"
          >
            {/* Mobile lower editorial block strictly beneath the unclipped sculpture */}
            <div className="mb-0.5 lg:hidden">
              <p className="bk-font-display font-medium leading-[1.08] tracking-[-0.028em] text-[clamp(1.38rem,5.4vw,1.8rem)] text-[#F5F0E6]/96">
                Some connections deserve
                <br />
                to be <span className="text-[#FF681F]">experienced.</span>
              </p>
              <p className="mt-2 max-w-[36ch] text-[12.5px] leading-relaxed text-[#918B80]">
                Where people who know each other online finally share a room.
              </p>
            </div>

            <p
              ref={bodyRef}
              className="hidden max-w-[36ch] text-[13.5px] leading-[1.58] text-[#918B80] will-change-[transform,opacity] lg:block"
            >
              Where people who know each other online finally share a room.
            </p>

            {/* Mobile 44px primary CTA — inert until settled */}
            <div
              ref={mobileCtasRef}
              inert={introActive}
              className="w-full will-change-[transform,opacity] lg:hidden [&>div]:w-full"
            >
              <MagneticButton
                href="#meaning"
                className="bk-btn-ember min-h-[44px] w-full justify-center !px-4 !py-3 !text-[10.5px] !tracking-[0.18em]"
              >
                <span>Enter Story</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </MagneticButton>
            </div>

            {/* Desktop gallery CTA — inert until settled */}
            <div
              ref={desktopCtasRef}
              inert={introActive}
              className="hidden items-center will-change-[transform,opacity] lg:flex"
            >
              <MagneticButton
                href="#meaning"
                className="bk-btn-ember !px-7 !py-3.5 !text-[10.5px] !tracking-[0.2em]"
                cursorLabel="SCROLL"
              >
                <span>Enter Story</span>
                <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
              </MagneticButton>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#F5F0E6]/10 pt-3 font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#918B80] lg:justify-end lg:border-t-0 lg:pt-0">
              <span
                lang="mr"
                className="bk-font-mr-body normal-case tracking-normal text-xs text-[#918B80]"
              >
                आपली माणसं. आपल्या आठवणी.
              </span>
              <span className="hidden h-3 w-[1px] bg-[#F5F0E6]/18 xl:inline-block" aria-hidden="true" />
              <span className="hidden items-center gap-2 xl:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF681F]" aria-hidden="true" />
                <span>Scroll</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}