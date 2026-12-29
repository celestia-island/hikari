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
    subgraph "应用层"
        A[组件]
    end

    subgraph "Builder 层"
        B1[ClassesBuilder]
        B2[StyleStringBuilder]
        B3[AnimationBuilder]
    end

    subgraph "引擎层"
        C1[CSS 变量]
        C2[CSS Transitions]
        C3[requestAnimationFrame]
    end

    subgraph "渲染层"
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

// 输出: "hi-flex hi-flex-col hi-gap-4"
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

// 输出: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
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

// 静态样式
AnimationBuilder::new(&elements)
    .add_style("button", CssProperty::Opacity, "0.8")
    .apply_with_transition("300ms", "ease-in-out");

// 动态值（鼠标跟随）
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
    participant C as 组件
    participant S as use_signal
    participant M as use_memo
    participant D as DOM

    C->>S: 创建 is_visible 信号
    S->>M: 监听 is_visible 变化
    M->>M: 生成动态 class
    Note over M: .hi-dropdown-hidden<br/>或 .hi-dropdown-visible
    M->>D: 更新 class 属性
    D->>D: CSS transition<br/>opacity: 0→1<br/>scale: 0.95→1.0
    Note over D: 浏览器自动处理<br/>200ms ease-in-out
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
    participant C as 组件
    participant A as AnimationBuilder
    participant E as Elements
    participant D as DOM

    C->>A: 创建 AnimationBuilder
    A->>A: 累积动作<br/>(静态样式、类)
    C->>A: 调用 apply()
    A->>E: 遍历所有元素
    E->>D: 应用样式和类
    Note over D: 静态值立即生效
    Note over D: CSS transition 处理动画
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
    participant C as 组件
    participant A as AnimationBuilder
    participant F as 闭包
    participant D as DOM
    participant T as requestAnimationFrame

    C->>A: 创建 AnimationBuilder
    A->>A: 累积动态值动作
    C->>A: 调用 start_animation_loop()
    A->>F: 创建动画循环闭包
    F->>T: 注册回调
    loop 每帧执行
        T->>F: 调用闭包
        F->>F: 计算动态值<br/>访问 AnimationContext
        Note over F: 读取鼠标位置、<br/>时间增量等
        F->>D: 更新 DOM 样式
        F->>T: 请求下一帧
    end
    Note over A: 返回 stop 函数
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
    participant F as 闭包
    participant D as DOM
    participant T as requestAnimationFrame

    A->>S: 创建状态容器
    Note over S: angle: 0.0<br/>direction: 1
    A->>A: 累积状态ful 动作
    C->>A: 调用 start_animation_loop()
    A->>F: 创建动画循环
    loop 每帧执行
        T->>F: 调用闭包
        F->>F: 读取状态 (read)
        Note over F: 计算新值<br/>更新状态 (write)
        F->>D: 应用样式
        F->>T: 请求下一帧
    end
```

**Code example**:
```rust
let mut state = AnimationState::new();
state.set_f64("angle", 0.0);
state.set_i32("direction", 1);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        // 更新角度
        let delta = ctx.delta_seconds() * 60.0;
        state.add_f64("angle", delta);

        // 读取角度并计算位置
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
    participant T as 时间线
    participant R as requestAnimationFrame
    participant C as 闭包
    participant D as DOM

    Note over T,D: 目标: 60fps (~16.67ms)
    loop 每次触发
        R->>C: 执行闭包
        C->>C: 计算 time_since_last_update
        alt 更新间隔 < 16.67ms
            C->>C: 跳过此帧<br/>（节流）
            C->>R: 继续请求下一帧
        else 更新间隔 >= 16.67ms
            C->>D: 更新 DOM 样式
            C->>C: 记录最后更新时间
            C->>R: 继续请求下一帧
        end
    end
```

**Performance optimization implementation**:
```rust
const THROTTLE_MS: f64 = 16.67; // ~60fps

let animation_closure = Closure::wrap(Box::new(move || {
    let current_time = window.performance().map(|p| p.now()).unwrap_or(0.0);
    let time_since_last_update = current_time - previous_time;

    // 节流：只在足够时间过去后才更新
    if time_since_last_update < THROTTLE_MS {
        // 跳过此帧
        return;
    }

    // 更新 DOM
    update_dom_styles();

    // 记录时间
    previous_time = current_time;
}));

window.request_animation_frame(&animation_closure)?;
```

### Mechanism 4: Value Caching to Avoid Unnecessary DOM Updates

```mermaid
sequenceDiagram
    participant C as cached_values
    participant F as 闭包
    participant D as DOM

    Note over C: HashMap<element_name,<br/>HashMap<property, value>>

    loop 每帧执行
        F->>F: 计算新值
        alt 值未变化
            F->>C: 检查缓存
            C-->>F: 值相同
            Note over F: 跳过 DOM 更新
        else 值变化
            F->>D: 更新 DOM 样式
            F->>C: 更新缓存
        end
    end
```

**Implementation example**:
```rust
let cached_values: Rc<RefCell<HashMap<String, HashMap<CssProperty, String>>>> =
    Rc::new(RefCell::new(HashMap::new()));

// 在动画循环中
let new_value = compute_value(&ctx, &mut state);
let element_cache = cached_values.borrow();
let cached = element_cache.get(element_name)?.get(property);

if cached.as_ref() != Some(&new_value) {
    // 值确实变化了，才更新 DOM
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
    participant U as 用户
    participant C as 组件
    participant S as 信号系统
    participant M as use_memo
    participant D as DOM
    participant B as CSS 引擎

    U->>C: 触发 Dropdown 打开
    C->>S: is_visible.set(false)
    Note over S: 初始状态

    C->>D: 渲染元素
    Note over D: class="hi-dropdown hi-dropdown-hidden"<br/>style="opacity:var(--hi-dropdown-opacity);..."

    D->>B: 应用 CSS 规则
    Note over B: .hi-dropdown-hidden {<br/>  --hi-dropdown-opacity: 0;<br/>  --hi-dropdown-scale: 0.95;<br/>}

    C->>C: use_effect 执行
    C->>C: requestAnimationFrame 注册

    Note over D: 第 1 帧
    D->>S: 回调触发
    S->>S: is_visible.set(true)
    Note over S: 状态更新

    S->>M: 通知 use_memo
    M->>M: 重新计算 class
    Note over M: is_visible=true<br/>→ .hi-dropdown-visible

    M->>D: 更新 class 属性
    D->>D: class="hi-dropdown hi-dropdown-visible"

    D->>B: CSS 变量值变化
    Note over B: .hi-dropdown-visible {<br/>  --hi-dropdown-opacity: 1;<br/>  --hi-dropdown-scale: 1.0;<br/>}

    B->>B: CSS transition 处理
    Note over B: opacity: 0 → 1<br/>scale: 0.95 → 1.0<br/>duration: 200ms<br/>easing: ease-in-out

    Note over D: 第 2-N 帧
    B-->>U: 动画完成
```

### Scenario: Complex state-machine animation (rotating background)

```mermaid
sequenceDiagram
    participant S as AnimationState
    participant A as AnimationBuilder
    participant C as 闭包
    participant T as RAF
    participant D as DOM

    Note over S: 初始状态<br/>angle: 0.0

    A->>A: 累积状态ful 动作
    A->>A: start_animation_loop()

    Note over C: 注册动画循环

    loop 第 1 帧
        T->>C: 调用闭包
        C->>S: state.read()
        Note over S: angle: 0.0

        C->>C: 计算 delta_time
        Note over C: 16.67ms → 0.01667s

        C->>C: 计算新角度
        Note over C: 0.0 + 0.01667 * 60 = 1.0

        C->>S: state.write()
        Note over S: angle: 1.0

        C->>D: 更新 background-position
        Note over D: 51.7% 50.0%

        C->>T: requestAnimationFrame
    end

    loop 第 2 帧
        T->>C: 调用闭包
        C->>S: state.read()
        Note over S: angle: 1.0

        C->>C: 计算 delta_time
        Note over C: 0.01667s

        C->>C: 计算新角度
        Note over C: 1.0 + 1.0 = 2.0

        C->>D: 更新 background-position
        Note over D: 52.5% 50.0%
    end

    Note over C: 持续运行...<br/>每一帧都基于上一帧<br/>增量计算，无累积误差
```

## Performance Optimizations

### 1. Throttling

**Principle**: limit the update frequency to avoid unnecessary DOM operations

```
目标帧率：60fps
最小间隔：16.67ms
实际更新：只有当 time_since_last_update >= 16.67ms 时才更新
```

**Effects**:
- Fewer repaints (reflows)
- Lower CPU usage
- Keep the visual experience smooth

### 2. Value Caching

**Principle**: compare the old and new values and update the DOM only when the value changes

```
每帧计算 → 检查缓存 → 值不同？ → 更新 DOM → 更新缓存
                               ↓ 值相同
                               跳过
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
                // 下一帧开始动画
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
        let delta = ctx.delta_seconds() * 60.0; // 每秒 60 度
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
// 1. ClassesBuilder 生成基础布局
let base_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Flex::FlexCol)
    .add(Gap::Gap4)
    .build();

// 2. StyleStringBuilder 添加动态样式
let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();

// 3. use_memo 动态切换 class
let full_classes = use_memo(move || {
    format!("{} {}", base_classes, if *is_visible.read() {
        "hi-dropdown-visible"
    } else {
        "hi-dropdown-hidden"
    })
});

// 4. 渲染
rsx! {
    div {
        class: "{full_classes}",
        style: "{style}",
        "内容"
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
