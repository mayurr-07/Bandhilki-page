import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import type { IntroPhase } from "../three/circleTypes";
import { BandhilkiKnotScene } from "./BandhilkiKnotScene";
import { MagneticButton } from "./MagneticButton";

interface HeroChapterProps {
  portalRoute: string;
  portalLabel: string;
  onIntroReveal?: (reveal: number) => void;
}

/**
 * CHAPTER 00 — THE OPENING
 * Split museum-poster hero framing the persistent five-hand "Circle of Belonging"
 * sculpture with zero overlap on desktop (left copy / right sculpture) and mobile
 * (headline top / complete sculpture center / symmetrical CTAs bottom).
 */
export function HeroChapter({
  portalRoute,
  portalLabel,
  onIntroReveal,
}: HeroChapterProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [heroReveal, setHeroReveal] = useState(0);

  const handleIntroState = useCallback(
    ({ reveal }: { phase: IntroPhase; reveal: number }) => {
      setHeroReveal(reveal);
      onIntroReveal?.(reveal);
    },
    [onIntroReveal]
  );

  const revealStyle = (delay: number): React.CSSProperties => {
    const local = Math.max(
      0,
      Math.min(1, (heroReveal - delay) / Math.max(0.25, 1 - delay))
    );
    const eased = 1 - Math.pow(1 - local, 3);
    return {
      opacity: eased,
      transform: `translate3d(0, ${((1 - eased) * 16).toFixed(2)}px, 0)`,
      pointerEvents: eased > 0.2 ? "auto" : "none",
    };
  };

  return (
    <section
      id="opening"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#0D0D0B] pt-20 text-[#F7F5EF] lg:pt-24"
    >
      {/* Subtle warm ember depth wash — restrained, sculptural */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 56% 52% at 68% 50%, rgba(255,104,31,0.10) 0%, rgba(185,67,23,0.03) 48%, transparent 76%)",
        }}
      />
      <div
        aria-hidden="true"
        className="bk-film-grain pointer-events-none absolute inset-0 z-0 opacity-[0.06]"
      />

      {/* Persistent Five-Hand Circle of Belonging Scene & Cinematic Preloader */}
      <BandhilkiKnotScene sectionRef={sectionRef} onIntroState={handleIntroState} />

      {/* Foreground framing content — zero overlap over sculpture */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between px-5 pb-6 pt-3 sm:px-8 lg:px-12 lg:pb-8">
        {/* Top / Left editorial column */}
        <div
          style={revealStyle(0.0)}
          className="flex flex-col gap-2 lg:my-auto lg:max-w-[44%]"
        >
          <div className="flex items-center gap-3">
            <span className="h-[1.5px] w-7 bg-[#FF681F]" aria-hidden="true" />
            <span className="bk-eyebrow text-[#F7F5EF]/75">
              Ch. 00 — Circle of Belonging
            </span>
          </div>

          <span
            lang="mr"
            className="bk-font-mr-display mt-1 text-[clamp(1.4rem,3vw,2.75rem)] leading-none text-[#FF681F]"
          >
            बांधिलकी
          </span>

          <h1 className="bk-font-display select-none font-bold uppercase leading-[0.88] tracking-[-0.045em] text-[clamp(2.6rem,6.2vw,5.8rem)] text-[#F7F5EF]">
            Band<span className="bk-stroke-light">hilki</span>
          </h1>

          <p className="bk-font-display mt-1 font-medium leading-[1.16] tracking-[-0.025em] text-[clamp(1.08rem,2.1vw,1.85rem)] text-[#F7F5EF]/95">
            Some connections <span className="text-[#FF681F]">deserve</span>
            <br />
            to be <span className="text-[#FFC247]">experienced.</span>
          </p>

          <p className="mt-2 hidden max-w-[39ch] text-sm leading-relaxed text-[#918B80] lg:block">
            Connected online. Together in life. An independent community
            experience platform turning digital presence into real rooms and
            lasting memories.
          </p>

          {/* Desktop CTAs inside left column */}
          <div
            style={revealStyle(0.18)}
            className="mt-5 hidden flex-wrap items-center gap-3 lg:flex"
          >
            <MagneticButton
              href="#meaning"
              className="bk-btn-ember"
              cursorLabel="SCROLL"
            >
              <span>Enter Story</span>
              <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
            </MagneticButton>
            <MagneticButton
              to={portalRoute}
              className="bk-btn-outline-light"
              cursorLabel="PORTAL"
            >
              <span>{portalLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>
        </div>

        {/* Bottom bar + mobile symmetrical CTAs strictly BELOW the center sculpture void */}
        <div style={revealStyle(0.24)} className="mt-auto">
          <div className="mb-4 grid grid-cols-2 gap-2.5 lg:hidden [&>div]:w-full">
            <MagneticButton
              href="#meaning"
              className="bk-btn-ember min-h-[44px] w-full justify-center !px-3 !py-3 !text-[10px] !tracking-[0.14em]"
            >
              <span>Enter Story</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </MagneticButton>
            <MagneticButton
              to={portalRoute}
              className="bk-btn-outline-light min-h-[44px] w-full justify-center !px-3 !py-3 !text-[10px] !tracking-[0.14em]"
            >
              <span>{portalLabel === "Organizer Login" ? "Login" : "Portal"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>

          <div className="flex items-center justify-between border-t border-[#F7F5EF]/10 pt-3.5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#918B80] sm:text-[10px]">
            <span lang="mr" className="bk-font-mr-body normal-case tracking-normal text-xs text-[#918B80]">
              आपली माणसं. आपल्या आठवणी.
            </span>
            <span className="hidden items-center gap-2.5 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF681F]" aria-hidden="true" />
              <span>Move cursor · Scroll to explore</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
