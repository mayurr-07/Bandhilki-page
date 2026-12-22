import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CHAPTER_NAV } from "../data/content";

gsap.registerPlugin(ScrollTrigger);

/**
 * Primary animation choreography system for Bandhilki.
 * Hierarchy: GSAP + ScrollTrigger owns cinematic timelines, pinned sequences,
 * scroll-scrubbed drifts, and SVG thread drawing. Framer Motion handles isolated
 * UI interactions (magnetic buttons, cursor badge, modals, tab crossfades).
 */
export function useExperienceMotion(
  rootRef: RefObject<HTMLDivElement | null>,
  onChapterChange: (chapterId: string) => void
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      // Ensure proportional bar is still visible at full accuracy
      root.querySelectorAll<HTMLElement>(".bk-process-progress").forEach((el) => {
        el.style.transform = "scaleX(1)";
      });
      return;
    }

    const ctx = gsap.context(() => {
      // 1. Hero opening reveal is owned exclusively by BandhilkiKnotScene
      //    so typography stays synchronized with the 4-phase 3D transformation.

      // 2. Active chapter tracker for navigation indicator
      const chapterIds = ["opening", ...CHAPTER_NAV.map((c) => c.id), "invitation"];
      chapterIds.forEach((id) => {
        const section = root.querySelector<HTMLElement>(`#${id}`);
        if (!section) return;
        ScrollTrigger.create({
          trigger: section,
          start: "top 48%",
          end: "bottom 48%",
          onEnter: () => onChapterChange(id === "opening" ? "" : id),
          onEnterBack: () => onChapterChange(id === "opening" ? "" : id),
        });
      });

      // 3. Signature Bandhilki Thread SVG draw (normalized pathLength={1})
      gsap.utils.toArray<SVGPathElement>(".bk-draw-thread").forEach((path) => {
        gsap.set(path, { strokeDasharray: 1, strokeDashoffset: 1 });
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: path.closest("section") ?? path,
            start: "top 80%",
            end: "bottom 55%",
            scrub: 0.85,
          },
        });
      });

      // 4. Opposing kinetic horizontal drifts tied directly to scroll velocity
      gsap.utils.toArray<HTMLElement>(".bk-drift-right").forEach((el) => {
        gsap.fromTo(
          el,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".bk-drift-left").forEach((el) => {
        gsap.fromTo(
          el,
          { xPercent: 8 },
          {
            xPercent: -8,
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") ?? el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      });

      // 5. Restrained editorial block reveals (only key structural blocks)
      gsap.utils.toArray<HTMLElement>(".bk-stagger-block").forEach((el) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        });
      });

      // 6. Chapter 05 — Desktop pinned horizontal storytelling theater
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const pinWrap = root.querySelector<HTMLElement>(".bk-process-pin");
        const track = root.querySelector<HTMLElement>(".bk-process-track");
        const progressBar = root.querySelector<HTMLElement>(".bk-process-progress");

        if (!pinWrap || !track) return;

        const getScrollAmount = () => {
          const pad = 96; // breathing room matching px-12
          return Math.max(0, track.scrollWidth - window.innerWidth + pad);
        };

        const tween = gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: "none",
          scrollTrigger: {
            trigger: pinWrap,
            start: "top top",
            end: () => `+=${Math.max(getScrollAmount(), 600)}`,
            pin: true,
            scrub: 0.9,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        if (progressBar) {
          gsap.fromTo(
            progressBar,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: pinWrap,
                start: "top top",
                end: () => `+=${Math.max(getScrollAmount(), 600)}`,
                scrub: 0.9,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        return () => {
          tween.kill();
        };
      });

      // Mobile progress bar fallback
      mm.add("(max-width: 1023px)", () => {
        const progressBar = root.querySelector<HTMLElement>(".bk-process-progress");
        if (progressBar) {
          gsap.set(progressBar, { scaleX: 1 });
        }
      });

      // 7. Chapter 07 — Monumental counters + proportional selection bar
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        const prefix = el.dataset.prefix ?? "";
        if (!Number.isFinite(target) || target <= 0) return;

        const state = { n: 0 };
        gsap.to(state, {
          n: target,
          duration: 1.5,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(state.n).toLocaleString("en-US")}`;
          },
          onComplete: () => {
            el.textContent = `${prefix}${target.toLocaleString("en-US")}`;
          },
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      const ratioBar = root.querySelector<HTMLElement>(".bk-ratio-bar");
      if (ratioBar) {
        gsap.from(ratioBar, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.4,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ratioBar,
            start: "top 88%",
            once: true,
          },
        });
      }
    }, root);

    let disposed = false;
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) ScrollTrigger.refresh();
      });
    }

    return () => {
      disposed = true;
      ctx.revert();
    };
  }, [rootRef, onChapterChange]);
}
