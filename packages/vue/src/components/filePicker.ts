/**
 * Shared contract for the file-picker family (HkFileField /
 * HkFileBrowserDialog). The dialog is transport-agnostic: callers hand in
 * a `RemoteFsAdapter` and hikari renders the whole browsing/picking UI —
 * list, breadcrumb, clipboard ops, rename — without knowing anything
 * about the backend behind it.
 */

/** One row in a remote directory listing. */
export interface RemoteFileEntry {
  name: string;
  kind: "file" | "dir";
  /** Byte size; directories usually omit it. */
  size?: number;
  /** Best-effort display timestamp (ISO string or epoch millis). */
  modifiedAt?: string | number;
  /** Immediate, already-known size estimate for a directory (bytes). The
   *  picker renders it as `~xx MiB` without asking the adapter. When absent
   *  the row shows the adapter's on-demand estimator (or a dash). */
  estimatedSize?: number;
}

/** Result of listing one remote directory. */
export interface RemoteDirListing {
  /** Normalized absolute path actually listed (echoed back for confirmation). */
  path: string;
  entries: RemoteFileEntry[];
}

/** One directory-size estimation request handed to an adapter. */
export interface RemoteDirSizeRequest {
  /** Running total in bytes as the backend walks the directory. */
  onProgress: (bytes: number) => void;
  /** Aborted when the picker leaves the view that asked for the estimate
   *  (dialog closed, directory changed, adapter swapped, picker unmounted).
   *  The adapter must stop its server-side work and reject the promise. */
  signal: AbortSignal;
}

/**
 * The adapter the host application provides. `list` is required — every
 * other operation is optional and its toolbar affordance is hidden while
 * the handler is missing, so hosts can ship read-only browsers first and
 * grow into full file management.
 */
export interface RemoteFsAdapter {
  list(path: string): Promise<RemoteDirListing>;
  /** Optional: estimate a directory's recursive size, reporting progress as
   *  the total grows. Resolves with the final byte count. Aborted through
   *  `request.signal` when the user leaves the view. Without this capability
   *  directory rows keep the dash (never a faked number). */
  estimateDirSize?(path: string, request: RemoteDirSizeRequest): Promise<number>;
  /** Create a directory inside `path`. */
  mkdir?(path: string, name: string): Promise<void>;
  /** Rename `from` (full path) to `toName` (a bare sibling name). */
  rename?(path: string, from: string, toName: string): Promise<void>;
  /** Copy entry `fromPath` (full path) into directory `toDir`. */
  copy?(fromPath: string, toDir: string): Promise<void>;
  /** Move entry `fromPath` (full path) into directory `toDir` (cut+paste). */
  move?(fromPath: string, toDir: string): Promise<void>;
}

/** A bookmark chip rendered above the toolbar for one-click jumps. */
export interface FileQuickLink {
  label: string;
  path: string;
}

/** A file chosen through either picker mode. */
export interface PickedFile {
  name: string;
  /** Remote absolute path (remote mode). */
  path?: string;
  /** Byte size when known. */
  size?: number;
  /** The browser File object (local mode). */
  file?: File;
}

/** Parse a native `accept` string into lowercase extensions (".csv"). */
export function acceptExtensions(accept?: string): string[] {
  if (!accept) return [];
  return accept
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.startsWith("."));
}

/**
 * Backend selector for HkFilePickerField — the path-valued picker. All
 * three are addressable so embedders can force one; "auto" resolves
 * hook → remote → native from whichever props are present.
 */
export type FilePickerBackend = "auto" | "hook" | "remote" | "native";

/**
 * The app hook backend: the host opens its own picker and resolves the
 * chosen path (or null for a dismissal). The canonical case is a
 * Tauri2/Electron-style host whose native dialog is a real OS window
 * OUTSIDE the webview — neither the browser picker nor an in-app
 * dialog can stand in for it.
 */
export type FilePickerHook = () => Promise<string | null>;

// ── View mode & grid size (HkFilePicker, the canonical picker surface) ──

/**
 * How the picker renders its entries: the classic one-row-per-entry
 * list, or a tile grid. The choice rides the standard segmented
 * grammar (HkTabs variant="segmented"); hosts may control it or just
 * listen for changes to persist the preference.
 */
export type FilePickerViewMode = "list" | "grid";

/**
 * The DISCRETE grid-size ladder. Grid sizing is not a free pixel value:
 * a host (and the popover slider) only ever names one of these four
 * named stops, and the tile geometry consumes them through design-token
 * CSS variables. Four stops is the whole ladder — the slider maps
 * min=0 / max=3 / step=1 onto exactly these.
 */
export type FilePickerGridSize = "small" | "medium" | "large" | "xlarge";

/** The grid-size ladder in display order (small → xlarge). The ORDER is
 *  load-bearing: the slider index maps onto this array, the tile CSS
 *  variables are published per entry, and tests pin it. */
export const FILE_PICKER_GRID_SIZES = [
  "small",
  "medium",
  "large",
  "xlarge",
] as const satisfies readonly FilePickerGridSize[];

/** Default grid size: a sensible medium between density and preview. */
export const FILE_PICKER_DEFAULT_GRID_SIZE: FilePickerGridSize = "medium";

/** Index of a grid-size name on the ladder, clamped defensively (an
 *  out-of-ladder value falls back to the default stop, never throws). */
export function filePickerGridSizeIndex(
  size: FilePickerGridSize,
): number {
  const idx = (FILE_PICKER_GRID_SIZES as readonly string[]).indexOf(size);
  return idx >= 0
    ? idx
    : (FILE_PICKER_GRID_SIZES as readonly FilePickerGridSize[]).indexOf(
        FILE_PICKER_DEFAULT_GRID_SIZE,
      );
}

/** The ladder name for a slider stop (0-based). Off-ladder indices
 *  clamp into the ladder, so an emitted value is ALWAYS a valid stop. */
export function filePickerGridSizeAt(index: number): FilePickerGridSize {
  const i = Math.min(
    FILE_PICKER_GRID_SIZES.length - 1,
    Math.max(0, Math.round(index)),
  );
  return FILE_PICKER_GRID_SIZES[i];
}
