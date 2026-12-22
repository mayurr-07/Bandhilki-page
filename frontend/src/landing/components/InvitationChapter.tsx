import { ArrowUpRight } from "lucide-react";
import { BRAND_LINKS } from "../data/content";
import { BandhilkiWordmark } from "./BandhilkiWordmark";
import { MagneticButton } from "./MagneticButton";

interface InvitationChapterProps {
  portalRoute: string;
  portalLabel: string;
}

/**
 * CHAPTER 08 — THE INVITATION
 * Full-bleed Electric Orange (#FF681F) climax! Total chromatic inversion from
 * the Obsidian hero — bold obsidian ink typography, colossal Marathi watermark,
 * and magnetic CTA pills flowing down into the dark colophon footer.
 */
export function InvitationChapter({
  portalRoute,
  portalLabel,
}: InvitationChapterProps) {
  return (
    <section
      id="invitation"
      className="relative overflow-hidden bg-[#FF681F] py-24 text-[#0D0D0B] sm:py-32 lg:py-40"
    >
      {/* Colossal ghosted Marathi watermark */}
      <span
        lang="mr"
        aria-hidden="true"
        className="bk-font-mr-display pointer-events-none absolute -bottom-12 left-1/2 -translate-x-1/2 select-none whitespace-nowrap text-[clamp(8rem,28vw,28rem)] leading-none text-[#0D0D0B]/[0.09]"
      >
        बांधिलकी
      </span>

      <div className="relative z-10 mx-auto max-w-[1600px] px-5 text-center sm:px-8 lg:px-12">
        <span className="bk-stagger-block inline-flex items-center gap-3 bk-eyebrow text-[#0D0D0B]/75">
          <span className="h-[1.5px] w-8 bg-[#0D0D0B]" aria-hidden="true" />
          08 / The Invitation
          <span className="h-[1.5px] w-8 bg-[#0D0D0B]" aria-hidden="true" />
        </span>

        <h2 className="bk-stagger-block bk-font-display mx-auto mt-8 max-w-5xl text-[clamp(2.5rem,7.8vw,7.4rem)] font-bold uppercase leading-[0.88] tracking-[-0.05em] text-[#0D0D0B]">
          Some stories are better
          <br />
          when we&apos;re{" "}
          <span className="bk-stroke-dark">together.</span>
        </h2>

        <p
          lang="mr"
          className="bk-stagger-block bk-font-mr-display mt-8 text-[clamp(1.6rem,3.6vw,3rem)] text-[#0D0D0B]"
        >
          हीच आपली बांधिलकी.
        </p>

        <div className="bk-stagger-block mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap">
          <MagneticButton
            href="#experiences"
            className="bk-btn-obsidian w-full sm:w-auto"
            cursorLabel="ARCHIVE"
          >
            <span>Explore Experiences</span>
            <ArrowUpRight className="h-4 w-4" />
          </MagneticButton>

          <MagneticButton
            href={BRAND_LINKS.communityInstagramUrl}
            external
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#0D0D0B] px-8 py-4 bk-eyebrow font-bold text-[#0D0D0B] transition-colors hover:bg-[#0D0D0B] hover:text-[#F5F0E6] sm:w-auto"
            cursorLabel="FOLLOW"
          >
            <span>Community ({BRAND_LINKS.communityInstagramHandle})</span>
            <ArrowUpRight className="h-4 w-4" />
          </MagneticButton>

          <MagneticButton
            to={portalRoute}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#0D0D0B] px-8 py-4 bk-eyebrow font-bold text-[#0D0D0B] transition-colors hover:bg-[#0D0D0B] hover:text-[#F5F0E6] sm:w-auto"
            cursorLabel="PORTAL"
          >
            <span>{portalLabel}</span>
            <ArrowUpRight className="h-4 w-4" />
          </MagneticButton>
        </div>

        <div className="bk-stagger-block mt-20 flex justify-center">
          <BandhilkiWordmark tone="ember" size="lg" showMarathi />
        </div>
      </div>
    </section>
  );
}
