import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";
import { BRAND_LINKS, CHAPTER_NAV } from "../data/content";
import { BandhilkiWordmark } from "./BandhilkiWordmark";

interface NavigationProps {
  portalRoute: string;
  portalLabel: string;
  activeChapter: string;
  introReveal?: number;
}

/**
 * Architectural top navigation + vertical edge chapter progress rail +
 * full-screen editorial index drawer.
 */
export function Navigation({ portalRoute, portalLabel, activeChapter, introReveal = 1 }: NavigationProps) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 60);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(100, (y / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const currentMeta = CHAPTER_NAV.find((c) => c.id === activeChapter);

  const headerHidden = introReveal <= 0.25;

  return (
    <>
      {/* Continuous signature orange viewport scroll-thread along top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2px] bg-[#F7F5EF]/8"
      >
        <div
          className="h-full bg-[#FF681F] transition-[width] duration-75 ease-out"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <header
        inert={headerHidden}
        style={{
          opacity: introReveal,
          pointerEvents: headerHidden ? "none" : "auto",
        }}
        className={cn(
          "fixed inset-x-0 top-[2px] z-[80] transition-[background-color,border-color] duration-300",
          scrolled
            ? "border-b border-[#F7F5EF]/10 bg-[#0D0D0B]/80 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 sm:h-20 sm:px-8 lg:px-12">
          <a href="#opening" aria-label="Bandhilki — Back to opening" data-cursor="TOP">
            <BandhilkiWordmark tone="dark" size="sm" />
          </a>

          {/* Center live chapter indicator on desktop */}
          <div className="hidden items-center gap-6 lg:flex">
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#918B80]">
              {currentMeta ? (
                <>
                  <span className="text-[#FF681F]">{currentMeta.num}</span> / {currentMeta.label}
                </>
              ) : (
                <>
                  <span className="text-[#FF681F]">00</span> / Opening
                </>
              )}
            </span>
            <span className="h-3 w-[1px] bg-[#F7F5EF]/20" aria-hidden="true" />
            <nav aria-label="Primary chapters" className="flex items-center gap-6">
              {["meaning", "experiences", "process", "technology"].map((id) => {
                const item = CHAPTER_NAV.find((c) => c.id === id)!;
                const active = activeChapter === id;
                return (
                  <a
                    key={id}
                    href={`#${id}`}
                    className={cn(
                      "bk-underline bk-eyebrow transition-colors",
                      active ? "text-[#FF681F]" : "text-[#F7F5EF]/72 hover:text-[#F7F5EF]"
                    )}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={portalRoute}
              data-cursor="LOGIN"
              className="hidden items-center gap-1.5 rounded-full border border-[#F7F5EF]/24 px-4 py-2 bk-eyebrow text-[#F7F5EF] transition-colors hover:border-[#FF681F] hover:bg-[#FF681F] hover:text-[#0D0D0B] sm:inline-flex"
            >
              <span>{portalLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              ref={triggerBtnRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open chapter index menu"
              aria-expanded={menuOpen}
              aria-controls="bk-index-drawer"
              data-cursor="INDEX"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F7F5EF]/24 px-3.5 bk-eyebrow text-[#F7F5EF] transition-colors hover:border-[#FF681F] hover:text-[#FF681F]"
            >
              <span className="hidden sm:inline">Index</span>
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen editorial chapter index overlay */}
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="bk-index-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Bandhilki chapter index"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}
            className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#0D0D0B] text-[#F7F5EF]"
          >
            <div className="flex h-16 items-center justify-between border-b border-[#F7F5EF]/12 px-5 sm:h-20 sm:px-8 lg:px-12">
              <BandhilkiWordmark tone="dark" size="sm" showMarathi />
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  triggerBtnRef.current?.focus();
                }}
                aria-label="Close chapter index"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#F7F5EF]/24 px-4 bk-eyebrow text-[#F7F5EF] hover:border-[#FF681F] hover:text-[#FF681F]"
              >
                <span>Close</span>
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="mx-auto grid w-full max-w-[1440px] flex-1 content-center gap-x-16 px-5 py-8 sm:px-8 md:grid-cols-2 lg:px-12">
              {CHAPTER_NAV.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + idx * 0.04, duration: 0.4 }}
                  className="group flex items-baseline justify-between border-b border-[#F7F5EF]/12 py-4 sm:py-5"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-[#FF681F]">{item.num}</span>
                    <span className="bk-font-display text-3xl font-medium uppercase tracking-[-0.03em] text-[#F7F5EF] transition-transform duration-300 group-hover:translate-x-2 group-hover:text-[#FF681F] sm:text-5xl">
                      {item.label}
                    </span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-[#918B80] transition-colors group-hover:text-[#FFC247]" />
                </motion.a>
              ))}
              <motion.a
                href="#invitation"
                onClick={() => setMenuOpen(false)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.4 }}
                className="group flex items-baseline justify-between border-b border-[#FF681F]/40 py-4 sm:py-5"
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-mono text-xs text-[#FFC247]">08</span>
                  <span className="bk-font-display text-3xl font-medium uppercase tracking-[-0.03em] text-[#FF681F] transition-transform duration-300 group-hover:translate-x-2 sm:text-5xl">
                    Invitation
                  </span>
                </span>
                <ArrowUpRight className="h-5 w-5 text-[#FF681F]" />
              </motion.a>
            </nav>

            <div className="flex flex-col gap-4 border-t border-[#F7F5EF]/12 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
              <p lang="mr" className="bk-font-mr-body text-sm text-[#918B80]">
                आपली माणसं. आपल्या आठवणी. हीच आपली बांधिलकी.
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={BRAND_LINKS.communityInstagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bk-underline bk-eyebrow text-[#F7F5EF] hover:text-[#FF681F]"
                >
                  {BRAND_LINKS.communityInstagramHandle}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <Link
                  to={portalRoute}
                  onClick={() => setMenuOpen(false)}
                  className="bk-btn-ember"
                >
                  <span>{portalLabel}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
