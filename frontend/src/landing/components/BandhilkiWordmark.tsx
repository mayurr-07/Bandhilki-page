import { cn } from "../../utils/cn";

interface BandhilkiWordmarkProps {
  tone?: "dark" | "light" | "ember";
  size?: "sm" | "md" | "lg";
  showMarathi?: boolean;
  className?: string;
}

/**
 * Isolated original typographic Bandhilki identity.
 * Combines a minimal woven-knot SVG emblem (three intersecting threads) with
 * tight architectural Space Grotesk lettering and Devanagari subtitle.
 * Replace this single component when an official vector logo is supplied.
 */
export function BandhilkiWordmark({
  tone = "dark",
  size = "sm",
  showMarathi = false,
  className,
}: BandhilkiWordmarkProps) {
  const textColor =
    tone === "light" || tone === "ember" ? "text-[#0D0D0B]" : "text-[#F7F5EF]";
  const subColor =
    tone === "ember"
      ? "text-[#0D0D0B]/75"
      : tone === "light"
        ? "text-[#4F493F]"
        : "text-[#918B80]";
  const primaryStroke = tone === "ember" ? "#0D0D0B" : "#FF681F";
  const secondaryStroke = tone === "light" ? "#0D0D0B" : tone === "ember" ? "#F5F0E6" : "#F5F0E6";

  const iconSize = size === "lg" ? "h-10 w-10" : size === "md" ? "h-7 w-7" : "h-5 w-5";
  const labelSize =
    size === "lg"
      ? "text-2xl sm:text-3xl tracking-[0.26em]"
      : size === "md"
        ? "text-base sm:text-lg tracking-[0.26em]"
        : "text-[0.8rem] tracking-[0.28em]";

  return (
    <span
      className={cn(
        "inline-flex select-none",
        size === "lg" ? "flex-col items-center gap-3" : "items-center gap-2.5",
        className
      )}
    >
      <svg
        viewBox="0 0 36 36"
        className={cn(iconSize, "shrink-0")}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M5 18 C 5 8, 21 8, 21 18 C 21 28, 31 28, 31 18"
          stroke={primaryStroke}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M31 18 C 31 8, 15 8, 15 18 C 15 28, 5 28, 5 18"
          stroke={secondaryStroke}
          strokeOpacity={tone === "dark" ? 0.85 : 0.7}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="2.6" fill={primaryStroke} />
      </svg>

      <span className={cn("flex flex-col leading-none", size === "lg" && "items-center gap-1.5")}>
        <span className={cn("bk-font-display font-bold uppercase", labelSize, textColor)}>
          Bandhilki
        </span>
        {showMarathi ? (
          <span
            lang="mr"
            className={cn(
              "bk-font-mr-body mt-0.5",
              size === "lg" ? "text-base" : "text-[0.7rem]",
              subColor
            )}
          >
            बांधिलकी
          </span>
        ) : null}
      </span>
    </span>
  );
}
