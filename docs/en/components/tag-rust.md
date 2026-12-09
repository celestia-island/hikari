---
title: Tag (Rust)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust)

`Tag` is a Rust-crate-native component (the pre-mirror original): the Rust crate's original chip, a `<span>` that pulls its classes from the palette's `TagClass` utilities and renders a bare `<button>` with a 12px close glyph when `closable` is set. It keeps existing Rust pages building; new code should prefer the Vue chip, [HkTag](./tag.md).

- The two are **not** mirrors of each other, despite the shared name. `HkTag` is a Vue-only component with its own stylesheet and a standard 16px icon button for its ×; `Tag` is this Rust component with `hi-*`-derived classes and a bespoke close button. The same name in the two languages means two different components.
- Reach for it while migrating a Rust page that already renders this shape, and switch to the Vue chip's grammar when that page grows a Vue face.
- A static label that is never dismissed is a [Badge](./badge.md) — the same tone family, with no close affordance.

## Import

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

The Rust form is a plain function, `Tag(TagProps { … })`. Inside `rsx!` the tone, the close flag, the class and the style all have defaults, and the examples below set the tone explicitly on every chip — the component's own default is `TagVariant::Default`.

## Variants

Six tones: `Default`, `Primary`, `Success`, `Warning`, `Danger` and `Info`, mapped onto the palette's `TagClass` variants. The class list also brings the layout utilities — inline-flex, centered, a small gap — so the chip is a one-element composition and the host does not have to add classes.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## A leading glyph and host classes

The chip's content is the default slot, so a glyph is just another child — the crate's own `Icon` at 12px sits before the text. `class` is appended after the component's own classes, and `style` lands on the same `<span>`; both are the escape hatches for a host that needs a one-off tint or spacing without a new component.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## Closable

`closable` appends a `<button class="hk-tag-close hk-icon-button-16">` holding the crate's `MdiIcon::Close` glyph. The glyph carries no size of its own: the control is the standard 16px icon-button rung, so the box and the glyph both come from that family's ladder (`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`, 12px today) and move with the theme that retunes it. The button has no text and no accessible name, and `Tag` offers no prop to give it one — the close it renders is a bare glyph button. A press calls `on_close`; the chip does not remove itself, so the host owns the list.

The handler is cloned before it moves into the closure, because the closure is `Fn` and the field is borrowed inside it — a snapshot cannot press the button, so the sample only shows the wiring.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Tag`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Notes

- The close glyph is drawn by the crate's `Icon` and is not marked `aria-hidden`; the button it sits in carries no name either. Treat the × as pointer-only in practice, and give the surrounding row a keyboard path to the same action.
- The chip's classes come from the palette's utility builder rather than from a component stylesheet, so a theme that overrides `.hk-tag*` rules may not reach it the way it reaches the Vue chip.
- `style` is written to the `<span>` verbatim and wins over the class-derived rules only where inline styles naturally do — a host that needs to retint the chip writes the colour properties, not a whole rule.
- The Vue chip [HkTag](./tag.md) is the preferred spelling for new surfaces: it ships the standard icon-button ×, a `closeLabel`, and the `hk-tag-<size>` step that this component does not have.

## Accessibility

- The chip is a `<span>` and is not focusable; only the close button is reachable, and it is a real `<button>`, so Enter and Space activate it.
- The close button has no accessible name. It is announced as an unnamed button, so a screen-reader user cannot tell which chip it belongs to; if the removal matters, surface it outside the chip.
- The tone is visual only — the text carries the meaning.

## Related components

- [HkTag](./tag.md) — the Vue chip with the same name; the preferred spelling, and not a mirror of this component.
- [Badge](./badge.md) — the static tone-coded label.
- [HkCornerBadge](./corner-badge.md) — a mark anchored to another element's corner.
