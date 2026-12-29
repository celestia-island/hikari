# 01-Animation System Architecture: the Three-Builder Mechanism

## Table of Contents

- [Overview](#overview)
- [Design Philosophy](#design-philosophy)
- [Core Components](#core-components)
- [How the Builders Work Together](#how-the-builders-work-together)
- [Complete Workflow](#complete-workflow)
- [Performance Optimizations](#performance-optimizations)
- [Usage Examples](#usage-examples)

## Overview

The Hikari animation system uses a **three-builder coordinated architecture** that delivers fine-grained animation control comparable to GSAP. This architecture separates the three dimensions of animation:

1. **ClassesBuilder** - utility classes for layout and spacing
2. **StyleStringBuilder** - inline styles for dynamic styling
3. **AnimationBuilder** - high-level control of timelines and state machines

Each of these three components has its own responsibility and works with the others through carefully designed interfaces, covering everything from simple transitions to complex state machines.

## Design Philosophy

### Three-Layer Architecture

```mermaid
graph TB
    subgraph "Application Layer"
        A[Component]
    end

    subgraph "Builder Layer"
        B1[ClassesBuilder]
        B2[StyleStringBuilder]
        B3[AnimationBuilder]
    end

    subgraph "Engine Layer"
        C1[CSS Variables]
        C2[CSS Transitions]
        C3[requestAnimationFrame]
    end

    subgraph "Render Layer"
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

### Separation of Responsibilities

| Builder | Primary responsibility | Output | Use cases |
|---------|-----------|------|----------|
| **ClassesBuilder** | Static utility classes | Class-name string | Layout, spacing, display control |
| **StyleStringBuilder** | Dynamic CSS styles | Inline style string | Overriding global styles, dynamically computed values |
| **AnimationBuilder** | Timelines and state machines | Animation closures / state updates | Fade in/out, scaling, mouse following |

## Core Components

### 1. ClassesBuilder - Utility Class Generator

**Purpose**: generate type-safe utility class names (for example `hi-flex`, `hi-p-4`)

**Features**:
- Compile-time type checking
- Enum-driven to prevent typos
- Predefined SCSS class mapping

**API**:
```rust
use hikari_palette::classes::{ClassesBuilder, Display, Flex, Gap};

let classes = ClassesBuilder::new()
    .add(Display::Flex)           // .hi-flex
    .add(Flex::FlexCol)          // .hi-flex-col
    .add(Gap::Gap4)             // .hi-gap-4
    .build();

// Output: "hi-flex hi-flex-col hi-gap-4"
```

### 2. StyleStringBuilder - Dynamic Style Builder

**Purpose**: generate type-safe inline styles (with CSS variable support)

**Features**:
- Type-safe CSS properties (the `CssProperty` enum)
- Automatic pixel-value conversion (`add_px`)
- CSS variable support
- Compact output (`build_clean`)

**API**:
```rust
use hikari_animation::style::{StyleStringBuilder, CssProperty};

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .add(CssProperty::TransformOrigin, "top center")
    .build_clean();

// Output: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
```

### 3. AnimationBuilder - High-Level Animation Builder

**Purpose**: declarative animation construction with support for dynamic values, state machines, and timelines

**Features**:
- Control multiple elements at once
- Runtime computation of dynamic values
- State-machine mode
- requestAnimationFrame loop
- Debounce and throttling optimizations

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

## How the Builders Work Together

### Mechanism 1: CSS Variable-Driven Animation

**Principle**: toggling a class changes CSS variable values, and CSS transitions handle the interpolation automatically

```mermaid
sequenceDiagram
    participant C as Component
    participant S as use_signal
    participant M as use_memo
    participant D as DOM

    C->>S: Create is_visible signal
    S->>M: Watch is_visible changes
    M->>M: Generate dynamic class
    Note over M: .hi-dropdown-hidden<br/>or .hi-dropdown-visible
    M->>D: Update class attribute
    D->>D: CSS transition<br/>opacity: 0→1<br/>scale: 0.95→1.0
    Note over D: Handled automatically by the browser<br/>200ms ease-in-out
```

**Implementation example**:

```scss
// dropdown.scss
.hi-dropdown-hidden {
  --hi-dropdown-opacity: 0;
  --hi-dropdown-scale: 0.95;
}

.hi-dropdown-visible {
  --hi-dropdown-opacity: 1;
  --hi-dropdown-scale: 1.0;
}
```

```rust
// mod.rs
let dropdown_classes = use_memo(move || {
    let base = ClassesBuilder::new()
        .add(DropdownClass::Dropdown)
        .build();

    if *is_visible.read() {
        format!("{} hi-dropdown-visible", base)
    } else {
        format!("{} hi-dropdown-hidden", base)
    }
});

let content_style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();
```

### Mechanism 2: The Three Modes of AnimationBuilder

#### Mode A: Static animation (one-shot)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant E as Elements
    participant D as DOM

    C->>A: Create AnimationBuilder
    A->>A: Accumulate actions<br/>(static styles, classes)
    C->>A: Call apply()
    A->>E: Iterate over all elements
    E->>D: Apply styles and classes
    Note over D: Static values take effect immediately
    Note over D: CSS transition handles the animation
```

**Code example**:
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### Mode B: Dynamic values (computed every frame)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant F as Closure
    participant D as DOM
    participant T as requestAnimationFrame

    C->>A: Create AnimationBuilder
    A->>A: Accumulate dynamic-value actions
    C->>A: Call start_animation_loop()
    A->>F: Create animation loop closure
    F->>T: Register callback
    loop Every frame
        T->>F: Call closure
        F->>F: Compute dynamic values<br/>Access AnimationContext
        Note over F: Read mouse position,<br/>time delta, etc.
        F->>D: Update DOM styles
        F->>T: Request next frame
    end
    Note over A: Return stop function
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
        let time = ctx.elapsed_ms() / 1000.0;
        let hue = (time * 60.0) % 360.0;
        format!("0 0 12px hsla({}, 70%, 50%, 0.5)", hue)
    })
    .start_animation_loop();
```

#### Mode C: State machine (with state variables)

```mermaid
sequenceDiagram
    participant S as AnimationState
    participant A as AnimationBuilder
    participant F as Closure
    participant D as DOM
    participant T as requestAnimationFrame

    A->>S: Create state container
    Note over S: angle: 0.0<br/>direction: 1
    A->>A: Accumulate stateful actions
    C->>A: Call start_animation_loop()
    A->>F: Create animation loop
    loop Every frame
        T->>F: Call closure
        F->>F: Read state (read)
        Note over F: Compute new value<br/>Update state (write)
        F->>D: Apply styles
        F->>T: Request next frame
    end
```

**Code example**:
```rust
let mut state = AnimationState::new();
state.set_f64("angle", 0.0);
state.set_i32("direction", 1);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        // Update angle
        let delta = ctx.delta_seconds() * 60.0;
        state.add_f64("angle", delta);

        // Read angle and compute position
        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Mechanism 3: Debounce and Throttling Optimizations

```mermaid
sequenceDiagram
    participant T as Timeline
    participant R as requestAnimationFrame
    participant C as Closure
    participant D as DOM

    Note over T,D: Target: 60fps (~16.67ms)
    loop On each trigger
        R->>C: Execute closure
        C->>C: Compute time_since_last_update
        alt Update interval < 16.67ms
            C->>C: Skip this frame<br/>(throttled)
            C->>R: Request next frame
        else Update interval >= 16.67ms
            C->>D: Update DOM styles
            C->>C: Record last update time
            C->>R: Request next frame
        end
    end
```

**Performance optimization implementation**:
```rust
const THROTTLE_MS: f64 = 16.67; // ~60fps

let animation_closure = Closure::wrap(Box::new(move || {
    let current_time = window.performance().map(|p| p.now()).unwrap_or(0.0);
    let time_since_last_update = current_time - previous_time;

    // Throttle: update only after enough time has passed
    if time_since_last_update < THROTTLE_MS {
        // Skip this frame
        return;
    }

    // Update DOM
    update_dom_styles();

    // Record the time
    previous_time = current_time;
}));

window.request_animation_frame(&animation_closure)?;
```

### Mechanism 4: Value Caching to Avoid Unnecessary DOM Updates

```mermaid
sequenceDiagram
    participant C as cached_values
    participant F as Closure
    participant D as DOM

    Note over C: HashMap<element_name,<br/>HashMap<property, value>>

    loop Every frame
        F->>F: Compute new value
        alt Value unchanged
            F->>C: Check cache
            C-->>F: Same value
            Note over F: Skip DOM update
        else Value changed
            F->>D: Update DOM styles
            F->>C: Update cache
        end
    end
```

**Implementation example**:
```rust
let cached_values: Rc<RefCell<HashMap<String, HashMap<CssProperty, String>>>> =
    Rc::new(RefCell::new(HashMap::new()));

// Inside the animation loop
let new_value = compute_value(&ctx, &mut state);
let element_cache = cached_values.borrow();
let cached = element_cache.get(element_name)?.get(property);

if cached.as_ref() != Some(&new_value) {
    // Update the DOM only if the value actually changed
    element.style().set_property(property.as_str(), &new_value);
    element_cache.borrow_mut()
        .entry(element_name.to_string())
        .or_insert_with(HashMap::new)
        .insert(property, new_value);
}
```

## Complete Workflow

### Scenario: Dropdown fade-in animation

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant S as Signal System
    participant M as use_memo
    participant D as DOM
    participant B as CSS Engine

    U->>C: Trigger Dropdown open
    C->>S: is_visible.set(false)
    Note over S: Initial state

    C->>D: Render element
    Note over D: class="hi-dropdown hi-dropdown-hidden"<br/>style="opacity:var(--hi-dropdown-opacity);..."

    D->>B: Apply CSS rules
    Note over B: .hi-dropdown-hidden {<br/>  --hi-dropdown-opacity: 0;<br/>  --hi-dropdown-scale: 0.95;<br/>}

    C->>C: use_effect executes
    C->>C: Register requestAnimationFrame

    Note over D: Frame 1
    D->>S: Callback fires
    S->>S: is_visible.set(true)
    Note over S: State update

    S->>M: Notify use_memo
    M->>M: Recompute class
    Note over M: is_visible=true<br/>→ .hi-dropdown-visible

    M->>D: Update class attribute
    D->>D: class="hi-dropdown hi-dropdown-visible"

    D->>B: CSS variable values change
    Note over B: .hi-dropdown-visible {<br/>  --hi-dropdown-opacity: 1;<br/>  --hi-dropdown-scale: 1.0;<br/>}

    B->>B: CSS transition runs
    Note over B: opacity: 0 → 1<br/>scale: 0.95 → 1.0<br/>duration: 200ms<br/>easing: ease-in-out

    Note over D: Frame 2-N
    B-->>U: Animation complete
```

### Scenario: Complex state-machine animation (rotating background)

```mermaid
sequenceDiagram
    participant S as AnimationState
    participant A as AnimationBuilder
    participant C as Closure
    participant T as RAF
    participant D as DOM

    Note over S: Initial state<br/>angle: 0.0

    A->>A: Accumulate stateful actions
    A->>A: start_animation_loop()

    Note over C: Register animation loop

    loop Frame 1
        T->>C: Call closure
        C->>S: state.read()
        Note over S: angle: 0.0

        C->>C: Compute delta_time
        Note over C: 16.67ms → 0.01667s

        C->>C: Compute new angle
        Note over C: 0.0 + 0.01667 * 60 = 1.0

        C->>S: state.write()
        Note over S: angle: 1.0

        C->>D: Update background-position
        Note over D: 51.7% 50.0%

        C->>T: requestAnimationFrame
    end

    loop Frame 2
        T->>C: Call closure
        C->>S: state.read()
        Note over S: angle: 1.0

        C->>C: Compute delta_time
        Note over C: 0.01667s

        C->>C: Compute new angle
        Note over C: 1.0 + 1.0 = 2.0

        C->>D: Update background-position
        Note over D: 52.5% 50.0%
    end

    Note over C: Keeps running...<br/>Each frame is computed incrementally<br/>from the previous frame, with no accumulated error
```

## Performance Optimizations

### 1. Throttling

**Principle**: limit the update frequency to avoid unnecessary DOM operations

```
Target frame rate: 60fps
Minimum interval: 16.67ms
Actual update: only when time_since_last_update >= 16.67ms
```

**Effects**:
- Fewer repaints (reflows)
- Lower CPU usage
- Keep the visual experience smooth

### 2. Value Caching

**Principle**: compare the old and new values and update the DOM only when the value changes

```
Compute every frame → Check cache → Value changed? → Update DOM → Update cache
                                    ↓ Same value
                                      Skip
```

**Effects**:
- Avoid redundant DOM operations
- Reduce browser reflows
- Improve animation performance

### 3. CSS Variables

**Principle**: toggle classes to change CSS variables, letting the browser's CSS engine handle the transition

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**Effects**:
- CSS transitions are GPU-accelerated
- No JavaScript animation loop required
- Very small performance overhead

## Usage Examples

### Example 1: Fade in/out (CSS variable mode)

```rust
let is_visible = use_signal(|| false);

use_effect(move || {
    if *is_visible.read() {
        let _ = web_sys::window()
            .unwrap()
            .request_animation_frame(Closure::once_into_js(move || {
                // Start the animation on the next frame
            }));
    }
});

let classes = use_memo(move || {
    format!("hi-dropdown {}", if *is_visible.read() {
        "hi-dropdown-visible"
    } else {
        "hi-dropdown-hidden"
    }
});

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();
```

```scss
.hi-dropdown-hidden {
  --hi-dropdown-opacity: 0;
  --hi-dropdown-scale: 0.95;
}

.hi-dropdown-visible {
  --hi-dropdown-opacity: 1;
  --hi-dropdown-scale: 1.0;
}
```

### Example 2: Mouse following (dynamic value mode)

```rust
let mut elements = HashMap::new();
elements.insert("button", button_element);

AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .start_animation_loop();
```

### Example 3: Rotating gradient (state-machine mode)

```rust
let mut state = AnimationState::new();
state.set_f64("angle", 0.0);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        let delta = ctx.delta_seconds() * 60.0; // 60 degrees per second
        state.add_f64("angle", delta);

        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Example 4: Combining the builders

```rust
// 1. ClassesBuilder generates the base layout
let base_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Flex::FlexCol)
    .add(Gap::Gap4)
    .build();

// 2. StyleStringBuilder adds dynamic styles
let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();

// 3. use_memo switches the class dynamically
let full_classes = use_memo(move || {
    format!("{} {}", base_classes, if *is_visible.read() {
        "hi-dropdown-visible"
    } else {
        "hi-dropdown-hidden"
    })
});

// 4. Render
rsx! {
    div {
        class: "{full_classes}",
        style: "{style}",
        "Content"
    }
}
```

## Summary

The three-builder coordination of the Hikari animation system delivers:

1. **Separation of responsibilities**: each Builder owns a specific domain
2. **Type safety**: compile-time checking with zero runtime overhead
3. **Performance optimizations**: throttling, caching, and CSS variables
4. **Flexibility**: full coverage from simple transitions to complex state machines

This architecture keeps the code concise while providing GSAP-grade fine-grained control, making it an elegant solution for modern front-end animation.
