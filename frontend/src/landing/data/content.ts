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
    kicker: "First Gathering · Archive",
    title: "Bandhilki Theatre",
    subtitle: "Nashik, Maharashtra",
    description:
      "A live gathering for people who met through the community — run with open registration, curated selection, and QR check-in at the door.",
    meta: "EXP · 01",
    src: "/assets/images/bandhilki-theatre-hall.jpg",
    alt: "Warm-lit theatre auditorium with tiered red seating and wooden balcony ceiling",
    accent: "orange",
    ctaLabel: "See how it worked",
    ctaHref: "#process",
  },
  {
    id: "next-gathering",
    roman: "II",
    kicker: "Open Format · Next",
    title: "Future Gatherings",
    subtitle: "Communities · Creators · Organizers",
    description:
      "Built to host more than one event. Ready whenever a community wants to bring its people into the same room.",
    meta: "EXP · 02",
    src: "/assets/images/future-gatherings-hall.jpg",
    alt: "Monochrome symmetrical view of empty tiered seating inside an auditorium venue",
    accent: "ivory",
    ctaLabel: "See how it's built",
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
    caption: "Sanyojit 31st.",
    note: "Stage moment from the Sanyojit 31st gathering.",
    aspect: "aspect-[3/4]",
    span: "lg:col-span-4",
    offset: "lg:mt-0",
    tone: "obsidian",
    src: "/assets/images/sanyojit-31st.jpg",
    alt: "Creator performing on stage with a microphone during the Sanyojit 31st celebration",
  },
  {
    id: "bk-02",
    frameCode: "BK · 02",
    caption: "Raja Shivaji Screening.",
    note: "Community screening room packed for Raja Shivaji.",
    aspect: "aspect-[16/10]",
    span: "lg:col-span-8",
    offset: "lg:mt-16",
    tone: "burnt",
    src: "/assets/images/raja-shivaji-screening.jpg",
    alt: "Audience gathered at the Raja Shivaji community screening with host on microphone",
  },
  {
    id: "bk-03",
    frameCode: "BK · 03",
    caption: "Deool Band 2 · Pune.",
    note: "EP 02 community screening crowd in Pune.",
    aspect: "aspect-[16/10]",
    span: "lg:col-span-4",
    offset: "lg:-mt-6",
    tone: "ivory",
    src: "/assets/images/deool-band-2-pune.jpg",
    alt: "Host and cheering audience at the Deool Band 2 EP 02 community screening in Pune",
  },
  {
    id: "bk-04",
    frameCode: "BK · 04",
    caption: "Before doors open.",
    note: "Quiet rows and aisle lights before a community screening begins.",
    aspect: "aspect-[4/5]",
    span: "lg:col-span-4",
    offset: "lg:mt-10",
    tone: "charcoal",
    src: "/assets/images/theatre-hall.jpg",
    alt: "Empty dark cinema theatre with red velvet seats and illuminated aisle steps",
  },
  {
    id: "bk-05",
    frameCode: "BK · 05",
    caption: "Bhutam Bhayam Screening.",
    note: "Crowd moments inside the theatre during Bhutam Bhayam.",
    aspect: "aspect-[16/10]",
    span: "lg:col-span-4",
    offset: "lg:mt-2",
    tone: "obsidian",
    src: "/assets/images/bhutam-bhayam-screening.jpg",
    alt: "Crowd celebrating together inside the theatre at the Bhutam Bhayam screening",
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
    tagline: "Heard about it first.",
    detail:
      "People learn about an upcoming gathering through official community channels, with event details and timing shared upfront.",
    microTag: "ANNOUNCEMENT",
  },
  {
    num: "02",
    title: "Register",
    tagline: "Put your name down.",
    detail:
      "Anyone interested submits their details through a simple registration form synced into the event list.",
    microTag: "INTAKE",
  },
  {
    num: "03",
    title: "Selection",
    tagline: "Shaping the room.",
    detail:
      "Organizers review entries, pick the final cohort based on venue capacity, and keep a separate waiting list.",
    microTag: "SELECTED & WAITING",
  },
  {
    num: "04",
    title: "Invitation",
    tagline: "Details in your inbox.",
    detail:
      "Selected guests receive email invitations with venue guidance written in English, Hindi, and Marathi.",
    microTag: "EN · हिं · मरा",
  },
  {
    num: "05",
    title: "Digital Pass",
    tagline: "One code per guest.",
    detail:
      "A unique BANDHILKI_ENTRY QR pass is generated for each selected guest as both a PNG image and a printable PDF.",
    microTag: "QR PASS",
  },
  {
    num: "06",
    title: "Check In",
    tagline: "At the door.",
    detail:
      "Dedicated scanners verify passes on entry by camera, with offline caching so spotty venue signal does not slow the line.",
    microTag: "GATE ENTRY",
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
      "Form responses sync into PostgreSQL on a 15-second cycle, with support for a backup sheet and spreadsheet imports.",
    architecture: [
      "Status flow: registration → selected → waiting → present",
      "15-second Google Forms / Sheets sync",
      "Backup emergency sheet support",
      "Excel (.xlsx) and CSV import",
    ],
    flowLabel: "INTAKE FLOW",
    flowNodes: ["FORM", "SHEET SYNC", "DATABASE", "LIST"],
  },
  {
    id: "selection",
    num: "02",
    name: "Participant Selection",
    summary:
      "Search and filter the registration pool by city or name, confirm the final cohort, and track the waiting list separately.",
    architecture: [
      "City and keyword filters",
      "Separate selected and waiting pools",
      "Direct status promotion",
      "Role-based access for staff",
    ],
    flowLabel: "CURATION FLOW",
    flowNodes: ["POOL", "FILTER", "SELECTED", "WAITING"],
  },
  {
    id: "email",
    num: "03",
    name: "Email Communication",
    summary:
      "Sends invitation emails through the Brevo API with trilingual instructions, QR image, and PDF attachment, logging each resend.",
    architecture: [
      "Brevo transactional API delivery",
      "English, Hindi, and Marathi copy",
      "Inline QR PNG and PDF pass attachment",
      "Per-guest resend tracking",
    ],
    flowLabel: "DISPATCH FLOW",
    flowNodes: ["SELECTED", "BREVO API", "PDF + QR", "INBOX"],
  },
  {
    id: "qr-gen",
    num: "04",
    name: "QR Pass Generation",
    summary:
      "Creates a unique BANDHILKI_ENTRY pass per selected guest as both a scannable image and a formatted PDF ticket.",
    architecture: [
      "Unique token-backed BANDHILKI_ENTRY code",
      "PNG and PDF rendering",
      "Clear readable ticket layout",
      "Batch generation for selected guests",
    ],
    flowLabel: "PASS FLOW",
    flowNodes: ["TOKEN", "QR MATRIX", "PDF PASS", "SENT"],
  },
  {
    id: "qr-verify",
    num: "05",
    name: "QR Verification & Check-In",
    summary:
      "Camera-based scanning catches duplicate or invalid codes at the gate and queues scans offline if the network drops.",
    architecture: [
      "Browser camera scanning (@zxing/browser)",
      "Local offline attendee cache",
      "Valid, duplicate, and invalid responses",
      "Automatic sync when connection returns",
    ],
    flowLabel: "GATE FLOW",
    flowNodes: ["CAMERA", "VERIFY", "DUP CHECK", "PRESENT"],
  },
];

export const IMPACT_FACTS = {
  registrationsValue: 10000,
  registrationsDisplay: "~10,000",
  selectedValue: 200,
  selectedDisplay: "200",
} as const;
