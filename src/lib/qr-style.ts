import type { CornerDotType, CornerSquareType, Gradient, Options as QRStylingOptions } from "qr-code-styling";
import type {
  QRCustomization,
  QRErrorCorrection,
  QREyeBorderStyle,
  QREyeCenterStyle,
  QRLogoSize,
  QRModuleStyle,
} from "../types";
import { motifInner } from "./qr-motifs";

export const PREVIEW_QR_SIZE = 232;
export const EXPORT_QR_SIZE = 1024;

/** Quiet zone scales with output size (≈5%). */
export function quietZone(px: number): number {
  return Math.max(8, Math.round(px * 0.05));
}

// Classic square / rounded / dot / soft module shapes are now provided by
// the geometry presets (Micro Pixel, Soft Blocks, Dot Matrix).
export const MODULE_STYLES: { id: QRModuleStyle; label: string; hint: string }[] = [
  { id: "classy", label: "Classy", hint: "Connected strokes" },
  { id: "classy-rounded", label: "Classy soft", hint: "Connected, rounded" },
];

export const EYE_BORDER_STYLES: { id: QREyeBorderStyle; label: string; hint: string }[] = [
  { id: "square", label: "Square", hint: "Classic eye frame" },
  { id: "extra-rounded", label: "Soft", hint: "Extra-rounded frame" },
  { id: "circle", label: "Circle", hint: "Circular eye frame" },
  { id: "leaf", label: "Leaf", hint: "Opposite-corner leaf frame" },
  { id: "dome", label: "Dome", hint: "Top-left rounded, bottom-right sharp" },
  { id: "dome-br", label: "Dome Alt", hint: "Top-left sharp, bottom-right rounded" },
  { id: "arch", label: "Arch", hint: "Diagonal sharp corners" },
  { id: "soft-br", label: "Soft Arch", hint: "Rounded inner corner" },
  { id: "petal", label: "Petal", hint: "Mirrored diagonal corners" },
  { id: "shield", label: "Shield", hint: "Square outer, round inner" },
  { id: "skewed", label: "Skewed", hint: "Tilted outer frame" },
  { id: "teardrop", label: "Teardrop", hint: "Sharp outer, circle inner" },
  { id: "cut-corner", label: "Cut Corner", hint: "Top-left sharp, others rounded" },
  { id: "cut-corner-br", label: "Cut Alt", hint: "Bottom-right sharp, others rounded" },
  { id: "brush", label: "Brush", hint: "Organic rough frame" },
];

export const EYE_CENTER_STYLES: { id: QREyeCenterStyle; label: string; hint: string }[] = [
  { id: "square", label: "Square", hint: "Classic eye center" },
  { id: "dot", label: "Dot", hint: "Round eye center" },
  { id: "diamond", label: "Diamond", hint: "Diamond eye center" },
  { id: "round", label: "Round", hint: "Soft round center" },
  { id: "leaf", label: "Leaf", hint: "Leaf eye center" },
  { id: "dome", label: "Dome", hint: "Top-left sharp center" },
  { id: "dome-br", label: "Dome Alt", hint: "Bottom-right sharp center" },
  { id: "skewed", label: "Skewed", hint: "Tilted square center" },
  { id: "brush", label: "Brush", hint: "Organic rough center" },
  { id: "star", label: "Star", hint: "Star eye center" },
  { id: "burst", label: "Burst", hint: "Starburst eye center" },
  { id: "notched-x", label: "Notched X", hint: "Pinched X center" },
  { id: "rounded-x", label: "Soft X", hint: "Rounded X center" },
  { id: "plus", label: "Plus", hint: "Cross eye center" },
  { id: "clover", label: "Clover", hint: "Clover eye center" },
  { id: "heart", label: "Heart", hint: "Heart eye center" },
];

export const LOGO_SIZES: { id: QRLogoSize; label: string; fraction: number }[] = [
  { id: "sm", label: "Small", fraction: 0.32 },
  { id: "md", label: "Medium", fraction: 0.4 },
  { id: "lg", label: "Large", fraction: 0.48 },
];

export const EC_LEVELS: { id: QRErrorCorrection; label: string; hint: string }[] = [
  { id: "L", label: "Low", hint: "Smallest code" },
  { id: "M", label: "Medium", hint: "Balanced, suits most print + screen" },
  { id: "Q", label: "High", hint: "Sturdy for small or rough prints" },
  { id: "H", label: "Maximum", hint: "Survives damage + center logos" },
];

export function logoSizeFraction(size: QRLogoSize): number {
  return LOGO_SIZES.find((s) => s.id === size)?.fraction ?? 0.4;
}

export function isLogoActive(custom: QRCustomization, logoImage: string | null): boolean {
  return custom.logoType !== "none" && logoImage !== null;
}

/** A logo forces maximum error correction so the code stays scannable. */
export function effectiveErrorCorrection(
  custom: QRCustomization,
  logoImage: string | null,
): { level: QRErrorCorrection; bumped: boolean } {
  if (isLogoActive(custom, logoImage)) {
    return { level: "H", bumped: custom.errorCorrection !== "H" };
  }
  return { level: custom.errorCorrection, bumped: false };
}

/**
 * Stable key for change detection. Excludes logo bytes (uploads can be
 * megabytes) — logo identity is captured by logoMark instead.
 */
export function customizationKey(custom: QRCustomization, logoImage: string | null): string {
  const { uploadedLogo: _omitted, ...rest } = custom;
  void _omitted;
  const logoMark = !logoImage ? "none" : custom.logoType === "builtin" ? `b:${custom.builtinLogo}` : `u:${logoImage.length}`;
  return JSON.stringify({ ...rest, logoMark });
}

export interface BuiltStyledQR {
  options: QRStylingOptions;
  effectiveEC: QRErrorCorrection;
  ecBumped: boolean;
  logoActive: boolean;
}

function gradientFor(custom: QRCustomization): Gradient | undefined {
  const g = custom.fgGradient;
  if (!g) return undefined;
  return {
    type: "linear",
    rotation: g.rotation ?? 45,
    colorStops: [
      { offset: 0, color: g.from },
      { offset: 1, color: g.to },
    ],
  };
}

/** Single place where customization state becomes renderer options. */
export function buildStyledQR(
  value: string,
  custom: QRCustomization,
  logoImage: string | null,
  sizePx: number,
): BuiltStyledQR {
  const { level, bumped } = effectiveErrorCorrection(custom, logoImage);
  const active = isLogoActive(custom, logoImage);
  const motif = motifInner(custom.moduleMotif) !== null;
  // Always render as SVG: canvas output can come out blank inside animated /
  // blurred overlays on mobile WebViews, SVG is needed for custom eye/motif
  // artwork extensions, and SVG is crisp at every size.
  // A motif forces square base cells so the extension reads positions
  // straight from rect geometry — no measurement APIs needed.
  const dotsType = motif ? "square" : custom.moduleStyle;
  // Custom-drawn eyes fall back to plain squares in the engine layer —
  // the artwork pass hides those rects and paints the custom geometry.
  const engineBorder: CornerSquareType =
    custom.eyeBorderStyle === "extra-rounded"
      ? "extra-rounded"
      : custom.eyeBorderStyle === "circle"
        ? "dot"
        : "square";
  const engineCenter: CornerDotType =
    custom.eyeCenterStyle === "dot" ? "dot" : "square";
  const gradient = gradientFor(custom);
  const options: QRStylingOptions = {
    type: "svg",
    width: sizePx,
    height: sizePx,
    margin: quietZone(sizePx),
    data: value,
    qrOptions: { errorCorrectionLevel: level },
    // With a motif active the base dots hide (drawn in background color)
    // and act purely as the position grid for the stamped artwork.
    dotsOptions: {
      type: dotsType,
      color: motif ? custom.backgroundColor : custom.foregroundColor,
      gradient: motif ? undefined : gradient,
    },
    backgroundOptions: { color: custom.backgroundColor },
    cornersSquareOptions: {
      type: engineBorder,
      color: custom.eyeBorderColor || custom.foregroundColor,
      gradient: custom.eyeBorderColor ? undefined : gradient,
    },
    cornersDotOptions: {
      type: engineCenter,
      color: custom.eyeCenterColor || custom.foregroundColor,
      gradient: custom.eyeCenterColor ? undefined : gradient,
    },
    image: active && logoImage ? logoImage : undefined,
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: logoSizeFraction(custom.logoSize),
      margin: 8,
      crossOrigin: "anonymous",
    },
  };
  return { options, effectiveEC: level, ecBumped: bumped, logoActive: active };
}
