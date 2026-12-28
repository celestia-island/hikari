---
title: AdminShell
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell

`HkAdminShell` is the admin face of the library's generalized shell: a full-height frame with a header band, an optional desktop sidebar (or a mobile drawer), a scrolling content region with its own padding, and a fixed footer band for the status strip. It is a thin wrapper over `HkFaceShell` in **document** mode — everything structural lives in the inner shell, and this component adds exactly one thing, the action-bar channel its header slot reads.

- Reach for it when a console page needs the whole documented frame: chrome on top, navigation on the side, one scrolling content area, a status band at the bottom.
- A face that owns its own action bar, or a canvas / 3D stage that manages its own content lifecycle, consumes `FaceShell` directly instead — that is why the stage mode is not a prop here.
- The bands inside the frame are ordinary components: a `header` slot usually holds `AdminHeader`, a `footer` slot usually holds `StatusBar`, and the sidebar holds whatever navigation the console uses.

## Import

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` and `HkFaceShell` are both in the Vue barrel, together with the slot payload types (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, …) a host wrapper can type itself against. On the Rust side `AdminShell` is a **crate-root** component and its props are preluded, so the `rsx!` block spelling works. Its module also re-exports the inner shell (`FaceShell`, `FaceShellProps`, `FaceShellContentMode`, `FaceShellRailStyle`) and the padding-scan helpers, mirroring what the Vue module exports from the same place.

## Frames, slots and the one thing the wrapper adds

The frame is the inner shell's: a header band, a body row holding the sidebar and the scrolling main region, and a fixed footer band the host fills. Its slots are `header`, `sidebar`, `user_panel` (the drawer footer), `content`, `footer` and `overlays`. In Vue each slot is a scoped function — `header` receives `isDesktop`, `showHamburger`, `compact`, `onHamburger`, `onOpenDrawer` and (through this wrapper) `actions`; `sidebar` receives `collapsed` / `onNavigate` and, on the drawer copy, `inDrawer`. In the mirror a slot is an `Element`, so the host reads density from its own props and closes the drawer through `on_mobile_open_change(false)` instead of an injected `onNavigate`.

What the Vue wrapper adds is the action bar: it calls `provideActionBar()` and hands the registered actions to the header slot as a flat vnode list, in slot order. **[D]** That channel cannot be mirrored — a provide/inject store is a render-scoped hook in this tairitsu release — so the mirrored `header` slot receives no `actions` param, and a Rust host passes its action cluster into its own header element directly. The centre zone is the same story from the other side: Vue's shell reads the bar provided above it and relays `center`, while the mirror just takes `center` on `AdminHeader`.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

Both cards describe the same frame. The Vue card hands the header to `HkAdminHeader` and the footer to `HkStatusBar` because those are the components the two bands are for; the Rust card keeps the same slot boundaries with plain markup, since every slot in the mirror is just an element.

## The controlled state contract

The Vue shell keeps its mobile drawer flag and its rail machinery (peek dwell, grace, pinning) inside the component. The mirror cannot — per-instance signals are reallocated per render in this tairitsu release — so everything the inner shell used to store is a **controlled prop** here: `mobile_open` with `on_mobile_open_change`, `sidebar_rail_style` with `on_sidebar_rail_style_change`, `peeking`, `pinning`, and `viewport_width` fed by the host. The rail's pointer and key edges surface as `on_rail_pointer_enter` / `_leave` / `_move` and `on_rail_keydown`, so a host that wants the hover-peek behaviour implements the machine rather than forking the frame.

Two sizing props matter to every host: `viewport_width` (default `0.0`, meaning "not measured yet", which reads as desktop so the first paint never flashes a drawer) and `mobile_breakpoint` (default `1024`). The inner shell decides desktop versus drawer from that pair, and the Vue side instead measures the live window and gates the first paint to desktop so SSR and hydration agree.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

The rail style and the drawer flag are what a host writes back; nothing in the frame persists them, so a console that remembers the collapse across reloads stores the value itself. The Vue card binds `sidebarRailStyle` as a one-way prop. The channel is declared and emitted by the inner shell, not by this wrapper, so a listener written on `HkAdminShell` does not type-check (vue-tsc rejects `onUpdate:sidebarRailStyle` there with "does not exist on type …"). A host that needs the flip to be heard reaches for the inner shell and its channel, or keeps the wrapper and treats the prop as state it sets itself; the mirror spells the same split as a prop plus `on_sidebar_rail_style_change`.

## Content mode, padding and the face's deltas

The wrapper declares a `contentMode` prop even though the admin face is document mode by definition: the declaration exists so a stray `content-mode="stage"` attribute cannot fall through to the inner shell (where it *is* a prop) and silently flip the frame. In the mirror there is no such prop at all — the projection pins `content_mode` to document — which is the same guarantee by a stronger route.

`contentPadding` is applied to an inner wrapper, not to the scroll container, so card shadows are never clipped at the viewport edges. `contentBleedOnMobile` is the per-page opt-in for canvas pages: below the breakpoint the horizontal half of the padding is dropped while the vertical clearance survives, and a padding string the scanner cannot rewrite safely (a lone CSS-wide keyword, a comment, a backslash escape, an `!important`, unbalanced functions or quotes) falls back to the verbatim value rather than risking a declaration a browser would drop whole. `contentKey` runs the content through the family crossfade so a page swap dissolves instead of hard-cutting.

**[D]** The documented deltas, short: `sidebarPeekDelay` and `sidebarPeekGrace` are retired with the peek machine (a forwarded millisecond value would configure nothing, because the dwell timers live in `useSidebarRail`, which is not mirrored); the action-bar channel is gone as described above; `onSidebarRailStyleChange` keeps its meaning through the wrapper; and `contentMode` is not a prop because this face *is* document mode. The frame also carries the shell's own `data-*` hooks — `data-shell-booting` exists in Vue for the pre-mount breakpoint gate and has no meaning in the mirror, where the width is a prop from the first paint.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

The card opts a canvas-ish page into the phone bleed and explicitly reserves the footer band's height, which is the "host pins its own fixed bar outside the frame" case the prop exists for. Without a footer slot and without the prop, nothing is reserved.

An UNSET `contentPadding` hands the geometry to the inner shell's responsive content gutter — viewport-following side margins with a drag rail on each edge; see [FaceShell](./face-shell.md). An explicit `contentPadding` stays the host's verbatim verdict and mounts no chrome; the paragraphs above describe the explicit form.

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**Props** — `AdminShell`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accessibility

- The frame renders real `header`, `main` and `footer` elements around the regions it composes, so the bands become `banner` / `main` / `contentinfo` landmarks when the shell is the page's top-level layout; nesting it inside an article scopes them.
- The sidebar is an `<aside>` (or the rail host wrapper around one) — a `complementary` landmark only when it is named, so the navigation inside it should open with a heading or the nav itself should carry a label.
- The mobile drawer is a real `Drawer` with its own focus and dismissal behaviour; the frame only decides when it mounts. `mobile_open` is host-controlled, so a host that forgets to write the flag back leaves the drawer open behind the scrim.
- The hamburger the header slot renders comes from the slot's own control (`showHamburger`) — the frame does not draw one, so the toggle's accessible name is the header's responsibility (`AdminHeader` supplies one for its own button).
- The footer band is `position: fixed` with the toolbar z-index, so content scrolled under it is visually covered; reserving the band height (a filled `footer` slot, or an explicit `footer_height`) is what keeps the last rows reachable.

## Related components

- [AdminHeader](./admin-header.md) — the three-zone top bar that goes into this shell's `header` slot, with the mobile hamburger and the user dropdown.
