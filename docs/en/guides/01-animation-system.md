# 01-Animation: the three builders and how they cooperate

## Table of Contents

- [Overview](#overview)
- [Design philosophy](#design-philosophy)
- [Core components](#core-components)
- [How the builders cooperate](#how-the-builders-cooperate)
- [The complete workflow](#the-complete-workflow)
- [Performance](#performance)
- [Usage examples](#usage-examples)
- [Summary](#summary)

## Overview

Hikari's animation system splits motion across three builders that share one vocabulary:

1. **ClassesBuilder** - utility classes for layout and spacing (`hikari-palette`)
2. **StyleStringBuilder** - inline styles built from values computed at render time (`tairitsu_style`, re-exported by `hikari-animation::style` and `hikari-components::style_builder`)
3. **AnimationBuilder** - a browser-side frame loop and state store for values that change every frame (`hikari-animation::builder`)

Each builder owns one output form - a class string, a style string, or a stream of per-frame style writes - and the three compose: a component builds its classes with `ClassesBuilder`, its inline style with `StyleStringBuilder`, and hands the elements it wants to animate to `AnimationBuilder`.

**Note**: `AnimationBuilder`, `AnimationContext` and the `hikari_animation::style` module compile only on `wasm32-unknown-unknown` with the `wasm` feature (`packages/animation/src/lib.rs`). `StyleStringBuilder` and `CssProperty` come from `tairitsu_style`, so they are available on every target through `hikari-components::style_builder`.

## Design philosophy

### Three-layer separation

```mermaid
graph TB
    subgraph "Application layer"
        A[component]
    end

    subgraph "Builder layer"
        B1[ClassesBuilder]
        B2[StyleStringBuilder]
        B3[AnimationBuilder]
    end

    subgraph "Engine layer"
        C1[CSS custom properties]
        C2[CSS transitions]
        C3[requestAnimationFrame]
    end

    subgraph "Render layer"
        D[DOM]
    end

    A --> B1
    A --> B2
    A --> B3

    B1 --> D
    B2 --> D
    B3 --> D

    B2 --> C1
    B3 --> C3
    B3 --> C2
```

### Separation of responsibilities

| Builder | Main responsibility | Output | Typical use |
|---------|----------------------|--------|-------------|
| **ClassesBuilder** | static utility classes | class-name string | layout, spacing, display control |
| **StyleStringBuilder** | CSS declarations computed at render time | inline-style string | overriding, computed values |
| **AnimationBuilder** | frame loop and state store over live elements | style/class writes per frame, plus a stop function | fades, scaling, mouse following |

## Core components

### 1. ClassesBuilder - the utility-class generator

**Role**: builds type-safe utility class names (such as `hk-flex`, `hk-p-4`).

**Properties**:
- compile-time type checking
- enum-driven, so a misspelled class cannot reach the DOM
- the SCSS sheets carry the matching `.hk-*` rules

**API**:

```rust
use hikari_palette::classes::{ClassesBuilder, Display, FlexDirection, Gap};

let classes = ClassesBuilder::new()
    .add(Display::Flex)           // hk-flex
    .add(FlexDirection::Column)   // hk-flex-col
    .add(Gap::Gap4)               // hk-gap-4
    .build();

// Output: "hk-flex hk-flex-col hk-gap-4"
```

`Flex` is the `flex:` shorthand enum (`Flex1`, `Auto`, `None`, `Grow0`, `Grow1`, `Shrink0`, `Shrink1`); the direction comes from `FlexDirection::Column`.

### 2. StyleStringBuilder - the inline-style builder

**Role**: builds type-safe inline styles, including custom properties.

**Properties**:
- typed CSS properties through the `CssProperty` enum (403 W3C standard properties from `tairitsu_style`)
- pixel helper: `add_px(property, u32)` appends `px`
- custom properties: `add_var(name, value)` writes `--name:value`; `add_custom(name, value)` keeps the name as given
- compact output: `build_clean()` joins declarations with `;` and adds no trailing `;`; `build()` ends with one

**API**:

```rust
use hikari_animation::style::{CssProperty, StyleStringBuilder};

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "0")
    .add(CssProperty::Transform, "scale(0.95)")
    .add(CssProperty::TransformOrigin, "top center")
    .build_clean();

// Output: "opacity:0;transform:scale(0.95);transform-origin:top center"
```

### 3. AnimationBuilder - the high-level animation builder

**Role**: declarative animation building with dynamic values, a state store and a frame loop.

**Properties**:
- several elements at once, addressed by name
- dynamic values computed at runtime from `AnimationContext`
- stateful values backed by `AnimationDataStore`
- a `requestAnimationFrame` loop with a throttle and a value cache

**API**:

```rust
use hikari_animation::{AnimationBuilder, AnimationContext};
use hikari_animation::style::CssProperty;

// Static styles
AnimationBuilder::new(&elements)
    .add_style("button", CssProperty::Opacity, "0.8")
    .apply_with_transition("300ms", "ease-in-out");

// Dynamic values (mouse following)
AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .start_animation_loop();
```

`elements` is a `HashMap<String, JsValue>` keyed by the names the builder's closures address (`packages/animation/src/builder/animation.rs`). `apply_with_transition(duration, easing)` first writes `transition: all <duration> <easing>` on each targeted element, then applies the accumulated actions; `start_animation_loop()` returns `Box<dyn FnOnce()>`, the stop function. `start_continuous_animation()` is the same call under its other name.

**Note**: today `AnimationContext` exposes `mouse_x()` and `mouse_y()`, but both are computed from `mouse_x_viewport()` / `mouse_y_viewport()`, which return `0.0` (see the placeholder in `packages/animation/src/context.rs`). Anything that really tracks a pointer has to read the pointer event itself - `Glow` does exactly that and writes `--glow-x` / `--glow-y` from its own handler (`packages/components/src/feedback/glow.rs`).

## How the builders cooperate

### Mechanism one: state drives a style value, CSS owns the transition

**Principle**: a component only changes a value - a style string, or a custom property on the element. A `transition` declaration (inline, or in the sheet that reads the value) does the interpolation; nothing runs per frame in Rust.

```mermaid
sequenceDiagram
    participant C as Component
    participant S as use_signal
    participant M as use_memo
    participant D as DOM

    C->>S: create the state signal
    S->>M: state changes
    M->>M: recompute the style values
    Note over M: Appearing -> ("0", "0.95")<br/>Visible -> ("1", "1")
    M->>D: inline style with<br/>transition: opacity 0.2s ease-in-out,<br/>transform 0.2s ease-in-out
    D->>D: the browser interpolates<br/>opacity: 0 -> 1<br/>scaleY: 0.95 -> 1
```

The portal dropdown (`packages/components/src/portal/render.rs`) is the worked instance. Its state enum is `PortalAnimationState::{Appearing, Visible, Disappearing}` (`packages/components/src/portal/types.rs`); one signal holds the state and one memo turns it into the two values the style needs:

```rust
// packages/components/src/portal/render.rs
let internal_animation_state = use_signal(|| initial_state);

let computed_opacity_scale = use_memo(move || {
    let state = internal_animation_state_for_memo.read();
    let (opacity, scale) = match state {
        PortalAnimationState::Appearing => ("0".to_string(), "0.95".to_string()),
        PortalAnimationState::Visible => ("1".to_string(), "1".to_string()),
        PortalAnimationState::Disappearing => ("0".to_string(), "0.95".to_string()),
    };
    (opacity, scale)
})
.signal()
.clone();
```

and the content style carries the transition itself, written inline:

```rust
format!(
    "{} opacity: {}; transform: scaleY({}); transform-origin: {}; \
     transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out;",
    pos, opacity, scale, transform_origin
)
```

Switching from `Appearing` to `Visible` changes `opacity` from `0` to `1` and `scaleY` from `0.95` to `1`; the `transition` already on the element makes the browser tween it.

The same pattern drives the icon-button-group slider (`packages/components/src/basic/icon_button_group.rs` writes `--hk-icon-group-active-index:<n>` through `thumb_style()`), where the sheet turns the index into a position and declares the transition:

```scss
// packages/components/src/styles/vue-mirror/components/HkIconButtonGroup.scss
.hk-icon-group-slider-thumb {
  transform: translateX(
    calc(
      var(--hk-icon-group-active-index, 0) *
        (var(--hk-icon-group-item-size) + var(--hk-icon-group-slider-gap))
    )
  );
  transition: transform var(--duration-short, 0.15s) ease;
}
```

### Mechanism two: AnimationBuilder's three modes

#### Mode A: static animation (one-shot)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant E as elements
    participant D as DOM

    C->>A: AnimationBuilder::new(&elements)
    A->>A: accumulate actions<br/>(static styles, classes)
    C->>A: apply() / apply_with_transition()
    A->>E: walk every element named in the actions
    E->>D: add the classes through class_list()
    Note over D: style values are evaluated (see the note below)
    Note over D: apply_with_transition() writes transition: all <duration> <easing> first
```

**Code example**:
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("content", "hk-flex")
    .apply_with_transition("200ms", "ease-in-out");
```

**Note**: `apply()` and `apply_with_transition()` evaluate every `Style` action but add the value to a *clone* of the element's `StyleBuilder` (`builder.clone().add(*prop, &value_str)`, `packages/animation/src/builder/animation.rs`), and that clone is dropped - the style values do not reach the element today. The `Class` branch does land (`class_list().add_1`), and `apply_with_transition()` writes its `transition` declaration through a plain `StyleBuilder` chain. `start_animation_loop()` builds and applies its own `StyleBuilder`, so the loop path writes styles.

#### Mode B: dynamic values (computed every frame)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant F as closure
    participant D as DOM
    participant T as requestAnimationFrame

    C->>A: AnimationBuilder::new(&elements)
    A->>A: accumulate dynamic-value actions
    C->>A: start_animation_loop()
    A->>F: build the frame closure
    F->>T: request the first frame
    loop every frame
        T->>F: run the closure
        F->>F: evaluate the dynamic values<br/>from AnimationContext
        Note over F: reads element size, delta time,<br/>the state store ...
        F->>D: write the changed styles
        F->>T: request the next frame
    end
    Note over A: returns the stop function
```

**Code example**:
```rust
AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .add_style_dynamic("glow", CssProperty::BoxShadow, |ctx| {
        let time = ctx.now() / 1000.0;
        let hue = (time * 60.0) % 360.0;
        format!("0 0 12px hsla({}, 70%, 50%, 0.5)", hue)
    })
    .start_animation_loop();
```

#### Mode C: state machine (with a state store)

```mermaid
sequenceDiagram
    participant C as Component
    participant S as AnimationDataStore
    participant A as AnimationBuilder
    participant F as closure
    participant D as DOM
    participant T as requestAnimationFrame

    A->>S: hold the state store
    Note over S: angle: 0.0<br/>direction: 1
    A->>A: accumulate stateful actions
    C->>A: start_animation_loop()
    A->>F: build the frame closure
    loop every frame
        T->>F: run the closure
        F->>F: read the state (get_f64) and<br/>write it back (add_f64)
        Note over F: computes the new value
        F->>D: write the style
        F->>T: request the next frame
    end
```

**Code example**:
```rust
use hikari_animation::AnimationDataStore;

let mut state = AnimationDataStore::new();
state.set_f64("angle", 0.0);
state.set_i32("direction", 1);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        // advance the angle
        let delta = ctx.delta_seconds() * 60.0;
        state.add_f64("angle", delta);

        // read the angle and compute the position
        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Mechanism three: throttling

```mermaid
sequenceDiagram
    participant T as timeline
    participant R as requestAnimationFrame
    participant C as closure
    participant D as DOM

    Note over T,D: target 60fps (~16.67ms)
    loop on every frame
        R->>C: run the closure
        C->>C: compute time_since_last_update
        alt update interval < 16.67ms
            C->>C: skip this frame<br/>(throttled)
            C->>R: request the next frame
        else update interval >= 16.67ms
            C->>D: write the changed styles
            C->>C: record the update time
            C->>R: request the next frame
        end
    end
```

**The real throttle** lives inside `AnimationBuilder::start_animation_loop` (`packages/animation/src/builder/animation.rs`):

```rust
const THROTTLE_MS: f64 = 16.67;

let current_time = window.performance().map(|p| p.now()).unwrap_or(0.0);
let time_since_last_update = current_time - timing_ref.2;

if time_since_last_update < THROTTLE_MS {
    timing_ref.1 = current_time;
    // still schedule the next frame
    if let Some(callback) = &*f.borrow() {
        let _ = web_sys::window().and_then(|w| w.request_animation_frame(callback).ok());
    }
    return;
}
```

The crate also ships standalone `debounce(manager, delay, callback)` and `throttle(manager, interval, callback)` helpers over `TimerManager` (`packages/animation/src/timer.rs`) for work that must not run on every call.

### Mechanism four: the value cache skips redundant DOM writes

```mermaid
sequenceDiagram
    participant F as closure
    participant C as cached_values
    participant D as DOM

    Note over C: HashMap<element_name,<br/>HashMap<CssProperty, String>>

    loop every frame
        F->>F: evaluate the new value
        alt the cached value matches
            F->>C: look up the property
            C-->>F: same value
            Note over F: no DOM write this frame
        else the value changed
            F->>D: write the style
            F->>C: store the new value
        end
    end
```

**The real cache** (`packages/animation/src/builder/animation.rs`):

```rust
let cached_values: Rc<RefCell<HashMap<String, HashMap<CssProperty, String>>>> =
    Rc::new(RefCell::new(HashMap::new()));

// per element, inside the frame loop
let element_cache = cached_ref.entry(element_name.clone()).or_default();
let new_value = value.evaluate(&ctx, &mut state);
if element_cache.get(prop) != Some(&new_value) {
    new_styles.push((*prop, new_value.clone()));
    element_cache.insert(*prop, new_value);
}
// the collected pairs go through one StyleBuilder pass
```

## The complete workflow

### Scenario: the portal dropdown fade-in

```mermaid
sequenceDiagram
    participant U as user
    participant P as portal
    participant S as PortalAnimationState
    participant D as DOM
    participant B as CSS engine

    U->>P: open the dropdown
    P->>S: use_signal(PortalAnimationState::Appearing)
    Note over S: opacity "0"<br/>scaleY "0.95"

    P->>D: render overlay and content
    Note over D: style carries opacity 0 and scaleY(0.95)<br/>plus transition: opacity 0.2s ease-in-out, transform 0.2s ease-in-out

    P->>P: use_effect runs
    P->>P: request_animation_frame schedules the flip

    Note over D: next frame
    P->>S: set(PortalAnimationState::Visible)
    Note over S: opacity "1"<br/>scaleY "1"
    P->>D: the memo recomputes the inline style
    D->>B: the computed opacity/transform changed
    B->>B: CSS transition interpolates
    Note over B: opacity: 0 -> 1<br/>scaleY: 0.95 -> 1<br/>0.2s ease-in-out

    U->>P: close the dropdown
    P->>S: set(PortalAnimationState::Disappearing)
    P->>P: set_timeout(remove_entry, 200)
    Note over D: the entry is removed after 200ms
```

`use_animated_portal_entry` (`packages/components/src/portal/render.rs`) owns the whole cycle: `Appearing` -> one `request_animation_frame` hop -> `Visible`, and on `Disappearing` a `set_timeout(..., 200)` removes the entry. The 200ms matches the `0.2s` transition written into the content style.

### Scenario: a complex state-machine animation (rotating background)

```mermaid
sequenceDiagram
    participant S as AnimationDataStore
    participant A as AnimationBuilder
    participant C as closure
    participant T as rAF
    participant D as DOM

    Note over S: initial state<br/>angle: 0.0

    A->>A: accumulate stateful actions
    A->>A: start_animation_loop()

    Note over C: register the frame closure

    loop frame 1
        T->>C: run the closure
        C->>C: compute delta_seconds
        Note over C: 16.67ms -> 0.01667s

        C->>S: add_f64("angle", delta)
        Note over S: 0.0 + 0.01667 * 60 = 1.0

        C->>S: get_f64("angle", 0.0)
        Note over S: angle: 1.0

        C->>D: write background-position
        Note over D: 55.4% 58.4%

        C->>T: requestAnimationFrame
    end

    loop frame 2
        T->>C: run the closure
        C->>C: compute delta_seconds
        Note over C: 0.01667s

        C->>S: add_f64("angle", delta)
        Note over S: 1.0 + 1.0 = 2.0

        C->>D: write background-position
        Note over D: 45.8% 59.1%
    end

    Note over C: keeps running ... every frame advances the stored angle
```

`x = 50 + 10 * cos(angle)` and `y = 50 + 10 * sin(angle)` are evaluated in radians, so the sample's `angle` advances one radian per 16.67ms frame and the position is `55.4% 58.4%` after the first frame and `45.8% 59.1%` after the second.

## Performance

### 1. Throttling

**Principle**: cap the update rate so the loop never runs more than once per 16.67ms.

```
target frame time: 16.67ms (~60fps)
minimum interval:  16.67ms
actual update:     only when time_since_last_update >= 16.67ms
```

**Effect**:
- fewer repaints (reflows)
- lower CPU use
- the shortened frames still schedule the next frame, so the loop never stalls

### 2. Value caching

**Principle**: compare the new value with the cached one and only write when it changed.

```
compute the value -> look up the cache -> different?
                                        | same
                                        v
                                     skip
```

**Effect**:
- no redundant DOM writes
- fewer browser reflows
- smoother animation on long loops

### 3. CSS custom properties

**Principle**: let the browser interpolate. Write a custom property (or a declaration) and let the sheet's `transition` do the tweening.

```
--hk-icon-group-active-index: 1
  -> transform: translateX(calc(var(--hk-icon-group-active-index) * (item-size + slider-gap)))
  -> transition: transform var(--duration-short, 0.15s) ease
```

**Effect**:
- opacity and transform transitions are compositor work, not layout work
- no per-frame JavaScript is needed for the tween
- the values are re-tuned from one token (`--hk-pop-in-duration`, `--duration-short`, ...) without touching the components

**Two token namespaces**: `--hk-*` is component-local — a component writes it and its own sheet reads it back (`--hk-icon-group-active-index` above), and a sheet may seed one from the theme (`--hk-badge-bg: var(--hi-color-bg-subtle)` in `HkBadge.scss`). The theme's own tokens are spelled `--hi-*` and live in `packages/theme/styles/base.scss` (`--hi-color-*`) and `packages/theme/styles/foundation.scss` (`--hi-spacing-*`); the theme never reads a `--hk-*` value.

## Usage examples

### Example 1: fade in and out (inline transition)

```rust
// trimmed from use_animated_portal_entry (packages/components/src/portal/render.rs)
// `request_animation_frame` comes from hikari-components' platform module,
// which picks the web/wit/stub backend for the target.
let state = use_signal(|| PortalAnimationState::Appearing);

let state_for_effect = state.clone();
use_effect(move || {
    if state_for_effect.get() == PortalAnimationState::Appearing {
        let next = state_for_effect.clone();
        request_animation_frame(move || next.set(PortalAnimationState::Visible));
    }
});

let state_for_memo = state.clone();
let style = use_memo(move || {
    let (opacity, scale) = match state_for_memo.get() {
        PortalAnimationState::Appearing => ("0", "0.95"),
        PortalAnimationState::Visible => ("1", "1"),
        PortalAnimationState::Disappearing => ("0", "0.95"),
    };
    StyleStringBuilder::new()
        .add(CssProperty::Opacity, opacity)
        .add(CssProperty::Transform, &format!("scaleY({scale})"))
        .add(CssProperty::Transition, "opacity 0.2s ease-in-out, transform 0.2s ease-in-out")
        .build_clean()
});

// then read it into the element: style: style.read()
```

```scss
// the sheet's own transition is what makes the value change animate
.dropdown-overlay {
  transition: opacity 0.2s ease-in-out;
}
```

### Example 2: mouse following (dynamic values)

```rust
let mut elements = HashMap::new();
elements.insert("button".to_string(), button_element);

AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .start_animation_loop();
```

Remember the caveat from [Core components](#core-components): `mouse_x()` and `mouse_y()` read the pointer through `mouse_x_viewport()` / `mouse_y_viewport()`, which return `0.0` today. A pointer-tracking effect in this tree reads the event itself and writes a custom property - see `Glow` (`packages/components/src/feedback/glow.rs`).

### Example 3: rotating gradient (state machine)

```rust
let mut state = AnimationDataStore::new();
state.set_f64("angle", 0.0);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        let delta = ctx.delta_seconds() * 60.0;
        state.add_f64("angle", delta);

        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Example 4: putting the three together

```rust
// 1. ClassesBuilder builds the base layout
let base_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Column)
    .add(Gap::Gap4)
    .build();

// 2. StyleStringBuilder adds the dynamic style
let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, if is_visible.get() { "1" } else { "0" })
    .add(CssProperty::Transform, if is_visible.get() { "scale(1)" } else { "scale(0.95)" })
    .add(CssProperty::Transition, "opacity 0.2s ease-in-out, transform 0.2s ease-in-out")
    .build_clean();

// 3. use_memo switches the classes reactively
let full_classes = use_memo(move || {
    format!("{} {}", base_classes, if is_visible.get() { "hk-flex-row" } else { "hk-flex-col" })
});

// 4. render
rsx! {
    div { class: full_classes, style: style,
        "content"
    }
}
```

## Summary

Hikari's three-builder animation stack delivers:

1. **Separation of responsibilities** - each builder owns one output form
2. **Type safety** - class names and CSS properties are enums, not strings
3. **Performance** - throttling, a value cache, and CSS transitions instead of per-frame work
4. **Range** - from a one-shot style write to a stateful frame loop

This keeps component code short while leaving the tweening to the browser.
