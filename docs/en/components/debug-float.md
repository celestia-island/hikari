---
title: DebugFloat
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat

`HkDebugFloat` is the upstream, panel-independent home for debug read-outs — FPS, tick counters, cache stats — that otherwise leak into product chrome. It is a viewport-fixed window a host mounts **once** and feeds arbitrary content through the default slot, teleported straight to `<body>`.

That teleport target is deliberate: the window goes to `document.body`, **not** into `#hk-overlay-root`. A debug overlay is not a functional popup — it must not join the popup manager's bands, the scroll lock or the fenced stacking space — so it paints at `--hk-z-debug-float` (default 80000), above every content-chrome rung and strictly below the overlay root at 90000. Every modal, toast and tooltip a user opens still wins over it.

- **DebugFloat is Vue-only.** There is no Rust twin: `packages/components/src` ships no `DebugFloat` `#[component]` and the prelude has no `DebugFloatProps`. A wasip2 host that wants a debug HUD builds its own fixed panel — the component's whole point is pointer-and-viewport behaviour (drag, hover yield, click-through) that a server-side snapshot cannot express.
- A **functional** popup that should carry a role, a breadcrumb and a scroll lock is `Popover` / `Modal`; those belong in `#hk-overlay-root`.
- A dock over a page or canvas that is part of the product chrome is `DockBar`; a debug read-out must be able to disappear entirely.
- Long-form logs belong in [LogWindow](./log-window.md); this window is for a handful of live figures.

## Import

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

The barrel exports the component as `HkDebugFloat` plus the three types it consumes: `HkDebugFloatCorner` (the anchor corner), `HkDebugFloatSection` (`{ key, label }`) and `HkDebugFloatPersisted` (the localStorage record). There is no `rust` row on this page because there is nothing to import on the Rust side.

## Chrome, corners and width

`chrome` picks the window's skin. `"header"` (the default) is the classic title bar: a drag handle with a title span and, unless `closable={false}`, a close ×. `"none"` is a bare HUD — no title bar at all, the whole body is the drag handle, and the close control plus the section chips move into a hover-revealed overlay pinned to the window corner.

`position` anchors the window to a viewport corner (`bottom-right` by default) with `offset` px of breathing room, and `width` is either a number of px (default 280) or the string `"auto"`, which sizes the window to its content via `max-content` with a viewport guard so long monospace lines — GPU adapter strings, full percentile lists — are never clipped by the seat.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

The window is teleported to `<body>`, so the preview shows it pinned to the corner of the *preview frame's* viewport rather than inline in the card — that is the component working as designed, not a layout break. Close it and it disappears along with its persistent record if a `persistKey` was set.

## Hover yield, drag and the click-through lock

Hovering the window fades it to `hoverOpacity` (default 0.45, an opacity-only transition of about 150ms) so the page under it stays readable; leaving restores full opacity. While dragging it stays opaque — fading mid-grab would hide what the hand holds. The fade lives on the inner `[data-el="fade"]` card, not on the root, so the hover chrome outside that subtree stays legible while the content dims.

Dragging is pointer-captured and clamped to the viewport (`clampDebugFloatPosition`), and presses on `button`, `a`, `input`, `select` or `textarea` never start a drag. A grabbed position persists into the window's own style and overrides the corner anchor entirely.

`interactive={false}` is the click-through lock: the window suspends **all** of its own pointer affordances — hover yield, drag, close, overlay reveal — and paints `pointer-events: none`, so pointers fall through to the page it measures. A subtree the host marks `data-hk-debug-float-pointer` keeps `pointer-events: auto`, which is how exactly one unlock control stays live inside a locked HUD.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

The headerless HUD above shows both halves of the lock idiom: the window itself is a bare body (no title bar, drag anywhere), and the one `<button>` marked `data-hk-debug-float-pointer` is the control that stays clickable when a host later flips `interactive` to false from its own state. `width="auto"` sizes the seat to the longest line.

## Sections, persistence and the close

Passing `sections` (`{ key, label }[]`) switches the body from the default slot to one same-keyed slot per section, and gives every section a toggle chip in the hover chrome with `aria-pressed`. A section whose slot is missing renders nothing at all — not even an empty wrapper — so the chip list and the rendered list can differ. Visibility is controllable through `visibleSections` (the list of **visible** keys) plus `update:visibleSections`; uncontrolled, the internal state is tracked as the **hidden** keys, and toggling rewrites it in section order so persistence stays deterministic.

With a `persistKey`, open state, dragged position and the hidden sections round-trip through `localStorage` under `hk-debug-float:<persistKey>` and are restored on remount. The persisted record stores hidden keys precisely so a section added to `sections` later defaults to visible. `open` is `v-model:open`-able; when `defaultOpen` is used the persisted value wins.

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

Here `visibleSections` is controlled and starts as `["perf"]`, so only the Perf chip is pressed and only its slot paints; pressing "Cache" emits the next derived list rather than mutating the prop. Drop the `v-model` and the same toggles persist under `hk-debug-float:docs-example` instead.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## Accessibility

- The window is a `role="group"` named by `aria-label`, which is the `title` prop or the localized "DEBUG" fallback. The guard is on `aria-label`, not on the role: an empty `title` still leaves `role="group"` on the element, so the window becomes an **unnamed group**. Group is not a landmark and adds no Tab stop, so the practical cost is small — but pass a title anyway; "DEBUG" is a fine default and an empty name is never better.
- The section chips are real `<button type="button">` elements with `aria-pressed={on}`; the pressed state is *not* also written into the text, so assistive technology reports "Perf, toggle button, pressed" and a host does not need to duplicate the state in the label.
- The close control is an `HIconButton` whose only name is `aria-label` from the i18n key `hikari::alert.close` ("Close"), and the glyph is `aria-hidden`. Both the headered and the headerless close share that name, so two closes never appear at once and never collide.
- The hover chrome — the section chips and the headerless close — is revealed on hover, while dragging, and on **keyboard focus-within**. That last case is what keeps the headerless HUD reachable without a pointer: Tab into the window brings the overlay up, and the controls inside it become visible and focusable.
- The card itself is not a scroll region, a landmark or a live region. A figure that changes (a tick counter) is announced only if the host marks it; the component adds no `aria-live` anywhere.
- Dragging is pointer-only. The window exposes no keyboard move or resize, and a persisted position means keyboard users start wherever the last pointer drag left it — a host that ships a debug HUD as a first-class surface should also offer a reset or a "snap to corner" control inside the body.
- With `interactive={false}` the whole window leaves the pointer's reach, but not the keyboard's: the marked `data-hk-debug-float-pointer` subtree is still tabbable. That is the intended unlock path, and it is why the lock marker belongs on a real control rather than on a wrapper.

## Related components

- [LogWindow](./log-window.md) — the tabbed log viewer, when the debug data grows past a handful of live figures into appended lines.
