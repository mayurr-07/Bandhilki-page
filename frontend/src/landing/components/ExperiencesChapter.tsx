import { ArrowUpRight, MapPin } from "lucide-react";
import { EXPERIENCE_POSTERS, type ExperiencePoster } from "../data/content";
import { MagneticButton } from "./MagneticButton";

function PosterVisual({ poster }: { poster: ExperiencePoster }) {
  if (poster.src) {
    return (
      <img
        src={poster.src}
        alt={poster.alt}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
    );
  }

  const isOrange = poster.accent === "orange";

  return (
    <div
      className={
        isOrange
          ? "relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#FF681F] p-6 text-[#0D0D0B] sm:p-10"
          : "relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F5F0E6] p-6 text-[#12110E] sm:p-10"
      }
    >
      {/* Monumental watermark numeral */}
      <span
        aria-hidden="true"
        className="bk-font-display pointer-events-none absolute -bottom-10 -right-4 select-none text-[clamp(10rem,22vw,20rem)] font-bold leading-none opacity-[0.14]"
      >
        {poster.roman}
      </span>

      <div className="relative z-10 flex items-center justify-between border-b border-current/20 pb-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
          {poster.meta}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
          Replaceable Slot
        </span>
      </div>

      {/* Expressive typographic artwork */}
      <div className="relative z-10 my-auto py-8">
        <svg viewBox="0 0 360 90" className="mb-4 h-12 w-full max-w-xs" fill="none" aria-hidden="true">
          <path
            d="M0 45 C 80 5, 140 85, 220 35 S 310 55, 360 28"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="220" cy="35" r="5" fill="currentColor" />
        </svg>
        <p lang="mr" className="bk-font-mr-display text-[clamp(2.4rem,5vw,4.2rem)] leading-none">
          बांधिलकी
        </p>
        <p className="bk-font-display mt-2 text-xs font-bold uppercase tracking-[0.28em] opacity-75">
          {poster.title}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-dashed border-current/35 pt-3 font-mono text-[10px] uppercase tracking-[0.2em]">
        <span>Community Archive</span>
        <span>Drop Approved Photo</span>
      </div>
    </div>
  );
}

/**
 * CHAPTER 03 — EXPERIENCES
 * Asymmetric exhibition poster stack on Deep Charcoal (#191713) with
 * dashed ticket-stub geometry and zero fabricated dates or histories.
 */
export function ExperiencesChapter() {
  return (
    <section
      id="experiences"
      className="relative overflow-hidden bg-[#191713] py-24 text-[#F7F5EF] sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">03 / Experiences</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            Exhibition Archive · Replaceable Photography
          </span>
        </div>

        <h2 className="bk-stagger-block bk-font-display mt-12 max-w-5xl text-[clamp(2.3rem,6vw,5.6rem)] font-medium uppercase leading-[0.92] tracking-[-0.045em]">
          From the screen
          <br />
          into <span className="bk-stroke-orange">shared rooms.</span>
        </h2>

        <div className="mt-16 space-y-20 lg:mt-24 lg:space-y-28">
          {EXPERIENCE_POSTERS.map((poster, idx) => (
            <article
              key={poster.id}
              className="bk-stagger-block group grid gap-8 border-t border-[#F7F5EF]/14 pt-10 lg:grid-cols-12 lg:items-center lg:gap-12"
            >
              {/* Poster visual — alternating left/right asymmetry */}
              <div
                className={
                  idx % 2 === 0
                    ? "aspect-[16/10] w-full overflow-hidden lg:col-span-7"
                    : "aspect-[16/10] w-full overflow-hidden lg:order-2 lg:col-span-7"
                }
              >
                <PosterVisual poster={poster} />
              </div>

              {/* Editorial caption side */}
              <div
                className={
                  idx % 2 === 0
                    ? "flex flex-col justify-between gap-6 lg:col-span-5"
                    : "flex flex-col justify-between gap-6 lg:order-1 lg:col-span-5"
                }
              >
                <div>
                  <div className="flex items-center gap-4">
                    <span className="bk-font-display text-4xl font-bold text-[#FF681F]">
                      {poster.roman}
                    </span>
                    <span className="h-[1px] flex-1 bg-[#F7F5EF]/16" aria-hidden="true" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#918B80]">
                      {poster.kicker}
                    </span>
                  </div>

                  <h3 className="bk-font-display mt-6 text-[clamp(2rem,3.6vw,3.4rem)] font-medium uppercase leading-[1.02] tracking-[-0.03em] text-[#F7F5EF]">
                    {poster.title}
                  </h3>

                  <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#FFC247]">
                    <MapPin className="h-3.5 w-3.5" />
                    {poster.subtitle}
                  </p>

                  <p className="mt-5 max-w-md text-sm leading-relaxed text-[#918B80] sm:text-base">
                    {poster.description}
                  </p>
                </div>

                <div className="pt-2">
                  <MagneticButton
                    href={poster.ctaHref}
                    className="bk-btn-outline-light"
                    cursorLabel="EXPLORE"
                  >
                    <span>{poster.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </MagneticButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
