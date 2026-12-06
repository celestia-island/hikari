---
title: DeleteGateWindow
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow

- the confirmation surface is an ordinary window ([HkModal](./modal.md) underneath) — title, body, close; the gate does not invent a new overlay;
- the confirm control is [HkSerpentineUnlock](./serpentine-unlock.md), mounted in `danger` tone, which owns the lane, the handle, the keyboard path and the snap-back;
- the message slot is meant to be filled with [HkDeleteFact](./delete-fact.md) chips, one per key fact, so the act visibly names its target instead of waving at an anonymous blob.

- Reach for it on any delete-class action whose cost is measured in other people's data: a workspace, a repository set, an account with attachments.
- The HOUSE RULE for the slot is part of the contract, not a style suggestion: the copy must carry the thing's name (and per-locale alias where one exists), its owner, its size or counters, and the names of everything attached to it — each wrapped in a fact chip.
- A confirmation that just needs a button is [HkConfirmDialog](./confirm-dialog.md); this window costs the user real motor attention, which is exactly why it is reserved for irreversible acts.

## Import

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` is Vue-only: `packages/components/src` has no `delete_gate_window.rs` and no `pub fn DeleteGateWindow`, so the Rust side of this page has no counterpart in this wave. The component is a thin composition — it renders `HkModal` around `HkSerpentineUnlock` and forwards the message slot — so a Rust host that needs the same gate composes the mirrored modal with its own confirm control.

## The window and its message

`open` is the window's visibility (`v-model:open`), `title` is the window title, and the default slot is the message area — the window renders the wrapper around it, so the chips go in without knowing any class name. Closing the window abandons the action: `update:open` goes false and nothing else happens. `confirm` fires exactly once, after a complete walk released at the goal; the parent performs the actual deletion there.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` is what the confirming user is about to delete ("this workspace"): it names the walk in the gate's own hint line and in its accessible name, so keep it a noun phrase that fits a sentence. `grabHint` is the instruction before the handle is grabbed and `trackingHint` the one while it is being tracked.

## The walk, its tone and its cost

`turns` is the corner-count range `[min, max]`, inclusive; the actual count is a seeded draw inside it, snapped to a constructible odd value — the lane's final leg is structural, so an even request clamps down and an omitted range keeps the default `[3, 5]`. Higher-stakes deletions ask for more turns, which is the one knob that tunes the cost of the gesture.

`seed` makes the lane reproducible. Production omits it and a fresh random maze is generated per mount; tests and design review pass a fixed seed. `disabled` switches the gate off while the delete RPC is in flight. The lane is generated once per mount, so re-opening the same window does not draw a new maze — a caller that needs a fresh lane for a second target remounts the window (a changing `key`), because the gate component's own `resetKey` is not forwarded by this wrapper.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## Events and the parent's job

The window reports three things: `update:open` (the window asked to close), `confirm` (the walk completed) and `cancel(progress)` (an early release, carrying how far along the lane the handle got, `0..1`; the parent may log it or ignore it). The parent's job on `confirm` is the deletion itself — and the gate stays busy while it runs, which is what `disabled` is for.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

`onConfirm` above flips `disabled`, which freezes the gate — the lane is not re-armed by a second press while the deletion runs. A parent that re-opens the window with a new target should also change the target's identity, because the lane itself is only re-seeded by `seed` or by a remount.

**Vue-only.** Every example on this page is TSX-only for the reason given under Import: the composition has no Rust twin. A Rust page reaches the same shape by mounting the mirrored modal with its own confirm surface, and links to [SerpentineUnlock](./serpentine-unlock.md) for the lane's own contract.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accessibility

- The window is the ordinary modal surface: an `h1` title, the message slot, and a close path. Escape and the overlay follow the modal's own closable rules, so the gate inherits the family's dismissal contract instead of inventing one.
- The gate itself is a `role="group"` named by `label` — a screen-reader user hears "this workspace, group" and then the hint line, which is `aria-live="polite"` and changes as the attempt progresses.
- The gate is focusable (`tabindex="0"` while enabled, `-1` while `disabled`) and has a full keyboard path: hold `Space` to grab, steer with the arrow keys, press `Enter` at the goal, `Escape` cancels. The gate is therefore not a pointer-only control.
- While the parent acts on a completed walk the gate is `aria-busy` and its hint line shows a spinner rather than a success mark — the gate cannot know whether the deletion succeeded, and a check mark there would claim a completion it does not own.
- The fact chips are plain spans with a label and a value; they read as text inside the message, so the sentence structure around them is the parent's to write ("Deleting … created by …").

## Related components

- [SerpentineUnlock](./serpentine-unlock.md) — the deliberate-action control this window mounts as its only confirm path.
