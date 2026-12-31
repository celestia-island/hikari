import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type PropType,
  type SlotsType,
} from "vue";

import {
  ClipboardPaste,
  Copy,
  Ellipsis,
  LayoutGrid,
  Link2,
  List,
  RotateCw,
  Scissors,
  TextCursorInput,
} from "lucide-vue-next";

import { formatBytes, formatDateTime } from "../utils/format";
import { useI18n } from "../i18n/context";
import { useClipboardWithToast } from "../runtime/useClipboard";
import { useToast } from "../runtime/useToast";
import {
  acceptExtensions,
  FILE_PICKER_DEFAULT_GRID_SIZE,
  FILE_PICKER_GRID_SIZES,
  filePickerGridSizeAt,
  filePickerGridSizeIndex,
  type FilePickerGridSize,
  type FilePickerViewMode,
  type FileQuickLink,
  type RemoteFileEntry,
  type RemoteFsAdapter,
} from "./filePicker";
import HButton from "./HkButton";
import HModal from "./HkModal";
import HIconButton from "./HkIconButton";
import HIconButtonGroup, { type HkIconButtonGroupOption } from "./HkIconButtonGroup";
import HInput from "./HkInput";
import HPopover from "./HkPopover";
import HSelect, { type HkSelectOption } from "./HkSelect";
import HSliderField from "./HkSliderField";
import HSpinner from "./HkSpinner";
// The list head rides the scroll-pin contract; its stylesheet ships the
// pin rules.
import "./HkScrollPin.scss";
import "./HkFilePicker.scss";
/** One file handed back through the `confirm` event. */
interface ConfirmedFile {
  name: string;
  /** Remote absolute path: the directory currently listed + the entry name. */
  path: string;
  size?: number;
}

/** Internal clipboard entry staged by the Cut/Copy toolbar ops. */
interface BrowserClipboard {
  mode: "copy" | "cut";
  name: string;
  /** Full path of the staged entry at stage time (the `copy`/`move` from). */
  fromPath: string;
}

/** Join a bare entry name onto a directory path ("/" + "a" -> "/a"). */
function joinPath(dir: string, name: string): string {
  return dir.endsWith("/") ? `${dir}${name}` : `${dir}/${name}`;
}

/** Folder ordering: directories first, each group name-ascending. */
function compareEntries(a: RemoteFileEntry, b: RemoteFileEntry): number {
  if (a.kind !== b.kind) return a.kind === "dir" ? -1 : 1;
  return a.name.localeCompare(b.name);
}

/** Human-readable byte size on the shared `formatBytes` scale; an unknown
 *  size renders the shared dash (never a fake zero). */
function formatSize(size: number | undefined): string {
  if (size === undefined || size === null || Number.isNaN(size)) return "—";
  return formatBytes(size);
}

/** Best-effort modified timestamp rendered through the shared hikari
 *  date-time formatter (ISO strings and epoch millis alike). A missing or
 *  unparseable stamp degrades to the same dash the size column uses. */
function formatModified(value: string | number | undefined): string {
  if (value === undefined || value === null || value === "") return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return formatDateTime(date);
}

/** How many path segments a listing path names ("/" -> 0, "/mnt" -> 1). */
function pathDepth(path: string): number {
  return path.split("/").filter(Boolean).length;
}

/** One directory-size estimate's UI state, keyed by the entry's full path. */
type DirSizeState = { phase: "running" | "done" | "error"; bytes: number };

/**
 * HkFilePicker — the canonical OS-file-manager-like file picker, built
 * entirely in hikari's own UI language. The host supplies a
 * `RemoteFsAdapter` and this dialog renders the whole browsing surface
 * inside an HModal: breadcrumb path bar with copy-path, quick-link chips,
 * a clipboard/rename toolbar on the standard HkIconButtonGroup strip, an
 * icon-only list/grid switch (the standard icon-group selector — hover
 * tooltips carry the names; 2026-12-28 user ruling: no text labels) with
 * a standalone ⋯ grid-size button at its right that stays clickable in
 * BOTH layouts (2026-12-27 + 2026-12-28 rulings), an extension type
 * filter derived from `accept`, and a footer with Cancel/Confirm (plus
 * the `footerForm` slot so hosts can stack extra fields above the
 * actions). The adapter is the ONLY data source — nothing is faked here.
 *
 * View mode and grid size are controlled-or-uncontrolled: pass
 * `viewMode` / `gridSize` to own them, or listen to
 * `update:viewMode` / `update:gridSize` and persist the preference.
 * Grid sizing moves through the DISCRETE ladder in
 * `FILE_PICKER_GRID_SIZES` — the more popover's slider is indexed into
 * that ladder (min=0, max=stops-1, step=1) and can never emit an
 * off-ladder value. HkFileBrowserDialog is the compatibility export of
 * this component (same props, same events).
 */
export default defineComponent({
  name: "HkFilePicker",
  props: {
    /** Dialog open state (v-model). */
    modelValue: { type: Boolean, required: true },
    /** Header title; falls back to the hikari i18n default. */
    title: { type: String, default: undefined },
    /** The remote filesystem the browser operates on. */
    adapter: { type: Object as PropType<RemoteFsAdapter>, required: true },
    /** Allow multi-selection (file clicks toggle instead of replacing). */
    multiple: { type: Boolean, default: false },
    /** Native accept string (".csv,.json") driving the type filter select. */
    accept: { type: String, default: undefined },
    /** Directory listed when the dialog opens. */
    initialPath: { type: String, default: "/" },
    /** Bookmark chips rendered above the toolbar for one-click jumps. */
    quickLinks: {
      type: Array as PropType<FileQuickLink[]>,
      default: () => [],
    },
    /**
     * Directory-picking mode: confirm chooses the folder currently
     * listed (entries only navigate), instead of selecting files.
     */
    pickDirectory: { type: Boolean, default: false },
    confirmLabel: { type: String, default: undefined },
    cancelLabel: { type: String, default: undefined },
    /**
     * Controlled entries layout (`list` | `grid`). Leave unset for the
     * uncontrolled internal state (which starts at `list` — today's
     * behavior); the change still reports through `update:viewMode`.
     */
    viewMode: {
      type: String as PropType<FilePickerViewMode>,
      default: undefined,
    },
    /**
     * Uncontrolled starting layout when `viewMode` is not owned by the
     * host. Defaults to `list` to preserve today's view.
     */
    defaultViewMode: {
      type: String as PropType<FilePickerViewMode>,
      default: "list",
    },
    /**
     * Controlled grid size — one of the DISCRETE ladder names in
     * `FILE_PICKER_GRID_SIZES`. Off-ladder values fall back to the
     * default stop; the emitted values are always ladder names.
     */
    gridSize: {
      type: String as PropType<FilePickerGridSize>,
      default: undefined,
    },
    /** Uncontrolled starting grid size (the sensible medium stop). */
    defaultGridSize: {
      type: String as PropType<FilePickerGridSize>,
      default: FILE_PICKER_DEFAULT_GRID_SIZE,
    },
  },
  emits: {
    "update:modelValue": (_v: boolean) => true,
    confirm: (_files: ConfirmedFile[]) => true,
    /** The layout switch moved (also fires for the controlled form). */
    "update:viewMode": (_mode: FilePickerViewMode) => true,
    /** The grid size moved to another DISCRETE ladder stop. */
    "update:gridSize": (_size: FilePickerGridSize) => true,
  },
  slots: Object as SlotsType<{
    /** Extra form fields rendered ABOVE the footer action buttons. */
    footerForm?: () => unknown;
  }>,
  setup(props, { emit, slots }) {
    const { t } = useI18n();
    const pathClipboard = useClipboardWithToast(
      useToast(),
      () => t("hikari::filePicker.pathCopied", "Path copied"),
    );

    // --- Browser state ---
    const currentPath = ref(props.initialPath);
    const entries = ref<RemoteFileEntry[]>([]);
    const loading = ref(false);
    /** Last lister (or clipboard-op) failure message; "" = healthy. */
    const loadError = ref("");
    /** Selected entry NAMES — cleared on navigation; dirs never select. */
    const selected = ref<Set<string>>(new Set());
    /** Active type filter: "" = All, otherwise an extension (".csv"). */
    const filterExt = ref("");
    const clipboard = ref<BrowserClipboard | null>(null);
    const renaming = ref(false);
    const renameValue = ref("");
    const renameError = ref(false);
    /** The rename field — an HkInput instance; its root element is
     *  resolved lazily for the focus hand-off (see openRename). */
    const renameInputRef = ref<{ $el?: HTMLElement } | null>(null);
    /**
     * Out-of-order listing guard: a slow response for a directory the
     * user already left must never overwrite the current view.
     */
    let listSeq = 0;
    /** Directory-size estimates, keyed by the entry's full path. */
    const dirSizes = ref<Record<string, DirSizeState>>({});
    /** The AbortController behind each in-flight estimate. */
    const dirSizeControls = new Map<string, AbortController>();

    /** Abort every in-flight estimation — called whenever the view moves on
     *  (navigation, close, adapter swap, unmount, refresh). */
    function cancelDirSizes() {
      for (const ctrl of dirSizeControls.values()) ctrl.abort();
      dirSizeControls.clear();
    }

    function clearDirSizes() {
      cancelDirSizes();
      dirSizes.value = {};
    }

    /** Start (or retry) one directory's size estimate. */
    function startDirSize(entry: RemoteFileEntry) {
      const estimate = props.adapter.estimateDirSize;
      if (!estimate || entry.kind !== "dir") return;
      const path = joinPath(currentPath.value, entry.name);
      if (dirSizes.value[path]?.phase === "running") return;
      const ctrl = new AbortController();
      dirSizeControls.set(path, ctrl);
      dirSizes.value = { ...dirSizes.value, [path]: { phase: "running", bytes: 0 } };
      const onProgress = (bytes: number) => {
        if (ctrl.signal.aborted) return;
        const current = dirSizes.value[path];
        if (!current || current.phase !== "running") return;
        const next = Number.isFinite(bytes) ? Math.max(current.bytes, bytes) : current.bytes;
        dirSizes.value = { ...dirSizes.value, [path]: { phase: "running", bytes: next } };
      };
      Promise.resolve()
        .then(() => estimate.call(props.adapter, path, { onProgress, signal: ctrl.signal }))
        .then((bytes) => {
          if (dirSizeControls.get(path) === ctrl) dirSizeControls.delete(path);
          if (ctrl.signal.aborted) return;
          const current = dirSizes.value[path];
          const finalBytes = Number.isFinite(bytes)
            ? Math.max(current?.bytes ?? 0, bytes)
            : current?.bytes ?? 0;
          dirSizes.value = { ...dirSizes.value, [path]: { phase: "done", bytes: finalBytes } };
        })
        .catch(() => {
          if (dirSizeControls.get(path) === ctrl) dirSizeControls.delete(path);
          if (ctrl.signal.aborted) return;
          const current = dirSizes.value[path];
          dirSizes.value = {
            ...dirSizes.value,
            [path]: { phase: "error", bytes: current?.bytes ?? 0 },
          };
        });
    }

    /** Level-one directories (a root listing) start estimating immediately
     *  when the adapter offers it; deeper ones keep the clickable tag. */
    function autoStartDirSizes(nextEntries: RemoteFileEntry[]) {
      if (!props.adapter.estimateDirSize) return;
      if (pathDepth(currentPath.value) !== 0) return;
      for (const entry of nextEntries) {
        if (entry.kind !== "dir" || entry.estimatedSize !== undefined) continue;
        startDirSize(entry);
      }
    }

    // --- View mode & grid size (controlled-or-uncontrolled) ---
    /** The internal (uncontrolled) layout; a controlled `viewMode` wins. */
    const internalViewMode = ref<FilePickerViewMode>(props.defaultViewMode);
    const viewMode = computed<FilePickerViewMode>(() =>
      props.viewMode !== undefined ? props.viewMode : internalViewMode.value,
    );
    /** The internal (uncontrolled) grid size; a controlled `gridSize` wins. */
    const internalGridSize = ref<FilePickerGridSize>(
      props.defaultGridSize ?? FILE_PICKER_DEFAULT_GRID_SIZE,
    );
    const gridSize = computed<FilePickerGridSize>(() => {
      const owned = props.gridSize;
      // A controlled value outside the ladder cannot happen through the
      // type, but a JS caller can still force one — fall back to the
      // default stop instead of rendering an undefined preset.
      if (
        owned !== undefined &&
        (FILE_PICKER_GRID_SIZES as readonly string[]).includes(owned)
      ) {
        return owned;
      }
      return internalGridSize.value;
    });

    /** The grid-size popover's open state and its anchor (the wrapper
     *  around the persistent ⋯ button — see renderGridSizeButton). */
    const gridMoreOpen = ref(false);
    const gridMoreAnchor = ref<HTMLElement | null>(null);
    const gridSizePanelRef = ref<HTMLElement>();

    // HkModal traps Tab inside its own content while HkPopover is teleported
    // outside it. Move focus INTO the slider explicitly on open, or a
    // keyboard user can open the more surface but never reach its control.
    watch(gridMoreOpen, async (open) => {
      if (!open) return;
      await nextTick();
      gridSizePanelRef.value
        ?.querySelector<HTMLElement>(".hk-slider")
        ?.focus();
    });

    function setViewMode(mode: FilePickerViewMode) {
      internalViewMode.value = mode;
      emit("update:viewMode", mode);
      // The ⋯ anchor persists across layouts (the button renders in
      // both), so an open grid-size popover survives the switch instead
      // of being torn down mid-edit.
    }

    /** Move to a ladder stop BY INDEX (the slider's unit). Always emits
     *  a valid ladder name — an out-of-range index clamps. */
    function setGridSizeIndex(index: number) {
      const size = filePickerGridSizeAt(index);
      internalGridSize.value = size;
      emit("update:gridSize", size);
    }
    async function refresh() {
      const seq = ++listSeq;
      clearDirSizes();
      loading.value = true;
      loadError.value = "";
      try {
        const listing = await props.adapter.list(currentPath.value);
        if (seq !== listSeq) return;
        entries.value = [...listing.entries].sort(compareEntries);
        pruneSelection();
        autoStartDirSizes(entries.value);
      } catch (err) {
        if (seq !== listSeq) return;
        entries.value = [];
        loadError.value = err instanceof Error ? err.message : String(err);
      } finally {
        if (seq === listSeq) loading.value = false;
      }
    }

    /**
     * Drop selected names that the fresh listing (or the active filter)
     * no longer shows — a confirm button left enabled over vanished
     * entries would silently no-op.
     */
    function pruneSelection(visible: RemoteFileEntry[] = entries.value) {
      const present = new Set(visible.map((entry) => entry.name));
      if (selected.value.size === 0) return;
      const next = new Set([...selected.value].filter((name) => present.has(name)));
      if (next.size !== selected.value.size) selected.value = next;
    }

    // Every open starts a fresh browsing session at initialPath; closing
    // keeps the last view so the leave transition does not flash empty.
    watch(
      () => props.modelValue,
      (open) => {
        if (!open) {
          clearDirSizes();
          return;
        }
        listSeq++; // invalidate any in-flight listing from a prior session
        clearDirSizes();
        currentPath.value = props.initialPath;
        entries.value = [];
        selected.value = new Set();
        filterExt.value = "";
        clipboard.value = null;
        renaming.value = false;
        renameValue.value = "";
        renameError.value = false;
        loadError.value = "";
        // A fresh session never inherits an open grid-size popover.
        gridMoreOpen.value = false;
        void refresh();
      },
      { immediate: true },
    );

   // A hot-swapped adapter (host re-wired the transport) re-lists too.
    watch(
      () => props.adapter,
      () => {
        clearDirSizes();
        if (props.modelValue) void refresh();
      },
    );

    onBeforeUnmount(() => {
      cancelDirSizes();
    });

    // The dialog going away must never strand the grid-size popover:
    // it is a sibling surface (teleported to the overlay root), so the
    // modal's own teardown cannot reach it.
    watch(
      () => props.modelValue,
      (open) => {
        if (!open && gridMoreOpen.value) gridMoreOpen.value = false;
      },
    );

    // --- Derived view model ---

    const extensions = computed(() => acceptExtensions(props.accept));
    const filterActive = computed(() => extensions.value.length > 0);
    const filterOptions = computed<HkSelectOption[]>(() => [
      { value: "", label: t("hikari::filePicker.filterAll", "All") },
      ...extensions.value.map((ext) => ({ value: ext, label: ext })),
    ]);

    /** Dirs always pass the type filter; files must match the extension. */
    const visibleEntries = computed(() => {
      if (!filterActive.value || !filterExt.value) return entries.value;
      const ext = filterExt.value;
      return entries.value.filter(
        (entry) =>
          entry.kind === "dir" || entry.name.toLowerCase().endsWith(ext),
      );
    });

    const breadcrumbs = computed(() => {
      const crumbs: Array<{
        name: string;
        path: string;
        current: boolean;
      }> = [{ name: "/", path: "/", current: currentPath.value === "/" }];
      let acc = "";
      for (const part of currentPath.value.split("/")) {
        if (!part) continue;
        acc += `/${part}`;
        crumbs.push({
          name: part,
          path: acc,
          current: acc === currentPath.value,
        });
      }
      return crumbs;
    });

    const selectedEntry = computed<RemoteFileEntry | undefined>(() => {
      if (selected.value.size !== 1) return undefined;
      return entries.value.find((entry) => selected.value.has(entry.name));
    });

    // Toolbar gating: exactly-one selection AND the matching adapter
    // handler — a read-only adapter never arms an op it cannot run.
    const canCut = computed(
      () => selected.value.size === 1 && typeof props.adapter.move === "function",
    );
    const canCopy = computed(
      () => selected.value.size === 1 && typeof props.adapter.copy === "function",
    );
    const canPaste = computed(() => {
      const clip = clipboard.value;
      if (!clip) return false;
      return clip.mode === "cut"
        ? typeof props.adapter.move === "function"
        : typeof props.adapter.copy === "function";
    });
    const canRename = computed(
      () =>
        selected.value.size === 1 &&
        typeof props.adapter.rename === "function",
    );

    // --- Actions ---

    function navigate(path: string) {
      if (path === currentPath.value) return;
      clearDirSizes();
      currentPath.value = path;
      selected.value = new Set();
      renaming.value = false;
      void refresh();
    }

    function onEntryClick(entry: RemoteFileEntry) {
      if (entry.kind === "dir") {
        navigate(joinPath(currentPath.value, entry.name));
        return;
      }
      // Directory-picking mode only navigates; files are inert rows.
      if (props.pickDirectory) return;
      const next = new Set(selected.value);
      if (props.multiple) {
        if (next.has(entry.name)) next.delete(entry.name);
        else next.add(entry.name);
      } else if (next.has(entry.name)) {
        next.clear();
      } else {
        next.clear();
        next.add(entry.name);
      }
      selected.value = next;
    }

    /** Double-click activates: the file confirms immediately (and alone,
     *  even in multiple mode — a double-click names ONE file). */
    function onEntryActivate(entry: RemoteFileEntry) {
      if (entry.kind !== "file" || props.pickDirectory) return;
      selected.value = new Set([entry.name]);
      confirmSelection();
    }

    function stageClipboard(mode: "copy" | "cut") {
      const entry = selectedEntry.value;
      if (!entry) return;
      if (mode === "cut" && !props.adapter.move) return;
      if (mode === "copy" && !props.adapter.copy) return;
      clipboard.value = {
        mode,
        name: entry.name,
        fromPath: joinPath(currentPath.value, entry.name),
      };
    }

    async function pasteClipboard() {
      const clip = clipboard.value;
      if (!clip) return;
      const handler =
        clip.mode === "cut" ? props.adapter.move : props.adapter.copy;
      if (!handler) return;
      try {
        await handler(clip.fromPath, currentPath.value);
        // A move consumes the staged entry; a copy stays re-pastable.
        if (clip.mode === "cut") clipboard.value = null;
        await refresh();
      } catch (err) {
        loadError.value = err instanceof Error ? err.message : String(err);
      }
    }

    async function openRename() {
      const entry = selectedEntry.value;
      if (!entry || !props.adapter.rename) return;
      renaming.value = true;
      renameValue.value = entry.name;
      renameError.value = false;
      void nextTick(() => {
        // The HkInput root wraps the real <input>; reach the element for
        // the focus hand-off (the component does not expose focus()).
        const root = renameInputRef.value?.$el;
        root?.querySelector<HTMLInputElement>("input")?.focus();
      });
    }

    function cancelRename() {
      renaming.value = false;
      renameError.value = false;
    }

    async function confirmRename() {
      const adapter = props.adapter;
      const entry = selectedEntry.value;
      if (!renaming.value || !entry || !adapter.rename) return;
      const toName = renameValue.value.trim();
      // The adapter contract takes a bare sibling name: path separators or
      // dot segments would escape the current directory.
      if (!toName || toName === "." || toName === ".." || /[/\\]/.test(toName)) {
        renameError.value = true;
        return;
      }
      renameError.value = false;
      try {
        await adapter.rename(
          currentPath.value,
          joinPath(currentPath.value, entry.name),
          toName,
        );
        renaming.value = false;
        selected.value = new Set();
        await refresh();
      } catch (err) {
        loadError.value = err instanceof Error ? err.message : String(err);
      }
    }

    function onRenameKeydown(e: KeyboardEvent) {
      // Enter confirms, Escape cancels the inline prompt — both swallowed
      // so they never bubble into HModal's close-on-Escape handler.
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        void confirmRename();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelRename();
      }
    }

    function confirmSelection() {
      // Directory mode: the folder currently listed IS the choice —
      // the pathbar has been showing it the whole time.
      if (props.pickDirectory) {
        const path = currentPath.value;
        const name = path.replace(/\/+$/, "").split("/").filter(Boolean).pop() ?? "/";
        emit("confirm", [{ name, path }]);
        close();
        return;
      }
      if (selected.value.size === 0) return;
      const files: ConfirmedFile[] = [];
      for (const name of selected.value) {
        const entry = entries.value.find((e) => e.name === name);
        if (!entry) continue;
        const path = joinPath(currentPath.value, name);
        files.push(
          entry.size === undefined
            ? { name, path }
            : { name, path, size: entry.size },
        );
      }
      if (files.length === 0) return;
      emit("confirm", files);
      close();
    }

    function close() {
      emit("update:modelValue", false);
    }

    function copyPathToClipboard() {
      void pathClipboard.copy(currentPath.value);
    }

    // --- Render helpers ---

    function renderPathbar() {
      return (
        <div class="hk-file-picker-pathbar">
          <nav class="hk-file-picker-crumbs" aria-label={t("hikari::filePicker.currentPath", "Current path")}>
            {breadcrumbs.value.map((crumb) =>
              crumb.current ? (
                <span
                  key={crumb.path}
                  class="hk-file-picker-crumb"
                  data-current
                >
                  {crumb.name}
                </span>
              ) : (
                <button
                  key={crumb.path}
                  type="button"
                  class="hk-file-picker-crumb"
                  onClick={() => navigate(crumb.path)}
                >
                  {crumb.name}
                </button>
              ),
            )}
          </nav>
          <button
            type="button"
            class="hk-file-picker-copy-path"
            aria-label={t("hikari::filePicker.copyPath", "Copy path")}
            title={t("hikari::filePicker.copyPath", "Copy path")}
            onClick={copyPathToClipboard}
          >
            <Link2 size={14} />
          </button>
        </div>
      );
    }

    function renderQuickLinks() {
      return (
        <div
          class="hk-file-picker-chips"
          aria-label={t("hikari::filePicker.quickLinks", "Quick links")}
        >
          <span class="hk-file-picker-chips-label">
            {t("hikari::filePicker.quickLinks", "Quick links")}
          </span>
          {props.quickLinks.map((link) => (
            <button
              key={link.path}
              type="button"
              class="hk-file-picker-chip"
              data-active={link.path === currentPath.value || undefined}
              onClick={() => navigate(link.path)}
            >
              {link.label}
            </button>
          ))}
        </div>
      );
    }

    /**
     * The clipboard/rename/refresh strip: the STANDARD toolbar grammar
     * (HkIconButtonGroup mode="buttons") — every op rides the shared
     * tooltip + disabled contract instead of hand-rolled buttons.
     */
    function opOptions() {
      return [
        {
          key: "cut",
          label: t("hikari::filePicker.cut", "Cut"),
          icon: <Scissors size={16} />,
          disabled: !canCut.value,
        },
        {
          key: "copy",
          label: t("hikari::filePicker.copy", "Copy"),
          icon: <Copy size={16} />,
          disabled: !canCopy.value,
        },
        {
          key: "paste",
          label: t("hikari::filePicker.paste", "Paste"),
          icon: <ClipboardPaste size={16} />,
          disabled: !canPaste.value,
        },
        {
          key: "rename",
          label: t("hikari::filePicker.rename", "Rename"),
          icon: <TextCursorInput size={16} />,
          disabled: !canRename.value,
        },
        {
          key: "refresh",
          label: t("hikari::filePicker.refresh", "Refresh"),
          icon: <RotateCw size={16} />,
        },
      ];
    }

    function onOpSelect(key: string) {
      switch (key) {
        case "cut":
          stageClipboard("cut");
          break;
        case "copy":
          stageClipboard("copy");
          break;
        case "paste":
          void pasteClipboard();
          break;
        case "rename":
          void openRename();
          break;
        case "refresh":
          void refresh();
          break;
      }
    }

    /**
     * The icon-only list/grid switch (2026-12-28 user ruling: the text
     * labels go — the standard HkIconButtonGroup selector names its
     * options through the built-in per-item HkTooltip instead).
     */
    function layoutSwitchOptions(): HkIconButtonGroupOption[] {
      return [
        {
          key: "list",
          label: t("hikari::filePicker.listLayout", "List view"),
          icon: <List size={16} />,
        },
        {
          key: "grid",
          label: t("hikari::filePicker.gridLayout", "Grid view"),
          icon: <LayoutGrid size={16} />,
        },
      ];
    }

    /**
     * The grid-size ⋯ — a standalone button at the right of the layout
     * switch (2026-12-27 ruling: it used to ride the GRID tab as a
     * hover-revealed action, which reflowed the whole group under the
     * pointer). Clickable in BOTH layouts (2026-12-28 ruling): in list
     * it edits the size the grid will use when switched back, so nothing
     * dead is shown and the anchor never unmounts mid-session. The
     * anchor is a plain wrapper element (a component ref is a Vue
     * instance, not the HTMLElement HkPopover anchors on).
     */
    function renderGridSizeButton() {
      return (
        <span ref={gridMoreAnchor} class="hk-file-picker-grid-size-anchor">
          <HIconButton
            size={24}
            variant="ghost"
            aria-label={t("hikari::filePicker.gridSizeMore", "Grid size options")}
            {...{
              title: t("hikari::filePicker.gridSizeMore", "Grid size options"),
              "data-test": "hk-file-picker-grid-size",
            }}
            onClick={() => {
              gridMoreOpen.value = true;
            }}
          >
            {{ icon: () => <Ellipsis size={14} /> }}
          </HIconButton>
        </span>
      );
    }

    function renderToolbar() {
      return (
        <div class="hk-file-picker-toolbar">
          <HIconButtonGroup
            class="hk-file-picker-ops"
            mode="buttons"
            variant="plain"
            size="sm"
            options={opOptions()}
            onSelect={onOpSelect}
          />
          <div class="hk-file-picker-toolbar-side">
            {filterActive.value ? (
              <div class="hk-file-picker-filter">
                <HSelect
                  modelValue={filterExt.value}
                  options={filterOptions.value}
                  onUpdate:modelValue={(v: string) => {
                    filterExt.value = v;
                    // Entries the new filter hides must not ride along in
                    // the selection to a confirm the operator cannot see.
                    pruneSelection(visibleEntries.value);
                  }}
                />
              </div>
            ) : null}
            <div class="hk-file-picker-layout">
              <HIconButtonGroup
                mode="single"
                size="sm"
                options={layoutSwitchOptions()}
                modelValue={viewMode.value}
                onUpdate:modelValue={(v: string | string[]) =>
                  setViewMode(v as FilePickerViewMode)}
                aria-label={t("hikari::filePicker.layoutSwitch", "Layout")}
              />
              {renderGridSizeButton()}
            </div>
          </div>
        </div>
      );
    }

    /**
     * The grid-size popover: a real HkPopover anchored on the ⋯ action
     * button (sheetOnMobile on phones), hosting an HkSliderField driven
     * in ladder-index space — min=0, max=stops-1, step=1, showTicks —
     * so the value can only land on DISCRETE stops. The value text is
     * the localized ladder name.
     */
    function renderGridSizePopover() {
      // Mounted for as long as the button exists — the anchor is the
      // popover's whole lifecycle and HkPopover runs its own open/close
      // machine while mounted (closed state paints nothing).
      if (!gridMoreAnchor.value) return null;
      return (
        <HPopover
          modelValue={gridMoreOpen.value}
          onUpdate:modelValue={(v: boolean) => {
            gridMoreOpen.value = v;
          }}
          // The anchor is persistent (it never releases), so the leave
          // transition always runs against a live anchor.
          onClosed={() => {
            // Focus returns ONLY from an unowned state (an Escape-style
            // close: the slider went away with the panel, so focus fell
            // back to <body> — or to a detached remnant of it). An
            // outside-click close already handed focus to whatever was
            // clicked — the layout switch, a row, the filter — and
            // yanking it back to the ⋯ would fight the operator's
            // pointer (the house reclaim rule: HkTemplateField's
            // editorFocusReclaimable).
            const active = document.activeElement;
            const unowned =
              !active ||
              active === document.body ||
              (active instanceof HTMLElement && !active.isConnected);
            const target =
              gridMoreAnchor.value?.querySelector<HTMLElement>("button");
            if (props.modelValue && unowned && target?.isConnected) {
              target.focus();
            }
          }}
          anchorRef={gridMoreAnchor.value}
          placement="bottom-end"
          offset={6}
          sheetOnMobile
          title={t("hikari::filePicker.gridSizeTitle", "Grid size")}
        >
          <div class="hk-file-picker-grid-size" ref={gridSizePanelRef}>
            <HSliderField
              modelValue={filePickerGridSizeIndex(gridSize.value)}
              min={0}
              max={FILE_PICKER_GRID_SIZES.length - 1}
              step={1}
              showTicks
              ariaLabel={t("hikari::filePicker.gridSizeTitle", "Grid size")}
              formatValue={(v: number) =>
                gridSizeValueText(filePickerGridSizeAt(v))
              }
              onUpdate:modelValue={(v: number) => setGridSizeIndex(v)}
            />
          </div>
        </HPopover>
      );
    }

    function renderRenameRow() {
      return (
        <div class="hk-file-picker-rename">
          <div class="hk-file-picker-rename-input">
            <HInput
              ref={renameInputRef}
              modelValue={renameValue.value}
              label={t("hikari::filePicker.renamePrompt", "New name")}
              hideLabel
              spellcheck={false}
              error={renameError.value
                ? t("hikari::filePicker.nameRequired", "Name is required")
                : undefined}
              onUpdate:modelValue={(v: string) => {
                renameValue.value = v;
                renameError.value = false;
              }}
              onKeydown={onRenameKeydown}
            />
          </div>
          <HButton
            variant="primary"
            size="sm"
            class="hk-file-picker-rename-confirm"
            onClick={() => void confirmRename()}
          >
            {t("hikari::filePicker.renameConfirm", "Rename")}
          </HButton>
          <HButton
            variant="secondary"
            size="sm"
            class="hk-file-picker-rename-cancel"
            onClick={cancelRename}
          >
            {t("hikari::filePicker.renameCancel", "Cancel")}
          </HButton>
        </div>
      );
    }
    /** The text of a directory's current estimate (no trigger/spinner): the
     *  grid tile meta and the list cell both start from this. */
    function dirSizeLabel(entry: RemoteFileEntry): string {
      if (entry.estimatedSize !== undefined && Number.isFinite(entry.estimatedSize)) {
        return `~${formatBytes(entry.estimatedSize)}`;
      }
      const state = dirSizes.value[joinPath(currentPath.value, entry.name)];
      if (state && (state.phase === "running" || state.phase === "done")) {
        return `~${formatBytes(state.bytes)}`;
      }
      return "";
    }

    /**
     * The directory size cell (list view): an immediate estimate when the
     * listing carried one; while an async estimate runs, the shared spinner
     * with the growing `~xx MiB` to its right; otherwise a clickable tag
     * that asks the adapter. No estimator capability keeps the dash.
     */
    function renderDirSize(entry: RemoteFileEntry) {
      if (entry.estimatedSize !== undefined && Number.isFinite(entry.estimatedSize)) {
        return dirSizeLabel(entry);
      }
      const state = dirSizes.value[joinPath(currentPath.value, entry.name)];
      if (state?.phase === "running") {
        return (
          <span class="hk-file-picker-size-estimating" data-testid="hk-file-picker-size-estimating">
            <HSpinner size="sm" />
            <span class="hk-file-picker-size-estimate">{dirSizeLabel(entry)}</span>
          </span>
        );
      }
      if (state?.phase === "done") return dirSizeLabel(entry);
      if (typeof props.adapter.estimateDirSize === "function") {
        const label = t("hikari::filePicker.estimateSize", "Estimate size");
        return (
          <span
            role="button"
            tabindex={0}
            class="hk-file-picker-size-estimate-trigger"
            data-testid="hk-file-picker-size-estimate-trigger"
            title={label}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              startDirSize(entry);
            }}
            onKeydown={(e: KeyboardEvent) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              e.stopPropagation();
              startDirSize(entry);
            }}
          >
            {label}
          </span>
        );
      }
      return "—";
    }

    function renderList(rows: RemoteFileEntry[]) {
      return (
        <div class="hk-file-picker-list">
          {/* Scroll pin (static "offset"): rides the scroll host's gutter
              contract so the pinned head keeps the body's top whitespace.
              Under a host without the contract it degrades to a plain
              flush sticky (the vars resolve to 0). */}
          <div
            class="hk-file-picker-list-head hk-scroll-pin"
            data-side="top"
            data-strategy="offset"
            aria-hidden="true"
          >
            <span class="hk-file-picker-col-name">
              {t("hikari::filePicker.name", "Name")}
            </span>
            <span class="hk-file-picker-col-size">
              {t("hikari::filePicker.size", "Size")}
            </span>
            <span class="hk-file-picker-col-modified">
              {t("hikari::filePicker.modified", "Modified")}
            </span>
          </div>
          {rows.map((entry) => (
            <button
              key={entry.name}
              type="button"
              class="hk-file-picker-row"
              data-kind={entry.kind}
              data-selected={selected.value.has(entry.name) || undefined}
              aria-pressed={selected.value.has(entry.name)}
              onClick={() => onEntryClick(entry)}
              onDblclick={() => onEntryActivate(entry)}
            >
              <span class="hk-file-picker-col-name">{entry.name}</span>
              <span class="hk-file-picker-col-size">
                {entry.kind === "file" ? formatSize(entry.size) : renderDirSize(entry)}
              </span>
              <span class="hk-file-picker-col-modified">
                {formatModified(entry.modifiedAt)}
              </span>
            </button>
          ))}
        </div>
      );
    }

    function renderGrid(rows: RemoteFileEntry[]) {
      return (
        <div class="hk-file-picker-grid">
          {rows.map((entry) => (
            <button
              key={entry.name}
              type="button"
              class="hk-file-picker-tile"
              data-kind={entry.kind}
              data-selected={selected.value.has(entry.name) || undefined}
              aria-pressed={selected.value.has(entry.name)}
              onClick={() => onEntryClick(entry)}
              onDblclick={() => onEntryActivate(entry)}
            >
              <span class="hk-file-picker-tile-name">{entry.name}</span>
              <span class="hk-file-picker-tile-meta">
                {[
                  entry.kind === "file" ? formatSize(entry.size) : dirSizeLabel(entry),
                  formatModified(entry.modifiedAt),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          ))}
        </div>
      );
    }

    function renderEntriesArea() {
      if (loading.value) {
        return (
          <div class="hk-file-picker-loading">
            <HSpinner
              size="sm"
              center
              text={t("hikari::filePicker.loading", "Loading…")}
            />
          </div>
        );
      }
      const rows = visibleEntries.value;
      return (
        <>
          {loadError.value ? (
            <div class="hk-file-picker-error" role="alert">
              <span class="hk-file-picker-error-text">
                {t("hikari::filePicker.listError", "Failed to list directory")}
                {loadError.value ? `: ${loadError.value}` : ""}
              </span>
              <HButton
                variant="secondary"
                size="sm"
                class="hk-file-picker-retry"
                onClick={() => void refresh()}
              >
                {t("hikari::filePicker.retry", "Retry")}
              </HButton>
            </div>
          ) : null}
          {/* An empty hint only means "empty" on a healthy listing — a
              failed one stays silent so the error band speaks alone. */}
          {rows.length === 0 && !loadError.value ? (
            <div class="hk-file-picker-empty">
              {t("hikari::filePicker.empty", "This folder is empty")}
            </div>
          ) : viewMode.value === "list" ? (
            renderList(rows)
          ) : (
            renderGrid(rows)
          )}
        </>
      );
    }

    /** Localized ladder name for the slider's aria-valuetext. */
    function gridSizeValueText(size: FilePickerGridSize): string {
      const labels: Record<FilePickerGridSize, string> = {
        small: t("hikari::filePicker.gridSizeSmall", "Small"),
        medium: t("hikari::filePicker.gridSizeMedium", "Medium"),
        large: t("hikari::filePicker.gridSizeLarge", "Large"),
        xlarge: t("hikari::filePicker.gridSizeXlarge", "Extra large"),
      };
      return labels[size];
    }

    function renderFooter() {
      return (
        <div class="hk-file-picker-footer">
          {slots.footerForm ? (
            <div class="hk-file-picker-footer-form">{slots.footerForm()}</div>
          ) : null}
          <div class="hk-file-picker-footer-actions">
            <HButton
              variant="secondary"
              size="md"
              class="hk-file-picker-cancel"
              onClick={close}
            >
              {props.cancelLabel ?? t("hikari::filePicker.cancel", "Cancel")}
            </HButton>
            <HButton
              variant="primary"
              size="md"
              class="hk-file-picker-confirm"
              disabled={!props.pickDirectory && selected.value.size === 0}
              onClick={confirmSelection}
            >
              {props.confirmLabel ??
                (props.pickDirectory
                  ? t("hikari::filePicker.chooseFolder", "Choose this folder")
                  : t("hikari::filePicker.confirm", "Confirm"))}
            </HButton>
          </div>
        </div>
      );
    }

    return () => (
      <>
        <HModal
          modelValue={props.modelValue}
          title={
            props.title ??
            (props.pickDirectory
              ? t("hikari::filePicker.titleFolder", "Browse folders")
              : t("hikari::filePicker.title", "Choose files"))
          }
          width="56rem"
          onUpdate:modelValue={(v: boolean) => emit("update:modelValue", v)}
        >
          {{
            default: () => (
              <div class="hk-file-picker" data-grid-size={gridSize.value}>
                {renderPathbar()}
                {props.quickLinks.length > 0 ? renderQuickLinks() : null}
                {renderToolbar()}
                {renaming.value ? renderRenameRow() : null}
                <div class="hk-file-picker-entries" data-layout={viewMode.value}>
                  {renderEntriesArea()}
                </div>
              </div>
            ),
            footer: () => renderFooter(),
          }}
        </HModal>
        {/* The grid-size popover mounts beside the modal (it teleports to
            the overlay root itself), anchored on the persistent ⋯ button.
            Closing it never leaves an orphan: an outside click retires the
            open flag through the popover's own shield, and closing the
            dialog retires it through the watcher above. */}
        {renderGridSizePopover()}
      </>
    );
  },
});
