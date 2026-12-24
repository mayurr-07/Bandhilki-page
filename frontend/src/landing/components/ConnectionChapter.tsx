import { MoveHorizontal } from "lucide-react";
import { useCallback, useRef, useState } from "react";

/**
 * CHAPTER 02 — THE CONNECTION
 * Unforgettable interactive Aperture Curtain!
 * Visitors drag horizontally (mouse, touch, or keyboard range slider) to wipe
 * from cold digital signals ("ONLINE") into warm human togetherness ("IN LIFE").
 */
export function ConnectionChapter() {
  const [split, setSplit] = useState(52);
  const draggingRef = useRef<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(8, Math.min(92, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic/unsupported pointers
    }
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture was already released
    }
  };

  const showInLifeLeftLabels = split <= 22;
  const showInLifeRightLabels = split < 82;
  const showOnlineLeftLabels = split > 18;
  const showOnlineRightLabels = split >= 78;

  return (
    <section
      id="connection"
      className="relative overflow-hidden bg-[#0D0D0B] text-[#F7F5EF]"
    >
      <div className="mx-auto max-w-[1600px] px-5 pt-20 sm:px-8 sm:pt-28 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">02 / The Connection</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            Drag to compare
          </span>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-6 pb-10 sm:mt-12 lg:flex-row lg:items-end">
          <h2 className="bk-stagger-block bk-font-display max-w-4xl text-[clamp(2.1rem,5.2vw,4.8rem)] font-medium uppercase leading-[0.95] tracking-[-0.04em]">
            Online is where it <span className="bk-stroke-light">starts.</span>
            <br />
            Real life is where it{" "}
            <span className="text-[#FF681F]">lives.</span>
          </h2>
          <p className="bk-stagger-block max-w-sm text-sm leading-relaxed text-[#918B80]">
            Drag across to move from screen to room.
          </p>
        </div>
      </div>

      {/* Full-bleed interactive wipe stage */}
      <div
        ref={stageRef}
        data-cursor="DRAG"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        className="relative h-[62vh] min-h-[420px] max-h-[680px] w-full cursor-ew-resize select-none overflow-hidden touch-none border-y border-[#F7F5EF]/14"
      >
        {/* BACK LAYER — "IN LIFE" (Warm Ivory + Electric Orange humanity) */}
        <div
          data-layer="in-life"
          className="absolute inset-0 z-0 isolate flex flex-col justify-between bg-[#F5F0E6] p-6 text-[#12110E] sm:p-12 lg:p-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-8%] top-1/2 h-[65vmin] w-[65vmin] -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,104,31,0.52) 0%, rgba(255,194,71,0.28) 42%, transparent 72%)",
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <span
              className={`bk-eyebrow text-[#B94317] transition-opacity duration-200 ${
                showInLifeLeftLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              In Person
            </span>
            <span
              className={`font-mono text-[11px] uppercase tracking-[0.22em] text-[#4F493F] transition-opacity duration-200 ${
                showInLifeRightLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Voices · Faces · One Room
            </span>
          </div>

          <div className="relative z-10 my-auto text-right">
            <p className="bk-font-display text-[clamp(3.2rem,12.5vw,11.5rem)] font-bold uppercase leading-[0.86] tracking-[-0.055em] text-[#12110E]">
              In <span className="text-[#FF681F]">life</span>
            </p>
            <p lang="mr" className="bk-font-mr-display mt-3 text-[clamp(1.6rem,4vw,3.4rem)] text-[#B94317]">
              आपली माणसं. आपल्या आठवणी.
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-4 text-xs text-[#4F493F] sm:text-sm">
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.22em] transition-opacity duration-200 ${
                showInLifeLeftLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Bandhilki
            </span>
            <span
              className={`max-w-xs text-right transition-opacity duration-200 ${
                showInLifeRightLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Real conversations change how people know each other.
            </span>
          </div>
        </div>

        {/* FRONT CLIPPED LAYER — "ONLINE" (Cold architectural wireframe grid) */}
        <div
          data-layer="online"
          className="absolute inset-0 z-10 flex flex-col justify-between bg-[#0D0D0B] p-6 text-[#F7F5EF] sm:p-12 lg:p-16"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          {/* Architectural coordinate grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(rgba(247,245,239,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(247,245,239,0.22) 1px, transparent 1px)",
              backgroundSize: "54px 54px",
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <span
              className={`bk-eyebrow text-[#918B80] transition-opacity duration-200 ${
                showOnlineLeftLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Online
            </span>
            <span
              className={`font-mono text-[11px] uppercase tracking-[0.22em] text-[#918B80] transition-opacity duration-200 ${
                showOnlineRightLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Comments · Handles · Distance
            </span>
          </div>

          <div className="relative z-10 my-auto">
            <p className="bk-font-display bk-stroke-light text-[clamp(3.2rem,12.5vw,11.5rem)] font-bold uppercase leading-[0.86] tracking-[-0.055em]">
              Online
            </p>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.26em] text-[#918B80] sm:text-sm">
              Screen to screen
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-4 text-xs text-[#918B80] sm:text-sm">
            <span
              className={`max-w-xs transition-opacity duration-200 ${
                showOnlineLeftLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Started around the Shreeman Legend community — built to go beyond
              the comment section.
            </span>
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.22em] transition-opacity duration-200 ${
                showOnlineRightLabels ? "opacity-100" : "opacity-0"
              }`}
            >
              Origin
            </span>
          </div>
        </div>

        {/* Orange Signature Curtain Handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-20 flex -translate-x-1/2 items-center"
          style={{ left: `${split}%` }}
        >
          <div className="h-full w-[2px] bg-[#FF681F] shadow-[0_0_24px_rgba(255,104,31,0.55)]" />
          <div className="absolute left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#0D0D0B] bg-[#FF681F] text-[#0D0D0B] shadow-xl">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Keyboard-accessible range control for screen readers & keyboard nav */}
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#918B80]">
          Online
        </span>
        <input
          type="range"
          min={8}
          max={92}
          value={Math.round(split)}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Drag to reveal transition from online to real life"
          className="h-[2px] w-full max-w-md cursor-pointer appearance-none bg-[#F7F5EF]/20 accent-[#FF681F]"
        />
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF681F]">
          In Life
        </span>
      </div>
    </section>
  );
}
