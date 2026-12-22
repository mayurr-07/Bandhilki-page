/**
 * Centralized content & replaceable media registry for Bandhilki.
 *
 * Replace `src: null` on any slot below with a path to approved authentic
 * photography (e.g. "/assets/images/...") and the experience renders real
 * images seamlessly while keeping all layouts and animations intact.
 *
 * Factual boundary:
 * - Zero invented event dates, photographs, testimonials, creator biographies,
 *   charitable claims, or unsupported performance statistics.
 */

export const BRAND_LINKS = {
  communityInstagramUrl: "https://www.instagram.com/shreemanlegend/",
  communityInstagramHandle: "@shreemanlegend",
} as const;

export const CHAPTER_NAV = [
  { id: "meaning", num: "01", label: "Meaning" },
  { id: "connection", num: "02", label: "Connection" },
  { id: "experiences", num: "03", label: "Experiences" },
  { id: "memories", num: "04", label: "Memories" },
  { id: "process", num: "05", label: "How It Works" },
  { id: "technology", num: "06", label: "Technology" },
  { id: "impact", num: "07", label: "Impact" },
] as const;

export interface ExperiencePoster {
  id: string;
  roman: string;
  kicker: string;
  title: string;
  subtitle: string;
  description: string;
  meta: string;
  src: string | null;
  alt: string;
  accent: "orange" | "ivory";
  ctaLabel: string;
  ctaHref: string;
}

export const EXPERIENCE_POSTERS: ExperiencePoster[] = [
  {
    id: "bandhilki-theatre",
    roman: "I",
    kicker: "Community Experience · Archive Slot",
    title: "Bandhilki Theatre",
    subtitle: "Nashik, Maharashtra",
    description:
      "A shared room designed for people who first met across screens — brought together through structured selection, digital passes, and real-world check-in.",
    meta: "ARCHIVE PHOTOGRAPHY SLOT · EXP-01",
    src: null,
    alt: "Replaceable poster frame for Bandhilki Theatre community experience",
    accent: "orange",
    ctaLabel: "See how it worked",
    ctaHref: "#process",
  },
  {
    id: "next-gathering",
    roman: "II",
    kicker: "Independent Platform · Open Slot",
    title: "Future Gatherings",
    subtitle: "Communities · Creators · Organizers",
    description:
      "Architected beyond a single event. Whenever a community is ready to turn online presence into an unforgettable evening, Bandhilki runs quietly behind the curtain.",
    meta: "REPLACEABLE CHAPTER SLOT · EXP-02",
    src: null,
    alt: "Replaceable visual frame for upcoming Bandhilki community experiences",
    accent: "ivory",
    ctaLabel: "Explore the platform",
    ctaHref: "#technology",
  },
];

export interface MemoryPlate {
  id: string;
  frameCode: string;
  caption: string;
  note: string;
  aspect: string;
  span: string;
  offset: string;
  tone: "obsidian" | "burnt" | "ivory" | "charcoal";
  src: string | null;
  alt: string;
}

export const MEMORY_PLATES: MemoryPlate[] = [
  {
    id: "bk-01",
    frameCode: "BK · 01",
    caption: "The first hello.",
    note: "Future authentic event photograph — arrivals & first handshakes.",
    aspect: "aspect-[3/4]",
    span: "lg:col-span-4",
    offset: "lg:mt-0",
    tone: "obsidian",
    src: null,
    alt: "Replaceable analog frame BK-01 awaiting authentic Bandhilki photography",
  },
  {
    id: "bk-02",
    frameCode: "BK · 02",
    caption: "Rooms remember.",
    note: "Future wide community shot — shared energy in one room.",
    aspect: "aspect-[16/10]",
    span: "lg:col-span-8",
    offset: "lg:mt-16",
    tone: "burnt",
    src: null,
    alt: "Replaceable wide frame BK-02 awaiting authentic Bandhilki photography",
  },
  {
    id: "bk-03",
    frameCode: "BK · 03",
    caption: "Between frames.",
    note: "Future candid moment — unscripted warmth and conversation.",
    aspect: "aspect-[1/1]",
    span: "lg:col-span-4",
    offset: "lg:-mt-6",
    tone: "ivory",
    src: null,
    alt: "Replaceable square frame BK-03 awaiting authentic Bandhilki photography",
  },
  {
    id: "bk-04",
    frameCode: "BK · 04",
    caption: "Shared voices.",
    note: "Future portrait frame — faces behind the online handles.",
    aspect: "aspect-[4/5]",
    span: "lg:col-span-4",
    offset: "lg:mt-10",
    tone: "charcoal",
    src: null,
    alt: "Replaceable portrait frame BK-04 awaiting authentic Bandhilki photography",
  },
  {
    id: "bk-05",
    frameCode: "BK · 05",
    caption: "All of us. Together.",
    note: "Future closing group frame — one community, one memory.",
    aspect: "aspect-[4/3]",
    span: "lg:col-span-4",
    offset: "lg:mt-2",
    tone: "obsidian",
    src: null,
    alt: "Replaceable group frame BK-05 awaiting authentic Bandhilki photography",
  },
];

export interface ProcessStage {
  num: string;
  title: string;
  tagline: string;
  detail: string;
  microTag: string;
}

export const PROCESS_STAGES: ProcessStage[] = [
  {
    num: "01",
    title: "Discover",
    tagline: "A signal becomes an invitation.",
    detail:
      "Members encounter a new Bandhilki gathering through official community channels and learn what makes the experience meaningful.",
    microTag: "OPEN CALL",
  },
  {
    num: "02",
    title: "Register",
    tagline: "Step inside the circle.",
    detail:
      "Interested attendees submit their details through the existing registration intake, syncing automatically into the platform pipeline.",
    microTag: "AUTO-SYNC INTAKE",
  },
  {
    num: "03",
    title: "Selection",
    tagline: "Curation with intention.",
    detail:
      "Organizers shape the room carefully — filtering, reviewing, and separating the selected cohort from the waiting list.",
    microTag: "SELECTED & WAITING",
  },
  {
    num: "04",
    title: "Invitation",
    tagline: "News arrives personally.",
    detail:
      "Selected participants receive transactional email invitations with event guidance in English, Hindi, and Marathi.",
    microTag: "EN · हिं · मरा",
  },
  {
    num: "05",
    title: "Digital Pass",
    tagline: "Your unique key to the room.",
    detail:
      "A bespoke BANDHILKI_ENTRY QR pass is generated and attached as both PNG and formatted PDF for quick arrival.",
    microTag: "UNIQUE QR PASS",
  },
  {
    num: "06",
    title: "Check In",
    tagline: "From screen straight into life.",
    detail:
      "At the venue, dedicated scanners verify passes via camera — working seamlessly even offline with local IndexedDB caching.",
    microTag: "VERIFIED ENTRY",
  },
];

export interface TechCapability {
  id: string;
  num: string;
  name: string;
  summary: string;
  architecture: string[];
  flowLabel: string;
  flowNodes: string[];
}

export const TECH_CAPABILITIES: TechCapability[] = [
  {
    id: "registration",
    num: "01",
    name: "Registration Management",
    summary:
      "Structured intake built on PostgreSQL with live polling and automated Google Sheet synchronization every 15 seconds — including optional emergency sheet ingestion.",
    architecture: [
      "Lifecycle statuses: registration → selected → waiting → present",
      "Automated 15-second Google Forms / Sheets sync cycle",
      "Secondary emergency sheet fallback support",
      "Bulk Excel (.xlsx) & CSV import workflow",
    ],
    flowLabel: "INTAKE FLOW",
    flowNodes: ["FORM", "SHEET SYNC", "NEON DB", "DASHBOARD"],
  },
  {
    id: "selection",
    num: "02",
    name: "Participant Selection",
    summary:
      "Focused curation controls enabling organizers to filter the pool by city or keyword, select cohorts intentionally, and manage a clean waiting list.",
    architecture: [
      "City & keyword filtering across eligible pool",
      "Controlled selection separated from waiting pool",
      "One-step promotion & record management",
      "Role-based access protecting admin controls",
    ],
    flowLabel: "CURATION FLOW",
    flowNodes: ["POOL", "FILTER", "SELECTED", "WAITING"],
  },
  {
    id: "email",
    num: "03",
    name: "Email Communication",
    summary:
      "Transactional email delivery powered by the Brevo API — attaching personalized QR images and trilingual PDF passes with delivery tracking.",
    architecture: [
      "Brevo transactional API dispatch (non-SMTP)",
      "Trilingual guest copy: English, Hindi & Marathi",
      "Inline QR PNG + generated PDF attachment",
      "Resend tracking recorded per attendee",
    ],
    flowLabel: "DISPATCH FLOW",
    flowNodes: ["SELECTED", "BREVO API", "TRILINGUAL PDF", "INBOX"],
  },
  {
    id: "qr-gen",
    num: "04",
    name: "QR Pass Generation",
    summary:
      "Every selected participant receives a distinct BANDHILKI_ENTRY payload rendered cleanly into both an email-ready image and printable PDF pass.",
    architecture: [
      "Unique token-backed BANDHILKI_ENTRY payload",
      "Automated server-side PNG & PDF pass rendering",
      "Poppins typography embedded for legibility",
      "Eligible-batch generation directly from dashboard",
    ],
    flowLabel: "PASS FLOW",
    flowNodes: ["TOKEN", "QR MATRIX", "PDF PASS", "DELIVERED"],
  },
  {
    id: "qr-verify",
    num: "05",
    name: "QR Verification & Check-In",
    summary:
      "Dedicated scanner accounts verify entry with live camera decoding and offline-first resilience via IndexedDB caching.",
    architecture: [
      "Live camera reader powered by @zxing/browser",
      "Offline attendee cache (BandhilkiOfflineDB)",
      "Instant valid, duplicate & invalid states",
      "Pending-scan queue syncs automatically online",
    ],
    flowLabel: "GATE FLOW",
    flowNodes: ["CAMERA", "LOCAL/API", "DUPLICATE CHECK", "PRESENT"],
  },
];

export const IMPACT_FACTS = {
  registrationsValue: 2700,
  registrationsDisplay: "~2,700",
  selectedValue: 200,
  selectedDisplay: "200",
  /** Exact visual ratio bar (200 / 2700 = ~7.4%) — visualizes selection vs registration only. */
  selectionBarPct: (200 / 2700) * 100,
} as const;
