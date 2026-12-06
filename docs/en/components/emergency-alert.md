---
title: EmergencyAlert
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert

`HkEmergencyAlert` is the toast family's full-screen takeover: when a condition invalidates normal work until it is resolved — a quota exhausted, every platform link down — a dimming layer plus one signal-striped band takes the screen with a tone icon, a micro-kicker, a headline, an optional description, the severity's code chip, host actions and a built-in "Hide for now" snooze.

It is the **renderer/host** for the emergency-alert context, not a stateful component of its own: alerts are raised, snoozed and cleared through `useEmergencyAlert` (or the module-level functions), and this component paints whatever that context currently holds. Mount it **once** at the shell level, next to the toast.

- Reach for the context when a condition blocks the work itself; a dismissible notice is a [Toast](./toast.md) or an [Alert](./alert.md), and a regional failure is a [ErrorBoundary](./error-boundary.md).
- The band never blocks: the layer is `pointer-events: none` and only the band itself is interactive, so work underneath continues while the alert stands (a deliberate user direction — an alert that cannot be worked through is a modal, not this).
- This component is **Vue only** — the Rust crate has no emergency band.

## Import

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` takes **no props** and emits nothing. The whole API is the context it reads: `raiseEmergencyAlert(opts)`, `clearEmergencyAlert(id)`, `snoozeEmergencyAlert(id)` and `unsnoozeEmergencyAlert(id)`, or the reactive `useEmergencyAlert()` view (`alerts`, `raise`, `clear`, `snooze`).

## Raising an alert

An alert is identified by a **caller-chosen, namespaced id**. Re-raising the same id updates the existing item in place — severity, title, description, code, kicker, actions, dismissibility — and re-snoozing is not revived by an update: an alert the user hid stays hidden until its episode is cleared.

`EmergencyAlertOptions` is the whole input: `id`, `severity` (`"danger"` or `"warning"`), `title`, and the optional `description`, `code`, `kicker`, `actions`, `dismissible` (default `true`) and `onSnooze` hook. Titles and descriptions are expected pre-translated — the component translates only its own labels and the default kicker.

The default kicker is the severity word ("CRITICAL ALERT" / "WARNING") when `kicker` is empty. The optional fields are genuinely optional: a raised alert with no `code` shows no chip, and one with no `description` shows no description line.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

The band teleports to `<body>`, so the example box is only where the host is mounted — the card the reader sees is at the top of the page, over the dimming scrim.

`dismissible: false` is the shape for a condition a user may not safely work through: no snooze button, and Escape does nothing. The always-available escape is `clearEmergencyAlert`.

## The band: precedence, tone and the "+N" line

Only one alert takes the band. `danger` outranks `warning`, and the earlier raise (`seq`) breaks ties within a severity. Snoozed alerts never take the band.

Everything else that is active and un-snoozed does not silently vanish: the band prints a "+N · more alert(s) pending" line, itself a polite live region, so the reader knows the band is showing the worst of several conditions rather than the only one.

The tone is the severity: `is-danger` or `is-warning` on the layer, `danger` or `primary` on the first action, and an error or warning badge for the code. The root is `role="alert"` with `aria-live="assertive"`, which is the family's only assertive surface.

`[D]` The `.hk-emergency` layer reads its z band from `--hk-z-emergency` (96000 by default): above the error landing (95000), strictly below the window titlebar (100001). Its top edge is inset by `--hk-chrome-band-inset`, the same two-legged contract the modal uses, so in a native shell the titlebar stays visible and draggable — the alert never covers it. The scrim is a fixed 55% black, deliberately theme-independent: a scrim that read the theme's background token became a white veil in light themes and stopped reading as a takeover.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

The bullet is the band; the "+1 · more alert(s) pending" line is the quota warning waiting behind it, and the clear call at module scope is what leaves a single danger band in the snapshot.

## Snooze, focus and the keyboard contract

The built-in snooze button ("Hide for now") renders only when the item is dismissible, and snoozing hides the band until the **condition clears** — not for a fixed time. That is the episode contract: the snooze is remembered per id, the alert's own next occurrence after a clear alerts again, and `onSnooze` is the host's hook (analytics, a banner count) rather than part of the state machine.

Focus follows the band:

- when a band appears, the focused element outside the band is remembered and focus moves onto the band's first action, after a `nextTick`;
- when the last band goes away, focus returns to that element **only if the band still owns it** — if the user moved focus into their work while the alert stood, they are not yanked back;
- mounting the host with an alert already raised runs the same choreography once at mount, guarded for environments without a `document`.

Escape snoozes, but only while focus is inside the band and only when the item is dismissible; the key handler is band-scoped so it never races a modal stack's own Escape. The scrim itself is `aria-hidden` and takes no pointer events.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accessibility

- The band root is `role="alert"` with `aria-live="assertive"`: a raise interrupts whatever a screen reader was saying. That is the point of an emergency surface and also why it must be reserved for conditions that invalidate the work — a warning that can wait belongs in a toast.
- The kicker is `aria-hidden` and the icon block is `aria-hidden`; the headline is an `h1` and the description a paragraph, so the spoken content is the severity-toned title and its explanation, not the decorative micro-label.
- The code chip and the "+N more" line are text. The "+N" line is its own `aria-live="polite"` region, so it is announced when the count changes, separately from the assertive band text.
- Focus does move: the band's first action receives focus on raise and focus is given back on clear — but only when the band still holds it. The scrim does not trap focus, and the page below stays focusable by design.
- Escape snoozes only from inside the band and only for a dismissible alert; a non-dismissible band therefore has no keyboard shortcut at all, and the host's own action is the way out.
- The snooze button's copy is "Hide for now" rather than "Dismiss", which matches the behaviour: the alert is minimised, not discarded — it surfaces in [NotificationBell](./notification-bell.md)'s panel and in [EmergencySnoozeTray](./emergency-snooze-tray.md). A screen-reader user who snoozes and then looks for the alert in the bell panel finds a "Show again" action there.

## Related components

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — the chrome-bar tray that keeps snoozed episodes reachable.
- [NotificationBell](./notification-bell.md) — the journal panel that also lists snoozed episodes with a restore path.
- [Alert](./alert.md) — the in-flow, dismissible message for conditions that do not block the work.
