---
title: CodeHighlight
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight

`CodeHighlight` is a code **card**: a header with a language label and a copy control, an optional line-number gutter, and the source in a `pre > code` with a `language-<lang>` class so an external highlighter can decorate it. It is the Rust-side rendering of a code block, born in the docs and editor family before the component pages existed.

This page documents a **legacy migration surface**. There is no `HkCodeHighlight` in `packages/vue/src` and no Vue twin at all: the Vue renderer for code is `HkMarkdownRenderer`'s fenced blocks (highlighting through the lazy `useHighlight` infrastructure) and `HkToolBlock`, neither of which mirrors this card's chrome. The Rust component is documented so that a Rust host can keep using it and so that the eventual replacement has an explicit contract to migrate from; **treat its shape as frozen, not as the house pattern for new code UI.**

- When the Tab-bar replacement came, the direction is the other way: [Terminal](./terminal.md) and the markdown renderer own the *live* surfaces, and a host that needs a code card today builds it from `SectionCard` + `MarkdownRenderer` rather than shipping this component to a new place.
- A **diff** is not this component: [DiffViewer](./diff-viewer.md) parses and folds changes.
- An **interactive** session is [Terminal](./terminal.md); this card is static text.

## Import

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` is a plain function at the crate root, `CodeHighlight(CodeHighlightProps { … })`, and `CodeHighlightProps` is in the prelude. `CodePalette` is a crate-root name that is **not** in the prelude — import it from `hikari_components::*` if you name it. There is no TSX import on this page because there is nothing on the Vue side to import.

## The header and its two clusters

The header is optional (`show_header`, default `true`). When it renders, the **left** cluster holds the label and any extra marks the host docked after it, and the **right** cluster holds the host's `actions` first, then the card's own copy control — the family's header-action order, with the card's own control closest to the corner.

The label is `label` if set and the raw `language` token otherwise. `language` does double duty: it is the visible token **and** the `language-{lang}` class on the `code` element, which is the integration point for an external highlighter (Prism, highlight.js) — the component itself ships no tokenizer. `label_extra` is the slot after the label (badges, a `<kbd>` hint, a filename chip).

`show_header: false` closes the **whole** header — `actions` and the copy control are header-scoped and disappear with it — so a host that turns it off must render every action it still needs.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

This single-fence card is the component's whole default shape, and it is a single fence on purpose: **there is no Vue counterpart to pair with**, and writing a fake TSX twin would be the one thing a legacy page must not do. The rendered card carries `data-framed="true"`, `data-palette="tokyonight"`, a `.hk-code-highlight-header` with the `rust` label and a `Copy` button, a three-line gutter and a `pre.hk-code-highlight-code > code.language-rust` holding the source.

## Source, line numbers and framed mode

`code` is the source text; the gutter numbers it from 1 to `line_count`, one `div.hk-code-highlight-line-number` per line, and the gutter is skipped entirely with `line_numbers: false`. `framed` (default `true`) keeps the card's own border, radius and shadow; an embedded pane passes `false` so the outer card owns the only frame. `max_height` sets `max-height` plus `overflow-y: auto` on the content box, which is how a long file stays inside a dialog.

`code_html` is the escape hatch for a host that already highlighted: already-highlighted **source markup** wins over `code` and is injected as HTML. That exists because a server-side highlighter (a syntect pipeline in a docs renderer) cannot hand this card plain text without discarding its spans — the card's job is the chrome, and the token markup belongs to whoever can produce it. Trusted markup only: it is injected unescaped.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

The second card shows every header slot at once: the label is the filename `src/main.rs` (which overrides the `rs` token), the "readonly" note rides in `label_extra`, the host's "Raw" button sits **before** the copy control in the right cluster, the content is capped at `12rem` with its own scroll, and `palette: CodePalette::GithubLight` switches the `data-palette` attribute to `github-light`. The `language` still reaches the `code` element as `language-rs` even though the visible label no longer shows it — the two roles are independent.

## Palette, copy and the honest feedback

`palette` selects one of six self-contained token sets — `TokyoNight` (the default), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` — each published as a `data-palette` value and therefore as an explicit CSS-variable set. Choosing none leaves `data-palette` at its default and the card does not invent palette CSS, which is deliberate: unlike the Vue-side `HkToolBlock` (which reads the host theme's `--code-*` family), this card ships its palettes as content so a Rust host gets a readable code block without a theme provider.

`copyable` (default `true`) adds the copy control; `copy_as_icon` (default `false`) renders it as the family's standard `IconButton` instead of a text button. Both read the same `hikari.code.copy` key. The control's **face is constant** — it never flips to "Copied", and there is no reset timer — and the real write result is pushed into the crate's own toast store: a host rendering the family's `ToastComponent` sees "Copied" or "Copy failed", and a host without one hears nothing at all. The click is silent and the button never lies.

<!-- api:start -->
## API

### Rust

**Props** — `CodeHighlight`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibility

- The copy control is a real `<button>` with both `aria-label` and `title` from the same i18n key (`hikari.code.copy`), so the tooltip and the accessible name agree, and the visible word "Copy" is a child of the button rather than its only name. The icon variant keeps the same two attributes and hides its glyph.
- The header label is a plain `<div>`, not a heading: a code card adds no outline entry. A page that needs the block in its outline wraps it in a titled `SectionCard`.
- Line numbers are `<div>`s with the digits as text and no role; a screen reader reads the gutter as numbers interleaved with the code, which is why `line_numbers: false` is worth setting inside a rendered document where the numbers are noise.
- `code_html` is injected as trusted HTML and is **not** sanitized — whatever a host passes becomes part of the DOM, including any attributes. Pass markup you produced, never user input.
- The copy result is announced only through the toast store: a host with no `ToastComponent` gives a screen-reader user no feedback for a successful or failed copy, and the constant button face gives no visual feedback either. Push your own announcement if that matters.
- There is no keyboard trap and no focus management: the only stops are the host's `actions` and the copy control, in render order.

## Related components

- [Terminal](./terminal.md) — the live, typed-into surface; the natural destination for a code block that stops being static.
