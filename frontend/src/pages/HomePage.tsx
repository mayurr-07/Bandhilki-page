import { motion } from "framer-motion";
import {
  ArrowRight,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  MailCheck,
  QrCode,
  ScanLine,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  CreatorStudioVisual,
  HeroSurface,
  PremiumButton,
  SectionHeading,
  StatPill,
} from "../components/BandhilkiUI";

const workflow: { title: string; caption: string; icon: LucideIcon }[] = [
  { title: "Google Form", caption: "Collect registrations", icon: FileSpreadsheet },
  { title: "Registrations", caption: "All entries in one place", icon: ClipboardList },
  { title: "Selection", caption: "Smart random selection", icon: Users },
  { title: "QR Generation", caption: "Unique QR for each user", icon: QrCode },
  { title: "Email Sent", caption: "QR emails to selected users", icon: MailCheck },
  { title: "Event Entry Scan", caption: "Mark attendance instantly", icon: ScanLine },
  { title: "Attendance", caption: "Track present users", icon: CheckCircle2 },
];

const stats = [
  { value: "7000+", label: "Registrations", caption: "Total Registered" },
  { value: "300+", label: "Selected", caption: "Users Selected" },
  { value: "100%", label: "QR Verified", caption: "Secure Entry" },
  { value: "Realtime", label: "Analytics", caption: "Live Dashboard" },
];

const chips = [
  "Smart Selection",
  "QR Verification",
  "Email Automation",
  "Real-time Analytics",
  "Attendance Tracking",
];

export function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#09090b] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(239,68,68,0.16),transparent_24%),radial-gradient(circle_at_75%_20%,rgba(168,85,247,0.16),transparent_26%),radial-gradient(circle_at_50%_80%,rgba(249,115,22,0.08),transparent_24%)]" />
      <div className="relative mx-auto max-w-[1700px] p-4 lg:p-6">
        <HeroSurface>
          <header className="mb-8 flex flex-col gap-5 border-b border-white/8 pb-6 lg:mb-10 lg:flex-row lg:items-center lg:justify-between">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-gradient-to-br from-rose-500/20 to-fuchsia-500/10 shadow-[0_0_24px_rgba(239,68,68,0.2)]">
                <Sparkles className="h-5 w-5 text-rose-300" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold tracking-wide text-white sm:text-xl">BANDHILKI</p>
                <p className="break-words text-xs text-zinc-500">Premium Community Selection Platform</p>
              </div>
            </Link>

            <nav className="flex w-full flex-wrap items-center gap-2 text-sm text-zinc-400 sm:gap-3 lg:w-auto lg:justify-center">
              <a href="#features" className="rounded-full px-3 py-2 transition hover:text-white">Features</a>
              <a href="#works" className="rounded-full px-3 py-2 transition hover:text-white">How It Works</a>
              <a href="#stats" className="rounded-full px-3 py-2 transition hover:text-white">Analytics</a>
              <a href="#contact" className="rounded-full px-3 py-2 transition hover:text-white">Contact</a>
              <PremiumButton to="/login" size="sm">Admin Login</PremiumButton>
            </nav>
          </header>

          <section className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr] xl:items-center">
            <div className="space-y-7">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="inline-flex rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs uppercase tracking-[0.22em] text-zinc-300"
              >
                #1 Community Selection Platform
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08 }}
              >
                <h1 className="hero-title break-words text-[3.1rem] font-black uppercase leading-[0.9] tracking-[-0.06em] xs:text-[3.4rem] sm:text-[5rem] lg:text-[7rem] xl:text-[8.6rem] 2xl:text-[9rem]">
                  BANDHILKI
                </h1>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.18 }}
                className="max-w-2xl"
              >
                <h2 className="text-2xl font-semibold text-white sm:text-3xl">Premium Community Selection Platform</h2>
                <p className="mt-4 text-base leading-7 text-zinc-400 sm:text-lg sm:leading-8">
                  Manage registrations, selections, QR verification, and attendance seamlessly with a cinematic creator-grade control panel built for premium event operations.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.24 }}
                className="flex flex-wrap gap-4"
              >
                <PremiumButton to="/login" size="lg">
                  Admin Login
                  <ArrowRight className="h-4 w-4" />
                </PremiumButton>
                <PremiumButton to="/dashboard" size="lg" variant="outline">
                  Explore Platform
                </PremiumButton>
              </motion.div>

              <motion.div
                id="features"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.28 }}
                className="flex flex-wrap gap-3"
              >
                {chips.map((chip) => (
                  <StatPill key={chip} icon={<Sparkles className="h-3.5 w-3.5" />} label={chip} />
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98, x: 28 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.65, delay: 0.12 }}
            >
              <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(239,68,68,0.14),transparent_45%),linear-gradient(180deg,rgba(17,17,24,0.95),rgba(9,9,11,0.96))] shadow-[0_0_45px_rgba(244,63,94,0.12)]">
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),transparent_22%,transparent_78%,rgba(255,255,255,0.02))]" />
                <img
                  src="/images/bandhilki-right-hero.jpg"
                  alt="Bandhilki cinematic community hero"
                  className="h-[420px] w-full object-cover"
                  onError={(event) => {
                    const target = event.currentTarget;
                    target.style.display = "none";
                    const fallback = target.nextElementSibling as HTMLElement | null;
                    if (fallback) fallback.style.display = "block";
                  }}
                />
                <div style={{ display: "none" }}>
                  <CreatorStudioVisual />
                </div>
              </div>
            </motion.div>
          </section>
        </HeroSurface>

        <section id="works" className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <HeroSurface>
            <SectionHeading title="How Bandhilki Works" subtitle="Simple. Powerful. Seamless." />
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-7">
              {workflow.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="relative rounded-[28px] border border-white/8 bg-white/[0.03] p-4 shadow-[0_0_26px_rgba(0,0,0,0.18)]">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-rose-300 shadow-[0_0_20px_rgba(239,68,68,0.12)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-white">{step.title}</p>
                    <p className="mt-2 text-xs leading-5 text-zinc-500">{step.caption}</p>
                    {index < workflow.length - 1 ? <ArrowRight className="absolute -right-2 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-zinc-600 xl:block" /> : null}
                  </div>
                );
              })}
            </div>
          </HeroSurface>

          <HeroSurface>
            <SectionHeading title="Live Platform Highlights" subtitle="Premium event control with YouTube creator energy." />
            <div id="stats" className="grid gap-4 sm:grid-cols-2">
              {stats.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: index * 0.05 }}
                  className="rounded-[28px] border border-white/8 bg-white/[0.03] p-5"
                >
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-rose-300">
                    <ChartNoAxesCombined className="h-5 w-5" />
                  </div>
                  <p className="text-4xl font-semibold text-white">{item.value}</p>
                  <p className="mt-2 text-lg text-zinc-100">{item.label}</p>
                  <p className="mt-1 text-sm text-zinc-500">{item.caption}</p>
                </motion.div>
              ))}
            </div>
          </HeroSurface>
        </section>

        <footer id="contact" className="mt-6 rounded-[32px] border border-white/8 bg-white/[0.03] px-6 py-5 text-sm text-zinc-500 backdrop-blur-xl">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p>© 2026 BANDHILKI. Premium creator-grade selection and attendance experience.</p>
            <p>Built for registrations, selections, QR verification, and real-time analytics.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
