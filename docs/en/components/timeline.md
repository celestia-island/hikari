---
title: Timeline
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline

`HkTimeline` is the design system's step stepper: an ordered row (or column) of steps, each one completed, active or pending relative to a single current key, joined by connectors, with completed steps optionally selectable. Its indicator doubles as the position marker — a check for a step already behind you, the step number otherwise.

- It is a **step** stepper, not an event feed: it shows progress through a fixed sequence. The Rust mirror's module notes say as much when they record that the retired `TimelineItem` event-feed shells were replaced by this stepper surface, and the older aggregate page that drew a dated event list is the shape this component is *not*.
- `HkTimeline` is also the header `HkStepFlow` hosts, so a stepper that drives a swapping body belongs on [StepFlow](./step-flow.md) rather than assembled by hand here. The crate's separate `Stepper` is a different step bar — its own `hk-step*` class family, a plain `current` / `total` pair and no per-step names — and it is not a second name for this one.
- The header is placed over page content; for content that stays visible while a region scrolls, the pin contract is [ScrollPin](./scroll-pin.md).

## Import

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

The Rust form is a plain function, `Timeline(TimelineProps { … })`. Every prop may be omitted inside `rsx!`; `current_key` then defaults to the empty string, which matches no step and leaves every step pending — the same shape Vue has when `currentKey` names nothing.

The two lines of the TSX import above are worth a note because they are not symmetric. `HkTimeline` is re-exported from the package root, but the step types are not: the barrel exports only the component's `default` binding, so `TimelineStep` (and `TimelineCollapse`) come from the component's own module path, `@celestia-island/hikari/components/HkTimeline`, which the package's `./components/*` subpath export covers. A root-level `import type { TimelineStep } from "@celestia-island/hikari"` fails `vue-tsc` with `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## Status from the current key

Every status is derived from `current_key` alone: the steps before it are `completed` and draw a check in the indicator, the one at it is `active` and carries `aria-current="step"`, the ones after it are `pending` and draw their 1-based index. Only the last step is marked `data-last`, and every other step carries a connector after it.

`orientation` turns the same stepper into a column — `horizontal` (the default) or `vertical` — with the connectors following the axis.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## Clickable steps

With `clickable`, a completed step that is not disabled becomes actionable: it takes `data-clickable`, `role="button"` and `tabindex="0"`, and reports its own key when clicked or when Enter / Space is pressed on it. Nothing else listens — the active step and the pending steps take no handler at all, so the stepper can only ever move backwards into work the user has already done. In a non-clickable stepper no step is actionable, so it adds no tab stop at all.

`disabled` is what keeps a step out of that path without hiding it: the sample below has an `Archive` step that must not be visited yet, so it reads in the flow and stays unclickable. The Rust half is the same stepper with the keyboard-facing attributes in place, since a snapshot never fires the handler.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## The compact window, and where the two forms differ

`collapse` decides what the stepper does when the row does not fit its host: `always` renders the compact window form (the previous, current and next steps as three fixed cells, with the link overlay fading out on a side that still hides steps), `never` always renders the full row, and `auto` measures first. The window only makes sense for more steps than it can show — a timeline of three steps is its own window, and stays in full mode whatever `collapse` says.

**[D]** `auto` is the one column the two forms cannot share. Vue measures the row's natural width with an off-screen `max-content` clone under a `ResizeObserver`, with a 16px hysteresis before it expands again. The Rust mirror measures nothing: `collapsed` is a **controlled prop** the host reports, so `auto` engages the window only once the host says so. **[D]** `nav_dir` (the direction the compact window wipes from) is likewise a prop instead of an index history; `None` keeps `data-dir` absent, so nothing animates on the first render — exactly Vue's contract. **[D]** `TimelineStep::icon` exists on both types but is never rendered by either renderer; it is carried for type parity only.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` is the portable form of the window: it needs no measurement, so the two samples agree without the host reporting `collapsed`.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `select` | `string` |

### Rust

**Props** — `Timeline`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## Accessibility

- The active step carries `aria-current="step"`, which is what lets a screen-reader user place themselves in the flow without reading every label.
- The indicator is `aria-hidden="true"` and the number or check inside it is decoration; the step's accessible name is its label text, so name steps by what they are, not by their position.
- In a clickable stepper the completed steps take `role="button"`, a `tabindex="0"` and Enter / Space handling; a step that cannot be selected is not in the tab order, so a purely informational stepper adds no keyboard stops at all.
- A `disabled` step stays in the list and stays readable: it is inert, not hidden, so the flow's shape survives a gate.
- In the compact window the link overlay is `aria-hidden="true"`; the three cells still carry the same statuses and the same `aria-current` marker, so the reduced view does not lose the semantics — only the steps that are not on screen are omitted.

## Related components

- [HkStepFlow](./step-flow.md) — the stepper as the header of a body that swaps between steps.
- [Stepper](./stepper.md) — the crate's other step bar: numbered boxes over a `current` / `total` pair, with no per-step names or selection.
- `HkCrossfade` — the in-place dissolve for swapping views that have no step model.
- [ScrollPin](./scroll-pin.md) — pins a header over a scroll region.
- [SectionCard](./section-card.md) — the titled panel a stepper usually sits above on a settings page.
