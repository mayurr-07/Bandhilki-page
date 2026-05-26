import { apiFetch } from "./api";
import type { BandhilkiUser } from "../types";

// No unused constants here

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
    const res = await apiFetch<BandhilkiUser[]>("/registrations");

    if (!res.success || !res.data) {
      throw new Error(res.message || "Failed to fetch registrations");
    }

    const normalizedUsers: BandhilkiUser[] = res.data
      .map((item: any) => ({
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
        scannedByUserId: item.scanned_by_user_id,
        scannedByName: item.scanned_by_name,
        scannedAt: item.scanned_at,
        qrToken: item.qr_token ?? item.qrToken ?? null,
        // Extended attendee profile fields
        age: item.age != null ? Number(item.age) : undefined,
        state: item.state ? String(item.state) : undefined,
        pincode: item.pincode ? String(item.pincode) : undefined,
        timePreference: item.time_preference != null ? String(item.time_preference) : (item.timePreference != null ? String(item.timePreference) : undefined),
        tshirtSize: item.tshirt_size != null ? String(item.tshirt_size) : (item.tshirtSize != null ? String(item.tshirtSize) : undefined),
        importSource: item.import_source ? String(item.import_source) : undefined,
        importedAt: item.imported_at ? String(item.imported_at) : undefined,
      }))
      .filter((user) => user.id && user.name);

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
