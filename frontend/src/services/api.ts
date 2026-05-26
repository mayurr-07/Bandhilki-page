import type { BandhilkiUser } from "../types";

// ─── Base URL ─────────────────────────────────────────────────────────────────
const API_BASE =
  (import.meta as unknown as { env: Record<string, string> }).env
    ?.VITE_NEON_API_URL ?? "/api";

// ─── Typed response wrapper ───────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

// ─── Token accessor — avoids circular import with useAuthStore ────────────────
function getToken(): string | null {
  try {
    const raw = localStorage.getItem("bandhilki-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { token?: string } };
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
}

// ─── Core fetch helper ────────────────────────────────────────────────────────
/**
 * Wraps fetch with automatic base URL, Bearer token injection,
 * JSON handling, and error surfacing.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers as Record<string, string> ?? {}),
  };

  // Spread options but override headers with our merged version
  const { headers: _h, ...restOptions } = options ?? {};
  const res = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers,
  });

  const json: ApiResponse<T> = await res.json().catch(() => ({
    success: false,
    message: `HTTP ${res.status} — could not parse response`,
  }));

  if (!res.ok) {
    throw new Error(json.message ?? `HTTP ${res.status}`);
  }

  return json;

}

// ─── DB row → BandhilkiUser mapper ───────────────────────────────────────────
/**
 * Converts a raw Postgres row (snake_case) returned by the backend
 * into the camelCase BandhilkiUser shape expected by the frontend.
 */
export function mapApiUser(row: Record<string, unknown>): BandhilkiUser {
  const validStatuses = ["registration", "selected", "waiting", "present"] as const;
  type Status = (typeof validStatuses)[number];

  const rawStatus = String(row.status ?? "registration").toLowerCase();
  const status: Status = (validStatuses as readonly string[]).includes(rawStatus)
    ? (rawStatus as Status)
    : "registration";

  const rawName = String(row.name ?? "Unknown");
  const avatarFallback = rawName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return {
    id: String(row.id ?? ""),
    name: rawName,
    mobile: String(row.mobile ?? ""),
    email: String(row.email ?? ""),
    city: String(row.city ?? ""),
    organization: row.organization ? String(row.organization) : undefined,
    gender: row.gender ? String(row.gender) : undefined,
    address: row.address ? String(row.address) : undefined,
    registeredAt: String(row.registered_at ?? row.registeredAt ?? new Date().toISOString()),
    status,
    qrGenerated: Boolean(row.qr_generated ?? row.qrGenerated),
    emailSent: Boolean(row.email_sent ?? row.emailSent),
    avatar: String((row.avatar ?? avatarFallback) || "U"),
    scanTime:
      (row.scan_time ?? row.scanTime)
        ? String(row.scan_time ?? row.scanTime)
        : undefined,
    scannedByName: row.scanned_by_name ? String(row.scanned_by_name) : undefined,
    scannedAt: row.scanned_at ? String(row.scanned_at) : undefined,
    qrToken: row.qr_token ? String(row.qr_token) : null,
    // Extended attendee profile fields
    age: row.age != null ? Number(row.age) : undefined,
    state: row.state ? String(row.state) : undefined,
    pincode: row.pincode ? String(row.pincode) : undefined,
    timePreference: row.time_preference != null ? String(row.time_preference) : (row.timePreference != null ? String(row.timePreference) : undefined),
    tshirtSize: row.tshirt_size != null ? String(row.tshirt_size) : (row.tshirtSize != null ? String(row.tshirtSize) : undefined),
    importSource: row.import_source ? String(row.import_source) : undefined,
    importedAt: row.imported_at ? String(row.imported_at) : undefined,
  };
}

// ─── Legacy compat: keep axios stub exports so nothing breaks ─────────────────
// mockRequest / mockLogin were only used for login which has its own mock path.
export async function mockRequest<T>(payload: T, delay = 650): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, delay));
  return payload;
}

export async function mockLogin(email: string, _password: string) {
  return mockRequest(
    {
      token: "bandhilki-admin-token",
      adminName: "Admin",
      email: email || "admin@bandhilki.com",
      isValid: true,
    },
    950
  );
}
