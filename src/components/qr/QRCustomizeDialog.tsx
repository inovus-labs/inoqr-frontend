import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolveEyeArt, type QREyeArt } from "../../lib/qr-art";
import { glyphOnWhiteTile } from "../../lib/qr-color";
import { builtinLogoDataUrl } from "../../lib/qr-logos";
import { motifInner } from "../../lib/qr-motifs";
import { isValidHttpUrl } from "../../lib/qr-encode";
import { isLogoActive } from "../../lib/qr-style";
import { shortUrl } from "../../services/dynamic-store";
import type { DynamicLink, QRCustomization } from "../../types";
import { DEFAULT_QR_CUSTOMIZATION } from "../../types";
import { Button } from "../ui/Button";
import { FieldError, Input } from "../ui/Input";
import { CustomizePanel } from "./CustomizePanel";
import { QRPreview } from "./QRPreview";
import type { StyledQRExportHandle } from "./StyledQRCode";

/** Opens the saved design of one dynamic link for editing. */
export function QRCustomizeDialog({
  link,
  onSave,
  onClose,
  onUploadLogo,
}: {
  link: DynamicLink;
  onSave: (custom: QRCustomization, destination: string) => void;
  onClose: () => void;
  onUploadLogo?: (file: File) => Promise<string>;
}) {
  const [custom, setCustom] = useState<QRCustomization>({
    ...DEFAULT_QR_CUSTOMIZATION,
    ...(link.custom ?? {}),
  });
  const [destination, setDestination] = useState(link.destination);
  const [error, setError] = useState("");
  const qrApiRef = useRef<StyledQRExportHandle | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const logoImage = useMemo(() => {
    if (custom.logoType === "builtin" && custom.builtinLogo) {
      return builtinLogoDataUrl(custom.builtinLogo, glyphOnWhiteTile(custom.foregroundColor));
    }
    if (custom.logoType === "upload") return custom.uploadedLogo;
    return null;
  }, [custom.logoType, custom.builtinLogo, custom.uploadedLogo, custom.foregroundColor]);

  const motif = useMemo(() => {
    const inner = motifInner(custom.moduleMotif);
    return inner ? { inner, color: custom.foregroundColor, gradient: custom.fgGradient } : null;
  }, [custom.moduleMotif, custom.foregroundColor, custom.fgGradient]);
  const eyes = useMemo<QREyeArt | null>(() => resolveEyeArt(custom), [custom]);

  const save = () => {
    const next = destination.trim();
    if (!isValidHttpUrl(next)) {
      setError("Destination must start with http:// or https://");
      return;
    }
    setError("");
    onSave(custom, next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="my-6 w-full max-w-[880px] rounded-xl border border-hairline bg-canvas p-5 shadow-card md:p-6"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="mono-label text-[11px] font-medium text-faint">Customize QR</p>
            <h2 className="mt-1 font-display text-[26px] font-normal leading-tight text-ink">{link.name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close customization"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-canvas-soft hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5">
          <label className="field-label" htmlFor="qr-destination">Destination URL</label>
          <Input
            id="qr-destination"
            value={destination}
            placeholder="https://example.com/…"
            onChange={(e) => {
              setDestination(e.target.value);
              setError("");
            }}
          />
          <FieldError message={error || undefined} />
          <p className="field-hint">The QR contains this URL. Re-export after editing to update already-printed codes.</p>
        </div>

        <div className="mt-4">
          <label className="field-label" htmlFor="qr-resolver">Resolver URL</label>
          <Input
            id="qr-resolver"
            value={link.resolverUrl || shortUrl(link.slug)}
            readOnly
            aria-label="Resolver URL"
            className="cursor-default text-muted"
          />
          <p className="field-hint">The short link encoded in the QR. The backend resolves it to the destination above and records anonymous scan counts.</p>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-[300px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[320px]">
            <QRPreview
              value={link.resolverUrl || destination.trim() || shortUrl(link.slug)}
              customization={custom}
              logoImage={logoImage}
              motif={motif}
              eyes={eyes}
              thinking={false}
              qrApiRef={qrApiRef}
              size={180}
            />
          </div>
          <div>
            <CustomizePanel
              value={custom}
              onChange={(patch) => setCustom((c) => ({ ...c, ...patch }))}
              ecBumped={isLogoActive(custom, logoImage) && custom.errorCorrection !== "H"}
              onUploadLogo={onUploadLogo}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-hairline pt-4">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="accent" onClick={save}>Save changes</Button>
        </div>
      </div>
    </div>
  );
}
