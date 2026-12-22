import { motion, useMotionValue, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  to?: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  cursorLabel?: string;
  strength?: number;
}

/**
 * Custom tactile magnetic button powered by Framer Motion spring physics.
 * Never conflicts with GSAP scroll animations.
 */
export function MagneticButton({
  children,
  className,
  to,
  href,
  external = false,
  onClick,
  cursorLabel,
  strength = 0.24,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.4 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  const inner = (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x: springX, y: springY }}
      whileTap={{ scale: 0.96 }}
      data-cursor={cursorLabel ?? "CLICK"}
      className="inline-block"
    >
      {to ? (
        <Link to={to} className={cn("group", className)}>
          {children}
        </Link>
      ) : href ? (
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={cn("group", className)}
        >
          {children}
        </a>
      ) : (
        <button type="button" onClick={onClick} className={cn("group", className)}>
          {children}
        </button>
      )}
    </motion.div>
  );

  return inner;
}
