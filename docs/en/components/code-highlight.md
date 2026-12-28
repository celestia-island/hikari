---
title: CodeHighlight
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` is a code **card**: a header with a language label and a copy control, an optional line-number gutter, and the source in a `pre > code` with a `language-<lang>` class so an external highlighter can decorate it. It exists in both halves of the library — `CodeHighlight` in Rust and `HkCodeHighlight` in Vue — as one visual and behavioural contract.

It is a **maintained pair**, not a retirement: the same card on both sides, held to one contract. The user's ruling (2026-12-13, re-confirmed 2026-12-14) is that the two renderers stay equal — *两边要对等* — and both halves now exist. `CodeHighlight` in Rust and `HkCodeHighlight` in Vue render from **one** stylesheet (`HkCodeHighlight.scss`, canonical in the Vue package; the crate compiles its vendored mirror), with the same class names, the same two header clusters, the same gutter and `pre > code` body, the same copy control and the same six palette token sets. The chest enrollment wizard's code card is the first Vue consumer: it renders one-line install commands (PowerShell / CMD / Bash) and relies on the card's own copy control at the top right. `lagrange` — the docs site generator that used to render every code card through the Rust component — carried its **own** copy of the card in lagrange #262 and no longer depends on this crate; that migration is independent of this pair. Both halves are documented here, and the API section lists each prop against its counterpart.

- A **diff** is not this component: [DiffViewer](./diff-viewer.md) parses and folds changes.
- An **interactive** session is [Terminal](./terminal.md); this card is static text.
- Fenced code **inside a rendered document** is [MarkdownRenderer](./markdown-renderer.md)'s job; this card is the standalone block a host places itself.

## Import

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` is a plain function at the crate root, `CodeHighlight(CodeHighlightProps { … })`, and `CodeHighlightProps` is in the prelude. `CodePalette` is a crate-root name that is **not** in the prelude — import it from `hikari_components::*` if you name it. The Vue form is a component exported from the package barrel, and it takes the same fields in Vue's spelling: `codeHtml` for `code_html`, `lineNumbers` for `line_numbers`, `showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` for their snake_case counterparts, `labelExtra` / `actions` as named slots — with the same defaults on both sides.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

Together the Rust card and its Vue half are the component's whole default shape. The rendered card carries `data-framed="true"`, `data-palette="tokyonight"`, a `.hk-code-highlight-header` with the `rust` label and a `Copy` button, a three-line gutter and a `pre.hk-code-highlight-code > code.language-rust` holding the source.

The same card with `wrap` on — one live example per half:

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## Source, line numbers and framed mode

`code` is the source text; the gutter numbers it from 1 to `line_count`, one `div.hk-code-highlight-line-number` per line, and the gutter is skipped entirely with `line_numbers: false`. `framed` (default `true`) keeps the card's own border, radius and shadow; an embedded pane passes `false` so the outer card owns the only frame. `max_height` sets `max-height` plus `overflow-y: auto` on the content box, which is how a long file stays inside a dialog. `wrap` (default `false`) switches to soft wrapping: the sheet's `.hk-code-highlight-wrap` rule gives the code column `white-space: pre-wrap` and `overflow-wrap: anywhere`, so a one-line install command hundreds of characters long stays readable instead of running past the right edge of the code column — exactly the shape of the chest wizard's commands.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

The second card shows every header slot at once: the label is the filename `src/main.rs` (which overrides the `rs` token), the "readonly" note rides in `label_extra`, the host's "Raw" button sits **before** the copy control in the right cluster, the content is capped at `12rem` with its own scroll, and `palette: CodePalette::GithubLight` switches the `data-palette` attribute to `github-light`. The `language` still reaches the `code` element as `language-rs` even though the visible label no longer shows it — the two roles are independent.

## Palette, copy and the honest feedback

`palette` selects one of six self-contained token sets — `TokyoNight` (the default), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` — each published as a `data-palette` value and therefore as an explicit CSS-variable set. The **rendered** card root always carries the default set (the component emits `data-palette`, and the token rules key off it), so choosing nothing still paints readable tokens; the six sets ship as content so a Rust host needs no theme provider. **Every rule in the card's sheet is scoped under `.hk-code-highlight`**, including the token-to-variable mapping for both the Prism (`.token-*`) and syntect (`.comment`, `.keyword`, …) vocabularies: the sheet is registered into a host's bundle by `register_all()`, and bare `.label` / `.tag` / `.number` selectors would otherwise repaint the host's own document. A host that never renders a card gains no rules and no `:root` custom properties. (The unrelated fenced-code path on the Vue side, [MarkdownRenderer](./markdown-renderer.md), highlights through a host-provided global `hljs` instead; the two do not share a palette vocabulary.)

`copyable` (default `true`) adds the copy control; `copy_as_icon` (default `false`) renders it as the family's standard `IconButton` instead of a text button, and `copy_icon_size` picks that icon's step. The copy control's own label reads `components.hk.code.copy`, with `components.hk.code.copyOk` / `components.hk.code.copyFailed` for the result (the crate's component-catalogue spelling; a host supplies translations through its own bundle). The control's **face is constant** — it never flips to "Copied", and there is no reset timer — and the real write result is pushed into the crate's own toast store under `components.hk.code.copyOk` / `components.hk.code.copyFailed`: a host rendering the family's `ToastComponent` sees "Copied" or "Copy failed", and a host without one hears nothing at all. The click is silent and the button never lies.

On the Vue half the same two faces are the text button and — with `copyAsIcon` — the family's ghost `HkIconButton` carrying the copy glyph, stepped by `copyIconSize`. Its accessible name and tooltip come from existing catalogue keys (`hikari::protocol.copy` on the text face, `hikari::clipboard.clickToCopy` on the icon face), and the write goes through `useClipboardWithToast(useToast())`, so the result is the family's shared toast (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`) rather than a card-local surface. The face stays constant there too: no "Copied" flip, no reset timer.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accessibility

- The copy control is a real `<button>` with both `aria-label` and `title` from the same i18n key (`components.hk.code.copy`), so the tooltip and the accessible name agree, and the visible word "Copy" is a child of the button rather than its only name. The icon variant keeps the same two attributes and hides its glyph.
- The header label is a plain `<div>`, not a heading: a code card adds no outline entry. A page that needs the block in its outline wraps it in a titled `SectionCard`.
- Line numbers are `<div>`s with the digits as text and no role; a screen reader reads the gutter as numbers interleaved with the code, which is why `line_numbers: false` is worth setting inside a rendered document where the numbers are noise.
- `code_html` is injected as trusted HTML and is **not** sanitized — whatever a host passes becomes part of the DOM, including any attributes. Pass markup you produced, never user input.
- The copy result is announced only through the toast store: a host with no `ToastComponent` gives a screen-reader user no feedback for a successful or failed copy, and the constant button face gives no visual feedback either. Push your own announcement if that matters.
- There is no keyboard trap and no focus management: the only stops are the host's `actions` and the copy control, in render order.
- On the Vue half the icon face is a real `<button>` with `aria-label` and `title` from `hikari::clipboard.clickToCopy`; the glyph lives in the button's icon box and carries no accessible name of its own.

## Related components

- [Terminal](./terminal.md) — the live, typed-into surface; the natural destination for a code block that stops being static.
- [MarkdownRenderer](./markdown-renderer.md) — the fenced-code path inside rendered documents.
