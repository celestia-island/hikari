---
title: FaceShell
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell

`HkFaceShell` is the one frame every application face hangs its chrome on: a header band, a body row with an optional sidebar (or a mobile drawer), a content region that either scrolls inside a padded viewport (**document** mode) or is handed the whole area to manage itself (**stage** mode), a fixed footer band, and an overlays slot rendered last. `HkAdminShell` is this shell pinned to document mode; a console that owns its own action bar or a canvas that owns its own content lifecycle consumes this component directly.

- Consume it directly when the face is a stage — a 2D board, a 3D scene — or when the face brings its own action bar and should not inherit the admin wrapper's channel.
- Consume [AdminShell](./admin-shell.md) when the page is an ordinary documented console: same frame, plus the action-bar wiring and the deliberate absence of a stage mode.
- The frame ships **no stylesheet of its own** in either language: it renders the host's admin utility classes and a few `hk-` layout hooks, so a host that does not ship that chrome sheet gets the structure and none of the dress.

## Import

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` and its slot payload types (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, `HkFaceShellSidebarSlot`, `HkFaceShellUserPanelSlot`, `HkFaceShellFooterSlot`) are in the Vue barrel, so a host wrapper can type its own `slots` object against them and get per-slot parameter checking. On the Rust side `FaceShell` is a **crate-root** component and its props are preluded; the mode enum is `FaceShellContentMode` and the rail-style enum is `FaceShellRailStyle`, both at the crate root too.

## Document mode and stage mode

`content_mode` selects the host *around* the content, not the content: in document mode the content stage is wrapped in a scrolling viewport (`overflow: auto`) inside a padding wrapper, so the face scrolls the page for you; in stage mode the stage is rendered bare and the face owns scrolling, canvases and floating layers. The stage itself is the same in both modes — with a `content_key` it runs through the family crossfade so a page swap dissolves, and without one the slot renders directly.

`content_padding` is document-mode-only and is applied inside the viewport so card shadows never clip at the edge. `content_bleed_on_mobile` is the per-page canvas opt-in: below the breakpoint the horizontal half of the padding is dropped while the vertical clearance survives; a padding value the scanner cannot rewrite safely falls back to the verbatim value.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

The document card is an ordinary console page: padded, scrollable, and keyed so a route change crossfades. The slot in Vue is a function receiving the density payload; in the mirror a slot is an element, so the host reads density from its own props.

## The overlays slot, and why stage mode exists

Stage mode is the difference this component exists for. A board, a canvas or a 3D scene must fill the region below the chrome with no padding wrapper and no scrolling viewport of the frame's own — the scene manages both, because a wheel over a drawing surface should zoom, not scroll a page. Passing `contentMode: FaceShellContentMode::Stage` (Vue: `contentMode="stage"`) drops both wrappers and renders the content stage directly inside the main element.

`overlays` renders after the footer band, inside the shell root, so floating layers a face owns — a tool palette, a minimap, a toast stack — sit above the frame's own bands without being teleported anywhere.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

Two names to watch in that fence: `content_mode` is the mirror's spelling of Vue's `contentMode`, and the enum variant is `FaceShellContentMode::Stage`. The overlays slot is `Option<Element>`, so it needs `Some(…)`.

## The sidebar, the drawer and the rail

The sidebar is optional and has two lives. On desktop it renders as an `<aside>` at `sidebar_width` (default `224px`) and is hidden entirely when `sidebar_collapsed` is set; on mobile (below `mobile_breakpoint`, default `1024`) it moves into a `Drawer` that the host opens through `mobile_open` and hears back through `on_mobile_open_change`. `nav_title` labels the drawer, `drawer_panel_class` adds a scoping hook to its panel, and `user_panel` is the drawer's footer.

`sidebar_collapsible` opts into the icon-rail capability: an `aside.hk-sidebar-rail-host` that carries the rail panel, the crossfade generations and the toggle, with `sidebar_collapsed_width` (default `56px`) as the rail width. Vue drives that geometry with `useSidebarRail` (hover dwell, grace, Escape, pinning); the mirror mirrors the geometry and surfaces the machine's inputs as props and callbacks — `rail_style`, `peeking`, `pinning`, and the pointer/key edges.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

The Vue card reads its density from the slot payloads (`collapsed`, `peeking`, `inDrawer`); the Rust card has the same values on its own side (`rail_style`, `peeking`, and the width it fed in), because the mirror's slots are elements and cannot carry parameters.

## State, viewport and the documented deltas

`viewport_width` is the mirror's answer to Vue's live measurement: `0.0` means "not measured yet" and reads as desktop, so the first paint never flashes the mobile drawer, and the host feeds the measured width afterwards. Vue instead measures the live window, gates the first paint to desktop so SSR and client agree, and marks the pre-mount window with `data-shell-booting` so the squeezed sidebar can be kept off a phone's screen by CSS.

**[D]** The rest of the deltas, as the mirror's own file header states them: the rail machine is the host's (dwell, grace, Escape, pinning are controlled props plus callbacks); the rail swap and toggle are composed from their sibling mirrors and the swap takes the generation as a plain `Element`, so the scoped `{ rail }` parameter is gone; scoped slots become controlled state (`sidebar` / `user_panel` are elements, density comes from props); `contentKey` accepts a number in Vue but a `String` here (the host formats it, the value is only an identity); there is no teleport for the mobile drawer (the panel is `position: fixed` in its sheet); and `transitions`' `onTransitionend` hook has no portable counterpart, so a host that pins the panel ends the pin window itself.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

A 390px viewport with `mobile_open` set is the phone shape: the desktop sidebar is gone and the drawer (titled "Navigation") carries the nav. The flag is controlled, so a press inside the drawer that wants to close it comes back as `on_mobile_open_change(false)`.

## The responsive content gutter

A shell that does not pass `contentPadding` renders its own responsive geometry: `1.5rem` of vertical clearance and a content gutter on each side that follows the viewport — `clamp(16px, 4vw, 128px)`, the 16px phone floor growing to 128px on a wall screen. Each content edge then carries a drag rail: dragging either rail sets ONE shared manual width for THIS device — both content gutters move together and stay equal — clamped live into `[16px, min(128px, 10vw)]` (a value saved on a wide screen shrinks as the viewport narrows), persisted as that single value in the theme storage, and returned to the formula by a double-click on either rail, or by focusing a rail and pressing Delete or Backspace. The rail is a real separator: the arrows move it (Shift steps wider), and the shared live width is the separator's value. The rails are named per side for assistive technologies, the separator's value carries its unit in px, and Delete/Backspace on a focused rail resets the shared gutter.

Hovering, keyboard-focus-visible on, or dragging EITHER rail lights the mirrored pair together: both rails' handles and both shared [EdgeGlow](./edge-glow.md) painters brighten at once as a faint inner glow along both content edges (one side never lights alone), and a drag moves the two content edges in step. The rails and the glow exist only on the desktop document layout: a phone keeps the formula's 16px floor with no chrome at all, a stage face owns its geometry entirely, and a shell that passes an explicit `contentPadding` keeps it verbatim and never renders the rails — an explicit padding is the host's verdict. `contentPaddingAdjustable` (default on) is the opt-out for hosts that want the responsive padding without the drag chrome. Delta [D]: the Rust mirror renders the same responsive padding formula, but the drag rails, the manual width and the glow are Vue-runtime chrome it does not reproduce.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**Props** — `FaceShell`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accessibility

- The frame renders real `header`, `main` and `footer` elements, so the bands become `banner` / `main` / `contentinfo` landmarks when the frame is the page's top-level layout; nesting it inside an article or section scopes them.
- The sidebar is an `<aside>` — a `complementary` landmark only when it is named — so the navigation inside should carry a heading or the nav should be labelled. The rail host keeps the same `aside` element.
- The mobile drawer is the mirrored `Drawer`: it owns the modal behaviour of the panel, while this frame owns only when it mounts. Because `mobile_open` is controlled, forgetting to write the flag back leaves the drawer open over the content.
- The hamburger is not drawn by the frame; the `header` slot receives `showHamburger` / `onHamburger` and the control the host renders there owns its accessible name (Vue: `Header`'s toggle has its own label).
- The footer band is fixed at the toolbar z-index. Reserving its height — a filled `footer` slot, or an explicit `footer_height` — is what keeps the last content rows reachable above it.
- The frame carries no focus management of its own: focus order follows the DOM (header, sidebar/drawer, content, footer), and the drawer's own trap is the only modal behaviour present.

## Related components

- [AdminShell](./admin-shell.md) — this frame pinned to document mode, with the admin action-bar channel and no stage mode.
