# 01-动画系统架构：三大 Builder 联动机制

## 目录

- [概述](#概述)
- [设计理念](#设计理念)
- [核心组件](#核心组件)
- [联动工作机制](#联动工作机制)
- [完整工作流程](#完整工作流程)
- [性能优化](#性能优化)
- [使用示例](#使用示例)

## 概述

Hikari 动画系统采用了**三大 Builder 联动架构**，实现了类似 GSAP 的精细动画控制能力。这个架构将动画的三个维度分离：

1. **ClassesBuilder** - 布局和间距的工具类
2. **StyleStringBuilder** - 动态样式的内联样式
3. **AnimationBuilder** - 时间轴和状态机的高级控制

这三个组件各司其职，通过精心设计的接口协同工作，实现了从简单过渡到复杂状态机的全覆盖。

## 设计理念

### 三层分离架构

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

### 职责分离

| Builder | 主要职责 | 输出 | 使用场景 |
|---------|-----------|------|----------|
| **ClassesBuilder** | 静态工具类 | 类名字符串 | 布局、间距、显示控制 |
| **StyleStringBuilder** | 动态 CSS 样式 | 内联样式字符串 | 覆盖全局样式、动态计算的值 |
| **AnimationBuilder** | 时间轴和状态机 | 动画闭包/状态更新 | 淡入淡出、缩放、鼠标跟随 |

## 核心组件

### 1. ClassesBuilder - 工具类生成器

**作用**：生成类型安全的工具类名称（如 `hi-flex`, `hi-p-4`）

**特点**：
- 编译时类型检查
- 枚举驱动防止拼写错误
- SCSS 预定义类映射

**API**：
```rust
use hikari_palette::classes::{ClassesBuilder, Display, Flex, Gap};

let classes = ClassesBuilder::new()
    .add(Display::Flex)           // .hi-flex
    .add(Flex::FlexCol)          // .hi-flex-col
    .add(Gap::Gap4)             // .hi-gap-4
    .build();

// Output: "hi-flex hi-flex-col hi-gap-4"
```

### 2. StyleStringBuilder - 动态样式构建器

**作用**：生成类型安全的内联样式（支持 CSS 变量）

**特点**：
- 类型安全的 CSS 属性（`CssProperty` 枚举）
- 像素值自动转换（`add_px`）
- CSS 变量支持
- 紧凑输出（`build_clean`）

**API**：
```rust
use hikari_animation::style::{StyleStringBuilder, CssProperty};

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .add(CssProperty::TransformOrigin, "top center")
    .build_clean();

// Output: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
```

### 3. AnimationBuilder - 高级动画构建器

**作用**：声明式动画构建，支持动态值、状态机、时间轴

**特点**：
- 多元素同时控制
- 动态值运行时计算
- 状态机模式
- requestAnimationFrame 循环
- 防抖和节流优化

**API**：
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

## 联动工作机制

### 机制一：CSS 变量驱动动画

**原理**：通过切换 class 改变 CSS 变量值，CSS transition 自动处理过渡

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

**实现示例**：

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

### 机制二：AnimationBuilder 的三种模式

#### 模式 A：静态动画（一次性）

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

**代码示例**：
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### 模式 B：动态值（每帧计算）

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

**代码示例**：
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

#### 模式 C：状态机（带状态变量）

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

**代码示例**：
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

### 机制三：防抖和节流优化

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

**性能优化实现**：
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

### 机制四：值缓存避免不必要的 DOM 更新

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

**实现示例**：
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

## 完整工作流程

### 场景：Dropdown 淡入动画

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

### 场景：复杂状态机动画（旋转背景）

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

## 性能优化

### 1. 节流（Throttling）

**原理**：限制更新频率，避免不必要的 DOM 操作

```
Target frame rate: 60fps
Minimum interval: 16.67ms
Actual update: only when time_since_last_update >= 16.67ms
```

**效果**：
- 减少重绘（reflows）
- 降低 CPU 使用率
- 保持流畅视觉体验

### 2. 值缓存（Value Caching）

**原理**：比较新旧值，只在值变化时更新 DOM

```
Compute every frame → Check cache → Value changed? → Update DOM → Update cache
                                    ↓ Same value
                                      Skip
```

**效果**：
- 避免冗余 DOM 操作
- 减少浏览器重排
- 提升动画性能

### 3. CSS 变量（CSS Variables）

**原理**：通过切换 class 改变 CSS 变量，利用浏览器 CSS 引擎

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**效果**：
- CSS transition 由 GPU 加速
- 无需 JavaScript 动画循环
- 极小的性能开销

## 使用示例

### 示例 1：淡入淡出（CSS 变量模式）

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

### 示例 2：鼠标跟随（动态值模式）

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

### 示例 3：旋转渐变（状态机模式）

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

### 示例 4：组合使用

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

## 总结

Hikari 动画系统的三大 Builder 联动机制实现了：

1. **职责分离**：每个 Builder 负责特定领域
2. **类型安全**：编译时检查，运行时零开销
3. **性能优化**：节流、缓存、CSS 变量
4. **灵活性**：从简单过渡到复杂状态机全覆盖

这套架构既保持了代码的简洁性，又提供了 GSAP 级别的精细控制能力，是现代前端动画的优雅解决方案。
