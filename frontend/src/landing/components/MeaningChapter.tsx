/**
 * CHAPTER 01 — THE MEANING
 * Warm Ivory sculptural typography canvas where monumental Marathi lettering
 * shifts horizontally on scroll, accompanied by a bespoke woven knot mark,
 * restrained poetic copy, and opposing kinetic ribbon marquees.
 */
export function MeaningChapter() {
  const ribbonA = [
    "CONNECTION",
    "TOGETHERNESS",
    "COMMITMENT",
    "BELONGING",
    "बांधिलकी",
    "CONNECTION",
    "TOGETHERNESS",
    "COMMITMENT",
    "BELONGING",
    "बांधिलकी",
  ];
  const ribbonB = [
    "CONNECTED ONLINE",
    "TOGETHER IN LIFE",
    "आपली माणसं",
    "आपल्या आठवणी",
    "CONNECTED ONLINE",
    "TOGETHER IN LIFE",
    "आपली माणसं",
    "आपल्या आठवणी",
  ];

  return (
    <section
      id="meaning"
      className="relative overflow-hidden bg-[#F5F0E6] text-[#12110E]"
    >
      {/* Vertical signature thread entering from Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex justify-center"
      >
        <svg viewBox="0 0 24 120" className="h-20 w-6 sm:h-28" fill="none">
          <path
            className="bk-draw-thread"
            pathLength={1}
            d="M12 0 V116"
            stroke="#FF681F"
            strokeWidth="1.6"
          />
          <circle cx="12" cy="116" r="3.5" fill="#FF681F" />
        </svg>
      </div>

      <div className="mx-auto max-w-[1600px] px-5 pb-16 pt-6 sm:px-8 sm:pb-24 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#12110E]/16 pb-4">
          <span className="bk-eyebrow text-[#4F493F]">01 / The Meaning</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#4F493F]">
            Marathi · Noun · A Bond That Lasts
          </span>
        </div>

        {/* Sculptural Marathi wordmark that drifts across viewport on scroll */}
        <div className="relative overflow-hidden py-10 sm:py-16 lg:py-20">
          <h2
            lang="mr"
            className="bk-drift-right bk-font-mr-display whitespace-nowrap text-[clamp(4.4rem,22vw,20rem)] leading-[0.94] tracking-[-0.02em] text-[#12110E]"
          >
            बांधिलकी<span className="text-[#FF681F]">.</span>
          </h2>
          <p
            aria-hidden="true"
            className="bk-drift-left bk-font-display bk-stroke-dark -mt-3 whitespace-nowrap text-right text-[clamp(2.6rem,11vw,10rem)] font-bold uppercase leading-[0.9] tracking-[-0.05em] sm:-mt-6"
          >
            BOND · TIE · BELONG
          </p>
        </div>

        {/* Asymmetric editorial grid with bespoke geometric woven seal */}
        <div className="grid gap-12 border-t border-[#12110E]/16 pt-12 lg:grid-cols-[0.42fr_1fr_0.8fr] lg:gap-14 lg:pt-16">
          <div className="flex items-start justify-start">
            <svg
              viewBox="0 0 180 180"
              className="h-32 w-32 sm:h-40 sm:w-40"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="90" cy="90" r="82" stroke="#12110E" strokeOpacity="0.16" />
              <path
                className="bk-draw-thread"
                pathLength={1}
                d="M28 90 C 28 32, 108 32, 108 90 C 108 148, 152 148, 152 90"
                stroke="#FF681F"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                className="bk-draw-thread"
                pathLength={1}
                d="M152 90 C 152 32, 72 32, 72 90 C 72 148, 28 148, 28 90"
                stroke="#12110E"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="90" cy="90" r="6" fill="#FF681F" />
            </svg>
          </div>

          <div className="bk-stagger-block space-y-6">
            <p className="bk-font-display text-[clamp(1.75rem,3.6vw,3.1rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#12110E]">
              Not just a word.
              <br />
              Not just a gathering.
              <br />
              <span className="text-[#B94317]">
                A connection that asks you to show up.
              </span>
            </p>
            <p className="max-w-lg text-sm leading-[1.75] text-[#4F493F] sm:text-base">
              Some bonds begin as a comment, a joke, or a shared moment on a
              screen. Bandhilki exists for the moment those invisible threads
              become real presence, shared laughter, and collective memory.
            </p>
          </div>

          <ol className="bk-stagger-block divide-y divide-[#12110E]/16 border-y border-[#12110E]/16 lg:self-end">
            {[
              ["01", "Connection", "Turning distant handles into familiar faces."],
              ["02", "Togetherness", "Holding space where a room breathes as one."],
              ["03", "Commitment", "Staying connected long after the lights come on."],
            ].map(([n, title, line]) => (
              <li
                key={n}
                className="grid grid-cols-[2rem_1fr] items-baseline gap-3 py-4"
              >
                <span className="font-mono text-[11px] font-semibold text-[#FF681F]">
                  {n}
                </span>
                <div>
                  <h3 className="bk-font-display text-sm font-bold uppercase tracking-[0.14em] text-[#12110E]">
                    {title}
                  </h3>
                  <p className="mt-1 text-xs text-[#4F493F] sm:text-sm">{line}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Opposing kinetic typography marquee strip */}
      <div
        className="bk-marquee-wrap overflow-hidden border-y border-[#12110E]/15 bg-[#12110E] py-4 text-[#F5F0E6]"
        aria-hidden="true"
      >
        <div className="bk-marquee-track-left flex items-center gap-10">
          {ribbonA.map((word, i) => (
            <span
              key={`a-${i}`}
              className="flex shrink-0 items-center gap-10 bk-font-display text-sm font-semibold uppercase tracking-[0.26em] sm:text-base"
            >
              <span className={word === "बांधिलकी" ? "bk-font-mr-body text-[#FF681F]" : ""}>
                {word}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF681F]" />
            </span>
          ))}
        </div>
        <div className="bk-marquee-track-right mt-2.5 flex items-center gap-10 text-[#918B80]">
          {ribbonB.map((word, i) => (
            <span
              key={`b-${i}`}
              className="flex shrink-0 items-center gap-10 bk-font-display text-xs font-medium uppercase tracking-[0.28em] sm:text-sm"
            >
              <span>{word}</span>
              <span className="h-[1px] w-6 bg-[#FFC247]/60" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
