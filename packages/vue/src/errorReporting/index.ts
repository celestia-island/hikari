import { createApp, type App, type Plugin } from "vue";

import { HkErrorReportingOverlay } from "./HkErrorReportingOverlay";
import { readServerErrorLanding, reportServerErrorLanding } from "./serverLanding";
import {
  clearErrorReportingState,
  reportError,
  setErrorReportingOptions,
  type HkErrorReportingOptions,
  type HkErrorSource,
} from "./state";

export type {
  HkErrorReportingOptions,
  HkErrorSource,
  HkReportedError,
} from "./state";
export { HkErrorReportingOverlay } from "./HkErrorReportingOverlay";
export {
  HkServerErrorLandingError,
  parseServerErrorLanding,
  readServerErrorLanding,
  reportServerErrorLanding,
  serializeServerErrorLanding,
  SERVER_ERROR_LANDING_ID,
  SERVER_ERROR_LANDING_VERSION,
  type HkServerErrorLanding,
} from "./serverLanding";

/**
 * createErrorReporting — the install-and-forget global error reporting hook.
 *
 * `app.use(createErrorReporting())` is all a host needs to get the
 * family-wide unified error landing for every error nothing else caught:
 *
 * - `app.config.errorHandler` (render trees without an HErrorBoundary,
 *   watchers, lifecycle hooks, async component failures, …);
 * - uncaught `window` error events;
 * - `unhandledrejection` events.
 *
 * On the first accepted error the plugin mounts a dedicated overlay app on
 * `document.body` (z-index above every popup band) rendering HkErrorLanding
 * with Home / Retry actions. Because the overlay lives on its own tiny app
 * instance, it still shows when the host tree itself is what crashed.
 *
 * Hosts whose error landing carries app-specific semantics pass
 * `options.landing(err)`: the takeover then renders the host's card inside
 * the same crash-surviving shell — capture channels and the takeover
 * guarantee stay, the built-in card and its actions step aside.
 *
 * Any pre-existing `app.config.errorHandler` is chained, not discarded.
 * All capture channels are optional; `shouldReport` filters, `onError` is
 * the telemetry hook.
 *
 * INSTALL ALSO SETTLES THE SERVER'S VERDICT ON THIS DOCUMENT: when the
 * server answered the navigation with an error it hands it over through the
 * `hk-server-error` JSON island in index.html (see `./serverLanding`), and
 * install raises the landing for it right away — source `server`, the HTTP
 * status and the raw response on the card. So `app.use(createErrorReporting())`
 * is the one line that covers BOTH halves of "no bare error ever reaches a
 * visitor": what crashes after boot, and what the server said before it.
 * The island is read once and consumed; a host that wants to decide itself
 * reads it with `readServerErrorLanding()` BEFORE installing.
 */
export function createErrorReporting(options: HkErrorReportingOptions = {}): Plugin {
  return {
    install(app: App) {
      setErrorReportingOptions(options);

      // The server's handoff outranks the runtime channels: the page was
      // delivered AS an error, so its landing goes up before the host tree
      // (which mounts after this install) can draw or redirect anything.
      const handoff = readServerErrorLanding();
      if (handoff && reportServerErrorLanding(handoff)) ensureOverlayMounted();

      const previous = app.config.errorHandler;
      app.config.errorHandler = (err, instance, info) => {
        if (previous) {
          try {
            previous(err, instance, info);
          } catch {
            // A broken custom handler must not swallow the report.
          }
        }
        if (reportError(err, "vue", info)) ensureOverlayMounted();
      };

      installWindowHooks(options);
    },
  };
}

/**
 * Raise the global error landing programmatically — the runtime-error
 * counterpart of the old `window.__appFatal` handoff: fatal-fallback
 * surfaces can route post-mount reports here once the SPA is up.
 */
export function reportGlobalError(err: unknown, source: HkErrorSource = "manual"): void {
  if (reportError(err, source)) ensureOverlayMounted();
}

/** Dismiss the landing and tear the overlay app down (programmatic reset). */
export function clearGlobalError(): void {
  clearErrorReportingState();
  unmountOverlay();
}

// ── window hooks ────────────────────────────────────────────────────────

let windowCleanup: (() => void) | null = null;

function installWindowHooks(options: HkErrorReportingOptions): void {
  if (typeof window === "undefined") return;
  if (windowCleanup) return; // One set of listeners per document, ever.

  const disposers: Array<() => void> = [];

  if (options.captureWindow !== false) {
    const onError = (event: ErrorEvent) => {
      // A ResizeObserver loop-completion notification is the BROWSER telling
      // the document it delivered its observation batch late — not a throw
      // from application code. Chromium/WebKit surface it through the window
      // error event with a synthetic message and a null/opaque error, and an
      // observation loop routinely happens in a perfectly healthy layout
      // (deeply nested observers, a morph pinned inside a dialog). Raising the
      // crash takeover for it replaces a working page with an error landing
      // that names nothing the user can act on (chest demo report
      // 2026-12-19: opening the SCADA notes editor — two growing textareas
      // inside HkModal's size-morph ResizeObserver — wiped the whole scene
      // with "ResizeObserver loop completed with undelivered notifications").
      // The LOOP message is the only signature; log it and stay up.
      if (/^ResizeObserver loop (completed with undelivered notifications|limit exceeded)/.test(event.message || "")) {
        console.warn("[hikari:error-reporting] ignored a ResizeObserver loop notification");
        return;
      }
      // Resource-load failures never reach here (no capture phase); script
      // errors always carry `error` or at least a `message`.
      //
      // Cross-origin-masked script errors arrive as `message: "Script
      // error."` with a null `error` object: the browser withholds the
      // details precisely because the thrower is NOT this origin's code
      // (browser extensions / userscripts are the usual sources). A
      // synthetic record for one would carry zero actionable detail and a
      // stack pointing at this very handler, while the takeover rips the
      // host app away from the user for noise it did not produce — log
      // and stay up instead (chest demo report 2026-09-10: tapping the
      // wallpaper preview in a userscript-capable mobile browser nuked
      // the session with such a masked event).
      if (event.error == null && /^script error\.?$/i.test(event.message)) {
        console.warn("[hikari:error-reporting] ignored a cross-origin-masked script error");
        return;
      }
      const err = event.error ?? new Error(event.message || "Unknown script error");
      if (reportError(err, "window")) ensureOverlayMounted();
    };
    window.addEventListener("error", onError);
    disposers.push(() => window.removeEventListener("error", onError));
  }

  if (options.captureRejection !== false) {
    const onRejection = (event: PromiseRejectionEvent) => {
      if (reportError(event.reason, "rejection")) ensureOverlayMounted();
    };
    window.addEventListener("unhandledrejection", onRejection);
    disposers.push(() => window.removeEventListener("unhandledrejection", onRejection));
  }

  if (disposers.length === 0) return;
  windowCleanup = () => {
    for (const dispose of disposers) dispose();
    windowCleanup = null;
  };
}

// ── dedicated overlay app ───────────────────────────────────────────────

let overlayApp: App | null = null;
let overlayHost: HTMLElement | null = null;
let overlayMounting = false;

function ensureOverlayMounted(): void {
  if (overlayApp || overlayMounting) return;
  if (typeof document === "undefined") return;
  overlayMounting = true;
  try {
    overlayHost = document.createElement("div");
    overlayHost.dataset.hikariErrorReporting = "";
    document.body.appendChild(overlayHost);
    overlayApp = createApp(HkErrorReportingOverlay);
    overlayApp.mount(overlayHost);
  } catch (err) {
    // Never let overlay mounting recurse into another report.
    console.error("[hikari:error-reporting] failed to mount the overlay", err);
    overlayHost?.remove();
    overlayHost = null;
    overlayApp = null;
  } finally {
    overlayMounting = false;
  }
}

function unmountOverlay(): void {
  if (overlayApp) {
    try {
      overlayApp.unmount();
    } catch {
      // Already gone.
    }
    overlayApp = null;
  }
  overlayHost?.remove();
  overlayHost = null;
}

/** Test-only: reset singleton state, listeners and the overlay app. */
export function resetErrorReportingForTests(): void {
  clearErrorReportingState();
  windowCleanup?.();
  windowCleanup = null;
  unmountOverlay();
}
