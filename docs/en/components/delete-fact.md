---
title: DeleteFact
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact

- Use one chip per fact the reader would need to recognise their target: name (and alias where one exists), owner, size or counters, and the names of attached resources.
- The chip is deliberately tiny and has no state: it is a `<span>` pair with a label part and a value part, nothing to focus, nothing to dismiss.
- The gate that hosts it is [DeleteGateWindow](./delete-gate-window.md); the control that actually confirms the deletion is [SerpentineUnlock](./serpentine-unlock.md).

## Import

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` is Vue-only: `packages/components/src` has no `delete_fact.rs` and no `pub fn DeleteFact`, so the Rust side of this page has no counterpart in this wave. Both props are required strings — `label` is the fact's name ("Name", "Owner", "Repositories") and `value` is what that fact is ("ml-lab", "demiurge", "7").

## Label and value

The component renders exactly two spans inside its own wrapper: `.hk-delete-fact-label` for the fact's name and `.hk-delete-fact-value` for the value. There is no separator, no icon and no slot — the visual separation between the two is the sheet's business, so the chip stays a two-word phrase in the middle of the message rather than a card of its own.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

Both values above are plain strings, which is the whole prop surface: a chip cannot render markup, a nested tag or a link. A fact whose value is itself a list ("ci-cache, datasets, checkpoints") is written as one string, and the message's own wording does the rest.

## Inside the gate's message

The chip's real home is the delete window's default slot. That window renders the message wrapper itself, so the chips go straight in — no class name, no layout concern — and each one becomes part of the sentence the user reads before they touch the handle.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## One chip per fact

The rule that makes the tag worth a component: a delete gate must leave nothing anonymous. An alias the user knows the target by, the owner who will notice, the counters they can check at a glance, and the names of the things that go with it — each fact gets its own chip, because a chip is a thing the eye can land on, and a paragraph of prose is a thing the eye skips on the way to the button.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

The second paragraph shows the tag doing the job it was built for: the chips sit *inside* a sentence, so the reading order is the sentence's, not a table's. **Vue-only.** There is no Rust twin for this component, so every example on this page is TSX-only; a Rust delete gate renders the same facts as plain spans beside its own confirm control.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## Accessibility

- A chip is two plain `<span>`s inside a wrapper `<span>`: there is no role, no `aria-label` and no focusable part, so it reads as the text it is — "Name ml-lab" — inside the surrounding sentence.
- Because the label and the value are visually separated but not announced as a pair, the label should be a short noun ("Name", "Owner") rather than a full sentence; a reader hears the two words back to back and the wrapper tells them nothing.
- Nothing inside the chip is interactive, so it never becomes a Tab stop, and it cannot steal a press from the gate's handle that sits below it.
- The chip carries no colour-only signal: the emphasis is typographic, and the label/value distinction survives in forced-colours mode because both remain text.
- A chip is not a heading or a landmark — a gate with several facts still has one accessible structure, the window's title and the message slot.

## Related components

- [DeleteGateWindow](./delete-gate-window.md) — the confirmation window this chip exists to fill; its message slot is the chip's only intended home.
