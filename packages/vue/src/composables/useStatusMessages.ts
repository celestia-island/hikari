import { computed, getCurrentScope, onScopeDispose, readonly, ref, type DeepReadonly, type Ref } from "vue";

import { reportHkRuntime, type HkRuntimeHandle } from "../runtime/registry";

/**
 * Status messages — the third member of the network-context injection family
 * (`HK_CONNECTION_PROBE`, `HK_ENGINE_HEALTH`, and this lane), and the answer
 * to the 2026-12-03 ruling: a page — a form above all — must be able to
 * POST a status message to the bottom-left corner
 * ("从 hikari 的网络上下文层面提供接口，让表单之类的能'投递'状态消息到左下角").
 *
 * What this lane is and is NOT:
 *
 * - It carries WORDS, not a verdict. The status light's colour stays the
 *   transport verdict (`HK_CONNECTION_PROBE`) and the page's data freshness
 *   (`useDataFreshness`). A form saying "unsaved changes" must never paint
 *   the link amber: the link is fine. A lane that really IS a link-level
 *   fault is a probe fact, so the host reports it through
 *   `HK_CONNECTION_PROBE`, not here.
 * - The messages render as rows in the status bar's popover (state dot,
 *   text, an optional recovery action) and in the compact pill's accessible
 *   name — the operator looks when they open the light, the corner never
 *   nags.
 * - One message per SOURCE: a source that reports again REPLACES its own row
 *   (a form saving twice shows one "Saved", not two), and the row dies with
 *   the scope that registered it — the same per-scope lifetime as
 *   `useAutoRefresh`'s lanes and `setFooterCenter`.
 *
 * The store is module-level for the same reason the freshness store is: the
 * page body that reports sits deep inside a host layout, the status bar is
 * the shell footer's, and the two have no provider/consumer relationship. A
 * module store with per-scope registration is the shape the runtime already
 * uses for `pageLifecycle` and the interval bus.
 */

/** The severity an operator reads off the row's dot. Purely presentational —
 *  it never reaches the traffic light (see the module note). */
export type StatusMessageState = "info" | "success" | "warning" | "error";

/** One source's current message, as the status bar renders it. */
export interface StatusMessage {
  /** Stable id per source; a source re-reporting REPLACES its own message. */
  source: string;
  state: StatusMessageState;
  /** Operator-facing text (already localized by the reporter). */
  text: string;
  /** Optional recovery action shown inline in the popover row. */
  retry?: () => void;
}

/** What a reporter holds after `useStatusMessage`. */
export interface StatusMessageHandle {
  /** Replace this source's message. */
  set(message: Omit<StatusMessage, "source">): void;
  /** Remove this source's message. */
  clear(): void;
}

/** The read side a status bar (and a host's own chrome) consumes. */
export interface StatusMessagesSource {
  /** Active messages, in registration order. The view is READ-ONLY: only
   *  the reporting scope may move its own row. */
  messages: DeepReadonly<Ref<StatusMessage[]>>;
}

/** One source's mutable record; the source id is the map key. */
interface MessageRecord {
  state: StatusMessageState;
  text: string;
  retry?: () => void;
  /** The handle that owns this row. A mounted source can register twice in
   *  a row (an out-in transition, a re-keyed page): only the handle whose
   *  token still owns the record may clear it, so the OUTGOING scope's
   *  disposal can never wipe the INCOMING scope's row. */
  token: number;
}

/** Tokens are per handle, not per source: two registrations of one source
 *  (a leaving page and an entering one) are two different owners. */
let nextToken = 1;

const records = new Map<string, MessageRecord>();

/** The mutable snapshot behind the published read-only view. Rebuilt by
 *  {@link sync}. */
const messageSnapshot = ref<StatusMessage[]>([]);

/** What consumers read: no message mutation from outside this module. */
const messages = computed<StatusMessage[]>(() => messageSnapshot.value);

// Runtime-registry reporting (the "context of contexts"): liveness of the
// message lane is answerable from one place, like every other context.
let runtimeReport: HkRuntimeHandle | null = null;
function ensureRuntimeReport(): HkRuntimeHandle {
  return (runtimeReport ??= reportHkRuntime("statusMessages", {
    kind: "context",
    description:
      "The status-message lane: page-owned messages posted into the status bar's popover (never into the traffic light's colour).",
    read: () => ({ messages: messages.value.length }),
  }));
}

/** The public shape of one record — the ONE place a record becomes the row
 *  the status bar renders (a field added later cannot silently stay out). */
function rowOf(source: string, record: MessageRecord): StatusMessage {
  const row: StatusMessage = { source, state: record.state, text: record.text };
  if (record.retry) row.retry = record.retry;
  return row;
}

/** Rebuild the reactive snapshot from the records. Every mutation funnels
 *  through here. */
function sync(): void {
  const next = Array.from(records.entries()).map(([source, record]) => rowOf(source, record));
  messageSnapshot.value = next;
  // The count comes from the array just built, not from re-reading the
  // computed this line dirties.
  ensureRuntimeReport().pulse({ messages: next.length });
}

// Module-level readonly wrapper: one proxy for the life of the module, so the
// public surface is read-only BY CONSTRUCTION (a write is a type error here
// and a refused operation at runtime, not a silent edit of a row another
// page's source owns).
const readonlyMessages = readonly(messages);

/**
 * Report a status message to the status bar from the current setup scope.
 *
 * ```ts
 * const status = useStatusMessage("invoice-form", { state: "info", text: t("…unsaved") });
 * // …on save:     status.set({ state: "success", text: t("…saved") });
 * // …on failure:  status.set({ state: "error", text: String(err), retry: save });
 * ```
 *
 * The message dies with the scope (`onScopeDispose`), so a navigating page
 * never leaves a stale row behind.
 *
 * Lifetime contract, in full:
 *
 * - **Ownership is per registration, not per source.** Two registrations of
 *   one source (a leaving page and an entering one) are different owners;
 *   the older handle's `clear()` — including the automatic one its scope
 *   runs on unmount — leaves the newer registration's row alone.
 * - **A disposed handle is inert.** After its scope ended, `set()` and
 *   `clear()` are silent no-ops (never a throw: a late timer must not become
 *   an unhandled rejection in the host). A page that wants to report again
 *   after a remount registers a new handle — which is exactly what setup
 *   does on mount.
 * - Called outside any effect scope the handle works with NO automatic
 *   lifetime: its message lives until `clear()`, and nothing ever disposes
 *   it. Setup is the contract; only there does the automatic lifetime exist.
 */
export function useStatusMessage(
  source: string,
  initial?: Omit<StatusMessage, "source">,
): StatusMessageHandle {
  const token = nextToken++;
  // A disposed handle is INERT: the scope that created it is gone, so a late
  // `set` (an async continuation that outlived its view, a host that kept the
  // handle) must not put a row up that nothing will ever take down. Both
  // `set` and `clear` are silent no-ops after disposal — a throw would turn
  // a stale timer into an unhandled rejection in the host.
  let alive = true;

  const write = (next: Omit<StatusMessage, "source">): void => {
    if (!alive) return;
    const record: MessageRecord = { state: next.state, text: next.text, token };
    if (next.retry) record.retry = next.retry;
    records.set(source, record);
    sync();
  };

  if (initial) write(initial);

  const handle: StatusMessageHandle = {
    set: write,
    clear() {
      // Only the row this handle PUT UP is this handle's to remove: a source
      // re-registered by a newer scope owns the record now, and the older
      // handle's clear must leave it alone.
      if (!alive) return;
      const mine = records.get(source);
      if (!mine || mine.token !== token) return;
      records.delete(source);
      sync();
    },
  };

  // Per-scope lifetime: the row goes when the scope that reported it goes.
  if (getCurrentScope()) {
    onScopeDispose(() => {
      handle.clear();
      // Disposal ends the handle even when it no longer owned the row.
      alive = false;
    });
  }

  return handle;
}

/** The read side: what the status bar (or a host's own chrome) consumes. */
export function useStatusMessages(): StatusMessagesSource {
  ensureRuntimeReport();
  return { messages: readonlyMessages };
}

/** Test seam: the store is module-level, so a suite must be able to start
 *  from zero (a leaked row would colour the next test's popover). */
export function __resetStatusMessagesForTests(): void {
  records.clear();
  messageSnapshot.value = [];
}
