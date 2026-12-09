---
title: StepGuide
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide

`HStepGuide` is the big-artwork illustrated step list — the "what do I physically do now?" surface for hardware-adjacent flows. Every step is a rounded card: its own artwork large on the card face, a short imperative title and a one-line description beneath, with the ordinal pinned to the card's outer corner. Pass a step's id in `doneIds` and its ordinal is replaced by a check and the card picks up a success edge, so the guide doubles as a checklist while the flow progresses.

- Reach for it when a step needs a *picture*: plugging a cable in, holding a button, pointing at a port. For a flow without artwork, `HkSteps` and `HkStepper` are the smaller surfaces.
- Orientation follows the **available width**, not the viewport: the guide is its own container-query root, so a wide host lays the cards side by side with a chevron bridging consecutive steps and only stacks them once the width runs out. `layout="grid"` wraps them as an auto-fill grid instead.
- The documented steps are data, not a wizard: nothing advances on its own and nothing is focus-trapped.

## Import

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

The Rust form is a plain function, `StepGuide(StepGuideProps { … })`. Note the spelling on the Vue side: the barrel exports this component as **`HStepGuide`**, not `HkStepGuide` — `import { HkStepGuide }` is a `TS2724` today, while the file behind it is `HStepGuide.tsx`. Both sides render **nothing at all** for an empty `items` list — Vue returns `null`, the mirror returns an empty vnode — so an unready guide leaves no gap in the page. Inside `rsx!` every prop may be omitted and defaults the way Vue's do.

## Steps, artwork and the ordinal

A step is `{ id, title, description?, icon?, image?, alt? }`. `id` is the stable key; `title` is the imperative line; `description` is optional and an **empty string renders no line at all** on either side (JS truthiness, mirrored deliberately). `icon` wins over `image` when both are given.

The artwork lane is deliberately permissive: `icon` is a component (a lucide glyph or your own SVG component), `image` is a bitmap or screenshot URL, and with neither the artwork box is `aria-hidden`. A guide of plain text steps is valid — it just reads as a numbered list of cards.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** The Rust `title` is `Option<String>` and the mirror also refuses an empty heading, so `title: Some("")` and `None` paint the same thing — Vue's `props.title &&` guard, faithfully. `alt` follows the same rule: `None` falls back to the step's title, while `Some("")` stays an empty alt.

## Completion and the checklist reading

`doneIds` is a list of ids, not a per-step flag: a step is done when its id is in it, and the check glyph is a byte-identical `<svg>` on both sides. The completed card keeps its description and artwork — only the ordinal changes and the sheet adds the success edge — so a finished flow still reads as a record of what was done.

There is no progress counter and no "current step" state: the guide is a presentation of a list plus a set of finished ids. A flow that needs "you are here" styling does it in the host by giving the current step's `description` different text or by putting the guide's `title` to work.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## Layout, and what the mirror leaves to the host

`layout` is `list` (the default: width-responsive cards with a chevron between consecutive steps) or `grid` (an auto-fill grid, for a reference sheet rather than a sequence). The choice is written as `data-layout` and everything visual about it is CSS, so both forms carry the same attribute and the sheets do the rest.

The one structural difference is the artwork slot. Vue calls `h(item.icon, { class: "hk-step-guide-art-svg" })`, so any component passed as `icon` receives the sheet's 68% sizing class for free. Rust takes a **prebuilt vnode** in `item.icon: Option<Element>`, and a vnode cannot be given an injected class — a Rust host that wants that sizing builds its glyph with the class itself (`Icon` or an inner-html host are the intended shapes). The `.hk-step-guide-art-svg` hook stays pure CSS; the mirror adds no wrapper box Vue does not ship.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

The Rust card deliberately ships no glyphs: `MdiIcon`'s set has no download or cable entry, and a fabricated one would be a different picture from the lucide trio above. The `data-layout` difference is fully visible without artwork — the list wraps with chevrons, the grid fills rows.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**Props** — `StepGuide`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## Accessibility

- The steps are a real `<ol>`, so a screen reader announces "3 items" and each card's position. The ordinal is visual only in the sense that it repeats the list position; the `data-done` check replaces it with an `aria-hidden` glyph, so a completed step is **not** announced as complete by the markup alone.
- The check glyph is `aria-hidden="true"` on both sides. If "done" must be conveyed, say it in the step's own text or in a sibling status word.
- The artwork box is `aria-hidden="true"` only when the step has no artwork at all; an `<img>` carries the `alt` (`alt ?? title` by default), and a component icon is rendered as-is, so it should be decorative or named by itself.
- The `title` heading is an `h4`, which assumes the guide sits inside a page that already has an `h1`–`h3` above it. A guide at the top of a page wants a heading of its own before it.
- Nothing in the guide is interactive and nothing takes focus, so a "mark done" affordance is the host's button (see the second section) — the cards are not it.

## Related components

- [UserGuide](./user-guide.md) — the guided-tour overlay, mirrored on both halves (`HkUserGuide` / `UserGuide`); a different component with a different job.
