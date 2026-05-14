import type { BandhilkiUser } from "../types";

const API_BASE_URL = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_NEON_API_URL || "/api";

export interface NeonApiResponse {
  success: boolean;
  data?: BandhilkiUser[];
  error?: string;
}

/**
 * Fetches latest registrations from Neon PostgreSQL database.
 * Returns normalized data safe for Zustand consumption.
 */
export async function fetchRegistrations(): Promise<NeonApiResponse> {
  try {
    // In production, this hits your Neon-backed API endpoint
    const response = await fetch(`${API_BASE_URL}/registrations`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        // Add auth token if needed
        // "Authorization": `Bearer ${getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const rawData = await response.json();

    // Validate and normalize data
    if (!Array.isArray(rawData)) {
      throw new Error("Invalid response format: expected array");
    }

    const normalizedUsers: BandhilkiUser[] = rawData
      .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((item) => ({
        id: String(item.id ?? ""),
        name: String(item.name ?? "Unknown"),
        mobile: String(item.mobile ?? ""),
        email: String(item.email ?? ""),
        city: String(item.city ?? ""),
        organization: item.organization ? String(item.organization) : undefined,
        gender: item.gender ? String(item.gender) : undefined,
        address: item.address ? String(item.address) : undefined,
        registeredAt: String(item.registered_at ?? item.registeredAt ?? new Date().toISOString()),
        status: validateStatus(item.status),
        qrGenerated: Boolean(item.qr_generated ?? item.qrGenerated),
        emailSent: Boolean(item.email_sent ?? item.emailSent),
        avatar: String(item.avatar ?? (typeof item.name === "string" ? item.name.charAt(0).toUpperCase() : "U")),
        scanTime: item.scan_time ?? item.scanTime ? String(item.scan_time ?? item.scanTime) : undefined,
      }))
      .filter((user) => user.id && user.name); // Filter out invalid entries

    return {
      success: true,
      data: normalizedUsers,
    };
  } catch (error) {
    console.error("[Neon API] Failed to fetch registrations:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

function validateStatus(status: unknown): BandhilkiUser["status"] {
  const validStatuses: BandhilkiUser["status"][] = ["registration", "selected", "waiting", "present"];
  const normalized = String(status ?? "registration").toLowerCase();
  return validStatuses.includes(normalized as BandhilkiUser["status"])
    ? (normalized as BandhilkiUser["status"])
    : "registration";
}

/**
 * Compares two user arrays for equality.
 * Uses shallow comparison of key fields for performance.
 */
export function usersEqual(a: BandhilkiUser[], b: BandhilkiUser[]): boolean {
  if (a.length !== b.length) return false;

  const sortedA = [...a].sort((x, y) => x.id.localeCompare(y.id));
  const sortedB = [...b].sort((x, y) => x.id.localeCompare(y.id));

  return sortedA.every((userA, index) => {
    const userB = sortedB[index];
    return (
      userA.id === userB.id &&
      userA.status === userB.status &&
      userA.qrGenerated === userB.qrGenerated &&
      userA.emailSent === userB.emailSent &&
      userA.scanTime === userB.scanTime
    );
  });
}
