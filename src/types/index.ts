export type StaticQRKind = "url" | "text" | "wifi" | "vcard" | "email" | "sms";

export interface StaticFormState {
  kind: StaticQRKind;
  url: string;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: "WPA" | "WEP" | "nopass";
  vcardName: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardOrg: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  smsNumber: string;
  smsBody: string;
}

/** Mirrors the backend `QrCodeResponse` (`docs/QR_CODES.md`). */
export interface DynamicLink {
  id: string;
  /** User-supplied display name (1–100 chars, unique per user per folder/root). */
  name: string;
  /** Server-generated 8-character short code; shown as secondary metadata. */
  slug: string;
  destination: string;
  /** Backend-issued short link (`{API_BASE_URL}/r/{slug}/`) encoded in the QR. */
  resolverUrl: string;
  scans: number;
  updatedAt: string;
  createdAt: string;
  /** null / missing = Root folder. */
  folderId?: string | null;
  /** Client-only rendering snapshot — the backend does not store designs. */
  custom?: QRCustomization;
}

/** Query accepted by `GET /api/v1/qrs/` (backend `docs/QR_CODES.md`). */
export interface QrListQuery {
  page?: number;
  pageSize?: number;
  /** Mutually exclusive with `rootOnly` (backend returns 422). */
  folderId?: string | null;
  rootOnly?: boolean;
  /** Case-insensitive name / slug / destination search, max 100 chars. */
  search?: string;
}

/** Paginated envelope returned by list endpoints. */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface QRExportOptions {
  fgColor: string;
  bgColor: string;
  size: number;
}

/* ── QR customization (shared by static + dynamic flows) ────────── */

export type QRModuleStyle =
  | "square"
  | "rounded"
  | "dots"
  | "extra-rounded"
  | "classy"
  | "classy-rounded";

export type QREyeBorderStyle =
  | "square"
  | "extra-rounded"
  | "circle"
  | "leaf"
  | "dome"
  | "dome-br"
  | "arch"
  | "soft-br"
  | "petal"
  | "shield"
  | "skewed"
  | "teardrop"
  | "cut-corner"
  | "cut-corner-br"
  | "brush";
export type QREyeCenterStyle =
  | "square"
  | "dot"
  | "diamond"
  | "round"
  | "leaf"
  | "dome"
  | "dome-br"
  | "skewed"
  | "brush"
  | "star"
  | "burst"
  | "notched-x"
  | "rounded-x"
  | "plus"
  | "clover"
  | "heart";

export type QRLogoType = "none" | "builtin" | "upload";
export type QRLogoSize = "sm" | "md" | "lg";

export type QRErrorCorrection = "L" | "M" | "Q" | "H";

export interface QRForegroundGradient {
  from: string;
  to: string;
  rotation?: number;
}

export interface QRCustomization {
  /** Selected module + finder geometry, when one has been applied. */
  geometryId?: string;
  /** Optional gradient applied to the QR foreground and finder artwork. */
  fgGradient?: QRForegroundGradient | null;
  moduleStyle: QRModuleStyle;
  foregroundColor: string;
  backgroundColor: string;
  eyeBorderStyle: QREyeBorderStyle;
  eyeCenterStyle: QREyeCenterStyle;
  /** Empty string = follow the module (foreground) color. */
  eyeBorderColor: string;
  /** Empty string = follow the module (foreground) color. */
  eyeCenterColor: string;
  logoType: QRLogoType;
  builtinLogo: string | null;
  /** Empty string = follow the module (foreground) color. */
  builtinLogoColor?: string;
  /** Data URL or object-storage URL of the composited logo tile. */
  uploadedLogo: string | null;
  /** Object-storage URL persisted by the backend for uploaded logos. */
  logoUrl?: string | null;
  logoSize: QRLogoSize;
  errorCorrection: QRErrorCorrection;
  /** Designer module motif id ("none" or a MODULE_MOTIFS id). */
  moduleMotif: string;
}

export const DEFAULT_QR_CUSTOMIZATION: QRCustomization = {
  moduleStyle: "square",
  foregroundColor: "#000000",
  backgroundColor: "#FFFFFF",
  eyeBorderStyle: "square",
  eyeCenterStyle: "square",
  eyeBorderColor: "",
  eyeCenterColor: "",
  logoType: "none",
  builtinLogo: null,
  uploadedLogo: null,
  logoUrl: null,
  logoSize: "md",
  errorCorrection: "M",
  moduleMotif: "none",
};
