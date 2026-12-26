import { apiFetch, API_BASE_URL } from "./api";
import type {
  DynamicLink,
  PaginatedResult,
  QRCustomization,
  QRErrorCorrection,
  QREyeBorderStyle,
  QREyeCenterStyle,
  QRLogoSize,
  QRLogoType,
  QRModuleStyle,
  QrListQuery,
} from "../types";
import { DEFAULT_QR_CUSTOMIZATION } from "../types";

/**
 * Dynamic QR layer backed by the backend (`inoqr-backend/docs/QR_CODES.md`).
 * Both QR metadata and styling (`design`) are stored on the backend; uploaded
 * center logos live at object-storage URLs returned by `/api/v1/qrs/logo/`.
 */

export interface QrDesign {
  geometryId?: string | null;
  fgGradient?: QRCustomization["fgGradient"];
  moduleStyle: string;
  foregroundColor: string;
  backgroundColor: string;
  eyeBorderStyle: string;
  eyeCenterStyle: string;
  eyeBorderColor: string;
  eyeCenterColor: string;
  logoType: string;
  builtinLogo: string | null;
  builtinLogoColor?: string;
  logoUrl: string | null;
  logoSize: string;
  errorCorrection: string;
  moduleMotif: string;
}

interface QrApi {
  id: string;
  name: string;
  folder_id: string | null;
  slug: string;
  destination: string;
  resolver_url: string | null;
  design: QrDesign | null;
  total_scans: number | null;
  created_at: string;
  updated_at: string;
}

interface QrPageApi {
  items: QrApi[];
  total: number;
  page: number;
  page_size: number;
}

export interface CreateQrInput {
  name: string;
  destination: string;
  folderId?: string | null;
  design?: QrDesign | null;
}

export interface BulkResult {
  deleted_count?: number;
  moved_count?: number;
}

/** Converts frontend customization state into the backend `QrDesign` shape. */
export function toQrDesign(custom: QRCustomization): QrDesign {
  const uploadedUrl =
    custom.logoUrl ??
    (custom.uploadedLogo && /^https?:\/\//i.test(custom.uploadedLogo)
      ? custom.uploadedLogo
      : null);
  return {
    geometryId: custom.geometryId ?? null,
    fgGradient: custom.fgGradient ?? null,
    moduleStyle: custom.moduleStyle,
    foregroundColor: custom.foregroundColor.toUpperCase(),
    backgroundColor: custom.backgroundColor.toUpperCase(),
    eyeBorderStyle: custom.eyeBorderStyle,
    eyeCenterStyle: custom.eyeCenterStyle,
    eyeBorderColor: custom.eyeBorderColor,
    eyeCenterColor: custom.eyeCenterColor,
    logoType: custom.logoType,
    builtinLogo: custom.logoType === "builtin" ? custom.builtinLogo : null,
    builtinLogoColor: custom.builtinLogoColor ?? "",
    logoUrl: custom.logoType === "upload" ? uploadedUrl : null,
    logoSize: custom.logoSize,
    errorCorrection: custom.errorCorrection,
    moduleMotif: custom.moduleMotif,
  };
}

function fromQrDesign(design: QrDesign): QRCustomization {
  return {
    ...DEFAULT_QR_CUSTOMIZATION,
    geometryId: design.geometryId ?? undefined,
    fgGradient: design.fgGradient ?? null,
    moduleStyle: design.moduleStyle as QRModuleStyle,
    foregroundColor: design.foregroundColor,
    backgroundColor: design.backgroundColor,
    eyeBorderStyle: design.eyeBorderStyle as QREyeBorderStyle,
    eyeCenterStyle: design.eyeCenterStyle as QREyeCenterStyle,
    eyeBorderColor: design.eyeBorderColor ?? "",
    eyeCenterColor: design.eyeCenterColor ?? "",
    logoType: design.logoType as QRLogoType,
    builtinLogo: design.builtinLogo ?? null,
    builtinLogoColor: design.builtinLogoColor ?? "",
    logoUrl: design.logoUrl ?? null,
    uploadedLogo: design.logoType === "upload" ? design.logoUrl : null,
    logoSize: design.logoSize as QRLogoSize,
    errorCorrection: design.errorCorrection as QRErrorCorrection,
    moduleMotif: design.moduleMotif ?? "none",
  };
}

function hydrate(qr: QrApi): DynamicLink {
  return {
    id: qr.id,
    name: qr.name,
    slug: qr.slug,
    destination: qr.destination,
    resolverUrl: qr.resolver_url ?? shortUrl(qr.slug),
    scans: qr.total_scans ?? 0,
    createdAt: qr.created_at,
    updatedAt: qr.updated_at,
    folderId: qr.folder_id ?? null,
    custom: qr.design ? fromQrDesign(qr.design) : { ...DEFAULT_QR_CUSTOMIZATION },
  };
}

/**
 * Canonical short-link form encoded into a dynamic QR. The backend serves
 * `GET /r/{slug}/` and issues the 302 + records the scan. Override the origin
 * with `VITE_RESOLVER_BASE_URL` when using a public short-link host.
 */
export function shortUrl(slug: string): string {
  const raw = import.meta.env.VITE_RESOLVER_BASE_URL;
  const base = (raw ? String(raw) : `${API_BASE_URL}/r`).replace(/\/+$/, "");
  return `${base}/${slug}/`;
}

function listQuery(query: QrListQuery): string {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    page_size: String(Math.min(100, query.pageSize ?? 100)),
  });
  if (query.folderId) params.set("folder_id", query.folderId);
  // `folder_id` and `root_only` are mutually exclusive on the backend (422).
  if (query.rootOnly && !query.folderId) params.set("root_only", "true");
  const search = query.search?.trim().slice(0, 100);
  if (search) params.set("search", search);
  return params.toString();
}

export async function listLinks(
  query: QrListQuery = {},
): Promise<PaginatedResult<DynamicLink>> {
  const data = await apiFetch<QrPageApi>(`/api/v1/qrs/?${listQuery(query)}`);
  return {
    items: data.items.map(hydrate),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
  };
}

export async function createQr(input: CreateQrInput): Promise<DynamicLink> {
  const name = input.name.trim().slice(0, 100);
  if (!name) throw new Error("Name is required");
  const created = await apiFetch<QrApi>("/api/v1/qrs/", {
    method: "POST",
    body: JSON.stringify({
      name,
      destination: input.destination.trim(),
      folder_id: input.folderId ?? null,
      design: input.design ?? null,
    }),
  });
  return hydrate(created);
}

export async function renameQr(id: string, name: string): Promise<DynamicLink> {
  const clean = name.trim().slice(0, 100);
  if (!clean) throw new Error("Name is required");
  const updated = await apiFetch<QrApi>(`/api/v1/qrs/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ name: clean }),
  });
  return hydrate(updated);
}

/** `folder_id` is not accepted here — use `moveQr` for moves. */
export async function updateQr(
  id: string,
  patch: { name?: string; destination?: string; design?: QrDesign | null },
): Promise<DynamicLink> {
  const body: Record<string, unknown> = {};
  if (patch.name !== undefined) body.name = patch.name.trim().slice(0, 100);
  if (patch.destination !== undefined) body.destination = patch.destination.trim();
  if (patch.design !== undefined) body.design = patch.design;
  const updated = await apiFetch<QrApi>(`/api/v1/qrs/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return hydrate(updated);
}

/** Upload a custom center logo and return its backend object-storage URL. */
export async function uploadQrLogo(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const result = await apiFetch<{ logo_url: string }>("/api/v1/qrs/logo/", {
    method: "POST",
    body: form,
  });
  return result.logo_url;
}

/** Dedicated move endpoint (PATCH no longer accepts `folder_id`). */
export async function moveQr(id: string, folderId: string | null): Promise<DynamicLink> {
  const moved = await apiFetch<QrApi>(`/api/v1/qrs/move/${id}/`, {
    method: "PATCH",
    body: JSON.stringify({ folder_id: folderId }),
  });
  return hydrate(moved);
}

export async function bulkDeleteQr(items: string[]): Promise<number> {
  const result = await apiFetch<BulkResult>("/api/v1/qrs/bulk-delete/", {
    method: "POST",
    body: JSON.stringify({ items: items.slice(0, 100) }),
  });
  return result.deleted_count ?? items.length;
}

export async function bulkMoveQr(items: string[], folderId: string | null): Promise<number> {
  const result = await apiFetch<BulkResult>("/api/v1/qrs/bulk-move/", {
    method: "PATCH",
    body: JSON.stringify({ items: items.slice(0, 100), folder_id: folderId }),
  });
  return result.moved_count ?? items.length;
}

export async function deleteQr(id: string): Promise<void> {
  await apiFetch<void>(`/api/v1/qrs/${id}/`, { method: "DELETE" });
}

/** Kept for the pre-create preview placeholder (backend generates the real slug). */
export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 25) || `link-${Date.now().toString(36)}`
  );
}
