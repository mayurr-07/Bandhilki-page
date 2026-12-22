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
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(8, Math.min(92, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      id="connection"
      className="relative overflow-hidden bg-[#0D0D0B] text-[#F7F5EF]"
    >
      <div className="mx-auto max-w-[1600px] px-5 pt-20 sm:px-8 sm:pt-28 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F5EF]/14 pb-4">
          <span className="bk-eyebrow text-[#FF681F]">02 / The Connection</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#918B80]">
            Interactive Curtain · Drag Across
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
            Drag the orange thread across the frame to move from digital signal
            into real-world presence.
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
        className="relative h-[62vh] min-h-[420px] max-h-[680px] w-full cursor-ew-resize select-none overflow-hidden touch-none border-y border-[#F7F5EF]/14"
      >
        {/* BACK LAYER — "IN LIFE" (Warm Ivory + Electric Orange humanity) */}
        <div className="absolute inset-0 flex flex-col justify-between bg-[#F5F0E6] p-6 text-[#12110E] sm:p-12 lg:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-8%] top-1/2 h-[65vmin] w-[65vmin] -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,104,31,0.52) 0%, rgba(255,194,71,0.28) 42%, transparent 72%)",
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="bk-eyebrow text-[#B94317]">Layer B · In Real Life</span>
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#4F493F]">
              Presence · Voice · Memory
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

          <div className="relative z-10 flex items-end justify-between text-xs text-[#4F493F] sm:text-sm">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
              Bandhilki Experience
            </span>
            <span className="max-w-xs text-right">
              Shared rooms turn online communities into bonds worth keeping.
            </span>
          </div>
        </div>

        {/* FRONT CLIPPED LAYER — "ONLINE" (Cold architectural wireframe grid) */}
        <div
          className="absolute inset-0 flex flex-col justify-between bg-[#0D0D0B] p-6 text-[#F7F5EF] sm:p-12 lg:p-16"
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

          <div className="relative z-10 flex items-center justify-between">
            <span className="bk-eyebrow text-[#918B80]">Layer A · Online Signal</span>
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#918B80]">
              Feed · Click · Handle
            </span>
          </div>

          <div className="relative z-10 my-auto">
            <p className="bk-font-display bk-stroke-light text-[clamp(3.2rem,12.5vw,11.5rem)] font-bold uppercase leading-[0.86] tracking-[-0.055em]">
              Online
            </p>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.26em] text-[#918B80] sm:text-sm">
              01 / Screen to screen · Distant pixels
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between text-xs text-[#918B80] sm:text-sm">
            <span className="max-w-xs">
              Communities begin online — sparked by shared culture, humour, and
              everyday conversation.
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em]">
              Shreeman Legend Origin Context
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
