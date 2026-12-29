# 01-アニメーションシステムアーキテクチャ：3 つの Builder の連携メカニズム

## 目次

- [概要](#概要)
- [設計哲学](#設計哲学)
- [コアコンポーネント](#コアコンポーネント)
- [Builder の連携の仕組み](#builder-の連携の仕組み)
- [完全なワークフロー](#完全なワークフロー)
- [パフォーマンス最適化](#パフォーマンス最適化)
- [使用例](#使用例)

## 概要

Hikari のアニメーションシステムは、GSAP に匹敵するきめ細かなアニメーション制御を実現する
**3 つの Builder が連携するアーキテクチャ**を採用しています。このアーキテクチャは
アニメーションの 3 つの次元を分離します：

1. **ClassesBuilder** - レイアウトとスペーシングのためのユーティリティクラス
2. **StyleStringBuilder** - 動的なスタイル付けのためのインラインスタイル
3. **AnimationBuilder** - タイムラインとステートマシンの高レベル制御

これら 3 つのコンポーネントはそれぞれ独自の責務を持ち、慎重に設計されたインターフェースを
通じて互いに協働しながら、単純なトランジションから複雑なステートマシンまでをカバーします。

## 設計哲学

### 3 層アーキテクチャ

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

### 責務の分離

| Builder | 主な責務 | 出力 | ユースケース |
|---------|-----------|------|----------|
| **ClassesBuilder** | 静的なユーティリティクラス | クラス名の文字列 | レイアウト、スペーシング、表示制御 |
| **StyleStringBuilder** | 動的な CSS スタイル | インラインスタイル文字列 | グローバルスタイルの上書き、動的に計算される値 |
| **AnimationBuilder** | タイムラインとステートマシン | アニメーションクロージャ / 状態更新 | フェードイン・アウト、スケーリング、マウス追従 |

## コアコンポーネント

### 1. ClassesBuilder - ユーティリティクラス生成器

**目的**: 型安全なユーティリティクラス名を生成する（例えば `hi-flex`、`hi-p-4`）

**機能**:
- コンパイル時の型チェック
- 列挙型駆動でタイプミスを防止
- 定義済みの SCSS クラスマッピング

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

### 2. StyleStringBuilder - 動的スタイルビルダー

**目的**: 型安全なインラインスタイルを生成する（CSS 変数サポート付き）

**機能**:
- 型安全な CSS プロパティ（`CssProperty` 列挙型）
- ピクセル値の自動変換（`add_px`）
- CSS 変数のサポート
- コンパクトな出力（`build_clean`）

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

### 3. AnimationBuilder - 高水準アニメーションビルダー

**目的**: 動的な値、ステートマシン、タイムラインをサポートする宣言的なアニメーション構築

**機能**:
- 複数要素を一度に制御
- 動的な値のランタイム計算
- ステートマシンモード
- requestAnimationFrame ループ
- デバウンスとスロットリングの最適化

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

## Builder の連携の仕組み

### メカニズム 1：CSS 変数駆動のアニメーション

**原理**: クラスを切り替えると CSS 変数の値が変わり、CSS トランジションが補間を自動的に処理する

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

**実装例**:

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

### メカニズム 2：AnimationBuilder の 3 つのモード

#### モード A：静的アニメーション（ワンショット）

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

**コード例**:
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### モード B：動的な値（毎フレーム計算）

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

**コード例**:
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

#### モード C：ステートマシン（状態変数付き）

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

**コード例**:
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

### メカニズム 3：デバウンスとスロットリングの最適化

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

**パフォーマンス最適化の実装**:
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

### メカニズム 4：値キャッシュによる不要な DOM 更新の回避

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

**実装例**:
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

## 完全なワークフロー

### シナリオ：ドロップダウンのフェードインアニメーション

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

### シナリオ：複雑なステートマシンアニメーション（回転する背景）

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

## パフォーマンス最適化

### 1. スロットリング

**原理**: 不要な DOM 操作を避けるために更新頻度を制限する

```
Target frame rate: 60fps
Minimum interval: 16.67ms
Actual update: only when time_since_last_update >= 16.67ms
```

**効果**:
- 再描画（リフロー）の削減
- CPU 使用量の削減
- 滑らかな視覚体験の維持

### 2. 値キャッシュ

**原理**: 旧値と新値を比較し、値が変わったときだけ DOM を更新する

```
Compute every frame → Check cache → Value changed? → Update DOM → Update cache
                                    ↓ Same value
                                      Skip
```

**効果**:
- 冗長な DOM 操作の回避
- ブラウザのリフロー削減
- アニメーションパフォーマンスの向上

### 3. CSS 変数

**原理**: クラスを切り替えて CSS 変数を変更し、トランジションはブラウザの CSS エンジンに任せる

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**効果**:
- CSS トランジションは GPU で加速される
- JavaScript のアニメーションループが不要
- パフォーマンスオーバーヘッドがごく小さい

## 使用例

### 例 1：フェードイン・アウト（CSS 変数モード）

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

### 例 2：マウス追従（動的な値モード）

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

### 例 3：回転グラデーション（ステートマシンモード）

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

### 例 4：ビルダーの組み合わせ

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

## まとめ

Hikari アニメーションシステムの 3 つの Builder の連携は次を実現します：

1. **責務の分離**: 各 Builder が特定の領域を所有する
2. **型安全性**: ランタイムオーバーヘッドゼロのコンパイル時チェック
3. **パフォーマンス最適化**: スロットリング、キャッシュ、CSS 変数
4. **柔軟性**: 単純なトランジションから複雑なステートマシンまでを完全にカバー

このアーキテクチャはコードを簡潔に保ちながら GSAP 級のきめ細かな制御を提供し、現代の
フロントエンドアニメーションのためのエレガントな解となっています。
