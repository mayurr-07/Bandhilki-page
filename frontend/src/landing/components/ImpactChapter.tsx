import { IMPACT_FACTS } from "../data/content";

/**
 * CHAPTER 07 — REAL IMPACT
 * Monumental proportional scale statement using ONLY verified facts:
 * ~2,700 registrations, 200 selected, and QR verification used successfully.
 * Visualizes the selection ratio honestly without inventing attendance counts.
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
        REAL · VERIFIED · REAL · VERIFIED
      </div>

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">07 / Real Impact</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            Verified Project Facts Only
          </span>
        </div>

        <h2 className="bk-stagger-block bk-font-display mt-12 max-w-4xl text-[clamp(2.2rem,5.4vw,5rem)] font-medium uppercase leading-[0.94] tracking-[-0.04em]">
          Not just a concept.
          <br />
          <span className="text-[#FF681F]">Tested in the real world.</span>
        </h2>

        {/* Monumental proportional bar comparing registrations vs selected */}
        <div className="bk-stagger-block mt-16 space-y-6 border-y border-[#F7F5EF]/16 py-10 sm:py-14">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-end">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
                01 / Registrations Handled
              </span>
              <p
                className="bk-font-display mt-2 text-[clamp(4rem,13vw,11rem)] font-bold leading-[0.86] tracking-[-0.055em] text-[#F7F5EF]"
                data-count={IMPACT_FACTS.registrationsValue}
                data-prefix="~"
              >
                {IMPACT_FACTS.registrationsDisplay}
              </p>
              <p className="mt-3 max-w-sm text-sm text-[#918B80]">
                Approximately 2,700 registrations handled by the platform.
                Registrations are distinct from selected participants.
              </p>
            </div>

            <div className="lg:text-right">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#FFC247]">
                02 / Selected Cohort
              </span>
              <p
                className="bk-font-display mt-2 text-[clamp(4rem,13vw,11rem)] font-bold leading-[0.86] tracking-[-0.055em] text-[#FF681F]"
                data-count={IMPACT_FACTS.selectedValue}
                data-prefix=""
              >
                {IMPACT_FACTS.selectedDisplay}
              </p>
              <p className="mt-3 max-w-sm text-sm text-[#918B80] lg:ml-auto">
                200 people selected from the registration pool. This does not
                claim that every registrant attended or every selected person
                checked in.
              </p>
            </div>
          </div>

          {/* Exact proportional visual bar: 200 vs ~2,700 */}
          <div className="pt-4">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#918B80]">
              <span>Selection Proportion</span>
              <span className="text-[#FFC247]">200 selected of ~2,700 registered</span>
            </div>
            <div className="relative h-6 w-full overflow-hidden bg-[#191713]">
              <div className="h-full w-full border border-[#F7F5EF]/15" />
              <div
                className="bk-ratio-bar absolute inset-y-0 left-0 bg-[#FF681F]"
                style={{ width: `${IMPACT_FACTS.selectionBarPct}%` }}
              />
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
              Verification &amp; check-in used successfully at the event.
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-[#918B80] sm:text-base">
              Digital QR passes were verified on-site using the Bandhilki
              scanner system, connecting online selection directly to physical
              entry.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
