import { IMPACT_FACTS } from "../data/content";

/**
 * CHAPTER 07 — REAL IMPACT
 * Monumental scale statement using verified figures:
 * ~10,000 registrations, 200 selected, and QR verification used at the event.
 */
export function ImpactChapter() {
  return (
    <section
      id="impact"
      className="relative overflow-hidden bg-[#0D0D0B] py-24 text-[#F7F5EF] sm:py-32 lg:py-40"
    >
      {/* Subtle ghosted horizontal backdrop */}
      <div
        aria-hidden="true"
        className="bk-drift-left bk-font-display bk-stroke-light pointer-events-none absolute -top-10 left-0 select-none whitespace-nowrap text-[clamp(8rem,22vw,20rem)] font-bold uppercase leading-none opacity-[0.06]"
      >
        FIRST EVENT · NUMBERS · FIRST EVENT
      </div>

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">07 / Real Impact</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            First Event Numbers
          </span>
        </div>

        <h2 className="bk-stagger-block bk-font-display mt-12 max-w-4xl text-[clamp(2.2rem,5.4vw,5rem)] font-medium uppercase leading-[0.94] tracking-[-0.04em]">
          Built and run
          <br />
          <span className="text-[#FF681F]">for real.</span>
        </h2>

        {/* Monumental stats comparing registrations vs selected */}
        <div className="bk-stagger-block mt-16 border-y border-[#F7F5EF]/16 py-10 sm:py-14">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-end">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
                01 / Registrations
              </span>
              <p
                className="bk-font-display mt-2 text-[clamp(4rem,13vw,11rem)] font-bold leading-[0.86] tracking-[-0.055em] text-[#F7F5EF]"
                data-count={IMPACT_FACTS.registrationsValue}
                data-prefix="~"
              >
                {IMPACT_FACTS.registrationsDisplay}
              </p>
              <p className="mt-3 max-w-sm text-sm text-[#918B80]">
                Registrations received for the event.
              </p>
            </div>

            <div className="lg:text-right">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#FFC247]">
                02 / Selected
              </span>
              <p
                className="bk-font-display mt-2 text-[clamp(4rem,13vw,11rem)] font-bold leading-[0.86] tracking-[-0.055em] text-[#FF681F]"
                data-count={IMPACT_FACTS.selectedValue}
                data-prefix=""
              >
                {IMPACT_FACTS.selectedDisplay}
              </p>
              <p className="mt-3 max-w-sm text-sm text-[#918B80] lg:ml-auto">
                Participants selected from the pool. Separate from total
                attendance.
              </p>
            </div>
          </div>
        </div>

        {/* Third verified milestone: QR verification */}
        <div className="bk-stagger-block grid gap-6 border-b border-[#F7F5EF]/16 py-12 lg:grid-cols-[0.45fr_1fr] lg:items-center">
          <p className="bk-font-display text-[clamp(4.2rem,11vw,8.5rem)] font-bold leading-none tracking-[-0.05em] text-[#FFC247]">
            QR
          </p>
          <div className="space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#FF681F]">
              03 / Event Entry Verification
            </p>
            <h3 className="bk-font-display text-2xl font-medium uppercase sm:text-4xl">
              On-site QR check-in used at the event.
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-[#918B80] sm:text-base">
              Selected guests checked in at the venue with digital QR passes
              verified through the Bandhilki scanner.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
