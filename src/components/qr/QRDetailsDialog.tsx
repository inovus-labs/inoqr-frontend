import { BarChart3, Download, FileCode2, Image as ImageIcon, Pencil, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { resolveEyeArt, type QREyeArt } from "../../lib/qr-art";
import { resolveLogoImage } from "../../lib/qr-logos";
import { motifInner } from "../../lib/qr-motifs";
import { buildStyledQR } from "../../lib/qr-style";
import { shortUrl } from "../../services/dynamic-store";
import type { DynamicLink, QRCustomization } from "../../types";
import { DEFAULT_QR_CUSTOMIZATION } from "../../types";
import { StyledQRCode, type QRMotif, type StyledQRExportHandle } from "./StyledQRCode";

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

/** Basic QR details with preview and quick actions (no design controls). */
export function QRDetailsDialog({
  link,
  onClose,
  onEdit,
  onAnalytics,
}: {
  link: DynamicLink;
  onClose: () => void;
  onEdit: () => void;
  onAnalytics: () => void;
}) {
  const qrApiRef = useRef<StyledQRExportHandle | null>(null);
  const [exportBusy, setExportBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const download = async (
    kind: "png" | "svg" | "transparent-png",
  ) => {
    const api = qrApiRef.current;
    if (!api || exportBusy) return;
    setExportBusy(true);
    try {
      const filenameBase = `inoqr-${link.slug}`;
      if (kind === "png") await api.downloadPNG(filenameBase);
      else if (kind === "svg") await api.downloadSVG(filenameBase);
      else await api.downloadTransparentPNG(filenameBase);
    } finally {
      setExportBusy(false);
    }
  };

  const custom: QRCustomization = link.custom ?? DEFAULT_QR_CUSTOMIZATION;
  const logoImage = useMemo(() => resolveLogoImage(custom), [custom]);
  const motif: QRMotif | null = useMemo(() => {
    const inner = motifInner(custom.moduleMotif);
    return inner ? { inner, color: custom.foregroundColor, gradient: custom.fgGradient } : null;
  }, [custom.moduleMotif, custom.foregroundColor, custom.fgGradient]);
  const eyes: QREyeArt | null = useMemo(() => resolveEyeArt(custom), [custom]);
  const resolver = link.resolverUrl || shortUrl(link.slug);
  const options = useMemo(
    () => buildStyledQR(resolver, custom, logoImage, 180).options,
    [resolver, custom, logoImage],
  );

  const downloadBtn =
    "inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 text-[13px] font-semibold text-[#141414] transition-colors hover:bg-[#f0f0f0] disabled:cursor-not-allowed disabled:opacity-50";

  const actionBtn =
    "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold tracking-tight transition-all duration-fast active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-[800px] rounded-xl border border-hairline bg-canvas p-7 shadow-card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-details-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="mono-label text-[11px] font-medium text-faint">QR details</p>
            <h2 id="qr-details-title" className="mt-1 font-display text-[26px] font-normal leading-tight text-ink">
              {link.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close QR details"
            className="grid h-9 w-9 place-items-center rounded-full text-faint transition-colors hover:bg-canvas-soft hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 grid items-center gap-8 sm:grid-cols-[212px_minmax(0,1fr)]">
          <div className="flex w-[212px] items-center justify-center rounded-lg bg-white p-4 shadow-card ring-1 ring-black/5 dark:ring-white/25">
            <StyledQRCode
              ref={qrApiRef}
              value={resolver}
              options={options}
              motif={motif}
              eyes={eyes}
            />
          </div>
          <dl className="space-y-3 text-[13px]">
            <div>
              <dt className="field-label !mb-0.5">Destination URL</dt>
              <dd className="break-all text-ink">{link.destination}</dd>
            </div>
            <div>
              <dt className="field-label !mb-0.5">Resolver URL</dt>
              <dd className="break-all text-muted">{resolver}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="field-label !mb-0.5">Created</dt>
                <dd className="text-muted">{fmtDate(link.createdAt)}</dd>
              </div>
              <div>
                <dt className="field-label !mb-0.5">Scans</dt>
                <dd className="text-muted">{link.scans}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="mt-6 grid grid-cols-1 items-center gap-x-10 gap-y-4 border-t border-hairline pt-5 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportBusy}
              title="Download PNG"
              aria-label="Download PNG"
              onClick={() => void download("png")}
              className={downloadBtn}
            >
              <ImageIcon size={15} /> PNG
            </button>
            <button
              type="button"
              disabled={exportBusy}
              title="Download SVG"
              aria-label="Download SVG"
              onClick={() => void download("svg")}
              className={downloadBtn}
            >
              <FileCode2 size={15} /> SVG
            </button>
            <button
              type="button"
              disabled={exportBusy}
              title="Download transparent PNG"
              aria-label="Download transparent PNG"
              onClick={() => void download("transparent-png")}
              className={downloadBtn}
            >
              <Download size={15} /> Transparent PNG
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`${actionBtn} bg-transparent text-ink hover:bg-canvas-soft`}
            >
              Close
            </button>
            <button
              type="button"
              onClick={onAnalytics}
              className={`${actionBtn} border border-hairline bg-canvas text-ink hover:border-faint`}
            >
              <BarChart3 size={15} /> Analytics
            </button>
            <button
              type="button"
              onClick={onEdit}
              className={`${actionBtn} bg-[#0066FF] text-white shadow-pop hover:bg-[#004FCC]`}
            >
              <Pencil size={15} /> Edit
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
