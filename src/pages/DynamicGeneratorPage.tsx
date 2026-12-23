import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Check, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AuthLoading } from "../components/layout/AuthLoading";
import { GeneratorLayout } from "../components/layout/GeneratorLayout";
import { CustomizePanel } from "../components/qr/CustomizePanel";
import { FolderSelect } from "../components/qr/FolderSelect";
import { QRDownloadActions } from "../components/qr/QRDownloadActions";
import { QRPreview } from "../components/qr/QRPreview";
import type { QRMotif, StyledQRExportHandle } from "../components/qr/StyledQRCode";
import { Button } from "../components/ui/Button";
import { FieldError, Input } from "../components/ui/Input";
import { Pill } from "../components/ui/Primitives";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { resolveEyeArt, type QREyeArt } from "../lib/qr-art";
import { isValidHttpUrl } from "../lib/qr-encode";
import { resolveLogoImage } from "../lib/qr-logos";
import { motifInner } from "../lib/qr-motifs";
import { customizationKey, isLogoActive } from "../lib/qr-style";
import { errorMessage, frontendHomeUrl } from "../services/api";
import { useAuth } from "../services/auth";
import {
  createQr,
  listLinks,
  shortUrl,
  toQrDesign,
  updateQr,
  uploadQrLogo,
} from "../services/dynamic-store";
import { createFolder, listFolders, type QRFolder } from "../services/folders";
import type { DynamicLink, QRCustomization } from "../types";
import { DEFAULT_QR_CUSTOMIZATION } from "../types";

export function DynamicGeneratorPage() {
  const { user, loading } = useAuth();
  const [links, setLinks] = useState<DynamicLink[]>([]);
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("https://example.com");
  const [folders, setFolders] = useState<QRFolder[]>([]);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [createdLink, setCreatedLink] = useState<DynamicLink | null>(null);
  const [custom, setCustom] = useState<QRCustomization>(DEFAULT_QR_CUSTOMIZATION);
  const [customHistory, setCustomHistory] = useState<QRCustomization[]>([]);
  const [savingDesign, setSavingDesign] = useState(false);
  const customizeRef = useRef<HTMLDivElement | null>(null);
  const qrApiRef = useRef<StyledQRExportHandle | null>(null);

  const refresh = async () => {
    const [nextLinks, nextFolders] = await Promise.all([listLinks(), listFolders()]);
    setLinks(nextLinks.items);
    setFolders(nextFolders);
  };

  useEffect(() => {
    if (user) void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Pin the preview to the link just created, or fall back to the most recent link.
  // Only a link created in this session drives the preview/URL bar; before
  // that, show the frontend homepage URL as a placeholder.
  const activeTarget = createdLink ?? null;

  // The printed QR encodes the backend short link, so retargeting the
  // destination in My QRs moves every printed code without reprinting.
  const previewValue = activeTarget ? activeTarget.resolverUrl : frontendHomeUrl();

  // Resolved center logo (built-in tile, uploaded tile, or none).
  const logoImage = useMemo(() => resolveLogoImage(custom), [custom]);

  // Designer motif + hand-drawn eye artwork (null = engine rendering).
  const motif = useMemo<QRMotif | null>(() => {
    const inner = motifInner(custom.moduleMotif);
    return inner ? { inner, color: custom.foregroundColor, gradient: custom.fgGradient } : null;
  }, [custom.moduleMotif, custom.foregroundColor, custom.fgGradient]);
  const eyes = useMemo<QREyeArt | null>(() => resolveEyeArt(custom), [custom]);

  const savedCustom: QRCustomization = createdLink?.custom ?? DEFAULT_QR_CUSTOMIZATION;
  const savedLogoImage = useMemo(() => resolveLogoImage(savedCustom), [savedCustom]);
  const hasDesignChanges =
    createdLink !== null &&
    customizationKey(custom, logoImage) !== customizationKey(savedCustom, savedLogoImage);

  const previewSig =
    previewValue + destination + (activeTarget?.id ?? "new") + customizationKey(custom, logoImage);
  const { value: settled, debouncing } = useDebouncedValue(previewSig, 550);
  // Orb spins a 1s beat on every change, matching the static studio.
  const [showcaseThinking, setShowcaseThinking] = useState(false);
  const sigRef = useRef(previewSig);
  useEffect(() => {
    if (sigRef.current === previewSig) return;
    sigRef.current = previewSig;
    setShowcaseThinking(true);
    const t = window.setTimeout(() => setShowcaseThinking(false), 1000);
    return () => window.clearTimeout(t);
  }, [previewSig]);
  const thinking = debouncing || previewSig !== settled || showcaseThinking;

  const createLink = async () => {
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 100)
      return setFormError("Name is required and must be 1–100 characters.");
    if (!isValidHttpUrl(destination))
      return setFormError("Destination must start with http:// or https://");
    if (links.some((l) => l.folderId === folderId && l.name.toLowerCase() === cleanName.toLowerCase()))
      return setFormError(
        folderId
          ? "QR code with this name already exists in this folder"
          : "QR code with this name already exists at the root",
      );
    setFormError("");
    try {
      const created = await createQr({
        name: cleanName,
        destination: destination.trim(),
        folderId,
        design: toQrDesign(custom),
      });
      setCreatedLink(created);
      // Sync local design to the backend-normalized design so the initial
      // state is never falsely flagged as changed.
      if (created.custom) setCustom(created.custom);
      setCustomHistory([]);
      setName("");
      setDestination("");
      await refresh();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const startAnother = () => {
    setCreatedLink(null);
    setFormError("");
    setDestination("https://example.com");
    setCustom({ ...DEFAULT_QR_CUSTOMIZATION });
    setCustomHistory([]);
  };

  const scrollToCustomize = () => {
    customizeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateCustom = (patch: Partial<QRCustomization>) => {
    setCustomHistory((h) => [...h.slice(-29), custom]);
    setCustom((c) => ({ ...c, ...patch }));
  };

  /** Undo the most recent customization change (step back through history). */
  const undoCustom = () => {
    setCustomHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setCustom(prev);
      return h.slice(0, -1);
    });
  };

  const saveDesign = async () => {
    if (!createdLink || !hasDesignChanges || savingDesign) return;
    setSavingDesign(true);
    setFormError("");
    try {
      const updated = await updateQr(createdLink.id, { design: toQrDesign(custom) });
      setCreatedLink(updated);
      if (updated.custom) setCustom(updated.custom);
      setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setCustomHistory([]);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSavingDesign(false);
    }
  };

  const createFolderHere = async (name: string): Promise<string | null> => {
    try {
      const folder = await createFolder(name);
      setFolders((prev) => [...prev, folder]);
      return folder.id;
    } catch (error) {
      setFormError(errorMessage(error));
      return null;
    }
  };

  if (loading) return <AuthLoading />;

  if (!user) {
    return (
      <GeneratorLayout
        title="Dynamic QRs need an account"
        lede="Dynamic QR codes point at a short link you can retarget after printing. Sign in to create and manage them."
        sidebar={
          <div>
            <h2 className="text-[15px] font-bold">Preview</h2>
            <div className="mt-3"><QRPreview value="" customization={DEFAULT_QR_CUSTOMIZATION} logoImage={null} motif={null} eyes={null} thinking={false} qrApiRef={qrApiRef} emptyHint="Sign in to preview your dynamic QR" /></div>
          </div>
        }
      >
        <div className="rounded-md border border-hairline bg-canvas-soft p-6 text-center">
          <Pill tone="accent">Sign-in required</Pill>
          <p className="mx-auto mt-3 max-w-[380px] text-[14px] text-muted">Static QR works without an account. Dynamic adds editing + analytics.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/signin"><Button variant="accent">Sign in</Button></Link>
            <Link to="/create/static"><Button variant="secondary">Use static instead</Button></Link>
          </div>
        </div>
      </GeneratorLayout>
    );
  }

  return (
    <GeneratorLayout
      title="Create a dynamic QR code"
      lede="The destination can be updated anytime without reprinting. It tracks scans and never expires. Name, link, design."
      sidebar={
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold tracking-tight">Live preview</h2>
            <span className="flex items-center gap-2 text-[12px] font-semibold text-muted">
              <span className="relative flex h-1.5 w-1.5">
                {thinking ? (
                  <>
                    <span className="absolute h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  </>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
              </span>
              {thinking ? "Thinking…" : "Ready"}
            </span>
          </div>
          <div className="mt-3">
            <QRPreview value={previewValue} customization={custom} logoImage={logoImage} motif={motif} eyes={eyes} thinking={thinking} qrApiRef={qrApiRef} />
          </div>
          <p className="mt-3 break-all rounded-md bg-canvas-soft p-3 text-[13px] font-medium">
            {activeTarget ? shortUrl(activeTarget.slug) : frontendHomeUrl()}
          </p>
          <div className="mt-3">
            <QRDownloadActions
              value={activeTarget ? previewValue : ""}
              qrApiRef={qrApiRef}
              filenameBase={`inoqr-dynamic-${activeTarget?.slug ?? "preview"}`}
            />
          </div>
        </div>
      }
    >
      {/* CREATE */}
      <AnimatePresence mode="wait" initial={false}>
        {createdLink ? (
          <motion.div
            key="created"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Check size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold tracking-tight text-ink">Dynamic QR created</h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                  <span className="font-semibold text-ink">{createdLink.name}</span>
                  <svg
                    aria-hidden
                    viewBox="0 0 44 10"
                    className="h-2.5 w-11 shrink-0 text-emerald-600 dark:text-emerald-400"
                    fill="none"
                  >
                    <path d="M0 5H41M37 1.5 41.5 5 37 8.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="break-all">{createdLink.destination}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="accent" icon={<ArrowDown size={15} />} onClick={scrollToCustomize}>
                Customize design
              </Button>
              <Button variant="outline" icon={<Plus size={15} />} onClick={startAnother}>
                Create another
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="create"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-[15px] font-bold tracking-tight">New dynamic QR</h2>
            <p className="field-hint">Point to any URL you can retarget later without reprinting the QR.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="d-name">Name</label>
                <Input
                  id="d-name"
                  value={name}
                  maxLength={100}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError("");
                  }}
                  placeholder="Spring menu"
                />
                <p className="field-hint">Required, 1–100 characters. Must be unique in this folder or at the root.</p>
              </div>
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="d-dest">Destination URL</label>
                <Input
                  id="d-dest"
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    setFormError("");
                  }}
                  placeholder="https://example.com/…"
                />
                <p className="field-hint">The QR encodes the short link; the backend redirects scans to this destination, so you can retarget it later without reprinting.</p>
              </div>
              <div>
                <label className="field-label" htmlFor="d-folder">Folder</label>
                <FolderSelect
                  id="d-folder"
                  folders={folders}
                  value={folderId}
                  onChange={setFolderId}
                  allowCreate
                  onCreate={createFolderHere}
                />
                <p className="field-hint">Optional — links can live at the root.</p>
              </div>
            </div>
            <FieldError message={formError || undefined} />
            <div className="mt-4">
              <Button variant="accent" onClick={createLink}>Create dynamic QR</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOMIZE */}
      <div ref={customizeRef} className="mt-8 scroll-mt-6 border-t border-hairline pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold tracking-tight">Customize</h2>
          {createdLink && (
            <span
              className={`inline-flex items-center gap-1 text-[12px] font-semibold ${
                hasDesignChanges
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {hasDesignChanges ? "Unsaved design changes" : "Design saved"}
            </span>
          )}
        </div>
        <p className="field-hint">
          {createdLink
            ? "Changes preview live — save them to update this QR's design on the backend."
            : "Design is previewed live and saved with the link when you create it."}
        </p>
        <div className="mt-4">
          <CustomizePanel
            value={custom}
            onChange={updateCustom}
            ecBumped={isLogoActive(custom, logoImage) && custom.errorCorrection !== "H"}
            onUploadLogo={uploadQrLogo}
          />
        </div>
        {createdLink && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
            <FieldError message={formError || undefined} />
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                disabled={savingDesign || !hasDesignChanges || customHistory.length === 0}
                onClick={undoCustom}
                className="inline-flex h-btn items-center justify-center rounded-full border border-hairline bg-canvas px-5 text-[14px] font-semibold tracking-tight text-ink transition-all duration-fast active:scale-[0.98] hover:border-faint disabled:cursor-not-allowed disabled:opacity-40"
              >
                Undo change
              </button>
              <button
                type="button"
                disabled={savingDesign || !hasDesignChanges}
                onClick={saveDesign}
                className={`inline-flex h-btn items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold tracking-tight transition-all duration-fast active:scale-[0.98] disabled:cursor-not-allowed ${
                  hasDesignChanges
                    ? "bg-[#0066FF] text-white shadow-pop hover:bg-[#004FCC] disabled:opacity-50"
                    : "border border-hairline bg-canvas text-emerald-600 opacity-40 dark:text-emerald-400"
                }`}
              >
                {!hasDesignChanges && !savingDesign ? (
                  <>
                    <Check size={15} /> Saved
                  </>
                ) : (
                  "Save changes"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </GeneratorLayout>
  );
}
