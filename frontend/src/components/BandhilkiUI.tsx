import { AnimatePresence, motion } from "framer-motion";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Gauge,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  UserCheck,
  UserPlus,
  Video,
  X,
  CheckCircle2,
  AlertTriangle,
  User,
} from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  useMemo,
  useState,
} from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { cn } from "../utils/cn";
import { useAuthStore } from "../store/useAuthStore";
import type {
  ActivityItem,
  AdminProfile,
  BandhilkiUser,
  LinePoint,
  NavItem,
  PieSlice,
  ScannerState,
  UserStatus,
} from "../types";

const iconMap = {
  dashboard: LayoutDashboard,
  registrations: UserPlus,
  selected: UserCheck,
  waiting: Users,
  present: ShieldCheck,
  scanner: QrCode,
  settings: Settings,
  logout: LogOut,
  profile: User,
} as const;

export const navItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: "dashboard" },
  { label: "Registrations", path: "/registrations", icon: "registrations" },
  { label: "Selected", path: "/selected", icon: "selected" },
  { label: "Waiting", path: "/waiting", icon: "waiting" },
  { label: "Present Attendees", path: "/present", icon: "present" },
  { label: "Scanner", path: "/scanner", icon: "scanner" },
  { label: "Profile", path: "/profile", icon: "profile" },
  { label: "Settings", path: "/settings", icon: "settings" },
  { label: "Logout", path: "/login", icon: "logout" },
];

const motionSpring = { type: "spring" as const, stiffness: 120, damping: 18 };

function getStatusTone(status: UserStatus | ScannerState) {
  switch (status) {
    case "selected":
    case "success":
      return "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30";
    case "waiting":
    case "duplicate":
      return "bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/30";
    case "present":
      return "bg-lime-500/10 text-lime-300 ring-1 ring-lime-500/30";
    case "invalid":
      return "bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/30";
    default:
      return "bg-white/5 text-zinc-300 ring-1 ring-white/10";
  }
}

export function PremiumButton({
  children,
  className,
  variant = "primary",
  size = "md",
  to,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
  to?: string;
}) {
  const classes = cn(
    "group inline-flex items-center justify-center gap-2 rounded-2xl border font-medium transition-all duration-300",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50",
    "whitespace-nowrap active:scale-95",
    size === "sm" && "h-10 px-4 text-xs sm:text-sm",
    size === "md" && "h-11 px-5 text-sm",
    size === "lg" && "h-12 px-6 text-sm sm:h-14 sm:px-7 sm:text-base",
    variant === "primary" &&
      "border-rose-500/60 bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-600 text-white shadow-[0_0_24px_rgba(244,63,94,0.25)] hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(217,70,239,0.28)]",
    variant === "secondary" &&
      "border-fuchsia-500/40 bg-gradient-to-r from-fuchsia-700/70 via-violet-600/70 to-purple-500/70 text-white shadow-[0_0_22px_rgba(139,92,246,0.25)] hover:-translate-y-0.5",
    variant === "outline" &&
      "border-white/12 bg-white/5 text-zinc-100 hover:-translate-y-0.5 hover:border-rose-500/30 hover:bg-white/8",
    variant === "ghost" && "border-transparent bg-transparent text-zinc-300 hover:bg-white/6 hover:text-white",
    className
  );

  if (to) {
    return (
      <Link to={to} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export function SearchBar({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
      <input
        className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-fuchsia-500/40 focus:bg-white/[0.05]"
        {...props}
      />
    </div>
  );
}

export function StatusBadge({ status }: { status: UserStatus | ScannerState }) {
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]", getStatusTone(status))}>{status}</span>;
}

export function Loader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-3 text-sm text-zinc-300">
      <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-rose-500" />
      <span>{label}</span>
    </div>
  );
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="glass-panel w-full max-w-lg max-w-[95vw] max-h-[90vh] overflow-auto rounded-[28px] p-4 sm:p-6"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">{title}</h3>
              <PremiumButton variant="ghost" size="sm" onClick={onClose}>
                Close
              </PremiumButton>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function Sidebar({ admin }: { admin: AdminProfile }) {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = () => {
    void logout().then(() => navigate("/login", { replace: true }));
  };

  return (
    <aside className="glass-panel relative flex h-full min-h-[calc(100vh-2rem)] w-full min-w-0 flex-col rounded-[28px] p-4 sm:p-5">
      <div className="mb-8 flex items-center gap-3 px-1">
        <div className="relative flex h-14 w-auto shrink-0 items-center justify-center">
          <img 
            src="/logo.png?v=2" 
            alt="Bandhilki" 
            className="h-full w-auto object-contain drop-shadow-[0_0_15px_rgba(251,113,133,0.2)]" 
          />
        </div>
        <div className="hidden min-w-0 flex-col lg:flex">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Creator Hub</p>
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 custom-scrollbar">
        {navItems
          .filter((item) => {
            if (admin.role === "scanner") {
              return ["Scanner", "Present Attendees", "Profile", "Logout"].includes(item.label);
            }
            // Hide scanner-only items for admin? No, admin might want them.
            // But admin usually sees everything.
            // Requirement says Admin: see everything.
            return true;
          })
          .map((item, index) => {
            const Icon = iconMap[item.icon as keyof typeof iconMap] ?? Circle;
            // Logout item gets special click handler
            if (item.icon === "logout") {
              return (
                <motion.div
                  key={item.path}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04, ...motionSpring }}
                >
                  <button
                    onClick={handleLogout}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-transparent px-4 py-3 text-sm text-zinc-400 transition-all duration-300 hover:border-rose-500/20 hover:bg-rose-500/5 hover:text-rose-300"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </motion.div>
              );
            }
            return (
              <motion.div
                key={item.path}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04, ...motionSpring }}
              >
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-all duration-300",
                      isActive
                        ? "border border-rose-500/25 bg-gradient-to-r from-rose-600/20 to-fuchsia-600/15 text-white shadow-[0_0_22px_rgba(239,68,68,0.18)]"
                        : "border border-transparent text-zinc-400 hover:border-white/8 hover:bg-white/[0.03] hover:text-white"
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              </motion.div>
            );
          })}
      </nav>

      <div className="mt-4 shrink-0 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
        <p className="truncate text-sm font-medium text-white">{admin.name}</p>
        <p className="truncate mt-1 text-xs text-zinc-500">{admin.email}</p>
      </div>
    </aside>
  );
}

export function Topbar({
  admin,
  title,
  subtitle,
  onMenuClick,
}: {
  admin: AdminProfile;
  title: string;
  subtitle: string;
  onMenuClick?: () => void;
}) {

  return (
    <div className="glass-panel mb-6 flex min-w-0 flex-col gap-4 rounded-[28px] px-3 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div className="flex min-w-0 items-center justify-between gap-3 sm:gap-4 lg:justify-start">
        {onMenuClick ? (
          <button
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/5 active:scale-95 lg:hidden"
            onClick={onMenuClick}
          >
            <Menu className="h-4 w-4" />
          </button>
        ) : null}
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-xl lg:text-2xl">{title}</h1>
          <p className="mt-0.5 truncate text-xs text-zinc-500 sm:text-sm">{subtitle}</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center lg:flex-1 lg:justify-end lg:gap-4">
        <SearchBar placeholder="Search hub..." className="w-full sm:max-w-[240px] lg:max-w-xs" />
        <div className="flex items-center justify-between gap-3 sm:justify-end lg:gap-4">
          <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-1.5 transition-colors hover:bg-white/5 cursor-pointer">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-rose-500 to-fuchsia-600 font-semibold text-white shadow-[0_0_15px_rgba(217,70,239,0.25)] sm:h-10 sm:w-10 sm:rounded-2xl">
              {admin.avatar}
            </div>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-medium text-white">{admin.name}</p>
              <p className="truncate text-[10px] text-zinc-500 uppercase tracking-wider">{admin.role}</p>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MetricCard({
  title,
  value,
  change,
  icon,
  tone = "rose",
}: {
  title: string;
  value: string;
  change: string;
  icon: ReactNode;
  tone?: "rose" | "violet" | "amber" | "green";
}) {
  const toneClasses = {
    rose: "from-rose-500/15 to-transparent border-rose-500/20 shadow-[0_0_26px_rgba(239,68,68,0.12)]",
    violet: "from-violet-500/15 to-transparent border-violet-500/20 shadow-[0_0_26px_rgba(139,92,246,0.12)]",
    amber: "from-amber-500/15 to-transparent border-amber-500/20 shadow-[0_0_26px_rgba(245,158,11,0.12)]",
    green: "from-emerald-500/15 to-transparent border-emerald-500/20 shadow-[0_0_26px_rgba(16,185,129,0.12)]",
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22 }}
      className={cn(
        "relative overflow-hidden rounded-[28px] border bg-white/[0.03] p-4 sm:p-5",
        "bg-gradient-to-br",
        toneClasses[tone]
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-zinc-400 sm:text-sm">{title}</p>
          <p className="mt-1 text-xl font-bold tracking-tight text-white sm:mt-3 sm:text-3xl lg:text-4xl">{value}</p>
          <p className="mt-1 truncate text-[10px] font-medium text-emerald-300 sm:mt-2 sm:text-xs">{change}</p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/20 text-white sm:h-14 sm:w-14 sm:rounded-2xl">
          {icon}
        </div>
      </div>
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/5 blur-2xl" />
    </motion.div>
  );
}

export function AnalyticsCard({
  title,
  subtitle,
  action,
  children,
  className,
  compact = false,
}: {
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <motion.section
      className={cn(
        "glass-panel flex flex-col rounded-[24px]",
        compact ? "p-3 sm:p-3.5" : "p-4 sm:p-5 lg:p-6",
        className
      )}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", compact ? "mb-3" : "mb-5")}>
        <div className="min-w-0">
          <h3 className={cn("truncate font-bold text-white", compact ? "text-sm" : "text-base sm:text-lg")}>{title}</h3>
          {subtitle ? (
            <p className={cn("mt-0.5 truncate text-zinc-500", compact ? "text-[10px] uppercase tracking-wider text-zinc-600" : "text-xs sm:text-sm")}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

export function LineChart({ data }: { data: LinePoint[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const points = useMemo(() => {
    if (!data || data.length === 0) return [];
    const max = Math.max(...data.map((item) => item.value));
    const min = Math.min(...data.map((item) => item.value));
    const range = max - min || 1;

    return data.map((item, index) => {
      const x = (index / (data.length - 1 || 1)) * 100;
      const y = 42 - ((item.value - min) / range) * 30;
      return { x, y, label: item.label, value: item.value };
    });
  }, [data]);

  const bezierPath = useMemo(() => {
    if (points.length === 0) return "";
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 3;
      const cpY1 = p0.y;
      const cpX2 = p1.x - (p1.x - p0.x) / 3;
      const cpY2 = p1.y;
      path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }
    return path;
  }, [points]);

  const fillPath = useMemo(() => {
    if (points.length === 0) return "";
    return `${bezierPath} L ${points[points.length - 1].x} 50 L ${points[0].x} 50 Z`;
  }, [points, bezierPath]);

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : null;

  // Viewport Boundary Protection & Auto-Flip
  const tooltipTransform = useMemo(() => {
    if (!activePoint) return "";
    if (activePoint.x < 25) return "translateX(10px) translateY(-110%)"; // Shift right
    if (activePoint.x > 75) return "translateX(-110%) translateY(-110%)"; // Shift left
    return "translateX(-50%) translateY(-110%)"; // Center
  }, [activePoint]);

  return (
    <div className="space-y-4">
      <div className="relative h-44 rounded-2xl border border-white/6 bg-black/20 p-4">
        <svg viewBox="0 0 100 50" className="h-full w-full overflow-visible select-none">
          <defs>
            <linearGradient id="lineGlow" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#d946ef" />
            </linearGradient>
            <linearGradient id="lineFill" x1="0%" x2="0%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(244,63,94,0.18)" />
              <stop offset="100%" stopColor="rgba(244,63,94,0.00)" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {[10, 20, 30, 40].map((y) => (
            <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgba(255,255,255,0.03)" strokeDasharray="2 4" strokeWidth="0.5" />
          ))}

          {/* Hover reference line */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={50}
              stroke="rgba(255,255,255,0.1)"
              strokeDasharray="2 2"
              strokeWidth="0.8"
            />
          )}

          {/* Smooth bezier area fill */}
          {fillPath && <path d={fillPath} fill="url(#lineFill)" />}

          {/* Smooth bezier line */}
          {bezierPath && (
            <path
              d={bezierPath}
              fill="none"
              stroke="url(#lineGlow)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Glow circle highlights */}
          {points.map((p, idx) => (
            <circle
              key={idx}
              cx={p.x}
              cy={p.y}
              r="1.2"
              fill={idx === hoveredIndex ? "#f43f5e" : "rgba(255, 255, 255, 0.25)"}
              className="transition-colors duration-200"
            />
          ))}

          {/* Active point focal ring */}
          {activePoint && (
            <>
              <circle cx={activePoint.x} cy={activePoint.y} r="3" fill="#f43f5e" />
              <circle cx={activePoint.x} cy={activePoint.y} r="6" fill="none" stroke="#f43f5e" strokeWidth="1" strokeOpacity="0.4" />
            </>
          )}

          {/* Interactive hover zones */}
          {points.map((_, index) => {
            const x = (index / (points.length - 1 || 1)) * 100;
            const width = 100 / (points.length - 1 || 1);
            const startX = x - width / 2;
            return (
              <rect
                key={index}
                x={`${Math.max(0, startX)}%`}
                y="0"
                width={`${width}%`}
                height="100%"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>

        {/* Dynamic Tooltip */}
        {activePoint && (
          <div
            className="absolute z-30 pointer-events-none rounded-xl border border-white/8 bg-black/85 p-3 text-left shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-150 ease-out"
            style={{
              left: `${activePoint.x}%`,
              top: `${(activePoint.y / 50) * 100}%`,
              transform: tooltipTransform,
            }}
          >
            <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">{activePoint.label}</p>
            <p className="mt-0.5 text-xs font-semibold text-white">{activePoint.value.toLocaleString()} registrations</p>
          </div>
        )}
      </div>

      {/* X-Axis Labels (perfect absolute alignment) */}
      <div className="relative mt-2 h-5 w-full">
        {points.map((p) => (
          <span
            key={p.label}
            className="absolute -translate-x-1/2 text-[10px] font-semibold tracking-wider text-zinc-500 hover:text-zinc-300 transition-colors duration-200 cursor-default"
            style={{ left: `${p.x}%` }}
          >
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({ data }: { data: PieSlice[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const total = useMemo(() => data.reduce((sum, item) => sum + item.value, 0), [data]);
  const circumference = 2 * Math.PI * 42; // ~263.89

  const segments = useMemo(() => {
    let offset = 0;
    return data.map((slice, index) => {
      const percentage = total > 0 ? slice.value / total : 0;
      const segment = percentage * circumference;
      const result = {
        ...slice,
        strokeDasharray: `${Math.max(0, segment - 4)} ${circumference}`,
        strokeDashoffset: -offset,
        percentage: (percentage * 100).toFixed(1),
        index,
      };
      offset += segment;
      return result;
    });
  }, [data, total, circumference]);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
      {/* Donut Container */}
      <div className="relative mx-auto h-48 w-48 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full">
          {/* Background circle track */}
          <circle cx="60" cy="60" r="42" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="10" />
          
          {/* Segments */}
          {segments.map((segment) => {
            const isHovered = hoveredIndex === segment.index;
            return (
              <motion.circle
                key={segment.label}
                cx="60"
                cy="60"
                r="42"
                fill="transparent"
                stroke={segment.color}
                strokeWidth={isHovered ? 14 : 10}
                strokeDasharray={segment.strokeDasharray}
                strokeDashoffset={segment.strokeDashoffset}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="transition-all duration-200 cursor-pointer origin-center"
                style={{ transform: "rotate(-90deg)", transformOrigin: "60px 60px" }}
                onMouseEnter={() => setHoveredIndex(segment.index)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>

        {/* Dynamic Center Metric */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.p
              key={hoveredIndex === null ? "total" : `val-${hoveredIndex}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
              className="text-3xl font-black text-white tracking-tight"
            >
              {(hoveredIndex === null ? total : data[hoveredIndex].value).toLocaleString()}
            </motion.p>
          </AnimatePresence>
          <AnimatePresence mode="wait">
            <motion.p
              key={hoveredIndex === null ? "total-lbl" : `lbl-${hoveredIndex}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="text-[10px] uppercase font-bold tracking-[0.2em] text-zinc-400 mt-0.5"
            >
              {hoveredIndex === null ? "Total Cohort" : data[hoveredIndex].label}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* Legends and Linear Progress indicators */}
      <div className="flex-1 space-y-3.5 w-full">
        {segments.map((segment) => {
          const isHovered = hoveredIndex === segment.index;
          return (
            <div
              key={segment.label}
              className={cn(
                "group rounded-2xl border px-4 py-3 transition-all duration-200 cursor-pointer",
                isHovered 
                  ? "border-white/12 bg-white/[0.04] shadow-[0_4px_20px_rgba(255,255,255,0.02)] scale-[1.01]" 
                  : "border-white/6 bg-black/20 hover:border-white/10 hover:bg-white/[0.02]"
              )}
              onMouseEnter={() => setHoveredIndex(segment.index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: segment.color, color: segment.color }} />
                  <span className="text-sm font-semibold text-zinc-300 group-hover:text-white transition-colors duration-200">
                    {segment.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-bold text-white">{segment.value.toLocaleString()}</span>
                  <span className="text-[10px] text-zinc-500 font-medium">{segment.percentage}%</span>
                </div>
              </div>
              
              {/* Sleek Progress Track */}
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: segment.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${segment.percentage}%` }}
                  transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ActivityList({ items }: { items: ActivityItem[] }) {
  const toneMap = {
    red: "bg-rose-500/15 text-rose-300",
    purple: "bg-violet-500/15 text-violet-300",
    amber: "bg-amber-500/15 text-amber-300",
    green: "bg-emerald-500/15 text-emerald-300",
  } as const;

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id} className="flex gap-3 rounded-2xl border border-white/6 bg-black/20 p-3">
          <div className={cn("mt-1 flex h-9 w-9 items-center justify-center rounded-2xl", toneMap[item.tone])}>
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">{item.title}</p>
                <p className="mt-1 text-xs text-zinc-500">{item.description}</p>
              </div>
              <span className="text-[11px] text-zinc-500">{item.timestamp}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScannerCard({
  scannerState,
  lastScanned,
  stats,
  children,
}: {
  scannerState: ScannerState;
  lastScanned: BandhilkiUser | null;
  stats: { label: string; value: string }[];
  children?: ReactNode;
}) {
  const statusLabel =
    scannerState === "success"
      ? "Attendance Marked"
      : scannerState === "duplicate"
        ? "Already Present"
        : scannerState === "invalid"
          ? "Invalid QR"
          : "QR Scanner";

  return (
    <div className="flex h-full flex-col gap-4">
      <AnalyticsCard title="QR Scanner" subtitle={statusLabel} className="flex-1">
        <div className="scanner-frame relative mb-5 flex h-48 items-center justify-center overflow-hidden rounded-[28px] border border-rose-500/30 bg-[radial-gradient(circle_at_top,_rgba(239,68,68,0.18),transparent_55%),linear-gradient(180deg,rgba(17,17,24,0.95),rgba(9,9,11,0.94))] sm:h-64">
          <div className="absolute inset-7 rounded-[24px] border border-dashed border-white/10" />
          <div className="scanner-sweep absolute left-6 right-6 top-1/2 h-px bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-80" />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border border-white/10 bg-black/40 shadow-[0_0_35px_rgba(239,68,68,0.12)] sm:h-36 sm:w-36 sm:rounded-[24px]">
            <QrCode className="h-14 w-14 text-white sm:h-20 sm:w-20" />
          </div>
          <div className="absolute left-6 top-6 h-7 w-7 rounded-tl-2xl border-l-2 border-t-2 border-rose-400" />
          <div className="absolute right-6 top-6 h-7 w-7 rounded-tr-2xl border-r-2 border-t-2 border-rose-400" />
          <div className="absolute bottom-6 left-6 h-7 w-7 rounded-bl-2xl border-b-2 border-l-2 border-rose-400" />
          <div className="absolute bottom-6 right-6 h-7 w-7 rounded-br-2xl border-b-2 border-r-2 border-rose-400" />
        </div>
        <div className="text-center">
          <StatusBadge status={scannerState} />
          <p className="mt-3 text-xs leading-relaxed text-zinc-400 sm:text-sm">Scan QR code to mark attendance. Point camera to sync entry instantly.</p>
        </div>
        {children ? <div className="mt-5">{children}</div> : null}
      </AnalyticsCard>

      <AnalyticsCard title="Last Scanned" subtitle={lastScanned ? `Scanned at ${lastScanned.scanTime ?? "--"}` : "Awaiting first entry"}>
        {lastScanned ? (
          <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-black/20 p-3 sm:gap-4 sm:rounded-[24px] sm:p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-lg font-bold text-white shadow-[0_0_20px_rgba(217,70,239,0.25)] sm:h-14 sm:w-14 sm:rounded-2xl">
              {lastScanned.avatar}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white sm:text-base">{lastScanned.name}</p>
                  <p className="truncate text-xs text-zinc-500">{lastScanned.mobile}</p>
                </div>
                <StatusBadge status={lastScanned.status} />
              </div>
            </div>
          </div>
        ) : (
          <p className="py-2 text-center text-sm text-zinc-600 italic">No scans in this session.</p>
        )}
      </AnalyticsCard>

      <div className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="glass-panel rounded-2xl p-3 text-center sm:rounded-[24px] sm:p-4">
            <p className="truncate text-[9px] font-black uppercase tracking-[0.15em] text-zinc-600 sm:text-[10px] sm:tracking-[0.18em]">{stat.label}</p>
            <p className="mt-2 text-xl font-bold text-white sm:mt-3 sm:text-3xl">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuickActionGrid({ actions }: { actions: { label: string; onClick?: () => void; tone?: "primary" | "secondary" | "outline"; icon?: ReactNode; disabled?: boolean }[] }) {
  return (
    <div className="grid gap-3">
      {actions.map((action) => (
        <PremiumButton key={action.label} variant={action.tone ?? "primary"} onClick={action.onClick} className="w-full justify-center" disabled={action.disabled}>
          {action.icon}
          {action.label}
        </PremiumButton>
      ))}
    </div>
  );
}

export function StatPill({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300 shadow-[0_0_18px_rgba(255,255,255,0.04)]">
      <span className="text-rose-300">{icon}</span>
      {label}
    </div>
  );
}

export function SectionHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">{title}</h2>
        {subtitle ? <p className="mt-2 text-sm text-zinc-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-[28px] border border-white/8 bg-white/[0.03] px-6 py-12 text-center">
      <Gauge className="mx-auto h-10 w-10 text-zinc-500" />
      <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
    </div>
  );
}

export function ActivitySummaryCard({ icon, title, value, caption }: { icon: ReactNode; title: string; value: string; caption: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[20px] border border-white/8 bg-white/[0.03] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/20 text-white">
        <div className="scale-75">{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">{title}</p>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <span className="text-xl font-black tracking-tight text-white">{value}</span>
          {caption && <span className="truncate text-[10px] text-zinc-600 font-medium">{caption}</span>}
        </div>
      </div>
    </div>
  );
}

export function TableToolbar({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">{left}{right}</div>;
}

export function DataTable<TData>({
  data,
  columns,
}: {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
    autoResetPageIndex: false,
  });

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/8 bg-white/[0.03]">
      <div className="table-scroll w-full overflow-x-auto overscroll-x-contain">
        <table className="min-w-[760px] w-full text-left lg:min-w-full">
          <thead className="sticky top-0 z-10 border-b border-white/8 bg-black/80 text-xs uppercase tracking-[0.18em] text-zinc-500 backdrop-blur-xl">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-4 py-4 font-medium sm:px-5">
                    {header.isPlaceholder ? null : (
                      <button
                        className={cn(
                          "inline-flex items-center gap-2",
                          header.column.getCanSort() && "transition-colors hover:text-white"
                        )}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-white/6 text-sm text-zinc-200 transition-colors odd:bg-white/[0.01] hover:bg-white/[0.04] last:border-b-0">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-4 align-middle sm:px-5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-4 border-t border-white/8 px-4 py-4 text-sm text-zinc-400 sm:px-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="break-words">
          Showing {table.getRowModel().rows.length} of {data.length} entries
        </p>
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <PremiumButton size="sm" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="h-9 w-9 p-0 sm:h-10 sm:w-10 sm:px-4">
            <ChevronLeft className="h-4 w-4" />
          </PremiumButton>
          <span className="px-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-zinc-500 sm:px-2 sm:text-xs sm:tracking-[0.16em]">
            Page 
            <input
              type="number"
              min={1}
              max={table.getPageCount() || 1}
              value={table.getState().pagination.pageIndex + 1}
              onChange={(e) => {
                const page = e.target.value ? Number(e.target.value) - 1 : 0;
                table.setPageIndex(page);
              }}
              className="h-8 w-16 rounded-xl border border-white/10 bg-white/[0.05] text-center text-white outline-none focus:border-rose-500/40"
            />
            / {table.getPageCount() || 1}
          </span>
          <PremiumButton size="sm" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="h-9 w-9 p-0 sm:h-10 sm:w-10 sm:px-4">
            <ChevronRight className="h-4 w-4" />
          </PremiumButton>
        </div>
      </div>
    </div>
  );
}

export function AvatarCell({ user }: { user: BandhilkiUser }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-sm font-semibold text-white shadow-[0_0_18px_rgba(217,70,239,0.22)]">
        {user.avatar}
      </div>
      <div>
        <p className="font-medium text-white">{user.name}</p>
        <p className="text-xs text-zinc-500">{user.id}</p>
      </div>
    </div>
  );
}

export function HeroSurface({ children }: { children: ReactNode }) {
  return <div className="glass-panel rounded-[28px] p-4 sm:rounded-[34px] sm:p-6 md:p-8">{children}</div>;
}

export function CreatorStudioVisual() {
  return (
    <div className="relative h-[420px] overflow-hidden rounded-[32px] border border-white/10 bg-[radial-gradient(circle_at_30%_20%,rgba(217,70,239,0.24),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(239,68,68,0.25),transparent_28%),linear-gradient(180deg,#09090b,#120811_60%,#09090b)] p-8 shadow-[inset_0_0_60px_rgba(0,0,0,0.5)]">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] opacity-25" />
      <div className="absolute right-10 top-8 h-1 w-40 rotate-[-8deg] rounded-full bg-gradient-to-r from-transparent via-rose-400 to-rose-500 shadow-[0_0_25px_rgba(251,113,133,0.8)]" />
      <div className="absolute left-12 top-16 h-44 w-44 rounded-full bg-rose-600/10 blur-3xl" />
      <div className="absolute right-12 top-20 h-52 w-52 rounded-full bg-fuchsia-600/10 blur-3xl" />

      <div className="absolute bottom-0 left-0 right-0 h-36 bg-gradient-to-t from-black/75 to-transparent" />
      <div className="absolute bottom-8 left-8 right-8 h-20 rounded-[28px] border border-white/10 bg-black/45 backdrop-blur-sm" />
      <div className="absolute bottom-20 left-20 h-28 w-48 rounded-[28px] border border-rose-500/25 bg-gradient-to-br from-rose-500/18 to-black/70 shadow-[0_0_30px_rgba(239,68,68,0.18)]">
        <div className="absolute inset-4 rounded-[22px] border border-white/10 bg-[radial-gradient(circle_at_center,rgba(217,70,239,0.22),rgba(0,0,0,0.75))]" />
        <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.45)]" />
      </div>
      <div className="absolute bottom-24 right-24 flex h-24 w-24 items-center justify-center rounded-[28px] border border-white/10 bg-black/40 shadow-[0_0_26px_rgba(217,70,239,0.15)]">
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-rose-500 to-fuchsia-600 shadow-[0_0_28px_rgba(239,68,68,0.45)]" />
      </div>
      <div className="absolute bottom-24 left-8 h-24 w-16 rounded-full border border-white/10 bg-black/30" />
      <div className="absolute bottom-40 left-11 h-24 w-2 rounded-full bg-white/10" />
      <div className="absolute bottom-52 left-6 h-16 w-16 rotate-12 rounded-3xl border border-white/10 bg-black/50 shadow-[0_0_18px_rgba(239,68,68,0.12)]" />
      <div className="absolute bottom-16 left-52 h-16 w-28 rounded-[22px] border border-white/10 bg-black/35" />
      <div className="absolute right-14 top-16 flex h-24 w-24 items-center justify-center rounded-[28px] border border-white/10 bg-black/35">
        <div className="rounded-[20px] border border-rose-500/30 bg-gradient-to-br from-rose-500/15 to-fuchsia-500/8 p-4 shadow-[0_0_18px_rgba(239,68,68,0.2)]">
          <Video className="h-8 w-8 text-rose-300" />
        </div>
      </div>
      <div className="absolute right-24 top-36 flex h-28 w-28 items-center justify-center rounded-[28px] border border-white/10 bg-black/35">
        <div className="rounded-[20px] border border-white/10 bg-gradient-to-br from-fuchsia-500/15 to-rose-500/10 p-4 shadow-[0_0_18px_rgba(217,70,239,0.18)]">
          <Mail className="h-8 w-8 text-fuchsia-200" />
        </div>
      </div>
    </div>
  );
}

export function Tooltip({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="group relative inline-flex">
      {children}
      <div className="pointer-events-none absolute -top-10 left-1/2 z-50 hidden -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/10 bg-black/90 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-sm group-hover:block">
        {text}
        <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-white/10 bg-black/90" />
      </div>
    </div>
  );
}

export function Toast({
  message,
  type = "success",
  onDismiss,
}: {
  message: string;
  type?: "success" | "error" | "warning";
  onDismiss?: () => void;
}) {
  const tone = {
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200 shadow-[0_0_30px_rgba(16,185,129,0.15)]",
    error: "border-rose-500/30 bg-rose-500/10 text-rose-200 shadow-[0_0_30px_rgba(244,63,94,0.15)]",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-200 shadow-[0_0_30px_rgba(245,158,11,0.15)]",
  };
  const Icon = type === "success" ? CheckCircle2 : type === "error" ? X : AlertTriangle;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      className={`glass-panel flex items-center gap-3 rounded-2xl border p-4 ${tone[type]}`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <p className="flex-1 text-sm font-medium">{message}</p>
      {onDismiss ? (
        <button className="shrink-0 opacity-60 transition-opacity hover:opacity-100" onClick={onDismiss}>
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </motion.div>
  );
}

export function AnimatedCounter({ value }: { value: string }) {
  return (
    <span className="inline-block">
      {value}
    </span>
  );
}

export function ActionButton({
  icon,
  tooltip,
  onClick,
  disabled,
  variant = "default",
}: {
  icon: ReactNode;
  tooltip: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "danger" | "primary" | "success";
}) {
  const variantClass = {
    default: "text-zinc-400 hover:text-white hover:border-rose-500/30 hover:bg-white/8",
    danger: "text-rose-400/70 hover:text-rose-300 hover:border-rose-500/30 hover:bg-rose-500/10",
    primary: "text-fuchsia-300/70 hover:text-fuchsia-200 hover:border-fuchsia-500/30 hover:bg-fuchsia-500/10",
    success: "text-emerald-400/70 hover:text-emerald-300 hover:border-emerald-500/30 hover:bg-emerald-500/10",
  };

  return (
    <Tooltip text={tooltip}>
      <button
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_18px_rgba(244,63,94,0.15)]",
          variantClass[variant],
          disabled && "pointer-events-none cursor-not-allowed opacity-30"
        )}
        onClick={onClick}
        disabled={disabled}
      >
        {icon}
      </button>
    </Tooltip>
  );
}

export function PremiumModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeClass = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={cn(
              "glass-panel flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[28px] p-4 shadow-2xl sm:p-6 lg:p-8",
              "max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-3rem)]",
              sizeClass[size]
            )}
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h3>
                {subtitle ? <p className="mt-1 break-words text-sm text-zinc-500">{subtitle}</p> : null}
              </div>
              <button
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-400 transition-all hover:bg-white/8 hover:text-white active:scale-90"
                onClick={onClose}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {children}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
