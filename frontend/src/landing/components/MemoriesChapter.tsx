import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useState } from "react";
import { cn } from "../../utils/cn";
import { MEMORY_PLATES, type MemoryPlate } from "../data/content";

/**
 * Interactive 3D-tilt analog contact-sheet frame.
 * Responds to pointer coordinates with restrained perspective tilt.
 */
function FilmPlate({
  plate,
  onInspect,
}: {
  plate: MemoryPlate;
  onInspect: (p: MemoryPlate) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 9 });
  };

  const handleLeave = () => setTilt({ rx: 0, ry: 0 });

  const surface =
    plate.tone === "burnt"
      ? "bg-[#B94317] text-[#F5F0E6]"
      : plate.tone === "ivory"
        ? "bg-[#F5F0E6] text-[#12110E]"
        : plate.tone === "charcoal"
          ? "bg-[#221F1A] text-[#F7F5EF]"
          : "bg-[#0D0D0B] text-[#F7F5EF]";

  return (
    <button
      type="button"
      onClick={() => onInspect(plate)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      data-cursor="VIEW"
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.rx === 0 && tilt.ry === 0 ? "transform 0.5s ease-out" : "transform 0.1s linear",
      }}
      className="group block w-full border border-[#F7F5EF]/14 bg-[#12110E] p-2.5 text-left will-change-transform sm:p-3"
    >
      {/* Top film sprockets */}
      <div className="bk-film-sprockets mb-2 opacity-80" aria-hidden="true" />

      <div className={cn("relative w-full overflow-hidden", plate.aspect, surface)}>
        {plate.src ? (
          <img
            src={plate.src}
            alt={plate.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between p-5">
            <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em] opacity-70">
              <span>{plate.frameCode}</span>
              <span>35mm Slot</span>
            </div>

            <div className="my-auto flex flex-col items-center justify-center text-center">
              <span className="mb-3 block h-[1px] w-12 bg-current opacity-40" />
              <p className="bk-font-display text-lg font-medium tracking-[-0.01em] sm:text-xl">
                {plate.caption}
              </p>
              <p className="mt-2 max-w-[200px] text-[11px] leading-relaxed opacity-65">
                {plate.note}
              </p>
            </div>

            <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] opacity-55">
              <span>Photo Slot</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF681F]" />
            </div>
          </div>
        )}
        <div
          aria-hidden="true"
          className="bk-film-grain pointer-events-none absolute inset-0 opacity-[0.09] mix-blend-overlay"
        />
      </div>

      {/* Bottom film sprockets + caption bar */}
      <div className="bk-film-sprockets mt-2 opacity-80" aria-hidden="true" />
      <div className="mt-2.5 flex items-baseline justify-between gap-3 px-0.5">
        <span className="bk-font-display text-xs font-medium uppercase tracking-[0.14em] text-[#F7F5EF]">
          {plate.caption}
        </span>
        <span className="font-mono text-[10px] text-[#FF681F]">
          {plate.frameCode}
        </span>
      </div>
    </button>
  );
}

/**
 * CHAPTER 04 — THE MEMORIES
 * Analog darkroom contact-sheet wall with interactive 3D tilt plates and
 * clickable specimen lightbox. Zero fabricated testimonials or fake event photos.
 */
export function MemoriesChapter() {
  const [selected, setSelected] = useState<MemoryPlate | null>(null);

  return (
    <section
      id="memories"
      className="relative overflow-hidden bg-[#191916] py-24 text-[#F7F5EF] sm:py-32 lg:py-40"
    >
      {/* Sweeping SVG thread connecting the darkroom wall */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          className="bk-draw-thread"
          pathLength={1}
          d="M-40 240 C 300 180, 520 520, 880 390 S 1220 560, 1480 440"
          stroke="#FF681F"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">04 / The Memories</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            Contact Sheet · Photo Slots
          </span>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <h2 className="bk-stagger-block bk-font-display text-[clamp(2.2rem,5.4vw,5.1rem)] font-medium uppercase leading-[0.94] tracking-[-0.04em]">
            Moments worth <span className="text-[#FFC247]">keeping.</span>
          </h2>
          <p className="bk-stagger-block max-w-sm text-sm leading-relaxed text-[#918B80] lg:justify-self-end">
            Space reserved for real photographs from Bandhilki gatherings. No
            stock images filling in for the real thing.
          </p>
        </div>

        {/* Staggered analog wall on desktop / clean vertical sequence on mobile */}
        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:mt-24 lg:grid-cols-12 lg:gap-7">
          {MEMORY_PLATES.map((plate) => (
            <div
              key={plate.id}
              className={cn("bk-stagger-block", plate.span, plate.offset)}
            >
              <FilmPlate plate={plate} onInspect={setSelected} />
            </div>
          ))}
        </div>
      </div>

      {/* Minimal Lightbox Specimen Modal */}
      <AnimatePresence>
        {selected ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Memory slot ${selected.frameCode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0D0D0B]/92 p-5 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "w-full border border-[#F7F5EF]/20 bg-[#191713] p-6 text-[#F7F5EF] sm:p-8",
                selected.src ? "max-w-3xl" : "max-w-lg"
              )}
            >
              <div className="flex items-center justify-between border-b border-[#F7F5EF]/14 pb-4">
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#FF681F]">
                  {selected.frameCode}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close frame inspector"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F7F5EF]/20 text-[#F7F5EF] hover:border-[#FF681F] hover:text-[#FF681F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {selected.src ? (
                <div className="mt-6 overflow-hidden border border-[#F7F5EF]/12 bg-[#0D0D0B]">
                  <img
                    src={selected.src}
                    alt={selected.alt}
                    className="max-h-[65vh] w-full object-contain"
                  />
                </div>
              ) : null}
              <h3 className="bk-font-display mt-6 text-2xl font-medium">
                {selected.caption}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#918B80]">
                {selected.note}
              </p>
              {!selected.src ? (
                <p className="mt-6 border-t border-dashed border-[#F7F5EF]/16 pt-4 font-mono text-[10px] leading-relaxed text-[#FFC247]">
                  Slot ready: set `src` on `{selected.id}` inside{" "}
                  <span className="text-[#F7F5EF]">
                    src/landing/data/content.ts
                  </span>{" "}
                  to display the approved photograph here.
                </p>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
