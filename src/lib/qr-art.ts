import type { ExtensionFunction } from "qr-code-styling";
import type { QRForegroundGradient, QRCustomization, QREyeCenterStyle } from "../types";
import type { QRMotif } from "../components/qr/StyledQRCode";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Centers the engine cannot draw (hand-painted by the artwork pass). */
export function isCustomEyeCenter(style: QREyeCenterStyle): boolean {
  return style === "diamond" || style === "round";
}

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

export interface QREyeArt {
  center: QREyeCenterStyle;
  centerColor: string;
}

/** Only custom centers need artwork; eye borders use the engine's styles. */
export function resolveEyeArt(custom: QRCustomization): QREyeArt | null {
  if (!isCustomEyeCenter(custom.eyeCenterStyle)) return null;
  return {
    center: custom.eyeCenterStyle,
    centerColor: custom.eyeCenterColor || custom.foregroundColor,
  };
}

function paintCenter(
  layer: SVGElement,
  style: QREyeCenterStyle,
  cx: number,
  cy: number,
  m: number,
  color: string,
): void {
  if (style === "diamond") {
    const r = 1.5 * m;
    layer.appendChild(
      el("polygon", { points: `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`, fill: color }),
    );
  } else if (style === "round") {
    const w = 3 * m;
    layer.appendChild(
      el("rect", { x: cx - w / 2, y: cy - w / 2, width: w, height: w, rx: 0.9 * m, fill: color }),
    );
  }
}

/** Adds a linear gradient to the artwork layer and returns its fill URL. */
function motifGradient(layer: SVGElement, gradient: QRForegroundGradient): string {
  const id = "qr-motif-gradient";
  const rotation = gradient.rotation ?? 45;
  const rad = (rotation * Math.PI) / 180;
  const x1 = 50 - 50 * Math.cos(rad);
  const y1 = 50 - 50 * Math.sin(rad);
  const x2 = 50 + 50 * Math.cos(rad);
  const y2 = 50 + 50 * Math.sin(rad);

  const defs = el("defs", {});
  const linear = el("linearGradient", {
    id,
    x1: `${x1}%`,
    y1: `${y1}%`,
    x2: `${x2}%`,
    y2: `${y2}%`,
  });
  linear.appendChild(el("stop", { offset: "0%", "stop-color": gradient.from }));
  linear.appendChild(el("stop", { offset: "100%", "stop-color": gradient.to }));
  defs.appendChild(linear);
  layer.appendChild(defs);
  return `url(#${id})`;
}

function stampMotif(
  layer: SVGElement,
  inner: string,
  color: string,
  svg: SVGElement,
  gradient?: QRForegroundGradient | null,
): void {
  const clip = svg.querySelector('clipPath[id^="clip-path-dot-color"]');
  if (!clip) return;
  const art = document.createElementNS(SVG_NS, "g");
  const paint = gradient ? motifGradient(layer, gradient) : color;
  art.setAttribute("data-motif-art", "1");
  art.setAttribute("fill", paint);
  // Stroke-based motifs (line art) inherit the same paint as filled ones.
  art.setAttribute("stroke", paint);
  clip.querySelectorAll("rect").forEach((r) => {
    const x = parseFloat(r.getAttribute("x") ?? "NaN");
    const y = parseFloat(r.getAttribute("y") ?? "NaN");
    const w = parseFloat(r.getAttribute("width") ?? "NaN");
    const h = parseFloat(r.getAttribute("height") ?? "NaN");
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return;
    const cell = document.createElementNS(SVG_NS, "g");
    cell.setAttribute("transform", `translate(${x} ${y}) scale(${w / 24} ${h / 24})`);
    // Parsing as SVG avoids `innerHTML` on SVG elements, which some mobile
    // WebViews don't support and which would leave every motif cell blank.
    const doc = new DOMParser().parseFromString(
      `<svg xmlns="${SVG_NS}">${inner}</svg>`,
      "image/svg+xml",
    );
    doc.documentElement.childNodes.forEach((node) => {
      cell.appendChild(document.importNode(node, true));
    });
    art.appendChild(cell);
  });
  layer.appendChild(art);
}

export interface ArtworkSpec {
  motif: QRMotif | null;
  eyes: QREyeArt | null;
}

/** One post-draw pass for designer motifs and hand-drawn finder centers. */
export function artworkExtension(spec: ArtworkSpec): ExtensionFunction | null {
  if (!spec.motif && !spec.eyes) return null;
  return (svg) => {
    svg.querySelectorAll("[data-qr-art]").forEach((n) => n.remove());
    const layer = document.createElementNS(SVG_NS, "g");
    layer.setAttribute("data-qr-art", "1");

    if (spec.motif) stampMotif(layer, spec.motif.inner, spec.motif.color, svg, spec.motif.gradient);

    if (spec.eyes) {
      const { center, centerColor } = spec.eyes;
      svg.querySelectorAll('rect[clip-path*="corners-dot-color"]').forEach((r) => {
        r.setAttribute("display", "none");
        const x = parseFloat(r.getAttribute("x") ?? "NaN");
        const y = parseFloat(r.getAttribute("y") ?? "NaN");
        const w = parseFloat(r.getAttribute("width") ?? "NaN");
        const h = parseFloat(r.getAttribute("height") ?? "NaN");
        if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return;
        paintCenter(layer, center, x + w / 2, y + h / 2, w / 3, centerColor);
      });
    }

    svg.appendChild(layer);
  };
}
