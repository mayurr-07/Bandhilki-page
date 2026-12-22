import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Precision Awwwards-style cursor indicator for desktop mouse users only.
 * Reads `data-cursor="LABEL"` on hovered targets to morph softly into an orange
 * pill badge (e.g. "DRAG", "VIEW", "OPEN"). Automatically disabled on touch
 * screens and when `prefers-reduced-motion: reduce` is active.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const x = useSpring(mouseX, { stiffness: 520, damping: 38, mass: 0.28 });
  const y = useSpring(mouseY, { stiffness: 520, damping: 38, mass: 0.28 });

  useEffect(() => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || reduced) return;

    setEnabled(true);

    const onMove = (e: PointerEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const marked = target?.closest("[data-cursor]") as HTMLElement | null;
      const interactive = target?.closest("a, button") as HTMLElement | null;

      if (marked?.dataset.cursor) {
        setLabel(marked.dataset.cursor);
      } else if (interactive) {
        setLabel("");
      } else {
        setLabel(null);
      }
    };

    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  const hasText = Boolean(label && label.length > 0);
  const expanded = label !== null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120] hidden -translate-x-1/2 -translate-y-1/2 lg:flex"
      style={{ x, y }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: pressed ? 0.85 : 1,
      }}
      transition={{ duration: 0.16 }}
    >
      <motion.div
        animate={{
          width: hasText ? 68 : expanded ? 34 : 11,
          height: hasText ? 68 : expanded ? 34 : 11,
          backgroundColor: hasText
            ? "rgba(255, 104, 31, 0.94)"
            : expanded
              ? "rgba(255, 104, 31, 0.2)"
              : "#FF681F",
          borderColor: expanded ? "#FF681F" : "transparent",
        }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        className="flex items-center justify-center rounded-full border backdrop-blur-[2px]"
      >
        {hasText ? (
          <span className="bk-font-display text-[9px] font-bold uppercase tracking-[0.18em] text-[#0D0D0B]">
            {label}
          </span>
        ) : null}
      </motion.div>
    </motion.div>
  );
}
