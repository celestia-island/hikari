---
title: NotificationBell
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell

`HkNotificationBell` is the bell trigger and the notification-center panel as **one composition**. It is a chrome-step icon button carrying the unread dot, plus a popover that lists everything the notification journal has recorded — a dismissible toast, a settled blocking gate, an emergency-alert episode, a host-recorded persistent chip — with per-row copy, dismiss and restore affordances and a "Clear all" footer.

- Reach for it once per app shell, in the top-right button row: it is the surface that answers "did I miss anything".
- The journal itself is `useNotificationCenter` — the storage half of the toast family. The bell is one view over it, not the source of the records.
- Placement is the host's: the family's reference spot is a bell in the top-right action cluster, left of the settings gear, never a page-body button. The component's own job is the trigger, the dot and the panel body.
- This component is **Vue only** — there is no Rust mirror of the bell, the popover or the journal in the component crate.

## Import

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` has exactly one prop, `aboveChrome` (default `false`): pass `isNative()` when the bell is mounted **on** the host's window caption band, so the panel paints in the above-titlebar layer (`#hk-top-root` / `--hk-z-top-layer`) instead of being buried by the row it hangs from. A browser face has no caption band and keeps the default.

## Read semantics: opening the panel is the receipt

The dot answers "did I miss anything", not "is something on screen". Opening the panel marks the whole journal read, and that is the only thing that clears the unread flag — there is no per-row "mark read" and no explicit command. The bell composes the mark into the trigger itself: `dot` on, `dotVariant="primary"`, and `dotLabel` ("Unread notifications") present only while the count is above zero, so the button's accessible name grows exactly when the mark is real.

The trigger is a chrome-step ghost icon button sized through `useChromeActionSize()`, so it reads as one row with the search and settings buttons. Its accessible name is "Notifications", it declares `aria-haspopup="dialog"` and it keeps `aria-expanded` in sync with the panel.

Records are **replay-free**: a journal entry is a record of what was shown, not a live re-raise. Toast actions are caller closures and are never replayed. The one exception is a snoozed emergency alert, whose entry carries a real `onResummon` path — wired by `useEmergencyAlert` and labelled with the emergency family's own "Show again" copy.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

The example records three entries at module scope so the panel has content the moment it opens; `id`, `kind`, `tone` and `title` are the only required fields of a record, and every other field takes a default.

## Rows: tone, grouping and the state chip

The panel sorts newest first, and its body is one row per **distinct message** rather than one per record. Rows are grouped by tone + title + code + detail, and the newest member is the group's face — its time, its state, its actions. A group of more than one record carries a tally badge on the tone glyph.

The tally badge is worth a second look, because it is written for both audiences: the visible cap is `99+` and is `aria-hidden`, while a second, screen-reader-only span says the full pair ("3 msgs"). Both live outside the glyph's `aria-hidden` box.

State words appear as a sibling chip after the title: "Hidden" for a snoozed entry, "Resolved" for a cleared one. It is a sibling rather than part of the title span on purpose — long titles ellipsize, and an ellipsis would eat the state word first.

The row detail line renders `code` as a mono `<code>` and `detail` after it; each is optional. The timestamp is a `<time>` element whose visible text is `HH:mm` for today and `MM-dd HH:mm` otherwise, formatted through `Intl.DateTimeFormat` with the active locale.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

Two identical records collapse into one row with a `2` tally; the third is a separate row in a different tone.

## Per-row actions, motion and the empty panel

Each row can carry up to three controls, in this order:

- **copy** — only for the tones the toast family deems copyable by default (error and warning). It writes the **full** record (title, code, detail, one per line) to the clipboard, because the row itself truncates.
- **dismiss** — a single X forgets every dismissable member of the group. It is gated **off** for a live emergency episode, since that entry carries the only restore handle.
- **restore** — one button per restorable member (state `snoozed` with an `onResummon`), not just the first: two identical episodes are two episodes, each with its own callback.

Rows enter and leave through the library's own list choreography (a pop fade-and-settle plus a FLIP move), which reports to the animation bus and collapses under reduced motion, the bus park flag or the global CSS-animation switch. While a row is leaving, the list holds its pre-patch height for the leave window (320 ms) so the bottom-most ghost is not cropped by the shrinking scrollport; the "No notifications yet" caption mounts only after that window, so it never paints under a fading row.

The "Clear all" footer renders only while rows exist. An empty journal still shows the bell so the host's chrome never reflows on first use. It is an ordinary ghost icon button at that point: nothing in the render changes for the empty state except that the dot has no unread count to report and the panel body shows the caption instead of rows.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## Accessibility

- The trigger's accessible name is "Notifications" from the bundle, and `dotLabel` is only present while the unread count is above zero, so the mark exists as an accessible fact exactly when it is true — and only when the host wired `dotLabel` (`HkNotificationBell` does; a hand-built `HkIconButton` with `dot` alone gets decoration and nothing else).
- `aria-haspopup="dialog"` on the trigger describes what opens. The surface is `HkPopover` in its `sheetOnMobile` mode — an anchored flyout on wide screens, a bottom sheet on phones, safe to cross the breakpoint live — and it carries the title "Notifications" in both modalities.
- The list is a `ul` with `role="list"`. While the empty caption carries the message, the row-less list is `aria-hidden="true"` so a screen reader does not hear an empty list beside it.
- The tally badge is split in two: the visible `99+` is `aria-hidden`, and a visually hidden span carries the uncapped "N msgs" text. The state word ("Hidden" / "Resolved") is plain text in the row.
- Per-row controls are icon buttons with `aria-label`s ("Copy", "Dismiss", "Show again") taken from the bundle. The copy button additionally carries a native `title`, because the icon alone is the entire affordance.
- A row's timestamp is a `<time datetime="…">` with the localised visible text, so the machine-readable instant is available to tools while a reader hears the human form.
- The panel is a disclosure, not a notification stream: it shows what was recorded, and nothing inside it is marked as a live region, so a row arriving while the panel is open is not announced. A host that must announce arrivals needs its own live region.

## Related components

- [BlockingToast](./blocking-toast.md) — a gate whose settlement is journaled here.
- [EmergencyAlert](./emergency-alert.md) — the takeover whose snoozed episodes appear in this panel with their restore action.
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — the chrome-bar tray that holds snoozed episodes while the bell panel is closed.
