---
title: Anchor
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor

`Anchor` is the Rust-only in-page navigation rail: a list of `AnchorItem`s rendered as buttons, followed by the host's children — the sections they point at. A press marks that item active and, in a browser target, scrolls the page to the section it names.

This page documents a **legacy migration surface**. `Anchor` settled in the Rust crate before the component pages existed, and `packages/vue/src` ships no `HkAnchor`, so there is no Vue twin and no shared stylesheet mirror. Its shape is narrow — a fixed side rail of plain-text buttons plus the host's content — and the smooth-scroll behaviour only exists when the crate is compiled for `wasm32`: on any other target the press handler only moves the active marker. For new work, a host's own table-of-contents markup is the replacement; a heading list inside a card, with `scroll-behavior: smooth` on the scroll container, covers the same ground without the fixed positioning and the target-gated scroll.

- The rail is built for a long document: each `href` is a fragment (`"#section-id"`) and each target must be an element carrying that `id` somewhere in the same document.
- A menu that navigates between pages rather than inside one is `Menu` or [Sidebar (legacy)](./sidebar-legacy.md).
- A step bar that shows position in a sequence, without links, is [Stepper](./stepper.md).

## Import

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor` declares its props as function parameters rather than a struct field list, and `#[component]` builds the struct from them: a parameter without `#[props(default = …)]` becomes an `Option<T>` field that the builder fills with `Some`. So `items` and `children` are required on the struct and a block has to spell them `Some(…)` — `items: Some(vec![…])` and `children: Some(rsx! { … })` — while `items` is written bare only in the docs elsewhere that call the function directly. `position`, `offset` and `class` carry defaults and are written bare. `AnchorItem` is the crate's own two-field struct — `{ href: String, title: String }` — and it lives in `hikari_components`, not in the prelude.

## The rail and its items

Every item becomes a `<button class="hk-anchor-link">`. The rail's classes come from the palette's utility builder — a flex column, a 0.5rem gap, 0.75rem padding — so each button's own sheet rules (8px / 12px padding, nowrap, a hover tint) sit on top of that. The active item is the one whose `href` was pressed, and it carries `hk-anchor-active`.

`position` is `"right"` by default and picks `hk-anchor-right`; any other value falls back to `hk-anchor-left` — the string `"left"` is the only one that is not the default. Both classes are `position: fixed` and centred vertically, so the rail is detached from the flow and floats over the page from 20px off that edge.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## The children slot and the offset

The children are the sections, and `Anchor` renders them verbatim inside the same wrapper as the rail — it does not look at them beyond the `href`s. The rail is fixed, so it occupies no width in that wrapper: the host keeps its section column in the flow while the buttons float beside it.

`offset` is an `i32` measured in pixels and defaults to `20`. On a browser target a press computes `rect.y - offset - scrollY` for the target element and asks the platform layer to scroll by it with `smooth` behaviour, so the section's top settles `offset` pixels below the viewport origin. Reserved room for a sticky page header is exactly what that number is for; the constant itself is not added to anything else.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## Where the scroll comes from

Only the press handler is target-gated. The component's `use_scrollspy` helper — the hook that would keep the active marker following the scroll position — is declared under `#[cfg(target_arch = "wasm32")]` as well, so a non-browser build neither compiles nor exports it. The exported scroll helpers behind the press (`get_element_rect_by_id`, `get_scroll_y`, `scroll_to_with_options`) are plain functions of the platform module with a no-op stub, so the sample above renders and compiles on any target; what a non-browser target loses is only the actual movement.

That split is worth knowing when the rail is rendered by a static build: the snapshot shows every item, including the marker on none of them, because a marker starts empty and only a press fills it.

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Anchor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## Accessibility

- The rail is a `div` of `<button>`s with no list semantics and no group name: a screen reader meets loose buttons, not "on this page". Wrap the set in a `nav` with an `aria-label` in the host markup when the rail is a real landmark.
- `title` is the button's only content, so the accessible name is the item text; `href` is never rendered as a link and never described, which is fine while the titles read as headings and misleading when they do not.
- Nothing exposes which item is active. `hk-anchor-active` is a class with a background change only — no `aria-current` and no pressed state — so a screen-reader user cannot tell where they are from the rail.
- The buttons are real buttons: Tab reaches them in order and Enter / Space activates them. The page scroll they trigger is a `smooth` scroll, which motion rules in the browser may suppress.
- The rail is `position: fixed` and vertically centred: on a short viewport a long `items` list can overflow past both edges, because the sheet sets no maximum height and no scroll of its own.

## Related components

- [Sidebar (legacy)](./sidebar-legacy.md) — the Rust nav tree, when the links go to other pages instead of other headings.
- [Stepper](./stepper.md) — the sequence bar, when position matters and no link does.
- [Layout](./layout.md) — the legacy frame that usually holds a document's sections.
