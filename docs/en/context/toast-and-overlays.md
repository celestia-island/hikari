# Toast and Overlays: The Feedback Contexts

The feedback family is four module-scoped contexts sharing one journal and one
stacking registry: the toast store, the blocking-toast gate, the emergency alert
band and the notification-center journal record what was shown, while the popup
manager and the overlay registry decide how every popup stacks and closes. A host
mounts each visual half once and drives all of them through the exported
functions; no surface owns a private copy of the stack, the z-order or the ledger.

## The toast family

`useToast()` returns the reactive slot list `toasts` plus `show`, `error`,
`success`, `warning`, `info`, `loading` and `remove`. Pushes aggregate by type (or
by an explicit `key`) into one slot, cap at five stacked messages, collapse an
identical consecutive message and restart the auto-dismiss clock (`TOAST_DURATION`:
error and warning 30 s, success and info 3 s, loading never; the timers run on
`cronBus`). Error and warning slots journal by default; `copyable`, `action` and
`journal` are per-slot properties. `useBlockingToast()` returns `queue` and `show`;
`showBlockingToast(message, options)` resolves `true` on confirm and `false` on
cancel or timeout, and `resolveBlockingToast(id, value)` / `clearBlockingToasts()`
settle pending prompts. `useEmergencyAlert()` returns `alerts`, `raise`, `clear` and
`snooze`; `raiseEmergencyAlert({ id, severity, title, ... })` re-raises in place
without reviving a snooze, and snoozed ids persist in sessionStorage.
`useNotificationCenter()` returns the journal (`entries`, `record`, `setState`,
`forget`, `markAllRead`, `reset`); it keeps 100 entries in sessionStorage, and
opening the bell is the read receipt. The visual halves are `HToast`,
`HBlockingToast` and `HEmergencyAlert`; mount each once at shell level. The
notification design (what journals, retention, replay and placement) lives in
[Notification Center: The Dismissal Grammar](../design/notification-center.md); this
page states the API shape only.

## The overlay and popup contexts

- **Popup manager** — `usePopupManager()` returns `registry` (readonly map),
  `register(kind, locksScroll?, title?, blocking?, requestClose?)` returning
  `{ id, zIndex }`, `setTitle`, `setBlocking`, `unregister`, `isOpen` and
  `closeAbove`. Bands come from `POPUP_Z_BANDS` and step by `POPUP_Z_STEP`; the
  derived refs `hasLiveWindow` and `topWindowZ` are what dial chrome reads, and the
  manager publishes `data-hk-window-open` on `<html>` while a window is live.
- **Overlay registry** — `useOverlay({ name, group?, onCloseRequested? })` returns
  `{ isOpen, open, close, toggle, onUpdate }` and registers while open; `closeAll()`
  closes every registered surface and `isOverlayOpen(name)` queries them. Entries are
  keyed per instance, so two same-named selects cannot overwrite each other.
- **Overlay roots and popup bounds** — Teleports target `ensureOverlayRoot()`
  (`OVERLAY_ROOT_SELECTOR`, `OVERLAY_Z`); HUD layers ride `#hk-hud-root`.
  `configurePopupInsets({ top, right, bottom, left } | null)` from `/runtime` shrinks
  the region JS-positioned popups may occupy, mirrors `--hk-popup-inset-*` and feeds
  `popupViewportRect()`.
- **The global popup slot** — `HkPopupSelect` is one module-level active instance;
  `isAnyPopupOpen()` and `closeAllPopups()` inspect and close it.
- **Messaging** — `useMessaging()`, `registerTransport(transport)` and
  `registerNativeBridge()` route feedback to the built-in `toast` and `browser`
  transports plus host-registered ones; the toast transport pushes through the toast
  store.
- **Screen identify and progress dialog** —
  `showScreenIdentify({ number, name?, durationMs? })` and `useScreenIdentify()` drive
  `HkScreenIdentifyHost`;
  `showProgressDialog({ title })` from `/runtime` returns a handle for
  `HkProgressDialog`. Both report into the runtime registry.

## A working example: toast, journal and the bell

The card pushes one error toast (journals by default), one success toast (no
journal) and one host-journaled entry, then mounts the toast stack and the bell.
The error toast and the host entry land in the bell; the success toast never does.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

The error and the record land in the bell; the success toast lives only in the
corner stack for three seconds. Pressing the copy button on the error writes through
the clipboard hub, and opening the bell marks every entry read without replaying
anything.

## A working example: a modal in the popup manager

The modal registers itself with the popup manager while it is open, and the derived
refs below read the live stack: `hasLiveWindow` flips true and `topWindowZ` names the
band slot the window occupies. The card never calls `usePopupManager().register`
itself — `HModal` owns the registration.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

Opening the modal registers a window entry; the line flips to `hasLiveWindow=true`
and `topWindowZ` reports its slot. Closing it by the ✕, the mask or Escape removes
the entry and the line returns to `false` and `null`.

## The Rust side: use_toast and Toast

The Rust mirror is the thread-local toast store: `use_toast()` returns a copyable
`ToastStore` handle with `success`, `error`, `warning`, `info`, `loading`, `show`,
`push`, `remove`, `slots`, `displayed_message` and `clear`; `Toast { on_copy }`
renders the stack and `ToastItemView` renders one slot. The fence below pushes two
messages and renders the stack in place — one error slot and one success slot.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Rust deltas, declared in the source.** The Rust `Toast` renders in place
> (`.hk-toast-container` is `position: fixed`, so it escapes layout) and loses the
> overlay root stacking fence; the crate exposes no clipboard op, so `on_copy` is a
> host `Callback<String>` rather than a built-in copy button. The notification
> journal, emergency alerts, the overlay and popup contexts, popup bounds and
> messaging have no Rust mirror in the component crate.

## What does not belong

This page owns the API shape of the feedback and overlay contexts; the notification
design grammar, retention and placement rules live in
[Notification Center: The Dismissal Grammar](../design/notification-center.md), and
each surface props and slots live on its component page. A host does not call
`usePopupManager().register` for a component that already registers itself, does not
mount a second `<HToast />`, and does not call `closeAll()` when it means to close its
own popup — `closeAll()` is the global emergency exit.

## Related pages

- [Notification Center: The Dismissal Grammar](../design/notification-center.md) — the
  notification journal design owner.
- [Toast](../components/toast.md) — the transient stack these cards sit beside.
- [BlockingToast](../components/blocking-toast.md) — the flow-blocking gate.
- [EmergencyAlert](../components/emergency-alert.md) — the full-screen takeover.
- [Modal](../components/modal.md) — one of the window surfaces the popup manager
  stacks.
- [FloatingLayer](../components/floating-layer.md) — the component that reads the
  registry and renders popups at the right depth.
