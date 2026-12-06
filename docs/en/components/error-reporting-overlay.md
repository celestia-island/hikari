---
title: ErrorReportingOverlay
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay

`HkErrorReportingOverlay` is the whole-viewport takeover for errors nothing else caught: a dimmed, full-screen layer holding one [ErrorLanding](./error-landing.md) card for a crash in the Vue app, an uncaught `window` error, an unhandled promise rejection, or a verdict the **server** injected into the document before the app booted.

You rarely mount it by hand. The normal path is one line at install — `app.use(createErrorReporting())` — which wires the capture channels and mounts this overlay on its own tiny app instance on `document.body`, so it still shows when the host tree itself is the thing that crashed.

- Reach for it when the requirement is "no bare error ever reaches a visitor": what crashes after boot, and what the server said before it.
- A region that can fail on its own should be wrapped in [ErrorBoundary](./error-boundary.md) instead — a boundary costs one pane, the takeover costs the page.
- The overlay is the runtime half of the error family; the card is [ErrorLanding](./error-landing.md), and the family's third member is [ErrorBoundary](./error-boundary.md).

This component is **Vue only** — the Rust crate has no mirror of the reporting plugin or the overlay.

## Import

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

`HkErrorReportingOverlay` itself takes **no props**: it renders from the module-level reporting state and the options of the most recent install. Its public surface is the functions around it.

## Installing the plugin

`createErrorReporting(options)` returns a normal Vue plugin, so the whole capture stack is one `app.use(...)`:

- `app.config.errorHandler` catches what the render trees, watchers, lifecycle hooks and async component loads throw. A pre-existing handler is **chained**, not discarded: it runs first, and if it throws the report still fires.
- `window` `error` events catch script errors outside Vue. One case is deliberately dropped: an error the browser masked as `"Script error."` with a null `error` object is logged as a warning and ignored, because a cross-origin script (a userscript, a browser extension) is not this page's crash and the record would carry nothing actionable.
- `unhandledrejection` catches promises nothing awaited.
- Installing also **settles the server's verdict on this document**: when the navigation was answered with an error, the server hands it over through a JSON island; install reads it once, consumes it, and raises the landing for it immediately — before the host tree can draw or redirect anything.

Two options narrow the channels: `captureWindow` and `captureRejection` (both default `true`), plus `shouldReport(err, source)` to drop an error entirely — no overlay, no `onError` — and `onError(err, source)` as the telemetry hook, which fires for every accepted error including ones arriving while the landing is already up.

The mount itself is guarded: a failure while mounting the overlay logs and cleans up instead of recursing into another report, and the window listeners are installed once per document, ever.

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

The example is deliberately inert: installing the plugin from a documentation preview would attach global listeners and mount a body-level app, neither of which the preview can clean up safely. The sections below show the calls a host makes.

## Raising, clearing and reporting by hand

Three functions are the imperative edge:

- `reportGlobalError(err, source = "manual")` raises the landing from anywhere — a fatal-fallback surface that decides after the SPA is already up can route here instead of hand-rolling a takeover.
- `clearGlobalError()` dismisses the landing and tears the overlay app down.
- `resetErrorReportingForTests()` (test-only) resets the singleton, the listeners and the overlay app. Do not call it from product code.

Reporting is **first-error-wins**: while the landing is up, later errors still log and still reach `onError`, but they never swap the card. That is what keeps a cascade of follow-on errors from flickering one crash card per error.

Clearing does not un-install anything: the listeners stay attached, so the next accepted error raises the landing again.

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```
The first button only records, the second raises the real landing, and the third clears it; the local list makes the difference visible in one card.

## What the card shows, and the host's own card

The built-in card is the landing in `page` mode, fed from the normalised record:

- `code` is the error name, and `status` is present only for a **server** handoff — an `HTTP {n}` chip that a runtime error never gets, even when the thrown object happens to carry a `status` field;
- `title` is `options.title` or "Something went wrong"; `description` is `options.describe(err)` or the error's own message, falling back to "An unhandled error occurred";
- `copyText` is a plain-text record: a headline (`HTTP {status}` prefix for a server handoff) plus the stack, the source and Vue's `info` string, or the pretty-printed response body for a server handoff;
- the details pane holds a [JsonTree](./json-tree.md) of `{ name, message, source, stack?, info? }`, or `{ status, code, message, response? }` for a server handoff;
- the actions are "Back to home" and "Retry". Home defaults to `window.location.assign("/")` and is hidden when `homeHref: false`; retry defaults to a full `window.location.reload()`. `onHome` / `onRetry` replace both.

The tone follows the status: a 4xx is the request's problem rather than a crash, so the card comes up in `warning`; 5xx and every status-less runtime error stay `error`.

`options.landing(err)` swaps the whole card for the host's own. The takeover shell, the capture channels and the crash-surviving mount all stay; the built-in card and its actions step aside entirely, and `title`, `describe`, `homeHref`, `onHome` and `onRetry` are all ignored.

`[D]` The overlay renders its own `<HToast teleport={false} />` inside the takeover, because the takeover sits above the family overlay root and a teleported toast would paint underneath the opaque backdrop. A host-composed `landing` must mount its own in-place toast if its card pushes any.

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accessibility

- The takeover root is `div.hk-error-reporting-overlay` with `role="alertdialog"`, `aria-live="assertive"` and `aria-modal="true"`. It carries no `aria-label` and no `aria-labelledby`, so the shell announces no name of its own; the content it holds starts with the card's `h1` headline.
- `aria-modal="true"` declares the page behind inert, and in practice the takeover does cover it. Nothing here is dismissible by Escape or by a backdrop press: the way out is the card's own actions, which are the host's (or the defaults: home and retry).
- The overlay does no focus management: it does not move focus in and it does not trap it. A keyboard user whose focus was in the crashed tree is left on an element that may no longer exist, and the next Tab starts from the document. A real dialog contract, if wanted, is the host's own concern.
- The card's actions row is `aria-live="polite"` and lives inside a shell whose own region is assertive; a message that lands in the actions row is therefore announced by the polite row while the shell around it is already claiming attention.
- The cross-origin-masked script error is ignored on purpose; nothing is announced for it, and the console gets one warning line.
- Reports are first-error-wins, so a cascade of follow-on errors does not pour into the assertive region: the card is raised once per episode.

## Related components

- [ErrorLanding](./error-landing.md) — the card inside the takeover.
- [ErrorBoundary](./error-boundary.md) — the per-subtree guard, for errors that should not cost the whole page.
- [JsonTree](./json-tree.md) — the viewer in the raw-details pane.
