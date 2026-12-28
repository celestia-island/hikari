# Scroll: One Scope, One Arbiter

A composed view scrolls as one surface, not as a pile of independent scroll
boxes: the scroller under the pointer goes first, and a gesture that runs past
its end lands on the primary viewport in the same event. hikari owns that
arbitration in one context — `provideScrollScope` and its arbiter — and every
scroll region of a composed view joins it instead of fighting the page with its
own `overflow-y: auto`. The superseded primary-first ruling (#1791) is dead:
since 2026-12-28 the panel under the pointer takes the gesture while it has
range.

## The context

`provideScrollScope({ id?, root? })` is called once in the setup of the view
that owns the scroll surface (`HkFaceShell` calls it for its shell root in
document mode; stage mode provides nothing, because its faces own their own
scrolling). It provides one `ScrollScope`: a readonly registry of
`HTMLElement -> role`, a `primary` ref (auto-filled by the latest live primary
registration), `register(el, role)` (auto-unregistered when the calling effect
scope dies) and a serializable `debugState()`. The `root` option is a
ref-reading getter: the capture-phase, non-passive wheel listener is installed
on that element and moves with it, so a template ref can resolve after setup.
`useScrollScope()` returns the nearest scope or `null`; it never warns outside a
component instance.

Three roles exist: `primary` is the view main content viewport and the relay
target, `panel` is a side region the pointer arbitrates, and `overlay` is
everything else (popovers, selects, modals, tables) — registered automatically
by the overlay-scrollbar engine and never arbitrated. `installScrollScopeArbitration(root, scope)`
is the thin DOM shell; `arbitrateWheel(registry, primary, event)` is the pure
decision over the registry snapshot and the event numbers, so the decision table
is unit-testable without DOM events. `wheelDeltaPixels(event, pagePx)` normalizes
wheel deltas (line mode multiplies by `SCROLL_WHEEL_LINE_PX`) and feeds only the
scrolled distance, never a decision.

## The arbiter decision table

The first hit wins, and every native verdict leaves the browser untouched:

- ctrl or meta held → native (browser zoom chord).
- `deltaY` is 0 or `|deltaX|` dominates `|deltaY|` → native (horizontal intent;
  only a vertical-dominant gesture is arbitrated).
- no registered element in `composedPath()` → native.
- the deepest hit role is not `panel` → native (`primary` and `overlay` are
  already the pointer best intent).
- the panel is exhausted toward the gesture (at most 0.5px of travel) → the
  WHOLE converted distance goes to the primary when it has range; without a
  usable primary the panel keeps the event natively.
- the panel has room → the panel goes FIRST, driven by the gesture distance
  clamped to its remaining range, and the residual relays to the primary in the
  SAME event.

## The overlay engine, scroll windows and registrars

`HkScrollContainer` is the standard way to build a scroller, and its `scopeRole`
prop forwards the role to the overlay engine attach: `HkFaceShell` passes
`primary` for its document-mode content viewport, `HkSidebar` passes `panel`, and
an omitted `scopeRole` defaults to `overlay`. A view that ignores the scope is
safe: `attachOverlayScrollbars` registers every viewport it attaches to as
`overlay`, so any scroll region in principle hangs on the context even when it
is never arbitrated.

The scroll window is the virtualization context of
`HkScrollContainer mode="windowed"`: it calls
`provideScrollWindow(viewportRef, overscanScreens)` for its subtree, and
`HkWindowedItem` injects it through `useScrollWindow()` (which returns `null`
outside a windowed container). Both functions live in
`@celestia-island/hikari/runtime`, not in the root barrel. The scroll-progress
registrar is the third scroll context: `HK_SCROLL_PROGRESS_REGISTRAR` is provided
by `HkScrollProgressDock` and injected by `HkTable` and `HkCardList`; the dock
also injects the container viewport and host keys, and `HkFaceShell` gates the
feature with the `ALLOWED` key (its `scrollProgress` prop).

## A working example: one scope, two scrollers

This card provides its own scope on a wrapper element and puts one panel and one
primary inside it. Put the pointer over the left pane and scroll: the panel
consumes the gesture while it has range, and the same gesture continues into the
primary once the panel reaches its end — no extra notch is lost at the boundary.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

Each pane keeps its own overlay scrollbar and its own keyboard scrolling; the
arbiter changes only where a wheel event lands. The scope reads `primary` from
the last live primary registration, so the two roles are never tied to a DOM
order.

## A working example: windowed rows

The same container in `windowed` mode provides the scroll-window context; each
`HkWindowedItem` renders real content only within the viewport plus the overscan
buffer and a measured placeholder elsewhere. Two hundred rows stay cheap because
far-off rows are placeholders, not absent content.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

Rows outside the window render a placeholder with the estimated height until
they have been measured once; the container learns their real heights through
`onceFrame` after measurement rather than through a timer.

## Who consumes it

- **Shells** — `HkFaceShell` provides the scope in document mode and installs the
  arbiter on the shell root; `HkAdminShell` composes it and inherits the same
  context.
- **Scrolling components** — `HkScrollContainer`, `HkSidebar`, `HkDrawer`, `HkModal`,
  `HkPopover`, `HkSelectPanel`, `HkTable`, `HkMasterDetail`, `HkNotificationBell`,
  `HkSearchTrigger`, `HkMarkdownEditor`, `HkMarkdownRenderer`, `HkTemplateField` and
  `HkErrorLanding` read `useScrollScope`.
- **The windowed family** — `HkWindowedItem` injects the scroll window; the window
  itself is provided by `HkScrollContainer` in `windowed` mode.
- **The scroll-progress dock** — `HkScrollProgressDock` provides the registrar;
  `HkTable` and `HkCardList` inject it and report their row geometry.
- **Downstream hosts** — lagrange and chest inherit the scope through `HkFaceShell`
  without calling `useScrollScope` directly.

## What does not belong

A host that adds its own document-level wheel listener to decide which pane
scrolls is a fork of the arbiter: it re-learns the pointer-first ruling, the
epsilon range test and the same-event relay, and two arbiters on one page fight
each other. A pane that should not be arbitrated simply stays `overlay` — the
overlay scrollbar already registers it. There is no Rust mirror of this context
yet: the Rust `face_shell.rs` explicitly declares scroll scope Vue-only, and a
mirror needs the tairitsu registry and wheel hook work; do not promise a Rust
fence before that lands.

## Related pages

- [ScrollContainer](../components/scroll-container.md) — the component surface of
  the scope, with `scopeRole`, `mode` and the overlay chrome.
- [WindowedItem](../components/windowed-item.md) — one row of the windowed context.
- [ScrollProgressDock](../components/scroll-progress-dock.md) — the registrar
  provider and its jump surface.
- [Sidebar](../components/sidebar.md) — the `panel` registration.
- [FaceShell](../components/face-shell.md) — the document-owner that provides the
  scope and installs the arbiter.
- [Page Chrome: The Action-Bar Grammar](../design/page-chrome.md) — the shell
  grammar the scroll context lives inside.
