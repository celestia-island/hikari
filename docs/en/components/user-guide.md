---
title: UserGuide (legacy)
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide (legacy)

`UserGuide` is the Rust crate's guided-tour overlay: a dimmed full-screen layer plus one tooltip card showing the current step of a scripted onboarding — title, counter, description, a Skip button, Back / Next navigation and a row of progress dots. It keeps existing Rust pages building; new surfaces should use [StepGuide](./step-guide.md) instead.

- This page documents a **legacy migration surface**. It is Rust-only, has no Vue twin, no mirrored stylesheet and no Hikari sheet of its own — its CSS is a string literal inside `display::user_guide`, and its class names come from `hikari_palette`'s `UserGuideClass`, not from a component sheet.
- Nothing about it is anchored: `GuideStep.target` is carried in the struct and **never read** by the render, so the card is `position: fixed` in a corner and `placement` only flips which side the arrow decoration sits on. A tour that must point at an element is the host's own popover plus a step list.
- A sequence of illustrated steps belongs in [StepGuide](./step-guide.md): real `<ol>` semantics, container-query layout and a done checklist, and it renders on both sides.

## Import

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` is a plain function, `UserGuide(UserGuideProps { … })`. `GuideStep` and `GuidePlacement` come from the crate root (`display::user_guide` re-exports both, and `pub use display::*` lifts them); `UserGuideProps` is in the prelude. Inside `rsx!` every prop may be omitted, and the default render is **nothing at all** — `visible` defaults to `true` but `steps` defaults to empty, and an empty list returns an empty vnode.

## Steps, the current index and the clamp

A step is `{ target, title, description, placement }`. Only `title` and `description` are painted; `target` is inert and `placement` (`top` / `bottom` / `left` / `right`) selects the placement class.

`current` is a plain `usize`, and it is **clamped** to the last step before use: pass `99` with three steps and you get the third. That clamp is the only protection — there is no error and no warning — so a host that owns the index must clamp it itself if it wants to know the difference between "last step" and "out of range".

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

The card is fully controlled: it never advances itself. The two buttons call back and that is all.

- **Next / Finish** calls `on_step_change(current + 1)` on every step but the last, and `on_finish(())` on the last one — the label switches to "Finish" and the trailing chevron disappears on that final step.
- **Back** calls `on_step_change(current - 1)` and is simply not rendered on the first step.
- **Skip** is rendered when `skippable` (default `true`) and calls `on_skip(())` unconditionally; it does not hide the guide — the host reacts by flipping `visible` or unmounting.

### What the two flags switch

`show_progress` (default `true`) does two things: it adds the counter (`1 / 3`) next to the title and it renders the dot row — the dots only appear when there is more than one step. `visible: false` or an empty `steps` returns an empty vnode, so "hidden" and "not built yet" are the same DOM.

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

## What the mirror actually renders — and its known defects

The printed markup is one fragment with two children: an empty `div.hk-user-guide-overlay` and the card `div.hk-user-guide-container` carrying the placement class. The overlay is `pointer-events: none` and carries no handler, so it dims nothing over the page and swallows no clicks — it is decoration.

Four things about this component are recorded here as defects rather than features, because a migrating page should not build on them:

- **The placement class list ends in a stray space.** `ClassesBuilder` pushes `class` even when it is `""`, so the container renders `class="hk-user-guide-container hk-user-guide-placement-right "` with a trailing space. Harmless in the DOM, but it means a host cannot match the class attribute exactly.
- **The progress dots never come out round.** `.hk-user-guide-progress-dot` is written with `border-radius: 50%`, but the sheet is a raw CSS string rather than a compiled sheet, so the printed style loses the percentage — the dots are painted as a clipped wedge, not circles.
- **`GuidePlacement` disagrees with itself.** The hand-written `Default` impl says `Bottom`; the derived default says `Top`. Because `#[define_props]` uses the derived one for the props struct's literal default while a hand-built `GuideStep { ..Default::default() }` uses the hand-written one, the same step can point up or down depending on how it was built.
- **`target` is dead weight.** It is in the public struct and documented as the anchor, and no code path reads it. Anchoring is the host's job.

Set `show_progress` to `false` and the "1 / 3" counter disappears along with the dots — the two are one switch, not two.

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

The second card is the clamp and the call-site class in one shot: `current: 5` renders the last step ("Then refine", "Finish", no chevron), `skippable: false` removes the Skip button, and the host class is appended after the placement class — trailing space included.

<!-- api:start -->
## API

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

- The card has **no role and no accessible name**, and nothing in it is announced together: the overlay is a bare `div`, the title is a `span`, the description a `div`. A screen reader reaching the card reads three unrelated text runs.
- Nothing traps focus and nothing moves focus into the card when it appears, so a keyboard user may never reach it; and because the overlay is `pointer-events: none`, the page underneath is still fully operable — which is the opposite of what a tour wants.
- Skip / Next / Finish are real `<button>` elements with visible text, so they are the one operable part; on the first step the only buttons are Skip and Next, on the last they are Skip and Finish.
- The progress dots are decorative `div`s with no label and no `aria-current`, so the reader gets no "step 2 of 3" from them; the textual counter (`show_progress`) is the only progress signal a screen reader can hear.
- The skip and next labels are hard-coded English strings ("Skip", "Next", "Finish") — there is no i18n key anywhere in the component, so a localized page must translate around it or replace it.

## Related components

- [StepGuide](./step-guide.md) — the replacement: illustrated step cards with real list semantics and an optional done checklist, on both sides.
