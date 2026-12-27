import type { QRCustomization, QRModuleStyle } from "../types";
import { PATTERN_STYLES } from "./qr-style-registry";

export interface QRGeometry {
  id: string;
  name: string;
  /** null = use an engine module style; otherwise a motif id. */
  motif: string | null;
  moduleStyle: QRModuleStyle;
}

/**
 * Geometry presets derived from the single style registry. Only the data
 * modules are affected; finder eye shapes/style are owned by the Eyes tab.
 */
export const QR_GEOMETRIES: QRGeometry[] = PATTERN_STYLES.filter((s) => s.geometry).map((s) => ({
  id: s.id,
  name: s.name,
  motif: s.shape ? s.id : null,
  moduleStyle: s.moduleStyle,
}));

/** Applies a geometry's module style without touching the user's finder eyes or colors. */
export function applyQRGeometry(geometry: QRGeometry): Partial<QRCustomization> {
  return {
    geometryId: geometry.id,
    moduleMotif: geometry.motif ?? "none",
    moduleStyle: geometry.moduleStyle,
  };
}
