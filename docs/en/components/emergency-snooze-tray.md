---
title: EmergencySnoozeTray
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray

`HkEmergencySnoozeTray` is where a snoozed emergency alert goes: "hide for now" must not make an alert vanish, so the band minimises to a persistent chip in the chrome bar's trailing corner — the strip the desktop titlebar and the browser header share. The host mounts the tray there, next to the window controls.

It is a **pure composition** over upstream members: the chips are `HkPersistentToast` (severity tone icon, label, and a hover/pin detail card) and the row is `HkPersistentToastGroup` (the first N visible, the rest folded into a `+N` counter). There is no bespoke chip markup here.

- Reach for it whenever [EmergencyAlert](./emergency-alert.md) is mounted: the two are the two halves of one flow — the band for the standing condition, the tray for what the user hid.
- The tray renders **nothing at all** while no alert is snoozed, so it costs the chrome row nothing when there is nothing to show.
- This component is **Vue only** — the Rust crate has no tray and no emergency context.

## Import

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray` has two props, both about width:

- `iconOnly` (default `false`) collapses every chip to its tone icon. The host decides when — `useBreakpoint().isMobile` is the expected driver — because a breakpoint is chrome-bar context, not the tray's own concern.
- `maxVisible` (default `0`, meaning "let the tray decide") is the number of chips shown before the `+N` counter takes over. `0` resolves to **1 when `iconOnly`** and **3 otherwise**, which is exactly the mobile single-icon-plus-count shape.

It reads the shared emergency-alert context (`useEmergencyAlert`), so it needs no props to know what to show.

## Chips: tone, label and the detail card

Each snoozed alert becomes one chip whose tone follows its severity — `danger` alerts render in the error tone, `warning` alerts in the warning tone — and whose label is the alert's title. The chip truncates rather than wraps, which is why the detail card exists: hovering or focusing a chip opens a pinned card showing the original toast text (tone icon, title, description).

That card is the whole story the tray tells. The tray's own "Show again" button was **retired** — restoring a snoozed alert now lives in the [NotificationBell](./notification-bell.md) panel, which is the journal's surface. A user who hid an alert therefore finds it in two places, and only the bell can bring it back.

The chips carry no copy or dismiss affordance: they are a reminder row, not a control surface.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

The example raises and snoozes at module scope so the tray has a chip on first paint; on a real page both calls belong to the condition's own lifecycle, not to import.

## Narrow bars and the fold

With `iconOnly`, each chip drops its label and becomes the tone glyph alone — still a real button, still fully interactive through the detail slot, and announced through its `aria-label` taken from the label text. The tray does not take the label away from assistive technology, only from the pixels.

The group shows the first `maxVisible` chips and renders a `+N` counter for the rest. That counter is a plain span, not an interactive element, so a very long queue of snoozed alerts cannot be expanded from the tray — the bell panel is the full list.

Because the tray is `inline-flex` with `min-width: 0`, it can sit in a flex chrome row without forcing the row wider; the group collapses the overflow instead of wrapping chips onto a second line.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

The three rows are the same four snoozed alerts under three policies: the default (three chips plus a counter), an explicit `maxVisible={2}`, and the mobile shape (one icon chip plus the counter).

## Where it lives, and what it does not do

The tray belongs in the chrome bar's trailing corner, next to the window controls, and it is mounted once — the same once-per-shell rule as [EmergencyAlert](./emergency-alert.md) and [NotificationBell](./notification-bell.md). Its own stylesheet is small on purpose: it defines the tray's inline row and the detail card's content block, and nothing else. The chips' ink comes from the upstream tone classes.

There is no timer, no polling and no state of its own: the tray re-renders when the alert context changes, and an alert that stops being snoozed (unsnoozed, cleared, or re-raised as active) simply disappears from the row.

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## Accessibility

- Each chip is a real `<button>` with an accessible name from the alert's title, even in `iconOnly` mode — the label moves from the pixels to `aria-label`, it is not dropped. The tone is expressed by the chip's tone class and icon, not by the name, so a warning and a danger chip are announced with the same kind of name.
- The detail card opens on hover **and on focus**, so the full text of a truncated alert title is reachable without a pointer. There is no way to keep it open from the keyboard beyond holding focus on the chip, and nothing announces that a details affordance exists.
- The `+N` counter is plain text with no role and no popup: a screen-reader user hears the count but cannot reach the folded chips from the tray. The full list — with the restore action — is in the bell panel.
- The tray renders nothing when nothing is snoozed, so the chrome row has no empty placeholder and no focusable dead zone.
- The tray is not a live region: snoozing an alert while the tray is on screen adds a chip silently. The alert's own assertive band was what announced the condition; the tray only keeps it visible.
- Chips sit in the trailing chrome corner in DOM order, so the reading order is the alert order, not severity order: the tray does not sort by tone.

## Related components

- [EmergencyAlert](./emergency-alert.md) — the band whose "Hide for now" sends an alert here.
- [NotificationBell](./notification-bell.md) — the panel that lists snoozed episodes with a "Show again" action.
- [BlockingToast](./blocking-toast.md) — the other member whose dismissal is journaled rather than lost.
