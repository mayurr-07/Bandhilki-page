import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "../../utils/cn";
import { TECH_CAPABILITIES } from "../data/content";
import { MagneticButton } from "./MagneticButton";

interface TechnologyChapterProps {
  portalRoute: string;
  portalLabel: string;
}

/**
 * CHAPTER 06 — THE TECHNOLOGY BEHIND THE EXPERIENCE
 * Brutalist editorial specification index on Warm Ivory (#F5F0E6).
 * Selecting or hovering any row illuminates the Electric Orange marker and
 * swaps the architectural blueprint panel reflecting real platform capabilities.
 */
export function TechnologyChapter({
  portalRoute,
  portalLabel,
}: TechnologyChapterProps) {
  const [activeId, setActiveId] = useState(TECH_CAPABILITIES[0].id);
  const current =
    TECH_CAPABILITIES.find((item) => item.id === activeId) ?? TECH_CAPABILITIES[0];

  return (
    <section
      id="technology"
      className="relative overflow-hidden bg-[#F5F0E6] py-24 text-[#12110E] sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bk-stagger-block flex flex-wrap items-center justify-between gap-4 border-b border-[#12110E]/16 pb-4">
          <span className="bk-eyebrow text-[#4F493F]">
            06 / The Technology Behind The Experience
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#4F493F]">
            Real Platform Capabilities
          </span>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <h2 className="bk-stagger-block bk-font-display text-[clamp(2.2rem,5.2vw,4.9rem)] font-medium uppercase leading-[0.94] tracking-[-0.04em] text-[#12110E]">
            Warmth in front.
            <br />
            <span className="text-[#B94317]">Precision</span> underneath.
          </h2>
          <p className="bk-stagger-block max-w-md text-sm leading-relaxed text-[#4F493F] lg:justify-self-end">
            Every human moment is supported by quiet operational engineering —
            authentic workflows wired to the live Bandhilki backend, never
            embellished with invented specs.
          </p>
        </div>

        {/* Interactive index + dark architectural blueprint console */}
        <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-14">
          <div
            role="tablist"
            aria-label="Platform capabilities"
            className="divide-y divide-[#12110E]/16 border-y border-[#12110E]/16"
          >
            {TECH_CAPABILITIES.map((cap) => {
              const isActive = cap.id === activeId;
              return (
                <button
                  key={cap.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveId(cap.id)}
                  onFocus={() => setActiveId(cap.id)}
                  onClick={() => setActiveId(cap.id)}
                  data-cursor="SPEC"
                  className={cn(
                    "group relative flex w-full items-center justify-between gap-4 py-6 text-left transition-colors sm:py-7",
                    isActive ? "text-[#12110E]" : "text-[#4F493F] hover:text-[#12110E]"
                  )}
                >
                  {/* Sweeping active orange indicator */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute bottom-0 left-0 h-[2px] bg-[#FF681F] transition-all duration-300",
                      isActive ? "w-full" : "w-0"
                    )}
                  />

                  <span className="flex items-baseline gap-5">
                    <span
                      className={cn(
                        "font-mono text-xs transition-colors",
                        isActive ? "text-[#FF681F]" : "text-[#918B80]"
                      )}
                    >
                      {cap.num}
                    </span>
                    <span className="bk-font-display text-xl font-medium uppercase tracking-[-0.02em] sm:text-3xl">
                      {cap.name}
                    </span>
                  </span>

                  <ArrowRight
                    className={cn(
                      "h-5 w-5 shrink-0 transition-transform duration-300",
                      isActive ? "translate-x-0 text-[#FF681F]" : "-translate-x-2 opacity-30"
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Dark architectural blueprint readout */}
          <div className="bg-[#0D0D0B] p-6 text-[#F7F5EF] sm:p-10 lg:sticky lg:top-28">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-[#F7F5EF]/14 pb-4">
                  <span className="font-mono text-xs text-[#FF681F]">
                    SYSTEM {current.num} / 05
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#918B80]">
                    {current.flowLabel}
                  </span>
                </div>

                {/* Node pipeline diagram */}
                <div className="flex flex-wrap items-center gap-2 py-2">
                  {current.flowNodes.map((node, i) => (
                    <div key={node} className="flex items-center gap-2">
                      <span
                        className={cn(
                          "border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]",
                          i === current.flowNodes.length - 1
                            ? "border-[#FF681F] bg-[#FF681F]/15 text-[#FFC247]"
                            : "border-[#F7F5EF]/20 text-[#F7F5EF]"
                        )}
                      >
                        {node}
                      </span>
                      {i < current.flowNodes.length - 1 ? (
                        <span className="h-[1px] w-4 bg-[#FF681F]" aria-hidden="true" />
                      ) : null}
                    </div>
                  ))}
                </div>

                <h3 className="bk-font-display text-2xl font-medium uppercase leading-tight text-[#F7F5EF]">
                  {current.name}
                </h3>
                <p className="text-sm leading-relaxed text-[#918B80]">
                  {current.summary}
                </p>

                <ul className="space-y-2.5 border-t border-[#F7F5EF]/14 pt-5">
                  {current.architecture.map((line) => (
                    <li
                      key={line}
                      className="flex items-start gap-2.5 text-sm text-[#F7F5EF]/88"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FF681F]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3">
                  <MagneticButton
                    to={portalRoute}
                    className="bk-btn-ember"
                    cursorLabel="PORTAL"
                  >
                    <span>{portalLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </MagneticButton>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
