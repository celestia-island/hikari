---
title: UserGuide
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide

`HkUserGuide` in Vue and `UserGuide` in Rust are the same component on two sides of the crate boundary: the guided-tour overlay — a dimmed full-screen layer plus one tooltip card showing the current step of a scripted onboarding, with the title, the counter, the description, a Skip button, Back / Next navigation and a row of progress dots. The prop surface is the same nine fields in both halves (`steps`, `current`, `visible`, `showProgress` / `show_progress`, `skippable`, `class`, `onStepChange` / `on_step_change`, `onFinish` / `on_finish`, `onSkip` / `on_skip`), and the card is fully controlled on both: it never advances itself, the buttons only call back.

- Nothing about it is anchored: `target` is carried in the step and **never read** by the render, so the card is `position: fixed` in a corner and `placement` only flips which side the arrow decoration sits on. A tour that must point at an element is the host's own popover plus a step list.
- A sequence of illustrated steps belongs in [StepGuide](./step-guide.md): real `<ol>` semantics, container-query layout and a done checklist, and it renders on both sides.

## Import

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

The Rust form is a plain function, `UserGuide(UserGuideProps { … })`; `GuideStep` and `GuidePlacement` come from the crate root. Inside `rsx!` every prop may be omitted, and the default render is **nothing at all** — `visible` defaults to `true` but `steps` defaults to empty, and an empty list returns an empty vnode. The Vue form takes the same fields with Vue's spelling: `steps` is an array of `{ target, title, description, placement }` objects with the lowercase placement names (`"top"` / `"bottom"` / `"left"` / `"right"`), the three reports are function props (`onStepChange`, `onFinish`, `onSkip`) where Rust reads `Option<EventHandler<_>>`, and `showProgress` is the camel form of `show_progress`.

## Steps, the current index and the clamp

A step is `{ target, title, description, placement }`. Only `title` and `description` are painted; `target` is inert and `placement` selects the placement class — which way the card's arrow decoration points. `current` is the controlled index, clamped into the list on both halves: a `current` past the end renders the last step, so a stale index degrades to "the tour ends here" rather than an empty card.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Skip, next, finish and the controlled index

The card never advances itself; the two buttons call back and that is all.

- **Next / Finish** calls `on_step_change(current + 1)` on every step but the last, and `on_finish(())` on the last one — the label switches to "Finish" and the trailing chevron disappears on that final step.
- **Back** calls `on_step_change(current - 1)` and is simply not rendered on the first step.
- **Skip** is rendered when `skippable` (default `true`) and calls `on_skip(())` unconditionally; it does not hide the guide — the host reacts by flipping `visible` or unmounting.

The three button labels are the one copy that is not a prop, and the two halves fill them differently: Vue reads the catalogue keys `hikari::userGuide.skip` / `next` / `finish`, so the labels follow the page's locale; Rust writes the English literals `"Skip"` / `"Next"` / `"Finish"`. Pass your own footer through a host-built card if the Rust side must match.

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## What the two flags switch, and the clamp in one shot

`show_progress` (default `true`) does two things: it adds the counter (`1 / 3`) next to the title and it renders the dot row — the dots only appear when there is more than one step. `visible: false` or an empty `steps` returns an empty vnode on both halves, so "hidden" and "not built yet" are the same DOM. Set `show_progress` to `false` and the "1 / 3" counter disappears along with the dots — the two are one switch, not two.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

The second card is the clamp and the call-site class in one shot: `current: 5` renders the last step ("Then refine", "Finish", no chevron), `skippable: false` removes the Skip button, and the host class is appended after the placement class — trailing space included on the Rust half, dropped on the Vue half.

## What the mirror actually renders — and its known defects

The printed markup is one fragment with two children: an empty `div.hk-user-guide-overlay` and the card `div.hk-user-guide-container` carrying the placement class. The overlay is `pointer-events: none` and carries no handler, so it dims nothing over the page and swallows no clicks — it is decoration. Both halves now compile the same vendored mirror sheet (`HkUserGuide.scss`), so the paint is one source; the card's entry fade (`hi-user-guide-fade-in`, 300ms) ships in that sheet on both sides.

Four things about this component are recorded here as defects rather than features, because a migrating page should not build on them:

- **The placement class list ends in a stray space on the Rust half.** `ClassesBuilder` pushes `class` even when it is `""`, so the Rust card renders `class="hk-user-guide-container hk-user-guide-placement-right "` with a trailing space. Harmless in the DOM, but it means a host cannot match the class attribute exactly; the Vue half drops an empty `class` instead of appending it.
- **`GuidePlacement` disagrees with itself on the Rust side.** The hand-written `Default` impl on `GuideStep` says `Bottom`; the derived default on the enum says `Top`. `#[define_props]` stays out of the disagreement: its default for `steps` is an empty `Vec` and never builds a step, so which one applies depends only on how a host builds the value — `GuideStep::default()` points down, a direct `GuidePlacement::default()` points up. The Vue step type has no placement default at all; `placement` is required on every step.
- **`target` is dead weight.** It is in the public struct and documented as the anchor, and no code path on either half reads it. Anchoring is the host's job.
- **The Rust labels are hard-coded English.** `"Skip"` / `"Next"` / `"Finish"` have no i18n key anywhere in the Rust component; the Vue half reads `hikari::userGuide.skip` / `next` / `finish`, so the labels localize there but not in the crate.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Props** — `UserGuide`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## Accessibility

- The card has **no role and no accessible name**, and nothing in it is announced together: the overlay is a bare `div`, the title a `span`, the description a `div`. A screen reader reaching the card reads three unrelated text runs.
- Nothing traps focus and nothing moves focus into the card when it appears, so a keyboard user may never reach it; and because the overlay is `pointer-events: none`, the page underneath is still fully operable — which is the opposite of what a tour wants.
- Skip / Next / Finish are real `<button>` elements with visible text, so they are the one operable part; on the first step the only buttons are Skip and Next, on the last they are Skip and Finish. The labels localize on the Vue half through the `hikari::userGuide` keys and stay English on the Rust half.
- The progress dots are decorative `div`s with no label and no `aria-current`, so the reader gets no "step 2 of 3" from them; the textual counter (`show_progress`) is the only progress signal a screen reader can hear.

## Related components

- [StepGuide](./step-guide.md) — the replacement: illustrated step cards with real list semantics and an optional done checklist, on both sides.
