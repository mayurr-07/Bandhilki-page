import { Ticket } from "lucide-react";
import { PROCESS_STAGES } from "../data/content";

function PassSpecimen() {
  const matrix = [
    1, 1, 1, 0, 1, 0, 1, 1, 1,
    1, 0, 1, 1, 0, 1, 1, 0, 1,
    1, 1, 1, 0, 1, 0, 1, 1, 1,
    0, 1, 0, 1, 1, 0, 0, 1, 0,
    1, 0, 1, 0, 1, 1, 1, 0, 1,
    0, 1, 1, 1, 0, 1, 0, 1, 0,
    1, 1, 1, 0, 1, 0, 1, 1, 1,
    1, 0, 1, 1, 0, 1, 1, 0, 1,
    1, 1, 1, 0, 1, 0, 1, 1, 1,
  ];
  return (
    <div className="mt-6 flex items-center gap-5 border border-dashed border-[#FF681F]/50 bg-[#191713] p-4">
      <svg
        viewBox="0 0 9 9"
        className="h-16 w-16 shrink-0"
        role="img"
        aria-label="Illustrative non-scannable pass graphic"
      >
        <rect width="9" height="9" fill="#F5F0E6" />
        {matrix.map((on, i) =>
          on ? (
            <rect
              key={i}
              x={i % 9}
              y={Math.floor(i / 9)}
              width="0.92"
              height="0.92"
              fill="#0D0D0B"
            />
          ) : null
        )}
      </svg>
      <div className="space-y-1">
        <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFC247]">
          <Ticket className="h-3 w-3" /> Illustrative Pass
        </p>
        <p className="text-xs leading-relaxed text-[#918B80]">
          Visual motif only — not a real or scannable QR ticket.
        </p>
      </div>
    </div>
  );
}

/**
 * CHAPTER 05 — HOW IT WORKS
 * Desktop (lg+): GSAP ScrollTrigger pinned horizontal storytelling sequence
 * driven seamlessly by vertical scroll, with a live orange thread scrubbing
 * across all six chapters.
 * Mobile/Tablet (<lg): Native smooth horizontal snap-scroll rail (zero hijack!).
 */
export function ProcessChapter() {
  return (
    <section
      id="process"
      className="bk-process-section relative overflow-hidden bg-[#0D0D0B] text-[#F7F5EF]"
    >
      <div className="bk-process-pin flex min-h-[auto] flex-col justify-between py-20 lg:h-screen lg:min-h-[680px] lg:py-16">
        {/* Header pinned at top of horizontal theater */}
        <div className="mx-auto w-full max-w-[1600px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
            <span className="bk-eyebrow text-[#FF681F]">05 / How It Works</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
              <span className="hidden lg:inline">Keep scrolling to traverse →</span>
              <span className="lg:hidden">Swipe horizontally →</span>
            </span>
          </div>

          <h2 className="bk-font-display mt-6 text-[clamp(2rem,4.6vw,4.2rem)] font-medium uppercase leading-[0.95] tracking-[-0.04em]">
            Six steps from <span className="bk-stroke-light">signal</span> to{" "}
            <span className="text-[#FF681F]">arrival.</span>
          </h2>
        </div>

        {/* Continuous horizontal progress thread */}
        <div className="mx-auto mt-8 w-full max-w-[1600px] px-5 sm:px-8 lg:px-12">
          <div className="relative h-[2px] w-full bg-[#F7F5EF]/12">
            <div className="bk-process-progress h-full w-full origin-left scale-x-0 bg-[#FF681F] lg:w-full" />
          </div>
        </div>

        {/* Horizontal track of 6 architectural panels */}
        <div className="bk-hide-scroll mt-8 overflow-x-auto px-5 pb-4 sm:px-8 lg:mt-10 lg:overflow-visible lg:px-12">
          <div className="bk-process-track flex w-max snap-x snap-mandatory gap-6 lg:gap-10">
            {PROCESS_STAGES.map((stage) => (
              <article
                key={stage.num}
                className="relative flex w-[82vw] max-w-[460px] shrink-0 snap-center flex-col justify-between border-l border-[#F7F5EF]/16 pl-6 pr-4 sm:w-[62vw] lg:w-[40vw] lg:max-w-[540px] lg:pl-10"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="bk-font-display text-[clamp(3.6rem,7vw,6.2rem)] font-bold leading-none tracking-[-0.05em] text-[#FF681F]">
                      {stage.num}
                    </span>
                    <span className="border border-[#F7F5EF]/20 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFC247]">
                      {stage.microTag}
                    </span>
                  </div>

                  <h3 className="bk-font-display mt-5 text-[clamp(1.9rem,3.4vw,3.1rem)] font-medium uppercase tracking-[-0.03em] text-[#F7F5EF]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 bk-font-display text-base text-[#FFC247]/90">
                    {stage.tagline}
                  </p>
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-[#918B80] sm:text-base">
                    {stage.detail}
                  </p>

                  {stage.num === "05" ? <PassSpecimen /> : null}
                </div>

                {/* Connecting orange node along bottom baseline */}
                <div className="mt-10 flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF681F]" aria-hidden="true" />
                  <span className="h-[1px] flex-1 bg-[#F7F5EF]/14" aria-hidden="true" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#918B80]">
                    Stage {stage.num} / 06
                  </span>
                </div>
              </article>
            ))}

            {/* Right breathing pad so Stage 06 frames nicely at scroll end */}
            <div className="hidden w-[10vw] shrink-0 lg:block" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
