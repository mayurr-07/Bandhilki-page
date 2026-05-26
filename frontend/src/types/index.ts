export type UserStatus = "registration" | "selected" | "waiting" | "present";

export type ScannerState = "ready" | "success" | "duplicate" | "invalid";

export interface BandhilkiUser {
  id: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  organization?: string;
  gender?: string;
  address?: string;
  registeredAt: string;
  status: UserStatus;
  qrGenerated: boolean;
  emailSent: boolean;
  avatar: string;
  scanTime?: string;
  scannedByUserId?: string;
  scannedByName?: string;
  scannedAt?: string;
  qrToken?: string | null;
  // Extended attendee profile fields (nullable for backward compat)
  age?: number;
  state?: string;
  pincode?: string;
  timePreference?: string;
  tshirtSize?: string;
  importSource?: string;
  importedAt?: string;
}

export interface MetricSummary {
  totalRegistrations: number;
  selectedUsers: number;
  waitingUsers: number;
  presentUsers: number;
}

export interface LinePoint {
  label: string;
  value: number;
}

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  tone: "red" | "purple" | "amber" | "green";
}


export interface AdminProfile {
  name: string;
  role: string;
  email: string;
  avatar: string;
  token?: string;
  is_active?: boolean;
}

export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

export interface EmailSettings {
  senderName: string;
  replyToEmail: string;
  autoInviteEnabled: boolean;
  qrSecurityEnabled: boolean;
}

export interface ScannerSettings {
  duplicateScanCooldown: number;
  autoMarkPresent: boolean;
  scannerSound: boolean;
  invalidQrSound: boolean;
}

export interface RegistrationSettings {
  minSelectionCount: number;
  autoWaitingList: boolean;
  maxRegistrations: number;
}

export interface BandhilkiSettings {
  email: EmailSettings;
  scanner: ScannerSettings;
  registration: RegistrationSettings;
}
