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

// 输出: "hi-flex hi-flex-col hi-gap-4"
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

// 输出: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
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

## Builder の連携の仕組み

### メカニズム 1：CSS 変数駆動のアニメーション

**原理**: クラスを切り替えると CSS 変数の値が変わり、CSS トランジションが補間を自動的に処理する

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

**コード例**:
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

### メカニズム 3：デバウンスとスロットリングの最適化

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

**パフォーマンス最適化の実装**:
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

### メカニズム 4：値キャッシュによる不要な DOM 更新の回避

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

**実装例**:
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

## 完全なワークフロー

### シナリオ：ドロップダウンのフェードインアニメーション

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

### シナリオ：複雑なステートマシンアニメーション（回転する背景）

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

## パフォーマンス最適化

### 1. スロットリング

**原理**: 不要な DOM 操作を避けるために更新頻度を制限する

```
目标帧率：60fps
最小间隔：16.67ms
实际更新：只有当 time_since_last_update >= 16.67ms 时才更新
```

**効果**:
- 再描画（リフロー）の削減
- CPU 使用量の削減
- 滑らかな視覚体験の維持

### 2. 値キャッシュ

**原理**: 旧値と新値を比較し、値が変わったときだけ DOM を更新する

```
每帧计算 → 检查缓存 → 值不同？ → 更新 DOM → 更新缓存
                               ↓ 值相同
                               跳过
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
        let delta = ctx.delta_seconds() * 60.0; // 每秒 60 度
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

## まとめ

Hikari アニメーションシステムの 3 つの Builder の連携は次を実現します：

1. **責務の分離**: 各 Builder が特定の領域を所有する
2. **型安全性**: ランタイムオーバーヘッドゼロのコンパイル時チェック
3. **パフォーマンス最適化**: スロットリング、キャッシュ、CSS 変数
4. **柔軟性**: 単純なトランジションから複雑なステートマシンまでを完全にカバー

このアーキテクチャはコードを簡潔に保ちながら GSAP 級のきめ細かな制御を提供し、現代の
フロントエンドアニメーションのためのエレガントな解となっています。
