---
title: PillToggleGroup
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup

`HkPillToggleGroup` is the segmented pill track: a row of small toggle buttons sharing one chrome, where every pill can be on at the same time. It is the multi-select counterpart of a tab strip — a tab's sliding indicator says "one of these", while a pill's own tint says "this one is on, and so may be its neighbours". Reach for it when a handful of independent facets are switched together: a filter bar, a set of display columns, a view's overlays.

- One choice out of a short list is a [HkRadio](./radio.md) group, or a segmented control; five or more options that must open a list belong in [HkSelect](./select.md).
- An independent on/off that needs a caption belongs in [HkCheckbox](./checkbox.md); one that is a plain switch in a form row is a [HkSwitch](./switch.md).
- A single value along a track is a [HkSlider](./slider.md).

## Import

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

The group is deliberately thin: `selected` is the single source of truth and the component never mutates it — a press reports `toggle(value)`, and your state writes the new set back. The optional leading pill reports `all()` and the host decides what that means: clear the filter, or pick everything.

## Selection and the all-pill

`options` is the list, each entry a `value`, a `label`, and optionally an `icon` (a component or a prebuilt vnode) and a `tone`. `selected` is a `Set` of the picked values; a pill is on when its value is in it, and the `allLabel` pill is on exactly when nothing is picked — which is what a facet that means "no restriction" needs. Omit `allLabel` and the leading pill is not rendered at all.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## Tones

`tone` decides the tint a pill wears while it is on. Omit it — or say `primary` — for the default primary wash; `success`, `secondary`, `warning`, `error` and `muted` re-tint the active pill only, so a filter bar can keep each facet's own colour identity while every pill shares the same chrome. An inactive pill stays muted whatever its tone says, which keeps the track readable when half of it is on.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## The pannable strip

The track is one line that hugs its pills and pans when they overflow: the wheel moves it sideways (a vertical notch is translated onto the horizontal axis), a mouse drag pans it, a touch swipe scrolls it natively. When the strip overflows it raises a `data-h-overflow` marker for the host to style — the component itself ships no edge fade. A press only becomes a pan once the pointer strays 5px, so a plain click still toggles — and the click a pan leaves behind is swallowed exactly once, so dragging never switches a facet by accident. On phones the track relaxes back into a wrapping group, where the pan is not needed.

The track hugs its pills rather than filling the lane, so a two-option group inside a narrow table cell frames its own width instead of a bordered empty box. `disabled` makes every pill inert, the all-pill included — a disabled editor should not offer a switch its host would refuse.

`renderTrailing` appends your own node after a pill's label — one call per rendered pill, with `null` for the all-pill and the option's `value` for the rest. It is re-evaluated on every render, so the node follows whatever state the host is holding: a sort direction arrow, a count, a small badge.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## Accessibility

- The track is a `role="group"` whose accessible name is `label` — required, because a group of unlabelled pills says nothing about what it switches.
- Each pill is a native `<button type="button">` and publishes `aria-pressed`, so its on/off state is announced rather than inferred from the tint; the all-pill is a toggle in the same sense, pressed while nothing is picked.
- Every pill is reachable with Tab and activates with Enter or Space; the track itself takes no focus, and panning is a pointer gesture that never removes a pill from the tab order.
- Icons are decorative additions to the label: a pill's name is always its text, so an icon-only option is not expressible — give every option a `label`.
- `disabled` sets the native `disabled` attribute on all pills, which takes them out of the tab order and tells assistive technology they are unavailable.

## Related components

- [HkCheckbox](./checkbox.md) — independent picks with a caption each.
- [HkRadio](./radio.md) — one pick out of a short list.
- [HkSwitch](./switch.md) — a single on/off in a form row.
- [HkSlider](./slider.md) — one value along a continuous track.
- [HkSelect](./select.md) — a longer list that opens a surface.
- [HkButton](./button.md) — an action rather than a state.
