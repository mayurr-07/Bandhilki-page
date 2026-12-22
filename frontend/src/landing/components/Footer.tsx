import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { BRAND_LINKS, CHAPTER_NAV } from "../data/content";
import { BandhilkiWordmark } from "./BandhilkiWordmark";

interface FooterProps {
  portalRoute: string;
  portalLabel: string;
}

export function Footer({ portalRoute, portalLabel }: FooterProps) {
  return (
    <footer className="bg-[#0D0D0B] px-5 pb-12 pt-16 text-[#F7F5EF] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1600px]">
        <div className="grid gap-12 pb-14 md:grid-cols-[1.3fr_0.9fr_0.9fr]">
          <div className="space-y-4">
            <BandhilkiWordmark tone="dark" size="md" showMarathi />
            <p className="max-w-sm text-sm leading-relaxed text-[#918B80]">
              Connected online. Together in life. An independent community
              experience platform turning digital bonds into shared real-world
              memories.
            </p>
          </div>

          <div>
            <p className="bk-eyebrow text-[#918B80]">Chapters</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#F7F5EF]/80">
              {CHAPTER_NAV.map((ch) => (
                <li key={ch.id}>
                  <a
                    href={`#${ch.id}`}
                    className="bk-underline transition-colors hover:text-[#FF681F]"
                  >
                    <span className="mr-1.5 font-mono text-[10px] text-[#FF681F]">
                      {ch.num}
                    </span>
                    {ch.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="bk-eyebrow text-[#918B80]">Destinations</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F7F5EF]/80">
              <li>
                <Link
                  to={portalRoute}
                  className="bk-underline inline-flex items-center gap-1 transition-colors hover:text-[#FF681F]"
                >
                  <span>{portalLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <a
                  href={BRAND_LINKS.communityInstagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bk-underline inline-flex items-center gap-1 transition-colors hover:text-[#FF681F]"
                >
                  <span>Shreeman Legend ({BRAND_LINKS.communityInstagramHandle})</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#F7F5EF]/12 pt-6 text-xs text-[#918B80] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BANDHILKI. Some connections deserve to be experienced.</p>
          <p className="tracking-[0.06em]">
            Team PM Production · Yash Rayphale &amp; Kiran Kshirsagar
          </p>
        </div>
      </div>
    </footer>
  );
}
