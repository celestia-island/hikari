---
title: Terminal
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal

`HkTerminal` is the library's terminal rendering surface: it owns the whole xterm.js lifecycle — creation, fitting, image-protocol decoding, theming from the hikari theme channels and disposal — and hands the **data** to you. You feed bytes in through the exposed `write` handle (`Uint8Array` passthrough keeps split UTF-8 and APC / SIXEL / kitty payloads intact) and listen to `data` / `resize` to drive your transport. It is a rich component in the `HkMarkdownRenderer` class, not a thin wrapper.

The Rust form, `Terminal`, is not an emulator: wasm32-wasip2 has no xterm.js, no canvas and no `ResizeObserver`, so the mirror renders the **screen** as a line-oriented surface that paints committed lines and applies the same buffer pipeline a real screen would. Treat the two as one API with two rendering models — the page states exactly where they part.

- A read-only viewer of collected log lines, with tabs and pause/copy/clear controls, is [LogWindow](./log-window.md).
- A code sample that is not an interactive session is [MarkdownRenderer](./markdown-renderer.md); a markdown document with fenced blocks is `MarkdownRenderer`.
- This component owns the surface (border, radius, dark canvas). Do not wrap it in a second framed box — the double frame was a reported defect.

## Import

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` is the barrel's default export for the module (alias `HTerminal`). `Terminal` is a plain function at the crate root, `Terminal(TerminalProps { … })`, and `TerminalProps` is in the prelude. The Vue side additionally depends on xterm's own stylesheet (`@xterm/xterm/css/xterm.css`), which the module imports itself — a host does not load it.

## Props, the exposed handle and the events

Vue: `cols` (80) and `rows` (24) are the initial grid, `autoFit` (true) keeps the grid matched to the host box via `ResizeObserver`, `enableImages` (true) decodes kitty graphics / SIXEL / iTerm2 IIP in-band, `fontSize` (13) and `fontFamily` (the hikari mono stack) set typography, `scrollback` (2000) sizes the buffer and `cursorBlink` (true) the caret. `autoFit` and `enableImages` are **mount-only** — toggling them after mount has no effect, so set them before you render.

The setup exposes an imperative handle: `write(data: string | Uint8Array)`, `writeln(data)`, `clear()`, `reset()`, `fit()`, `focus()`, `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)` and a `dimensions` getter (`{ cols, rows } | null`, null before mount). The selection methods read xterm's live state (`hasSelection()` / `getSelection()` / `getSelectionPosition()` return `false` / `""` / `undefined` when there is no selection), `clearSelection()` drops it, and `paste(data)` runs xterm's own paste path so the text comes back through `data(text)`; the component never touches the browser clipboard. Two events come back: `data(text)` for keystrokes and pastes (UTF-8 as xterm emits) and `resize({ cols, rows })` when the grid changes — from `autoFit` or from an option change. Emitting `resize` a second time from the component when `term.resize()` already fires xterm's own event is deliberately avoided; you get one per change.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

The TSX card mounts an **empty** terminal — the xterm canvas is created on mount and stays blank until the host writes to it, which is the truthful "here is a terminal" still. The Rust card is given two committed lines and paints them, one `div.hk-terminal-line` each, with the caret on the last line. They are not the same picture because they are not the same machine: one is a live emulator with no input yet, the other is a snapshot of what a screen would show.

## Theming, and where the canvas colours come from

The canvas is a terminal and stays **dark in every app theme**. The background and foreground default to a fixed terminal palette (`#14161a` / `#d6dde6`), the selection to `#3b4356` with an `88` alpha suffix, and the cursor accent derives from the hikari `--color-primary` channel. A light terminal is treated as a web pane, not a terminal. Hosts retune the three surface channels with `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection`; the channels may be written as `r g b` triplets or as full colours, and the component re-derives the palette when the document element's class or style changes (the mechanism apps use to flip light/dark).

The mirror cannot read computed styles, so the same four channels arrive as props — `background`, `foreground`, `cursor`, `selection` — resolved through `terminal_channel_to_hex` (Vue's `channelToHex`): a `r g b` triplet becomes `#rrggbb`, an already-full colour passes through, anything else falls back. They leave as `.hk-terminal` custom properties, and only the caret is painted from them, because the xterm canvas no longer exists.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

The Rust card is where the buffer pipeline shows: `lines` go through ANSI stripping, then the `scrollback` cap, then a hard wrap at `cols`, and finally the follow window of `rows` lines is painted. With `scrollback: 5000` and three lines, nothing is trimmed; with `rows: 8` every line is inside the window. The `foreground: "214 221 230"` triplet resolves to `#d6dde6`, the same value Vue's `#d6dde6` fallback produces.

## The mirror's model: lines instead of a VT

The Rust `Terminal` is a **screen you hand lines to**, and its delta list is the honest description of the difference:

- **`lines` replaces the imperative `write`.** The caller feeds committed lines and the mirror paints them; `terminal_split_chunk` is the pure equivalent of `write` for a host holding raw PTY chunks (CR overwrite, backspace, tab, line feed, ANSI strip), `terminal_trim_scrollback` is the `scrollback` option, `terminal_wrap_line` the autowrap at `cols`, and `terminal_tail_window` the `autoFit`-plus-follow viewport. All four are pure functions.
- **`autoFit` and `enableImages` are not props.** They are mount-only DOM behaviours with no mirror equivalent, and a prop that changes nothing is worse than an absent one. The follow pin is `follow: bool` (default true) instead; `autoFit` becomes "pass the box the host renders into".
- **No `data` and no `resize` events.** There is no keyboard: the mirror paints text and never collects keystrokes, so a Rust host that needs input owns the input field and appends the resulting lines. `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` are exposed as attributes for host CSS instead.
- **Selection and paste are Vue-only.** `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()` and `paste(data)` live only on the Vue handle: the line-based Rust mirror holds no selection state and collects no input, so it has no counterpart.
- **`aria_label` is a mirror-side addition.** Vue has no such prop — xterm's screen is not a labelled region — so the mirror's `role="log"` plus `aria_label` gives a Rust host a name the Vue side never had (see the Accessibility section).
- **Icons and glyphs:** the caret is a `span.hk-terminal-cursor` painted from the resolved theme; nothing else is drawn.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**Props** — `Terminal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- **Vue:** xterm renders its own DOM, including a hidden helper `<textarea>` that receives focus and keys — that is how the terminal is operated from a keyboard at all. The screen content is exposed by xterm's own accessibility layer, which the component does not override; it also adds no label of its own, so on the Vue side the terminal is **unnamed** unless the surrounding markup names it.
- **Rust:** the root is `role="log"` — "a live region where new information is added in a meaningful order" — and it takes `aria_label` as its name. A `log` region is announced on update, which is right for a build log and wrong for a screen a user is reading line by line; consider `aria_label` plus a non-live wrapper if the content is not appended.
- The caret `span.hk-terminal-cursor` is empty and not hidden: it contributes no text, so it neither names nor pollutes anything, but it is an element in the accessibility tree with no role. It is decoration and may be `aria-hidden` in host CSS.
- On the Rust side the painted window is **only the tail**: with `follow: true` and more lines than `rows`, the earlier lines are not in the DOM at all. A screen reader therefore cannot reach scrollback that a sighted user could scroll to in Vue's xterm viewport. If the full history must be available, render it outside the component or set `rows` to cover it.
- ANSI sequences are stripped rather than interpreted, so colour-coded severity in a PTY stream reaches a Rust user as plain text — no information is lost, but no emphasis survives either.
- Focus: the Vue terminal is a real focus target (xterm's helper textarea) and `focus()` puts the caret there; the Rust mirror has **no focusable element at all**, so it never appears in the Tab order and never intercepts keys.

## Related components

- [LogWindow](./log-window.md) — the tabbed log viewer for collected lines, when a surface only needs to be read rather than typed into.
