---
title: LogWindow
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow

`HkLogWindow` is a tabbed service log viewer: one tab strip over independent line buffers, a pause toggle, an autoscroll toggle, a copy control and a clear control, inside a fixed-height scrolling body. The **lines are props** — the caller keeps appending to them — and the component never owns the buffer: clear emits `clearTab(key)` so the host resets that tab, and copy reads the current tab's joined lines.

On the Vue side the viewer *is* a modal: it renders `HModal` around the body and takes `modelValue` / `title` / `width` from the host. The Rust form renders the body only and leaves the window chrome to the caller — the body is identical, the frame is not.

- A single live tail with no tabs, no controls and no modal is the Rust `InfiniteTail` / [Terminal](./terminal.md); a log viewer wants tabs and controls.
- A terminal that *is* the surface (xterm, keyboard input, image protocols) is [HkTerminal](./terminal.md) — this component is a read-only viewer of already-collected lines.
- A coloured entry that classifies itself is not this component's job: it classifies only what it paints (see below).

## Import

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` is a named export from the barrel (as is the legacy alias `HLogWindow`, and the `HLogTab` type). The Rust form is a plain function, `LogWindow(LogWindowProps { … })`; `LogTab` and `LogLevel` are crate-root names **not** in the prelude, while `LogWindowProps` is.

## Tabs, the active tab and the level class

`tabs` is an ordered list of `{ key, title, lines }` — a Vue array prop, a `Vec<LogTab>` in Rust. The active tab is a **closed-over local** in Vue (a `ref<string>`) with a watcher that resets it to the first tab whenever the list no longer contains it, and to nothing when the list empties. That watcher runs immediately, so the first tab is active from the first render. Switching tabs tail-jumps to the bottom of the new buffer, because that is what a log viewer is for.

Line severity is derived, not supplied: `levelOf` upper-cases the line and picks the first match — `ERROR` → `error`, `WARN` → `warn`, `DEBUG` or `TRACE` → `debug`, anything else → `info` — and the entry gets `s-log-entry s-log-entry-{level}`. The mirror ports the same classifier as `log_level_of`, in the same order.

**[D] the mirror adds a filter.** `levels: Option<Vec<LogLevel>>` keeps only the listed levels; `None` or an empty list keeps everything (a cleared selector never blanks the window). Vue has no such prop — it classifies a line without ever hiding one. On the Rust side a filtered view therefore paints fewer `s-log-entry` rows than the tab's buffer holds, and the copy payload still comes from the **unfiltered** buffer (`log_copy_text(active_lines)`), which is the honest behaviour for "copy this tab" but is worth knowing before you build a log filter UI on top of it.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

The one thing this card cannot show honestly is the Vue modal: in the preview the TSX form renders inside `HModal`, so the card opens as a full log *window* with a title bar and a width, while the Rust card is the bare `div.s-log-viewer` at 180px. Same body, different frame — that is the first delta on this page.

## Autoscroll, follow and the pause toggle

`autoscroll` is a local `ref(true)` in Vue and a controlled `bool` (default `true`) in the mirror. The two are not the same wire: Vue's `autoFollow` prop is `autoscroll && !paused`, and its `HScrollContainer` implements the pinning — while the user stays near the bottom the viewport rides the newest line, and pausing lifts the pin. The mirror has no scroll engine, so it computes the same arming rule (`log_follow_active`) and exposes it as `data-follow="true" | "false"` on the scroll region; when `max_lines` bounds the list it also paints only the tail window, so a following viewer still shows the newest lines without any scroll effect.

`paused` is **optionally controlled** on the Vue side: the prop seeds a local ref, a watcher re-syncs from it, and the toggle emits `update:paused` with the next value and writes the ref itself. In the mirror `paused: bool` is the state — the toggle reports the next value through `on_pause_toggle` and the caller owns the flip. When paused, the pause control carries `data-active="true"` and its title flips from "Pause" to "Resume"; autoscroll keeps its own `data-active`.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

This pair is deliberately **paused on both sides**, so the snapshot is stable rather than a moving tail: the Rust card shows the pause control with `data-active="true"`, the autoscroll control active, and the region carrying `data-follow="false"` (`follow` is `autoscroll && !paused`). The four entry kinds are visible in both: `s-log-entry-info`, `-debug`, `-warn` and `-error` from the four lines, classified by the same first-match rule.

## Copy, clear and the honest feedback

Both copy and clear are **disabled when the active tab has no lines** (`disabled=""` on the button, in both forms). Copy joins the lines with `"\n"` and hands them to the clipboard; clear emits the active tab's key and does nothing else. A change in the line count re-evaluates both buttons, so a host that clears its buffer sees them go disabled without any extra wiring.

The copy feedback is where the two forms genuinely differ, and it is a runtime fact, not a style choice: Vue copies through `useClipboardWithToast(useToast())`, so the copy control's tooltip **never** flips to "Copied" — the toast is the only signal (a two-signal copy control was retired on purpose). The mirror has no clipboard API, so `on_copy` hands the joined text to the host and the face stays constant. A Rust host that wants feedback renders the family's `ToastComponent` and shows the result itself.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

The first tab is empty on purpose. In the Rust card the active tab is the first one, so copy and clear come out `disabled=""` and the scroll region renders `div.s-log-empty` with "No log lines yet"; in the TSX card the same state is reachable by pressing the "worker" tab. Selecting the second tab re-enables both controls and paints two `s-log-entry-info` rows.

Two more deltas worth stating:

- **`model_value` gates the whole component.** The mirror returns an empty node when `model_value` is false, matching "the window is not on screen". In Vue the gate is `HModal`'s `modelValue`, so the *body* still exists in the tree while the modal is closed; the mirror's early return is the stricter reading.
- **Icons.** Vue uses Lucide's Pause / Play / ScrollText / Copy / Eraser; the mirror maps them to `MdiIcon::{Pause, Play, List, ContentCopy, Close}` because the minimal set ships no scroll-text or eraser glyph. The autoscroll button therefore wears a list glyph and the clear button a ✕ — same positions, same titles, different pictures.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**Props** — `LogWindow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The scroll region is a named `region` on the Vue side: `HScrollContainer` gets `scrollRole="region"` and a `scrollLabel` that defaults to the window title ("Logs"), so the log body is reachable by landmark navigation and announced by name. The mirror's `div.s-log-viewer-scroll` carries the follow state as `data-follow` but **no role and no name** — a keyboard or screen-reader user meets an unnamed overflow box there. Hosts that need parity wrap the mirror's output in a labelled region.
- The four tab triggers are plain `<button>` elements with the visible title as their only text — there is no `role="tablist"`, no `role="tab"`, no `aria-selected` and no `aria-controls`. The active tab is marked by `data-active="true"` only, which assistive technology does not see. A screen-reader user can press each tab but is not told which one is current; put the active tab's name in the surrounding heading, or add `aria-pressed` in host CSS-driven markup, if that distinction matters.
- Pause / autoscroll copy and clear are icon-only buttons: each carries a `title` ("Pause" / "Resume", "Autoscroll", "Copy", "Clear") and the glyph inside is a rendering detail. A `title` is announced as a description, not a name, and it is not exposed on touch — these four are the weakest names in the component. Their i18n keys are `hikari::log.*` in Vue and `components.hk.log_window.*` in the mirror, with the same English fallbacks.
- The disabled copy / clear state is a real `disabled` attribute, so both are skipped by the Tab order and announced as unavailable rather than silently doing nothing.
- Swapping tabs moves focus nowhere and announces nothing: the new buffer's rows simply appear. If a host needs the change announced, the live-region update belongs to the host.
- The empty state is text in the scroll region ("No log lines yet"), so an empty tab reads as empty rather than as a broken widget.

## Related components

- [Terminal](./terminal.md) — the interactive xterm surface, for streams that need keyboard input and escape-sequence handling rather than a list of collected lines.
