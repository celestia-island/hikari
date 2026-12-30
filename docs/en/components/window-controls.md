---
title: WindowControls
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls

`HkWindowControls` is the minimal / maximize / close cluster for a host that already owns its window chrome. It renders three bordered-free icon buttons inside one `.hk-window-controls` div, asks the shell to perform the action, and re-reads the shell's maximized state so the middle glyph follows the real window instead of a local guess.

The mode is **deliberately explicit**: `variant` is a required prop with no default, and one of exactly two values. `standard` is three ghost buttons at the header chrome's size step, for content-height headers — the host keeps the canonical right-edge inset. `flush` is edge-riding squares that fill the host's height, for real thin captions whose close button should touch the frame. Omit the variant and nothing renders.

- A **caption bar** with a title, a subtitle and these buttons in one strip is [TitleBar](./title-bar.md); the two are siblings and neither mounts the other.
- The cluster assumes a desktop shell. `resolveWindowApi()` finds Tauri's `__TAURI__` window API or its `__TAURI_INTERNALS__` IPC surface; with no shell, on Apple platforms, or with an invalid variant the component renders `null`.
- The Rust form, `WindowControls`, keeps two of those three gates as a prop and states the difference explicitly — see "Deltas".

## Import

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` is the default export of its module and is also exported from the barrel, together with `isApplePlatform` (the Apple test the render gates on) and the `WindowControlsVariant` type alias. The Rust form is a plain function, `WindowControls(WindowControlsProps { … })`, and `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` are crate-root names that are **not** in the prelude — import them from `hikari_components::*`.

## The two modes

`standard` renders three `button.hk-window-controls__btn` with 16px Lucide glyphs (the restore glyph is smaller, 14px), comfortable gaps and a small rounded red wash on the close button's hover. `flush` adds the `hk-window-controls--flush` modifier, drops the radius, stretches each button to the host's height and shrinks the glyphs to 14 / 12 / 14px. Only `flush` ever produces a modifier class — there is no `--standard`. The same exit wash is a standard modifier a host's own caption can put on an `HkIconButton`: `hk-window-close--exit`, beside the shared `hk-window-close` class, paints the red ground and a white glyph from the one `--hk-window-close-exit-*` token pair this cluster and the titlebar's close also read.

The root carries `data-tauri-drag-region="false"`, which is what keeps the cluster's own clicks from being swallowed as window drags by the surrounding caption bar.

**The cluster is spared by the caption band's window mask** (2026-12-24, Vue form only). While any window is open — a modal, a drawer, a dropdown docked as a blocking sheet — a band that carries hikari's `.hk-chrome-band` (the titlebar-layer claim a native shell's header makes) blurs its whole surface under a translucent plate and stops taking clicks, while it keeps dragging: the plate is the band's own `::before` box, so a press resolves to the band and its deep drag region still matches. The Vue root carries `.hk-chrome-band-free`, which seats it on the plate's own rung, later in tree order — it paints above the plate and keeps its hit area, because a window must always stay minimizable and closable. **[D]** The Rust mirror carries neither the class nor the mask: the flag is the Vue popup manager's. A host does nothing for that; one that wants more of its band live marks the cluster with the same class, and one that wants no mask opts the band out with `data-hk-band-mask="off"` (plate and spared-cluster rules stand down together). A marked cluster needs a clean ancestor chain to the band — no wrapper between them with a `z-index`, `isolation` or `transform`, or that wrapper's own level parks the cluster under the plate — and its own `position` declaration keeps winning: the spared default is a (0,0,0) `:where()` rule.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

This is the page's one card without a visible Rust twin, and the reason is a fact rather than an omission: **the Vue component cannot render in a browser tab.** Its render gate is `isApplePlatform()` → `resolveWindowApi()` → variant check, and in a plain page `resolveWindowApi()` returns nothing, so the TSX example would mount `null`. The Rust mirror has no such probe — it renders whatever the host describes — so its card shows all three cases: standard, a maximized flush cluster, and the explicit `variant: None`, which paints nothing (the empty third slot in the frame).

That asymmetry is the single most important thing on this page: **the Vue component is a shell integration, the Rust component is a rendering of the shell's state.** A host that previews pages in a browser gets no controls from Vue and a full cluster from Rust.

## Maximized state and the wiring

`maximized` is where the two implementations take opposite routes. Vue owns it: a local `ref` is fed by `watchMaximizedState(win, …)` — the shared runtime helper that reads the shell once, re-reads on every resize event, and falls back to a bounded poll only when the shell never publishes events. That watcher is the only read path, and `toggleMaximize` re-reads `isMaximized()` after the call so the glyph never lies even if the shell fires a stale resize. The mirror takes `maximized` as a prop and reports the three intents through `on_minimize` / `on_toggle_maximize` / `on_close`, because tairitsu has no window API and no signal state.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

Read the two Rust clusters as the disabled-derivation rule made visible (verified by rendering them: the captured markup carries `disabled=""` on exactly the close button of the first cluster and on minimize plus maximize of the second). **[D]** the mirror disables a button whose callback is `None` — the first cluster has a live minimize and a live maximize, and a **`disabled` close**; the second has a live close and disabled minimize + maximize. That is the mirror's one behavioural addition, and it exists because Vue's own source says a refused shell call "must never look like a working button": a glyph with no wiring keeps its shape but must not read as live. Vue, by contrast, always declares three live handlers and swallows a rejection in `ignore(pending)` — a refused shell call leaves the button enabled and the glyph it had.

A fully wired cluster is byte-identical between the two: with all three callbacks present the mirror emits no `disabled` attribute at all, and the glyph sizes, `aria-label`s and class pairs are the same Lucide markup.

The TSX card above is the shortest honest form — one flush cluster, in a shell it will render into.

## Deltas

- **[D] the disabled derivation** (above) is the only behavioural difference.
- **[D] the labels read from i18n.** Vue hard-codes the English literals `Minimize` / `Maximize` / `Restore` / `Close`; the mirror resolves `components.hk.windowControls.{minimize,maximize,restore,close}` with those same English words as fallbacks, so the English DOM is identical and a bundle that carries the four keys localizes the cluster.
- **[D] `class`** is appended last by the mirror; Vue merges the fallthrough class itself.
- The three host facts — Apple platform, invalid variant, no shell — collapse into one prop in the mirror: `variant: Option<WindowControlsVariant>`, where `None` returns an empty node. Pass `None` on macOS (the OS owns the traffic lights) and in any shell-less preview.
- The mirror exposes the pure decision functions a host might want to mirror: `window_controls_button_disabled`, `window_controls_label`, `window_controls_buttons` and `window_controls_root_classes`. The Vue side keeps the same knowledge inside the render function, except for `isApplePlatform()`, which is exported.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**Props** — `WindowControls`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## Accessibility

- Each control is a `<button type="button">` with an `aria-label` — "Minimize", "Maximize" / "Restore", "Close" — and the glyph inside is `aria-hidden="true"`, so the name is the label and only the label. In a runtime with a locale bundle the mirror's names are that bundle's translations, not English.
- The middle button's name changes with the controlled state: a maximized window announces "Restore", not "Maximize". Both implementations pin that to the same prop, so a host that forgets to flip `maximized` also leaves the label wrong — the label is the honest report of what the prop says.
- A `disabled` control (the mirror's derived state) is skipped by the Tab order and announced as unavailable `button`; it keeps its name, so a screen-reader user hears that close exists but is not available rather than finding nothing.
- No glyph is exposed: the cluster contributes three names and nothing else to the accessibility tree. There is no group role and no `aria-label` on the root, so the three buttons are not announced as a set — the surrounding caption bar's context is what makes them read as window chrome.
- Focus order is left to right in the render order (minimize, maximize/restore, close), which places close last — the OS convention. The component adds no roving tabindex and no keyboard trap.
- The root carries `data-tauri-drag-region="false"`, so a press anywhere on a button is a press and never a window drag; that matters for touch and for users who click the very edge of the frame.

## Related components

- [TitleBar](./title-bar.md) — the caption bar that draws its own three buttons and a title, when the host does not already have a caption row.
