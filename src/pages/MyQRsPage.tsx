import {
  AlertTriangle,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderPlus,
  Globe,
  Link2,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState, type DragEvent, type MouseEvent } from "react";
import { AuthLoading } from "../components/layout/AuthLoading";
import { MotionReveal } from "../components/motion/MotionReveal";
import { ErrorPage } from "../pages/ErrorPage";
import { AnalyticsDialog } from "../components/qr/AnalyticsDialog";
import { ConfirmDeleteDialog } from "../components/qr/ConfirmDeleteDialog";
import { FolderDialog, type FolderDialogMode } from "../components/qr/FolderDialog";
import { QRCustomizeDialog } from "../components/qr/QRCustomizeDialog";
import { QRDetailsDialog } from "../components/qr/QRDetailsDialog";
import { StyledQRCode, type QRMotif } from "../components/qr/StyledQRCode";
import { ContextMenu, type ContextMenuItem } from "../components/ui/ContextMenu";
import { Input } from "../components/ui/Input";
import { Pill } from "../components/ui/Primitives";
import { Button } from "../components/ui/Button";
import { HoldButton } from "../components/ui/HoldButton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { resolveEyeArt } from "../lib/qr-art";
import { copyText } from "../lib/qr-export";
import { resolveLogoImage } from "../lib/qr-logos";
import { motifInner } from "../lib/qr-motifs";
import { buildStyledQR } from "../lib/qr-style";
import { errorMessage, isForbidden, isNotFound } from "../services/api";
import { useAuth } from "../services/auth";
import {
  bulkDeleteQr,
  bulkMoveQr,
  deleteQr,
  listLinks,
  moveQr,
  renameQr,
  shortUrl,
  toQrDesign,
  updateQr,
  uploadQrLogo,
} from "../services/dynamic-store";
import {
  createFolder,
  deleteFolder,
  listFolders,
  renameFolder,
  type QRFolder,
} from "../services/folders";
import type { DynamicLink, QrListQuery, QRCustomization } from "../types";
import { DEFAULT_QR_CUSTOMIZATION } from "../types";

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

function fmtEdited(iso: string, createdAt: string): string {
  return iso === createdAt ? "–" : fmtDate(iso);
}

function qrType(link: DynamicLink): string {
  return /^https?:\/\//i.test(link.destination) ? "Website" : "Text";
}

/** Small live QR thumbnail rendered from the link's saved design. */
function LinkThumb({ link }: { link: DynamicLink }) {
  const custom: QRCustomization = link.custom ?? DEFAULT_QR_CUSTOMIZATION;
  const logoImage = resolveLogoImage(custom);
  const motif: QRMotif | null = (() => {
    const inner = motifInner(custom.moduleMotif);
    return inner ? { inner, color: custom.foregroundColor, gradient: custom.fgGradient } : null;
  })();
  const options = useMemo(
    () => buildStyledQR(link.destination, custom, logoImage, 88).options,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [link.id],
  );
  return (
    <StyledQRCode
      value={link.destination}
      options={options}
      motif={motif}
      eyes={resolveEyeArt(custom)}
    />
  );
}

type Row = {
  id: string;
  kind: "folder" | "link";
  title: string;
  createdAt: string;
  editedAt: string;
  scans: number;
  count?: number;
  folder?: QRFolder;
  link?: DynamicLink;
};

type Menu = {
  x: number;
  y: number;
  kind: "folder" | "link";
  id: string;
  qrIds: string[];
  folderIds: string[];
};

/** Placeholder that mirrors the table while backend data is in flight. */
function QrSkeleton() {
  return (
    <div className="card mt-5 overflow-hidden" aria-busy="true" aria-label="Loading QRs">
      <div className="flex gap-6 border-b border-hairline bg-canvas-soft px-5 py-3 text-[12px] font-semibold text-muted">
        <span className="w-40">Name</span>
        <span className="w-24">QR Type</span>
        <span className="w-24">Created</span>
        <span className="w-24">Edited</span>
        <span className="w-16">Scans</span>
      </div>
      <div className="divide-y divide-hairline">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 px-5 py-4">
            <div className="flex w-40 items-center gap-3">
              <span className="h-10 w-10 shrink-0 animate-pulse rounded-md bg-canvas-soft" />
              <span className="h-3 w-24 animate-pulse rounded bg-canvas-soft" />
            </div>
            <span className="h-5 w-16 animate-pulse rounded-full bg-canvas-soft" />
            <span className="h-3 w-20 animate-pulse rounded bg-canvas-soft" />
            <span className="h-3 w-20 animate-pulse rounded bg-canvas-soft" />
            <span className="h-3 w-8 animate-pulse rounded bg-canvas-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyQRsPage() {
  const { user, loading } = useAuth();
  const [links, setLinks] = useState<DynamicLink[]>([]);
  const [folders, setFolders] = useState<QRFolder[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [forbiddenError, setForbiddenError] = useState(false);
  const [forbiddenMessage, setForbiddenMessage] = useState("");
  const [listError, setListError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [analyticsLinkId, setAnalyticsLinkId] = useState<string | null>(null);
  const [scope, setScope] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const { value: debouncedSearch } = useDebouncedValue(search, 350);
  const [onlyVisits, setOnlyVisits] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [detailsLinkId, setDetailsLinkId] = useState<string | null>(null);
  const [renamingLinkId, setRenamingLinkId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkFolder, setBulkFolder] = useState<string | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [folderDialog, setFolderDialog] = useState<{
    mode: FolderDialogMode;
    id?: string;
    name: string;
  } | null>(null);
  const [dragging, setDragging] = useState<{
    ids: string[];
    qrIds: string[];
    folderIds: string[];
    title: string;
  } | null>(null);
  const [trashHot, setTrashHot] = useState(false);
  const [rootHot, setRootHot] = useState(false);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [dragDeleteIds, setDragDeleteIds] = useState<{
    qrIds: string[];
    folderIds: string[];
  } | null>(null);

  /** Re-run the current server query (after a mutation or on 404 Refresh). */
  const refresh = () => setReloadToken((n) => n + 1);

  // Server-driven list: page / pageSize / debounced search / scope all trigger
  // a fresh query. Folders come from their own endpoint and reload with it.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    // oxlint-disable-next-line react/set-state-in-effect
    setListLoading(true);
    const query: QrListQuery = {
      page,
      pageSize,
      search: debouncedSearch,
      ...(scope ? { folderId: scope } : { rootOnly: true }),
    };
    Promise.all([listLinks(query), listFolders()])
      .then(([result, folderList]) => {
        if (cancelled) return;
        setLinks(result.items);
        setTotal(result.total);
        setFolders(folderList);
        setActionError("");
        setForbiddenError(false);
        setListError("");
        const pages = Math.max(1, Math.ceil(result.total / pageSize));
        if (page > pages) setPage(pages);
      })
      .catch((error) => {
        if (cancelled) return;
        if (isForbidden(error)) {
          setForbiddenError(true);
          setForbiddenMessage(errorMessage(error));
          setActionError("");
        } else if (isNotFound(error)) {
          setListError("Your QRs couldn't be loaded (404). They may have moved or been deleted.");
          setActionError("");
        } else {
          setActionError(errorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, page, pageSize, debouncedSearch, scope, reloadToken]);

  // Selection is tied to the current page/scope/search — never carry it over.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setSelected([]);
  }, [page, scope, debouncedSearch]);

  // Escape closes the inline modals declared in this file.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (dragDeleteIds) setDragDeleteIds(null);
      else if (bulkDeleteConfirm) setBulkDeleteConfirm(false);
      else if (renamingLinkId) setRenamingLinkId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bulkDeleteConfirm, dragDeleteIds, renamingLinkId]);

  const reportError = (error: unknown) => {
    if (isForbidden(error)) {
      setForbiddenError(true);
      setForbiddenMessage(errorMessage(error));
      setActionError("");
    } else {
      setActionError(errorMessage(error));
    }
  };

  const allRows = useMemo<Row[]>(() => {
    const q = search.trim().toLowerCase();
    // Folder rows are only shown at root; their counts/scans come straight
    // from the folder endpoint. Links are already server-filtered/paginated.
    const folderRows: Row[] = scope
      ? []
      : folders
          .filter((f) => !q || f.name.toLowerCase().includes(q))
          .map((f) => ({
            id: f.id,
            kind: "folder" as const,
            title: f.name,
            createdAt: f.createdAt,
            editedAt: f.updatedAt,
            scans: f.totalScans,
            count: f.qrCount,
            folder: f,
          }));
    const linkRows: Row[] = links.map((l) => ({
      id: l.id,
      kind: "link" as const,
      title: l.name,
      createdAt: l.createdAt,
      editedAt: l.updatedAt,
      scans: l.scans,
      link: l,
    }));
    return [...folderRows, ...linkRows].filter((row) => !onlyVisits || row.scans > 0);
  }, [folders, links, scope, search, onlyVisits]);

  // No client-side slicing: the server already returned exactly one page.
  const rows = allRows;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);

  const editingLink = links.find((l) => l.id === editingLinkId);
  const detailsLink = links.find((l) => l.id === detailsLinkId);
  const renamingLink = links.find((l) => l.id === renamingLinkId);
  const pendingDeleteLink = links.find((l) => l.id === pendingDeleteId);
  const activeFolder = folders.find((f) => f.id === scope);

  const selectedQrIds = selected.filter((id) => links.some((l) => l.id === id));
  const selectedFolderIds = selected.filter((id) => folders.some((f) => f.id === id));
  const hasMixedSelection = selectedQrIds.length > 0 && selectedFolderIds.length > 0;

  const toggleSelect = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const runAction = async (action: () => Promise<unknown>): Promise<boolean> => {
    setActionError("");
    setForbiddenError(false);
    try {
      await action();
      refresh();
      return true;
    } catch (error) {
      reportError(error);
      return false;
    }
  };

  const confirmDeleteLink = async () => {
    if (!pendingDeleteId) return;
    await runAction(() => deleteQr(pendingDeleteId));
    setPendingDeleteId(null);
  };

  const moveLink = (id: string, folderId: string | null) =>
    runAction(() => moveQr(id, folderId));

  const submitRename = async () => {
    const id = renamingLinkId;
    const name = renameValue.trim();
    if (!id || !name) return;
    const ok = await runAction(() => renameQr(id, name));
    if (ok) setRenamingLinkId(null);
  };

  const bulkMoveSelected = async () => {
    const items = [...selectedQrIds];
    if (items.length === 0) return;
    const ok = await runAction(() => bulkMoveQr(items, bulkFolder));
    if (ok) setSelected([]);
  };

  /** Delete a mix of QRs and folders (folders cascade to the QRs inside them). */
  const deleteMixed = async (qrIds: string[], folderIds: string[]) => {
    const ok = await runAction(async () => {
      for (const id of folderIds) await deleteFolder(id);
      if (qrIds.length > 0) await bulkDeleteQr(qrIds);
    });
    if (ok) setSelected([]);
  };

  const confirmBulkDelete = async () => {
    await deleteMixed(selectedQrIds, selectedFolderIds);
    setBulkDeleteConfirm(false);
  };

  const confirmDragDelete = async () => {
    if (!dragDeleteIds) return;
    await deleteMixed(dragDeleteIds.qrIds, dragDeleteIds.folderIds);
    setDragDeleteIds(null);
  };

  const saveCustomization = async (
    id: string,
    custom: QRCustomization,
    destination: string,
  ) => {
    try {
      await updateQr(id, { destination, design: toQrDesign(custom) });
      setEditingLinkId(null);
      setActionError("");
      setForbiddenError(false);
      refresh();
    } catch (error) {
      reportError(error);
    }
  };

  const addFolder = () => setFolderDialog({ mode: "create", name: "" });

  const renameFolderName = (id: string) => {
    const folder = folders.find((f) => f.id === id);
    if (folder) setFolderDialog({ mode: "rename", id, name: folder.name });
  };

  const removeFolder = (id: string) => {
    const folder = folders.find((f) => f.id === id);
    if (folder) setFolderDialog({ mode: "delete", id, name: folder.name });
  };

  const submitFolderDialog = (name: string) => {
    const dialog = folderDialog;
    if (!dialog) return;
    setFolderDialog(null);
    if (dialog.mode === "create") void runAction(() => createFolder(name));
    else if (dialog.mode === "rename" && dialog.id) void runAction(() => renameFolder(dialog.id!, name));
    else if (dialog.mode === "delete" && dialog.id)
      void runAction(async () => {
        await deleteFolder(dialog.id!);
        if (scope === dialog.id) setScope(null);
      });
  };

  const openMenu = (event: MouseEvent, kind: Menu["kind"], id: string) => {
    event.preventDefault();
    event.stopPropagation();
    const ids = selected.includes(id) && selected.length > 1 ? [...selected] : [id];
    const qrIds = ids.filter((x) => links.some((l) => l.id === x));
    const folderIds = ids.filter((x) => folders.some((f) => f.id === x));
    setMenu({ x: event.clientX, y: event.clientY, kind, id, qrIds, folderIds });
  };

  const copyLink = async (id: string) => {
    const link = links.find((l) => l.id === id);
    if (!link) return;
    if (await copyText(shortUrl(link.slug))) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const menuItems: ContextMenuItem[] = [];
  if (menu) {
    const menuCount = menu.qrIds.length + menu.folderIds.length;
    const single = menuCount === 1;
    if (single && menu.kind === "folder") {
      menuItems.push(
        {
          label: "Rename folder",
          icon: <Pencil size={14} />,
          onClick: () => renameFolderName(menu.id),
        },
        {
          label: "Delete folder",
          icon: <Trash2 size={14} />,
          danger: true,
          onClick: () => removeFolder(menu.id),
        },
      );
    } else if (single && menu.kind === "link") {
      menuItems.push(
        {
          label: "Rename",
          icon: <Pencil size={14} />,
          onClick: () => {
            const link = links.find((l) => l.id === menu.id);
            setRenameValue(link?.name ?? "");
            setRenamingLinkId(menu.id);
          },
        },
        {
          label: "Edit design",
          icon: <Pencil size={14} />,
          onClick: () => setEditingLinkId(menu.id),
        },
        {
          label: "Move to…",
          icon: <Folder size={14} />,
          children: [
            { label: "Root (no folder)", onClick: () => moveLink(menu.id, null) },
            ...folders.map((f) => ({ label: f.name, onClick: () => moveLink(menu.id, f.id) })),
          ],
        },
        {
          label: "Scan analytics",
          icon: <BarChart3 size={14} />,
          onClick: () => setAnalyticsLinkId(menu.id),
        },
        {
          label: "Delete",
          icon: <Trash2 size={14} />,
          danger: true,
          onClick: () => setPendingDeleteId(menu.id),
        },
      );
    } else {
      // Multi-selection (QRs only / QRs + folders / folders only).
      if (menu.qrIds.length > 0 && menu.folderIds.length === 0) {
        menuItems.push({
          label: `Move ${menu.qrIds.length} QRs to…`,
          icon: <Folder size={14} />,
          children: [
            {
              label: "Root (no folder)",
              onClick: () => void runAction(() => bulkMoveQr(menu.qrIds, null)),
            },
            ...folders.map((f) => ({
              label: f.name,
              onClick: () => void runAction(() => bulkMoveQr(menu.qrIds, f.id)),
            })),
          ],
        });
      }
      menuItems.push({
        label:
          menu.folderIds.length > 0 && menu.qrIds.length > 0
            ? "Delete QRs & folders"
            : `Delete ${menuCount} ${menuCount === 1 ? "item" : "items"}`,
        icon: <Trash2 size={14} />,
        danger: true,
        onClick: () => {
          setSelected([...menu.qrIds, ...menu.folderIds]);
          setBulkDeleteConfirm(true);
        },
      });
    }
  }

  const openRow = (row: Row) => {
    if (row.kind === "folder") {
      setScope(row.id);
      setPage(1);
    } else if (row.link) {
      setDetailsLinkId(row.link.id);
    }
  };

  const DRAG_MIME = "application/x-inoqr-drag";

  const startDrag = (
    event: DragEvent<HTMLTableRowElement>,
    id: string,
    title: string,
  ) => {
    // If the dragged row is part of the current selection, drag the whole selection.
    const ids = selected.includes(id) ? [...selected] : [id];
    const qrIds = ids.filter((x) => links.some((l) => l.id === x));
    const folderIds = ids.filter((x) => folders.some((f) => f.id === x));
    const payload = {
      ids,
      qrIds,
      folderIds,
      title: ids.length > 1 ? `${ids.length} items` : title,
    };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(DRAG_MIME, JSON.stringify(payload));
    event.dataTransfer.setData("text/plain", payload.title);
    if (ids.length > 1 && typeof document !== "undefined") {
      const ghost = document.createElement("div");
      ghost.textContent = `${ids.length} items`;
      ghost.style.cssText =
        "position:fixed;top:-1000px;left:-1000px;padding:10px 18px;border-radius:999px;" +
        "background:#0066FF;color:#fff;font:600 13px Inter,system-ui,sans-serif;" +
        "box-shadow:0 8px 24px rgba(0,0,0,.45);white-space:nowrap;pointer-events:none;";
      document.body.appendChild(ghost);
      event.dataTransfer.setDragImage(ghost, 40, 20);
      setTimeout(() => ghost.remove(), 0);
    }
    setDragging(payload);
  };

  const endDrag = () => {
    setDragging(null);
    setTrashHot(false);
    setRootHot(false);
    setDropFolderId(null);
  };

  const readDrag = (event: DragEvent<HTMLElement>) => {
    try {
      const raw = event.dataTransfer.getData(DRAG_MIME);
      if (raw) {
        return JSON.parse(raw) as {
          ids: string[];
          qrIds: string[];
          folderIds: string[];
          title: string;
        };
      }
    } catch {
      /* ignore malformed drag payloads */
    }
    return dragging;
  };

  const onTrashOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setTrashHot(true);
  };

  const onTrashDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const item = readDrag(event);
    endDrag();
    if (!item) return;
    const qrIds = item.qrIds.length ? item.qrIds : item.ids.filter((x) => links.some((l) => l.id === x));
    const folderIds = item.folderIds.length
      ? item.folderIds
      : item.ids.filter((x) => folders.some((f) => f.id === x));
    if (qrIds.length === 1 && folderIds.length === 0) setPendingDeleteId(qrIds[0]);
    else setDragDeleteIds({ qrIds, folderIds });
  };

  const onRootOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setRootHot(true);
  };

  const onRootDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const item = readDrag(event);
    endDrag();
    if (!item) return;
    const qrIds = item.qrIds.length ? item.qrIds : item.ids;
    if (qrIds.length > 0) void runAction(() => bulkMoveQr(qrIds, null));
  };

  const onFolderDrop = (event: DragEvent<HTMLTableRowElement>, folderId: string) => {
    event.preventDefault();
    event.stopPropagation();
    const item = readDrag(event);
    endDrag();
    if (!item) return;
    const qrIds = item.qrIds.length ? item.qrIds : item.ids;
    if (qrIds.length > 0) void runAction(() => bulkMoveQr(qrIds, folderId));
  };

  if (loading || listLoading) return <AuthLoading />;

  if (!user) {
    return (
      <div className="shell grid place-items-center py-14 md:py-20">
        <MotionReveal className="w-full max-w-[440px]">
          <div className="card p-7 text-center md:p-9">
            <Pill tone="accent">Members only</Pill>
            <h1 className="mt-4 font-display text-[30px] font-normal leading-[1.0] tracking-tight text-ink">
              Your QRs live here
            </h1>
            <p className="mx-auto mt-2 max-w-[360px] text-[14px] leading-relaxed text-muted">
              Sign in to see the dynamic QRs you've created.
            </p>
          </div>
        </MotionReveal>
      </div>
    );
  }

  if (forbiddenError) {
    return <ErrorPage code="FORBIDDEN" message={forbiddenMessage} />;
  }

  const dragQrOnly = dragging !== null && dragging.folderIds.length === 0 && dragging.qrIds.length > 0;
  const dragCanMoveToFolder = dragQrOnly && !scope;
  const dragCanMoveToRoot = dragQrOnly && scope !== null;
  const blurUi = dragging ? "blur-[3px] opacity-55" : "";
  const dragCount = dragging?.ids.length ?? 0;
  const dragLabel = dragCanMoveToFolder
    ? `${dragCount} ${dragCount === 1 ? "QR" : "QRs"}`
    : dragCanMoveToRoot
      ? `${dragCount} ${dragCount === 1 ? "QR" : "QRs"}`
      : `${dragCount} ${dragCount === 1 ? "item" : "items"}`;

  return (
    <div className="shell py-10 md:py-14">
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50">
          <div className="absolute left-1/2 top-36 flex -translate-x-1/2 items-start gap-4">
            {dragCanMoveToRoot && (
              <div
                onDragOver={onRootOver}
                onDragLeave={() => setRootHot(false)}
                onDrop={onRootDrop}
                aria-label="Drop here to move to root"
                className={`pointer-events-auto flex h-28 w-28 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed transition-all duration-fast ${
                  rootHot
                    ? "scale-110 border-[#0066FF] bg-[#0066FF] text-white shadow-[0_0_40px_rgba(0,102,255,0.5)]"
                    : "border-[#0066FF]/70 bg-[#0066FF]/20 text-[#69A9FF]"
                }`}
              >
                <Folder size={30} />
                <span className="text-[11px] font-semibold">Move to root</span>
              </div>
            )}
            <div
              onDragOver={onTrashOver}
              onDragLeave={() => setTrashHot(false)}
              onDrop={onTrashDrop}
              aria-label="Drop here to delete"
              className={`pointer-events-auto flex h-28 w-28 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed transition-all duration-fast ${
                trashHot
                  ? "scale-110 border-red-400 bg-red-600 text-white shadow-[0_0_40px_rgba(239,68,68,0.5)]"
                  : "border-red-500/60 bg-red-600/20 text-red-400"
              }`}
            >
              <Trash2 size={30} />
              <span className="text-[11px] font-semibold">Drop to delete</span>
            </div>
          </div>
          <p className="absolute left-1/2 top-[272px] -translate-x-1/2 text-center text-[12px] font-medium whitespace-nowrap text-white/90">
            {dragCanMoveToFolder
              ? `Drop ${dragLabel} on a folder to move · Drop here to delete`
              : dragCanMoveToRoot
                ? `Drop ${dragLabel} here to move to root · Drop on trash to delete`
                : `Drop ${dragCount > 1 ? dragLabel : dragging?.title} on trash to delete`}
          </p>
          {dragCount > 1 && (
            <div className="absolute left-1/2 top-[302px] -translate-x-1/2 rounded-full border border-accent/40 bg-accent/20 px-3 py-1 text-[11px] font-semibold text-white shadow">
              Dragging {dragLabel}
            </div>
          )}
        </div>
      )}
      <MotionReveal className={`transition-[filter] duration-200 ${blurUi}`}>
        <p className="mono-label text-[11px] font-medium text-faint">Dashboard</p>
        <h1 className="mt-3 font-display text-[36px] font-normal leading-[1.0] tracking-tight text-ink md:text-[46px]">
          My QRs
        </h1>
        <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-muted">
          Search, manage and edit all your dynamic QR codes in one place.
        </p>
      </MotionReveal>

      {actionError && (
        <div role="alert" className={`mt-5 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-400 ${blurUi}`}>
          {actionError}
        </div>
      )}

      {listError && !listLoading && (
        <div role="alert" className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-[13px] font-medium text-amber-700 dark:text-amber-300 ${blurUi}`}>
          <span>{listError}</span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-full border border-amber-500/40 px-3 py-1 text-[12px] font-semibold transition-transform duration-fast active:scale-95"
          >
            Refresh
          </button>
        </div>
      )}

      <div className={`mt-6 flex flex-wrap items-center gap-3 transition-[filter] duration-200 ${blurUi}`}>
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input
            aria-label="Search QRs"
            placeholder="Search..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-10 w-56 pl-9"
          />
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={onlyVisits}
          onClick={() => {
            setOnlyVisits((v) => !v);
            setPage(1);
          }}
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink transition-transform duration-fast active:scale-95"
        >
          <span
            className={`relative h-5 w-9 rounded-full transition-colors ${onlyVisits ? "bg-accent" : "bg-hairline"}`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                onlyVisits ? "left-[18px]" : "left-0.5"
              }`}
            />
          </span>
          Visits
        </button>

        <button
          onClick={addFolder}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline px-3 text-[13px] font-semibold text-ink transition-colors hover:border-faint"
        >
          <FolderPlus size={15} /> New folder
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <span className="text-[12px] font-medium text-muted">
            {currentPage} of {pageCount}
          </span>
          <button
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="grid h-7 w-7 place-items-center rounded text-muted hover:text-ink disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label="Next page"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="grid h-7 w-7 place-items-center rounded text-muted hover:text-ink disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-9 rounded-md border border-hairline bg-canvas px-2 text-[13px] font-medium text-ink"
          >
            {[5, 10, 25].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {scope && activeFolder && (
        <div className={`mt-5 flex items-center gap-2 text-[13px] transition-[filter] duration-200 ${blurUi}`}>
          <button onClick={() => setScope(null)} className="font-semibold text-accent hover:underline">
            ← All QRs
          </button>
          <span className="text-faint">/</span>
          <span className="font-semibold text-ink">{activeFolder.name}</span>
        </div>
      )}

      {selected.length > 0 && (
        <div className={`mt-4 flex flex-wrap items-center gap-3 rounded-md border border-accent/30 bg-accent/5 px-4 py-3 transition-[filter] duration-200 ${blurUi}`}>
          <span className="text-[13px] font-semibold text-ink">
            {selected.length} selected{hasMixedSelection ? " (QRs & folders)" : selectedFolderIds.length > 0 ? " (folders)" : ""}
          </span>
          {selectedFolderIds.length === 0 && selectedQrIds.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="bulk-folder" className="text-[13px] font-medium text-muted">Move to:</label>
              <select
                id="bulk-folder"
                aria-label="Move selected QRs to folder"
                value={bulkFolder ?? ""}
                onChange={(e) => setBulkFolder(e.target.value || null)}
                className="h-9 rounded-md border border-hairline bg-canvas px-2 text-[13px] font-medium text-ink"
              >
                <option value="">Root (no folder)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void bulkMoveSelected()}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-hairline px-3 text-[13px] font-semibold text-ink transition-transform duration-fast active:scale-95 hover:border-faint"
              >
                <Folder size={14} /> Move
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setBulkDeleteConfirm(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-500/40 px-3 text-[13px] font-semibold text-red-600 transition-transform duration-fast active:scale-95 hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 size={14} /> Delete selected
          </button>
          <button
            type="button"
            onClick={() => setSelected([])}
            className="text-[13px] font-semibold text-muted hover:text-ink"
          >
            Clear
          </button>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {listLoading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <QrSkeleton />
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            {rows.length === 0 ? (
              <div className="card mt-5 p-10 text-center">
                <Link2 size={28} className="mx-auto text-faint" />
                <p className="mt-3 text-[15px] font-bold text-ink">Nothing here yet</p>
                <p className="mx-auto mt-1 max-w-[340px] text-[13px] text-muted">
                  Try a different search, or create a QR or folder.
                </p>
              </div>
            ) : (
              <div className="card mt-5 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] border-collapse text-left">
                    <thead className={`bg-canvas-soft text-[12px] font-semibold text-muted transition-[filter] duration-200 ${blurUi}`}>
                      <tr>
                        <th className="w-10 px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all rows on this page"
                            checked={rows.length > 0 && rows.every((r) => selected.includes(r.id))}
                            onChange={() => {
                              const allIds = rows.map((r) => r.id);
                              if (allIds.every((id) => selected.includes(id))) {
                                setSelected((prev) => prev.filter((id) => !allIds.includes(id)));
                              } else {
                                setSelected((prev) => Array.from(new Set([...prev, ...allIds])));
                              }
                            }}
                            disabled={rows.length === 0}
                            className="h-4 w-4 cursor-pointer accent-[#0066FF] disabled:opacity-30"
                          />
                        </th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-3 py-3">QR Type</th>
                        <th className="px-3 py-3">Created</th>
                        <th className="px-3 py-3">Edited</th>
                        <th className="px-3 py-3">Scans</th>
                        <th className="px-3 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.id}
                          draggable
                          onDragStart={(e) => startDrag(e, row.id, row.title)}
                          onDragEnd={endDrag}
                          onDragOver={
                            row.kind === "folder" && dragCanMoveToFolder && !dragging?.ids.includes(row.id)
                              ? (e) => {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = "move";
                                  setDropFolderId(row.id);
                                }
                              : undefined
                          }
                          onDragLeave={
                            row.kind === "folder"
                              ? (e) => {
                                  if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                                    setDropFolderId((v) => (v === row.id ? null : v));
                                }
                              : undefined
                          }
                          onDrop={
                            row.kind === "folder" && dragCanMoveToFolder
                              ? (e) => onFolderDrop(e, row.id)
                              : undefined
                          }
                          onClick={() => openRow(row)}
                          onContextMenu={(e) => openMenu(e, row.kind, row.id)}
                          className={`cursor-grab active:cursor-grabbing border-t border-hairline text-[13px] transition-[filter,background-color] duration-200 ${
                            selected.length === 0 && !dragging ? "hover:bg-canvas-soft/60" : ""
                          } ${
                            dragging && !(dragCanMoveToFolder && row.kind === "folder") && !dragging.ids.includes(row.id)
                              ? "blur-[3px] opacity-55"
                              : ""
                          } ${
                            dropFolderId === row.id || dragging?.ids.includes(row.id) || selected.includes(row.id)
                              ? "bg-accent/10"
                              : ""
                          } ${dropFolderId === row.id ? "outline outline-1 -outline-offset-1 outline-accent" : ""}`}
                        >
                          <td className="px-3 py-3">
                            <input
                              type="checkbox"
                              aria-label={`Select ${row.title}`}
                              checked={selected.includes(row.id)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => toggleSelect(row.id)}
                              className="h-4 w-4 cursor-pointer accent-[#0066FF]"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {row.kind === "folder" ? (
                                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-hairline bg-accent/10 text-accent">
                                  <Folder size={20} />
                                </span>
                              ) : (
                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border border-hairline bg-white">
                                  <div
                                    className="absolute left-1/2 top-1/2"
                                    style={{ transform: "translate(-50%, -50%) scale(0.5)" }}
                                  >
                                    {row.link && <LinkThumb link={row.link} />}
                                  </div>
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-bold text-ink">{row.title}</p>
                                {row.kind === "link" && row.link && (
                                  <div className="mt-1 flex items-center gap-1.5">
                                    <button
                                      aria-label={`Move ${row.title} to a folder`}
                                      title="Move to folder"
                                      onClick={(e) => openMenu(e, "link", row.id)}
                                      className="grid h-5 w-5 place-items-center text-faint transition-colors hover:text-accent"
                                    >
                                      <Folder size={13} />
                                    </button>
                                    <button
                                      aria-label={`Copy short link for ${row.title}`}
                                      title="Copy short link"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void copyLink(row.id);
                                      }}
                                      className="grid h-5 w-5 place-items-center text-faint transition-colors hover:text-accent"
                                    >
                                      {copiedId === row.id ? <Check size={13} /> : <Link2 size={13} />}
                                    </button>
                                    <button
                                      aria-label={`Scan analytics for ${row.title}`}
                                      title="Scan analytics"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setAnalyticsLinkId(row.id);
                                      }}
                                      className="grid h-5 w-5 place-items-center text-faint transition-colors hover:text-accent"
                                    >
                                      <BarChart3 size={13} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {row.kind === "folder" ? (
                              <Pill><Folder size={12} /> Folder</Pill>
                            ) : (
                              <Pill tone="accent">
                                <Globe size={12} /> {row.link ? qrType(row.link) : "QR"}
                              </Pill>
                            )}
                          </td>
                          <td className="px-3 py-3 text-muted">{fmtDate(row.createdAt)}</td>
                          <td className="px-3 py-3 text-muted">{fmtEdited(row.editedAt, row.createdAt)}</td>
                          <td className="px-3 py-3 font-medium text-ink">{row.scans}</td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                aria-label={`Open ${row.title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRow(row);
                                }}
                                className="grid h-8 w-8 place-items-center rounded-full border border-hairline text-accent hover:bg-accent/10"
                              >
                                <ChevronRight size={15} />
                              </button>
                              <button
                                aria-label={`More options for ${row.title}`}
                                onClick={(e) => openMenu(e, row.kind, row.id)}
                                className="grid h-8 w-8 place-items-center rounded-full text-faint hover:bg-canvas-soft hover:text-ink"
                              >
                                <MoreVertical size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {folderDialog && (
        <FolderDialog
          mode={folderDialog.mode}
          initialName={folderDialog.name}
          onSubmit={submitFolderDialog}
          onCancel={() => setFolderDialog(null)}
        />
      )}

      {renamingLink && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={() => setRenamingLinkId(null)}
        >
          <div
            className="w-full max-w-[420px] rounded-xl border border-hairline bg-canvas p-6 shadow-card"
            onMouseDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-qr-title"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/10 text-accent">
                <Pencil size={20} />
              </span>
              <button
                onClick={() => setRenamingLinkId(null)}
                aria-label="Close dialog"
                className="grid h-9 w-9 place-items-center rounded-full text-faint transition-colors hover:bg-canvas-soft hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            <h2 id="rename-qr-title" className="mt-4 font-display text-[26px] font-normal leading-tight text-ink">
              Rename QR
            </h2>
            <div className="mt-5">
              <label className="field-label" htmlFor="rename-qr-name">Name</label>
              <Input
                id="rename-qr-name"
                autoFocus
                maxLength={100}
                placeholder="e.g. Summer menu"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && renameValue.trim()) void submitRename();
                }}
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <Button variant="ghost" onClick={() => setRenamingLinkId(null)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={!renameValue.trim()}
                onClick={() => void submitRename()}
              >
                Save name
              </Button>
            </div>
          </div>
        </div>
      )}

      {(bulkDeleteConfirm || dragDeleteIds) && (() => {
        const delQrIds = dragDeleteIds ? dragDeleteIds.qrIds : selectedQrIds;
        const delFolderIds = dragDeleteIds ? dragDeleteIds.folderIds : selectedFolderIds;
        const delCount = delQrIds.length + delFolderIds.length;
        const mixed = delQrIds.length > 0 && delFolderIds.length > 0;
        const title = mixed
          ? "Delete QRs and folders?"
          : delFolderIds.length > 0
            ? `Delete ${delFolderIds.length} ${delFolderIds.length === 1 ? "folder" : "folders"}?`
            : `Delete ${delQrIds.length} ${delQrIds.length === 1 ? "QR" : "QRs"}?`;
        const body = mixed
          ? `The selected ${delQrIds.length} ${delQrIds.length === 1 ? "QR" : "QRs"}, ${delFolderIds.length} ${delFolderIds.length === 1 ? "folder" : "folders"}, and all QRs inside those folders will be deleted permanently, along with their scan history. This cannot be undone.`
          : delFolderIds.length > 0
            ? `The selected folders and all QRs inside them will be deleted permanently, along with their scan history. This cannot be undone.`
            : "The selected QR codes and their scan history will be deleted permanently. This cannot be undone.";
        const close = () => {
          setBulkDeleteConfirm(false);
          setDragDeleteIds(null);
        };
        const confirm = () => {
          if (dragDeleteIds) void confirmDragDelete();
          else void confirmBulkDelete();
        };
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={close}
          >
            <div
              className="w-full max-w-[460px] rounded-xl border border-hairline bg-canvas p-6 shadow-card"
              onMouseDown={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="bulk-delete-title"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400">
                  <AlertTriangle size={20} />
                </span>
                <button
                  onClick={close}
                  aria-label="Cancel delete"
                  className="grid h-9 w-9 place-items-center rounded-full text-faint transition-colors hover:bg-canvas-soft hover:text-ink"
                >
                  <X size={18} />
                </button>
              </div>
              <h2 id="bulk-delete-title" className="mt-4 font-display text-[26px] font-normal leading-tight text-ink">
                {title}
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
              <div className="mt-5">
                <HoldButton label={`Hold to delete ${delCount} ${delCount === 1 ? "item" : "items"}`} onConfirm={confirm} />
                <p className="mt-2 text-[12px] text-muted">Press and hold for a second to confirm.</p>
              </div>
              <div className="mt-5 flex justify-end">
                <Button variant="ghost" onClick={close}>Cancel</Button>
              </div>
            </div>
          </div>
        );
      })()}

      {pendingDeleteLink && (
        <ConfirmDeleteDialog
          link={pendingDeleteLink}
          onCancel={() => setPendingDeleteId(null)}
          onConfirm={confirmDeleteLink}
        />
      )}

      {detailsLink && (
        <QRDetailsDialog
          link={detailsLink}
          onClose={() => setDetailsLinkId(null)}
          onEdit={() => {
            setDetailsLinkId(null);
            setEditingLinkId(detailsLink.id);
          }}
          onAnalytics={() => {
            setDetailsLinkId(null);
            setAnalyticsLinkId(detailsLink.id);
          }}
        />
      )}

      {editingLink && (
        <QRCustomizeDialog
          link={editingLink}
          onClose={() => setEditingLinkId(null)}
          onSave={(custom, destination) => saveCustomization(editingLink.id, custom, destination)}
          onUploadLogo={uploadQrLogo}
        />
      )}

      {menu && menuItems.length > 0 && (
        <ContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={() => setMenu(null)} />
      )}

      {analyticsLinkId && links.some((l) => l.id === analyticsLinkId) && (
        <AnalyticsDialog
          link={links.find((l) => l.id === analyticsLinkId)!}
          onClose={() => setAnalyticsLinkId(null)}
        />
      )}
    </div>
  );
}
