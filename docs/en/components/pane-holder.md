---
title: PaneHolder
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder

`HkPaneHolder` is the **keep-mounted** pane slot: every pane stays in the tree, and the holder toggles reachability instead of swapping content. The inactive pane is `display: none` — out of the layout, inert, unreadable by assistive tech — but its component instances, its state and its watchers all stay alive; the active one is back in flow with a one-shot opacity reveal.

- Reach for it for content the keyed dissolve primitives cannot serve: a **draft store** whose unsaved editor state lives in the component, a canvas or WebGL stage that is too expensive to rebuild, a socket that must not unplug. [Crossfade](./crossfade.md) and [TransitionContainer](./transition-container.md) swap by keying, so the leaving generation **unmounts** when the exchange completes — exactly wrong for any of those.
- `active` is a **boolean, not a key**: one holder is one pane. A tab surface renders one holder per persistent pane, beside the ordinary panel slots it already has.
- The reveal is pure opacity at `--duration-normal`, matching the dissolve language — no movement, ever — and there is **no leave animation**: the outgoing pane simply hides, because it is usually being covered by an incoming ordinary panel whose own dissolve is the visible exchange.

## Import

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` is a plain function, `PaneHolder(PaneHolderProps { … })`; inside `rsx!` every prop may be omitted — `active` defaults to `false`, so a holder with no props renders a hidden pane, which is what a holder for a non-active pane should be. Vue's `active` has no default: it is a required Boolean, so `<HkPaneHolder>` without it is a type error rather than a hidden pane. `PaneHolderTag` is in `hikari_components`, not in the prelude.

## Active, inactive, and what stays alive

The component renders `<Tag class="hk-pane-holder" data-active={active || undefined}>` around the slot. The attribute is a **presence** marker, not a boolean flag: when active it is written (`data-active` — `"true"` in the mirror, a bare attribute in Vue), and when inactive it is not written at all, because the sheet's rules are keyed on `[data-active]` and a `data-active="false"` would match them and show the pane.

The sheet does the rest: `.hk-pane-holder` is `display: none`, and `[data-active]` switches it to `display: block` and adds the one-shot `hk-pane-holder-in` opacity animation. Nothing is unmounted on either branch — the mirror is explicit about owning **no** state (no local signal, no registry, no DOM write), because the keep-alive invariant is entirely the host's tree plus the sheet's two rules.

`tag` picks the host element. Vue's own type allows `"div"` and `"section"` (default `div`); the mirror makes that a closed enum, `PaneHolderTag::Div` / `::Section`, so an arbitrary element name can never be rendered by accident.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**The snapshot shows both branches, and that is the whole contract.** The first holder carries `data-active` and reads as visible; the second has no `data-active` and is `display: none` — but its markup, its content and therefore its mounted instance are all still there. The opacity reveal is the one part a snapshot cannot carry: it is the sheet's animation on the active holder, driven by a runtime when the attribute lands, and a still frame is simply the settled state of it.

## Toggling, and the sheet's two opt-outs

The reveal is an **animation declared in the sheet**, not an inline duration — so unlike [TransitionContainer](./transition-container.md)'s morph, a media query and the global switch can both reach it, and neither needs any code in the component:

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` removes the animation entirely;
- `prefers-reduced-motion: reduce` shortens it to `--duration-fast` (0.15s).

The mirror therefore carries no reduced-motion prop at all: the sheet is the same file in both forms and the behaviour is identical, given the same two facts on the host document.

Two smaller asymmetries, both additive in Rust: `class` is an explicit prop appended after `.hk-pane-holder` (Vue merges it through attribute fallthrough, which comes out the same order), and there is no `style` prop in either form. The tag enum replaces Vue's string cast, so `PaneHolderTag::from_name` returns `Option` and a host that reads a tag from configuration must handle `None` instead of trusting the string.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

The `class` lands **after** the component's own class (`hk-pane-holder draft-pane`), so a host rule can retarget one instance without forking the sheet; in Rust that is the explicit `class` prop, in Vue it is the plain attribute falling through to the root.

## What this is not

- **Not a lazy mount.** Both branches are rendered in both languages: an inactive holder still builds its slot's element tree. A pane that is expensive to *construct* (not just to lay out) should be mounted lazily by the host and handed to the holder once.
- **Not a scroll container.** The holder neither scrolls nor preserves scroll position by itself; `display: none` drops the scroll offset of anything inside it, so a pane that must remember where the reader was has to store and restore it.
- **Not a disclosure.** There is no trigger, no expanded state and no association to a control — the host's tab strip (for example [Tabs](./tabs.md) with `renderPanels` off, or its own buttons) owns the choice and sets `active`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**Props** — `PaneHolder`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- An inactive pane is **out of the accessibility tree** — `display: none` removes it from the box tree and therefore from the a11y tree — while its state survives. That is the exact combination the dissolve primitives cannot give you: hidden from the reader, alive for the app.
- Nothing is announced when a pane becomes active: no live region, no `aria-selected`, no state attribute a screen reader would voice. The tab strip or button that switched it owns that job, and the pane's own heading should say what the reader is now looking at.
- Focus is **not** moved and is **not** trapped: focus inside a pane that becomes inactive is lost with the hidden subtree, so a host that toggles from inside a pane should move focus out first — the same care the dissolve family asks for, for the same reason.
- A `class` or other attribute passed on the host lands on the visible container; the host should not put `aria-hidden` on a holder it intends to activate later, since the sheet's `display: none` already removes it and an explicit `aria-hidden="false"` would not undo that.
- Reduced motion and the global animation switch are handled entirely in the sheet (the reveal is a `@keyframes` animation, not an inline duration), so the holder never animates for a reader who opted out, in either language.

## Related components

- [Crossfade](./crossfade.md) — the keyed dissolve, for panes that *should* unmount when they leave the stage.
- [TransitionContainer](./transition-container.md) — the measured morph, when the swap changes the container's box.
- [DirectionalSwap](./directional-swap.md) — directional pane travel, also keyed and therefore also unmounting.
- [Tabs](./tabs.md) — the strip that usually chooses which holder is active.
- [ListTransition](./list-transition.md) — many keyed rows rather than a few persistent panes.
