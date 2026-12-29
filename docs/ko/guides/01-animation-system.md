# 01-애니메이션 시스템 아키텍처: 세 빌더 연동 메커니즘

## 목차

- [개요](#개요)
- [설계 철학](#설계-철학)
- [핵심 컴포넌트](#핵심-컴포넌트)
- [빌더들의 협력 방식](#빌더들의-협력-방식)
- [전체 워크플로](#전체-워크플로)
- [성능 최적화](#성능-최적화)
- [사용 예제](#사용-예제)

## 개요

Hikari 애니메이션 시스템은 GSAP에 필적하는 세밀한 애니메이션 제어를 제공하는
**세 빌더 연동 아키텍처**를 사용합니다. 이 아키텍처는 애니메이션의 세 차원을 분리합니다:

1. **ClassesBuilder** - 레이아웃과 간격을 위한 유틸리티 클래스
2. **StyleStringBuilder** - 동적 스타일링을 위한 인라인 스타일
3. **AnimationBuilder** - 타임라인과 상태 머신의 고수준 제어

이 세 컴포넌트는 각자 고유한 책임을 가지며, 신중하게 설계된 인터페이스를 통해 서로
협력하여 단순한 전환부터 복잡한 상태 머신까지 아우릅니다.

## 설계 철학

### 3계층 아키텍처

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

### 책임 분리

| Builder | 주요 책임 | 출력 | 사용 사례 |
|---------|-----------|------|----------|
| **ClassesBuilder** | 정적 유틸리티 클래스 | 클래스 이름 문자열 | 레이아웃, 간격, 표시 제어 |
| **StyleStringBuilder** | 동적 CSS 스타일 | 인라인 스타일 문자열 | 전역 스타일 덮어쓰기, 동적으로 계산된 값 |
| **AnimationBuilder** | 타임라인과 상태 머신 | 애니메이션 클로저 / 상태 업데이트 | 페이드 인/아웃, 스케일링, 마우스 추적 |

## 핵심 컴포넌트

### 1. ClassesBuilder - 유틸리티 클래스 생성기

**목적**: 타입 안전한 유틸리티 클래스 이름을 생성합니다(예: `hi-flex`, `hi-p-4`)

**기능**:
- 컴파일 타임 타입 검사
- 열거형 기반으로 오타 방지
- 사전 정의된 SCSS 클래스 매핑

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

### 2. StyleStringBuilder - 동적 스타일 빌더

**목적**: 타입 안전한 인라인 스타일을 생성합니다(CSS 변수 지원 포함)

**기능**:
- 타입 안전한 CSS 속성(`CssProperty` enum)
- 픽셀 값 자동 변환(`add_px`)
- CSS 변수 지원
- 간결한 출력(`build_clean`)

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

### 3. AnimationBuilder - 고수준 애니메이션 빌더

**목적**: 동적 값, 상태 머신, 타임라인을 지원하는 선언적 애니메이션 구성

**기능**:
- 여러 요소를 한 번에 제어
- 동적 값의 런타임 계산
- 상태 머신 모드
- requestAnimationFrame 루프
- 디바운스와 스로틀링 최적화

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

## 빌더들의 협력 방식

### 메커니즘 1: CSS 변수 기반 애니메이션

**원리**: 클래스를 전환하면 CSS 변수 값이 바뀌고, CSS 트랜지션이 보간을 자동으로 처리합니다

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

**구현 예**:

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

### 메커니즘 2: AnimationBuilder의 세 가지 모드

#### 모드 A: 정적 애니메이션(원샷)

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

**코드 예**:
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### 모드 B: 동적 값(매 프레임 계산)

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

**코드 예**:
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

#### 모드 C: 상태 머신(상태 변수 포함)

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

**코드 예**:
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

### 메커니즘 3: 디바운스와 스로틀링 최적화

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

**성능 최적화 구현**:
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

### 메커니즘 4: 불필요한 DOM 업데이트를 피하는 값 캐싱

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

**구현 예**:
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

## 전체 워크플로

### 시나리오: 드롭다운 페이드인 애니메이션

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

### 시나리오: 복잡한 상태 머신 애니메이션(회전하는 배경)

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

## 성능 최적화

### 1. 스로틀링

**원리**: 불필요한 DOM 작업을 피하기 위해 업데이트 빈도를 제한합니다

```
目标帧率：60fps
最小间隔：16.67ms
实际更新：只有当 time_since_last_update >= 16.67ms 时才更新
```

**효과**:
- 리페인트(리플로우) 감소
- CPU 사용량 감소
- 부드러운 시각 경험 유지

### 2. 값 캐싱

**원리**: 이전 값과 새 값을 비교하고, 값이 바뀔 때만 DOM을 업데이트합니다

```
每帧计算 → 检查缓存 → 值不同？ → 更新 DOM → 更新缓存
                               ↓ 值相同
                               跳过
```

**효과**:
- 중복 DOM 작업 방지
- 브라우저 리플로우 감소
- 애니메이션 성능 향상

### 3. CSS 변수

**원리**: 클래스를 전환해 CSS 변수를 바꾸고, 트랜지션은 브라우저의 CSS 엔진에 맡깁니다

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**효과**:
- CSS 트랜지션은 GPU 가속됨
- JavaScript 애니메이션 루프 불필요
- 매우 작은 성능 오버헤드

## 사용 예제

### 예제 1: 페이드 인/아웃(CSS 변수 모드)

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

### 예제 2: 마우스 추적(동적 값 모드)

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

### 예제 3: 회전 그라디언트(상태 머신 모드)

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

### 예제 4: 빌더 조합하기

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

## 요약

Hikari 애니메이션 시스템의 세 빌더 협력은 다음을 제공합니다:

1. **책임 분리**: 각 빌더가 특정 영역을 소유
2. **타입 안전성**: 런타임 오버헤드가 없는 컴파일 타임 검사
3. **성능 최적화**: 스로틀링, 캐싱, CSS 변수
4. **유연성**: 단순한 전환부터 복잡한 상태 머신까지 완전하게 포괄

이 아키텍처는 코드를 간결하게 유지하면서 GSAP급의 정밀한 제어를 제공하여, 현대
프런트엔드 애니메이션을 위한 우아한 해법이 됩니다.
