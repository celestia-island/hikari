# 01 - Architecture du système d'animation : le mécanisme des trois builders

## Table des matières

- [Aperçu](#aperçu)
- [Philosophie de conception](#philosophie-de-conception)
- [Composants essentiels](#composants-essentiels)
- [Comment les builders collaborent](#comment-les-builders-collaborent)
- [Flux de travail complet](#flux-de-travail-complet)
- [Optimisations de performance](#optimisations-de-performance)
- [Exemples d'utilisation](#exemples-dutilisation)

## Aperçu

Le système d'animation de Hikari repose sur une **architecture coordonnée de trois builders** qui
offre un contrôle d'animation fin, comparable à GSAP. Cette architecture sépare les trois
dimensions de l'animation :

1. **ClassesBuilder** - classes utilitaires pour la mise en page et l'espacement
2. **StyleStringBuilder** - styles en ligne pour un style dynamique
3. **AnimationBuilder** - contrôle de haut niveau des timelines et des machines à états

Chacun de ces trois composants a sa propre responsabilité et travaille avec les autres via des
interfaces soigneusement conçues, couvrant tout, des transitions simples aux machines à états
complexes.

## Philosophie de conception

### Architecture en trois couches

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

### Séparation des responsabilités

| Builder | Responsabilité principale | Sortie | Cas d'usage |
|---------|-----------|------|----------|
| **ClassesBuilder** | Classes utilitaires statiques | Chaîne de noms de classes | Mise en page, espacement, contrôle de l'affichage |
| **StyleStringBuilder** | Styles CSS dynamiques | Chaîne de styles en ligne | Surcharger les styles globaux, valeurs calculées dynamiquement |
| **AnimationBuilder** | Timelines et machines à états | Fermetures d'animation / mises à jour d'état | Fondu entrant/sortant, mise à l'échelle, suivi de la souris |

## Composants essentiels

### 1. ClassesBuilder - Générateur de classes utilitaires

**Objectif** : générer des noms de classes utilitaires type-safe (par exemple `hi-flex`, `hi-p-4`)

**Fonctionnalités** :
- Vérification de type à la compilation
- Piloté par énumérations pour éviter les fautes de frappe
- Mappage de classes SCSS prédéfini

**API** :
```rust
use hikari_palette::classes::{ClassesBuilder, Display, Flex, Gap};

let classes = ClassesBuilder::new()
    .add(Display::Flex)           // .hi-flex
    .add(Flex::FlexCol)          // .hi-flex-col
    .add(Gap::Gap4)             // .hi-gap-4
    .build();

// 输出: "hi-flex hi-flex-col hi-gap-4"
```

### 2. StyleStringBuilder - Générateur de styles dynamiques

**Objectif** : générer des styles en ligne type-safe (avec prise en charge des variables CSS)

**Fonctionnalités** :
- Propriétés CSS type-safe (l'énumération `CssProperty`)
- Conversion automatique des valeurs en pixels (`add_px`)
- Prise en charge des variables CSS
- Sortie compacte (`build_clean`)

**API** :
```rust
use hikari_animation::style::{StyleStringBuilder, CssProperty};

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .add(CssProperty::TransformOrigin, "top center")
    .build_clean();

// 输出: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
```

### 3. AnimationBuilder - Générateur d'animations de haut niveau

**Objectif** : construction déclarative d'animations avec prise en charge des valeurs dynamiques, des machines à états et des timelines

**Fonctionnalités** :
- Contrôle de plusieurs éléments à la fois
- Calcul à l'exécution des valeurs dynamiques
- Mode machine à états
- Boucle requestAnimationFrame
- Optimisations par debounce et throttling

**API** :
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

## Comment les builders collaborent

### Mécanisme 1 : Animation pilotée par variables CSS

**Principe** : basculer une classe change les valeurs des variables CSS, et les transitions CSS gèrent l'interpolation automatiquement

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

**Exemple d'implémentation** :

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

### Mécanisme 2 : Les trois modes d'AnimationBuilder

#### Mode A : Animation statique (unique)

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

**Exemple de code** :
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### Mode B : Valeurs dynamiques (calculées à chaque image)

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

**Exemple de code** :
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

#### Mode C : Machine à états (avec variables d'état)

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

**Exemple de code** :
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

### Mécanisme 3 : Optimisations par debounce et throttling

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

**Implémentation de l'optimisation de performance** :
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

### Mécanisme 4 : Mise en cache des valeurs pour éviter les mises à jour DOM inutiles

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

**Exemple d'implémentation** :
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

## Flux de travail complet

### Scénario : Animation de fondu d'un menu déroulant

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

### Scénario : Animation de machine à états complexe (arrière-plan rotatif)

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

## Optimisations de performance

### 1. Throttling

**Principe** : limiter la fréquence de mise à jour pour éviter les opérations DOM inutiles

```
目标帧率：60fps
最小间隔：16.67ms
实际更新：只有当 time_since_last_update >= 16.67ms 时才更新
```

**Effets** :
- Moins de repeintes (reflows)
- Consommation CPU réduite
- Expérience visuelle fluide

### 2. Mise en cache des valeurs

**Principe** : comparer l'ancienne et la nouvelle valeur et ne mettre à jour le DOM que lorsque la valeur change

```
每帧计算 → 检查缓存 → 值不同？ → 更新 DOM → 更新缓存
                               ↓ 值相同
                               跳过
```

**Effets** :
- Éviter les opérations DOM redondantes
- Réduire les reflows du navigateur
- Améliorer les performances de l'animation

### 3. Variables CSS

**Principe** : basculer des classes pour changer les variables CSS, en laissant le moteur CSS du navigateur gérer la transition

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**Effets** :
- Les transitions CSS sont accélérées par le GPU
- Aucune boucle d'animation JavaScript requise
- Surcharge de performance minime

## Exemples d'utilisation

### Exemple 1 : Fondu entrant/sortant (mode variable CSS)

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

### Exemple 2 : Suivi de la souris (mode valeur dynamique)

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

### Exemple 3 : Dégradé rotatif (mode machine à états)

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

### Exemple 4 : Combiner les builders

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

## Résumé

La coordination des trois builders du système d'animation de Hikari offre :

1. **Séparation des responsabilités** : chaque Builder possède un domaine précis
2. **Sécurité de type** : vérification à la compilation sans surcoût à l'exécution
3. **Optimisations de performance** : throttling, mise en cache et variables CSS
4. **Flexibilité** : couverture complète, des transitions simples aux machines à états complexes

Cette architecture garde le code concis tout en offrant un contrôle fin de niveau GSAP, ce qui en
fait une solution élégante pour l'animation front-end moderne.
