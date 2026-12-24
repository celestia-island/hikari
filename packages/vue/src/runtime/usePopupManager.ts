import { computed, readonly, ref, watch } from "vue";

import { reportHkRuntime, type HkRuntimeHandle } from "./registry";
// Side effect: ensures #hk-overlay-root exists before any popup registers.
import { ensureOverlayRoot } from "../overlay/overlayRoot";

export type PopupKind = "dropdown" | "modal" | "drawer" | "tooltip" | "toast";

/**
 * Kind-priority z bands — the single source of truth for popup stacking.
 *
 * Layering is decided by WHAT a surface IS — window or attachment — never
 * by WHEN it happened to register:
 *
 *   modal    (1000)  the WINDOW band: centered dialogs + phone bottom
 *   drawer   (1000)  sheets + edge drawers. Anything that BLOCKS the page
 *                    like a window is a window: modals and drawers by
 *                    kind, and a dropdown-kind surface while it is docked
 *                    as a mobile bottom sheet (`blocking`). Within the
 *                    band surfaces stack purely in open order (push/pop
 *                    stack semantics), so a window opened FROM inside a
 *                    sheet always paints above it — the sheet keeps no
 *                    kind-priority claim over windows opened later.
 *   dropdown (2000)  ANCHORED popovers, select panels, menus — surfaces
 *                    attached to an anchor on whatever window is on top,
 *                    not windows themselves. ABOVE the window band on
 *                    purpose: a select panel opened from inside a modal
 *                    portals to <body> and must paint above the modal
 *                    that contains it (the common in-modal form flow). A
 *                    page-level anchored dropdown can only coexist with a
 *                    modal programmatically (the modal overlay intercepts
 *                    pointers), so the rare stale-dropdown-over-modal case
 *                    is accepted, matching Ant Design
 *   tooltip  (3000)  transient annotations must stay visible above the
 *                    surfaces they annotate
 *   toast    (4000)  ALWAYS the topmost surface — a toast must never be
 *                    buried under a modal/sheet, no matter which opened
 *                    first (the long-lived HkToast stack registers once
 *                    at shell mount and must keep its band forever)
 *
 * Within a band, entries stack in open order (max live slot + step), and
 * freed slots are reclaimed automatically because the next z derives from
 * the CURRENT live entries of that band only — no monotonic counter, no
 * cross-band coupling (a persistent toast/tooltip registration can no
 * longer push later modals up the ladder). A dropdown flipping its
 * blocking flag (anchored popover docking as a sheet, or the reverse)
 * REBANDS in place: promotion pushes onto the top of the window band
 * (becoming a window IS a push), demotion lands on the top of the
 * anchored band. Overlay roots are spaced one Z_STEP apart so each
 * overlay's +1 content/panel layer always has a free slot above its own
 * root and below the next overlay.
 *
 * Keep the SCSS fallbacks (`--hi-z-*` / `--hk-z-*` in theme.scss and the
 * component sheets) in sync with these numbers.
 */
/**
 * The band each popup KIND stacks in. These are ORDINAL values inside
 * the overlay root's `isolation: isolate` fence — they never compete
 * with the document's global stacking space. The overlay root module
 * (`overlay/overlayRoot.ts`) is the single source of truth; these
 * constants mirror `OVERLAY_Z` so the popup manager's arithmetic
 * (band + slot × step) stays local.
 */
export const POPUP_Z_BANDS: Record<PopupKind, number> = {
  modal: 10,      // window band (modals + drawers) — STEP=2 gives 45 stack slots
  drawer: 10,     // drawers share the window band (same stacking semantics)
  toast: 100,     // toast band — far above any conceivable window stack
  dropdown: 200,  // anchored popup band — above toasts (user is interacting)
  tooltip: 300,   // tooltip band — always on top
};

/**
 * The band a popup CURRENTLY stacks in. Dropdown-kind surfaces have two:
 * the anchored band while attached to an anchor, the WINDOW band
 * (shared with modals/drawers) while docked as a blocking bottom sheet.
 * Window kinds always live in the window band.
 */
function effectiveBand(kind: PopupKind, blocking: boolean): number {
  if (kind === "dropdown") return blocking ? POPUP_Z_BANDS.modal : POPUP_Z_BANDS.dropdown;
  return POPUP_Z_BANDS[kind];
}

/** True when a live entry is a WINDOW (blocks the page like one):
 *  modal/drawer by kind, or a dropdown-kind surface docked as a
 *  blocking mobile sheet. Page chrome (dials, floating pads) uses
 *  this to yield the screen to whatever window is on top. */
export function isWindowEntry(kind: PopupKind, blocking: boolean): boolean {
  return effectiveBand(kind, blocking) === POPUP_Z_BANDS.modal;
}

/** In-band stacking step. Even numbers leave the odd slot free for the
 * +1 content/panel layer each overlay puts above its own root. */
export const POPUP_Z_STEP = 2;

export interface PopupEntry {
  id: string;
  kind: PopupKind;
  locksScroll: boolean;
  zIndex: number;
  title?: string;
  /**
   * True while the popup is a blocking window the user "navigates" —
   * a mobile bottom sheet that rose from a dropdown-kind surface. This
   * flag is window-stack MEMBERSHIP: it lists the popup in the
   * modal-stack breadcrumb AND moves it into the window z band (see
   * effectiveBand) — a blocking sheet is a window in every sense, so
   * windows opened from inside it stack above it. Window kinds
   * (modal/drawer) are windows by kind and always listed; an anchored
   * desktop popover stays a hidden level. Named surfaces only: a
   * blocking popup without a title is a naming bug (dev warn at
   * registration).
   */
  blocking: boolean;
  /**
   * How the owning surface lets go of this layer, when it can be closed
   * from the outside at all (a v-model window, an overlay-registered
   * popout). This is the channel the modal-stack breadcrumb navigates
   * back through: the strip knows the STACK, only the owner knows how to
   * close its own surface — so a layer without a channel is left exactly
   * as it is rather than torn down behind its owner's back.
   */
  requestClose?: () => void;
}

/**
 * Dev-time naming enforcement for the window-stack breadcrumb. Any popup
 * that participates in the breadcrumb (window kinds, or a dropdown that
 * currently blocks as a sheet) must carry a real, i18n-resolved title —
 * a bare "Layer N" style fallback is exactly what the strip must never
 * show. Production builds stay silent; the breadcrumb falls back to a
 * generic localized label there.
 */
function warnUntitled(kind: PopupKind, blocking: boolean, title?: string): void {
  const stacks = kind === "modal" || kind === "drawer" || blocking;
  if (!stacks || title) return;
  if (import.meta.env?.DEV) {
    console.warn(
      `[hikari] popup registered without a title (kind: ${kind}). ` +
        "Window surfaces must pass an i18n-resolved title so the " +
        "modal-stack breadcrumb can label their layer.",
    );
  }
}

function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const registry = ref<Map<string, PopupEntry>>(new Map());

// Derived window-stack signals (reactive over the live registry):
// whether ANY window is open, and the topmost window's z slot. Stack
// priority for dial chrome rides these — a window's own dial replaces
// the page's while it is topmost; close the window and the page's
// dial returns.
export const hasLiveWindow = computed<boolean>(() => {
  for (const entry of registry.value.values()) {
    if (isWindowEntry(entry.kind, entry.blocking)) return true;
  }
  return false;
});

export const topWindowZ = computed<number | null>(() => {
  let top: number | null = null;
  for (const entry of registry.value.values()) {
    if (!isWindowEntry(entry.kind, entry.blocking)) continue;
    if (top === null || entry.zIndex > top) top = entry.zIndex;
  }
  return top;
});

/**
 * The document attribute the caption band's MASK leg keys on
 * (styles/admin-tokens.scss, the chrome-band block): present on <html>
 * while ANY window is live, absent otherwise. A band claims the titlebar
 * layer so an open window's veil never covers it — which left the band
 * reading and behaving as fully live while everything under it was dimmed
 * (2026-12-24 user direction: the chest theme dialog opened over the
 * settings dialog while the header stayed crisp and clickable). The band
 * mask is that veil's missing top edge: blur + pointer block over the whole
 * band, sparing only the clusters the host marks `hk-chrome-band-free`.
 *
 * Published from `hasLiveWindow` by ONE watcher so every registry path
 * (register / unregister / a dropdown docking as a blocking sheet and
 * back) reaches the attribute through the same derived signal the page
 * chrome already yields on — never a second hand-rolled count. Purely a
 * document-level flag: SSR (no document) and a document without a
 * documentElement simply skip the write, and the attribute is removed (not
 * set to a value) when the last window goes so a host stylesheet can only
 * ever match one shape.
 */
export const WINDOW_OPEN_ATTR = "data-hk-window-open";

function publishWindowOpen(open: boolean): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!root) return;
  if (open) root.setAttribute(WINDOW_OPEN_ATTR, "");
  else root.removeAttribute(WINDOW_OPEN_ATTR);
}

// Module-level by design: the registry is a singleton, so its derived flag
// is published by a singleton watcher with no owner component to outlive.
// (Dev-only caveat: a Vite HMR re-evaluation of this module runs the
// immediate call on a FRESH registry and clears the flag while windows
// registered by the previous module instance are still up — a full reload
// is the honest dev reset; production never re-evaluates the module.)
watch(hasLiveWindow, publishWindowOpen, { immediate: true });

let scrollLockCount = 0;

// Runtime-registry reporting (the "context of contexts"). Lazy: the
// popup context reports itself on first usePopupManager() call and
// pulses on every register/unregister/reband, so the modal-stack state
// (how many windows/anchored surfaces are live, scroll locks) is
// answerable from readHkRuntime("popupManager") without touching this
// module. The registration API itself is unchanged.
let runtimeReport: HkRuntimeHandle | null = null;
function ensureRuntimeReport(): HkRuntimeHandle {
  return (runtimeReport ??= reportHkRuntime("popupManager", {
    kind: "context",
    description: "The popup manager: z-banded stacking of modals, drawers, anchored popovers, tooltips and toasts.",
    read: () => {
      const byKind: Record<string, number> = {};
      for (const entry of registry.value.values()) {
        byKind[entry.kind] = (byKind[entry.kind] ?? 0) + 1;
      }
      return {
        open: registry.value.size,
        byKind,
        scrollLocks: scrollLockCount,
      };
    },
  }));
}

function updateBodyScroll() {
  if (scrollLockCount > 0) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "";
  }
}

export interface PopupHandle {
  id: string;
  zIndex: number;
}

export function usePopupManager() {
  ensureRuntimeReport();
  function register(
    kind: PopupKind,
    locksScroll = false,
    title?: string,
    blocking = false,
    requestClose?: () => void,
  ): PopupHandle {
    const id = uid();
    const band = effectiveBand(kind, blocking);
    // Next slot = one step above the highest LIVE entry of the same band.
    // Band membership follows the entry's CURRENT shape (see
    // effectiveBand): a blocking sheet scans the window band, so it lands
    // above every window opened before it.
    let maxSlot = -1;
    for (const entry of registry.value.values()) {
      if (effectiveBand(entry.kind, entry.blocking) !== band) continue;
      const slot = (entry.zIndex - band) / POPUP_Z_STEP;
      if (slot > maxSlot) maxSlot = slot;
    }
    const zIndex = band + (maxSlot + 1) * POPUP_Z_STEP;
    const entry: PopupEntry = { id, kind, locksScroll, zIndex, title, blocking, requestClose };
    registry.value.set(id, entry);
    warnUntitled(kind, blocking, title);
    if (locksScroll) {
      scrollLockCount++;
      updateBodyScroll();
    }
    runtimeReport?.pulse();
    return { id, zIndex };
  }

  function setTitle(id: string, title: string) {
    const entry = registry.value.get(id);
    if (!entry) return;
    entry.title = title;
    registry.value = new Map(registry.value);
    runtimeReport?.pulse();
  }

  /**
   * Flip the blocking flag while the popup stays open — a dropdown that
   * docks as a bottom sheet when the viewport crosses the mobile
   * breakpoint becomes a breadcrumb level mid-flight (and back).
   *
   * The flip also REBANDS the z: promotion pushes the sheet onto the top
   * of the window band (becoming a window is a push — it must cover the
   * page), demotion lands it on the top of the anchored band. The freed
   * slot in the old band reclaims lazily via the usual max-live-slot
   * derivation.
   */
  function setBlocking(id: string, blocking: boolean) {
    const entry = registry.value.get(id);
    if (!entry || entry.blocking === blocking) return;
    entry.blocking = blocking;
    const band = effectiveBand(entry.kind, entry.blocking);
    let maxSlot = -1;
    for (const other of registry.value.values()) {
      if (other === entry) continue;
      if (effectiveBand(other.kind, other.blocking) !== band) continue;
      const slot = (other.zIndex - band) / POPUP_Z_STEP;
      if (slot > maxSlot) maxSlot = slot;
    }
    entry.zIndex = band + (maxSlot + 1) * POPUP_Z_STEP;
    registry.value = new Map(registry.value);
    if (blocking) warnUntitled(entry.kind, true, entry.title);
    runtimeReport?.pulse();
  }

  function unregister(id: string) {
    const entry = registry.value.get(id);
    if (!entry) return;
    registry.value.delete(id);
    if (entry.locksScroll) {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      updateBodyScroll();
    }
    runtimeReport?.pulse();
  }

  function isOpen(id: string): boolean {
    return registry.value.has(id);
  }

  /**
   * Ask every live layer stacked ABOVE `id` to close, highest first — the
   * "go back to this window" gesture of the modal-stack breadcrumb. The
   * requests go out inside-out (top z first) so nested surfaces unwind in
   * the order they were opened, and each one rides its own owner's close
   * path (animations, back-guard rewinds, v-model all behave exactly as a
   * user close). Entries are NOT removed here: a surface forgets itself
   * when its leave completes. Layers whose owner registered no
   * `requestClose` are skipped — the stack does not tear down state it
   * does not own. Returns how many layers were asked to close.
   */
  function closeAbove(id: string): number {
    const target = registry.value.get(id);
    if (!target) return 0;
    const above = [...registry.value.values()]
      .filter((entry) => entry.zIndex > target.zIndex)
      .sort((a, b) => b.zIndex - a.zIndex);
    let asked = 0;
    for (const entry of above) {
      if (!entry.requestClose) continue;
      asked++;
      try {
        entry.requestClose();
      } catch (err) {
        console.warn("[hikari] popup requestClose threw for", entry.kind, err);
      }
    }
    return asked;
  }

  return {
    registry: readonly(registry),
    register,
    setTitle,
    setBlocking,
    unregister,
    isOpen,
    closeAbove,
  };
}
