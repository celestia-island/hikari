import { onScopeDispose, watch, type Ref } from "vue";

import { useI18n } from "../i18n/context";
import { scheduleInterval } from "../runtime/intervalBus";
import { registerDataLane, unregisterDataLane, updateDataLane } from "./useDataFreshness";

/**
 * The family's polling period for list and dashboard pages. One number so a
 * page's cadence is a fact about the family, not a per-page guess.
 */
export const PAGE_POLL_INTERVAL_MS = 30_000;

/** How long a poll may stay unsettled before its lane is called stale. */
const DEFAULT_TIMEOUT_MS = 20_000;

/** What a page passes to `useAutoRefresh`. */
export interface UseAutoRefreshOptions {
  /** Poll period, ms. WITHOUT it the call is a no-op (a form or a settings
   *  page keeps its data as loaded — a background poll would wipe the
   *  operator's edits). `PAGE_POLL_INTERVAL_MS` is the list-page default. */
  intervalMs?: number;
  /** The lane's name, shown in the status popover while it is stale. A
   *  function is resolved on every read (locale switches follow). Defaults
   *  to hikari's own "This page" string. */
  label?: string | (() => string);
  /** True while the page's own fetch is running — such a tick is SKIPPED
   *  (never stacked), and a skip is not a staleness verdict. */
  loading?: Ref<boolean> | (() => boolean);
  /** The page's own failure signal, read after every poll: most fetch
   *  composables swallow the error into a ref and resolve anyway, so the
   *  promise settling is not evidence that the data arrived. */
  error?: Ref<unknown> | (() => unknown);
  /** False pauses the lane (no ticks, excluded from the light). Pass a REF
   *  to make the resume immediate: a plain function is only re-read on the
   *  next tick / user action. */
  visible?: Ref<boolean> | (() => boolean);
  /** How long a poll may stay unsettled before the lane is called stale.
   *  Default 20 s. */
  timeoutMs?: number;
}

/**
 * Keep a page's data current — the replacement for the retired per-page
 * refresh button (2026-12-03 ruling: `usePageRefresh` registers nothing any
 * more; a page either polls, or shows data it loaded once and labels it as
 * such).
 *
 * `useAutoRefresh` schedules `refresh` on hikari's visibility-aware interval
 * bus (parked while the tab is hidden, one catch-up tick on return — data
 * polling is not animation, so reduced-motion does not park it) and reports
 * that page's lane to the freshness store. A poll that rejects, reports the
 * page's own `error` signal, or never settles within `timeoutMs` turns the
 * lane stale, which is what paints the bottom-left status light yellow and
 * puts the lane's name in that light's popover. Clicking the light re-runs
 * the stale lanes — the user never has to reload the page to get fresh data.
 * (One caveat the light itself cannot show: a click that lands while a poll
 * is still in flight is absorbed by the stacking guard below, so the lane is
 * re-run on the next beat, not twice at once.)
 *
 * Call once from a view's setup; everything dies with that scope. The lane's
 * first tick is one period after the call: the page's own mount fetch is the
 * initial load, so polling that fires immediately would double-fetch.
 *
 * ```ts
 * useAutoRefresh(() => loadRows(), {
 *   intervalMs: PAGE_POLL_INTERVAL_MS,
 *   loading,
 *   error,
 *   label: () => t("admin.invoices.listLane"),
 * });
 * ```
 */
export function useAutoRefresh(refresh: () => unknown, options?: UseAutoRefreshOptions): void {
  const intervalMs = options?.intervalMs ?? 0;
  // No period = no polling, no lane: this is the form-page shape, and it
  // must cost nothing (no timer, no light contribution).
  if (!(intervalMs > 0)) return;

  const { t } = useI18n();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  // Resolved per read: a runtime locale switch re-labels the popover row.
  const labelOption = options?.label;
  const label =
    typeof labelOption === "function"
      ? labelOption
      : labelOption !== undefined
        ? () => labelOption
        : () => t("hikari::statusBar.dataLane", "This page");

  const readBool = (source: Ref<boolean> | (() => boolean) | undefined): boolean =>
    typeof source === "function" ? source() : source?.value === true;
  const readError = (source: Ref<unknown> | (() => unknown) | undefined): unknown =>
    typeof source === "function" ? source() : source?.value;

  let disposed = false;
  let inFlight = false;
  let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
  // Attempt token: every poll takes a number, and ONLY the attempt that
  // still holds it may settle the lane. A poll abandoned by its timeout
  // therefore cannot report a result later — and, just as important, cannot
  // leave the lane wedged (the timeout hands `inFlight` back so the next
  // beat, or a click on the yellow light, retries instead of being skipped
  // forever behind a fetch that will never answer).
  let attempt = 0;

  function clearTimeoutTimer(): void {
    if (timeoutTimer !== null) {
      clearTimeout(timeoutTimer);
      timeoutTimer = null;
    }
  }

  function settleFresh(): void {
    updateDataLane(laneKey, {
      state: "fresh",
      lastOkAt: Date.now(),
      reason: null,
      message: null,
    });
  }

  function settleStale(reason: "failed" | "error" | "timeout", message: string | null): void {
    updateDataLane(laneKey, {
      state: "stale",
      lastFailedAt: Date.now(),
      reason,
      message,
    });
  }

  // Registered first: `poll` is a hoisted declaration and only runs after
  // this line (the ticker's first beat is one period away), so the lane
  // handle is never read unset.
  const laneKey = registerDataLane(label, poll);
  const ticker = scheduleInterval(poll, intervalMs);

  /** One polling tick. Skipped ticks (hidden stage, fetch already running)
   *  leave the verdict untouched — they are not failures. */
  function poll(): void {
    if (disposed) return;
    if (options?.visible !== undefined && !readBool(options.visible)) {
      updateDataLane(laneKey, { state: "paused" });
      return;
    }
    if (inFlight) return;
    if (readBool(options?.loading)) return;
    inFlight = true;
    const mine = ++attempt;
    clearTimeoutTimer();
    // The timeout is a verdict of its own: a poll that never settles is
    // exactly the "data does not follow" state the light exists for. It
    // also RELEASES the in-flight slot — otherwise a fetch that never
    // answers would silence every later beat for the life of the page.
    timeoutTimer = setTimeout(() => {
      timeoutTimer = null;
      if (mine !== attempt) return;
      inFlight = false;
      settleStale("timeout", null);
    }, timeoutMs);
    Promise.resolve()
      .then(() => refresh())
      .then(
        () => {
          if (disposed || mine !== attempt) return;
          inFlight = false;
          clearTimeoutTimer();
          const failure = readError(options?.error);
          if (failure) {
            settleStale("error", failure instanceof Error ? failure.message : String(failure));
          } else {
            settleFresh();
          }
        },
        (err: unknown) => {
          if (disposed || mine !== attempt) return;
          inFlight = false;
          clearTimeoutTimer();
          settleStale("failed", err instanceof Error ? err.message : String(err));
        },
      );
  }

  // A lane whose stage is HIDDEN at mount is born paused: registering it
  // fresh would colour the light for a page the user never asked for.
  if (options?.visible !== undefined && !readBool(options.visible)) {
    updateDataLane(laneKey, { state: "paused" });
  }

  // A REF visibility flag wakes the lane immediately on return; a plain
  // function is re-read on the next tick (documented on the option).
  if (options?.visible !== undefined && typeof options.visible !== "function") {
    watch(options.visible, (isVisible) => {
      if (isVisible) poll();
      else updateDataLane(laneKey, { state: "paused" });
    });
  }

  onScopeDispose(() => {
    disposed = true;
    ticker.disconnect();
    clearTimeoutTimer();
    unregisterDataLane(laneKey);
  });
}
