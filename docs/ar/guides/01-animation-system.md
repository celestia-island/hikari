# 01-بنية نظام الرسوم المتحركة: آلية الـBuilders الثلاثة

## المحتويات

- [نظرة عامة](#نظرة-عامة)
- [فلسفة التصميم](#فلسفة-التصميم)
- [المكوّنات الأساسية](#المكونات-الأساسية)
- [كيف تعمل الـBuilders معاً](#كيف-تعمل-الـbuilders-معا)
- [سير العمل الكامل](#سير-العمل-الكامل)
- [تحسينات الأداء](#تحسينات-الأداء)
- [أمثلة الاستخدام](#أمثلة-الاستخدام)

## نظرة عامة

يستعمل نظام الرسوم المتحركة في Hikari **بنية منسّقة من ثلاثة Builder** توفّر تحكماً دقيقاً في الرسوم المتحركة يُضاهي GSAP. وتفصل هذه البنية أبعاد الرسوم المتحركة الثلاثة:

1. **ClassesBuilder** — فئات أدوات للتخطيط والمسافات
2. **StyleStringBuilder** — أنماط مضمّنة للتنسيق الديناميكي
3. **AnimationBuilder** — تحكّم عالي المستوى في الجداول الزمنية والآلات ذات الحالات

لكل واحد من هذه المكوّنات الثلاثة مسؤوليته الخاصة، ويعمل مع الآخرين عبر واجهات مصمَّمة بعناية، فتغطي المجموعة كل شيء من الانتقالات البسيطة إلى الآلات المعقّدة ذات الحالات.

## فلسفة التصميم

### البنية ثلاثية الطبقات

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

### فصل المسؤوليات

| الـBuilder | المسؤولية الأساسية | المخرجات | حالات الاستخدام |
|---------|-----------|------|----------|
| **ClassesBuilder** | فئات أدوات ثابتة | سلسلة أسماء الفئات | التخطيط والمسافات والتحكّم في العرض |
| **StyleStringBuilder** | أنماط CSS ديناميكية | سلسلة نمط مضمّن | تجاوز الأنماط العامة والقيم المحسوبة ديناميكياً |
| **AnimationBuilder** | الجداول الزمنية والآلات ذات الحالات | إغلاقات الرسوم المتحركة / تحديثات الحالة | الانبثاق والتلاشي والتكبير وتتبّع المؤشّر |

## المكوّنات الأساسية

### 1. ClassesBuilder — مولّد فئات الأدوات

**الغرض**: توليد أسماء فئات أدوات آمنة للنوع (مثل `hi-flex` و`hi-p-4`).

**الميزات**:

- فحص الأنواع وقت الترجمة
- مدفوعة بالتعداد (enum) لمنع الأخطاء المطبعية
- خرائط فئات SCSS محدَّدة مسبقاً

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

### 2. StyleStringBuilder — مُنشئ الأنماط الديناميكية

**الغرض**: توليد أنماط مضمّنة آمنة للنوع (مع دعم متغيّرات CSS).

**الميزات**:

- خصائص CSS آمنة للنوع (تعداد `CssProperty`)
- تحويل تلقائي لقيم البكسل (`add_px`)
- دعم متغيّرات CSS
- مخرجات مضغوطة (`build_clean`)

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

### 3. AnimationBuilder — مُنشئ الرسوم المتحركة عالي المستوى

**الغرض**: بناء تصريحي للرسوم المتحركة مع دعم القيم الديناميكية والآلات ذات الحالات والجداول الزمنية.

**الميزات**:

- التحكّم في عدة عناصر في آنٍ واحد
- حساب القيم الديناميكية وقت التشغيل
- وضع الآلة ذات الحالات
- حلقة requestAnimationFrame
- تحسينات الـdebounce والـthrottling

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

## كيف تعمل الـBuilders معاً

### الآلية 1: رسوم متحركة تقودها متغيّرات CSS

**المبدأ**: تبديل فئة يغيّر قيم متغيّرات CSS، وانتقالات CSS تتولّى الاستيفاء تلقائياً.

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

**مثال التنفيذ**:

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

### الآلية 2: الأنماط الثلاثة لـAnimationBuilder

#### النمط A: رسوم متحركة ثابتة (مرة واحدة)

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

**مثال الشيفرة**:

```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### النمط B: قيم ديناميكية (تُحسب كل إطار)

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

**مثال الشيفرة**:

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

#### النمط C: آلة حالات (مع متغيّرات حالة)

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

**مثال الشيفرة**:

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

### الآلية 3: تحسينات الـdebounce والـthrottling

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

**تنفيذ تحسين الأداء**:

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

### الآلية 4: تخزين القيم مؤقتاً لتجنّب تحديثات DOM غير الضرورية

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

**مثال التنفيذ**:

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

## سير العمل الكامل

### السيناريو: رسوم متحركة لانبثاق قائمة منسدلة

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

### السيناريو: رسوم متحركة معقّدة بآلة حالات (خلفية دوّارة)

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

## تحسينات الأداء

### 1. الـThrottling

**المبدأ**: تحديد وتيرة التحديث لتجنّب عمليات DOM غير الضرورية.

```
Target frame rate: 60fps
Minimum interval: 16.67ms
Actual update: only when time_since_last_update >= 16.67ms
```

**الآثار**:

- إعادة رسم أقل (reflows)
- استهلاك CPU أقل
- الحفاظ على تجربة بصرية سلسة

### 2. التخزين المؤقت للقيم

**المبدأ**: مقارنة القيمة القديمة بالجديدة وتحديث DOM فقط عندما تتغيّر القيمة.

```
Compute every frame → Check cache → Value changed? → Update DOM → Update cache
                                    ↓ Same value
                                      Skip
```

**الآثار**:

- تجنّب عمليات DOM المكرّرة
- تقليل إعادة تدفّق المتصفح
- تحسين أداء الرسوم المتحركة

### 3. متغيّرات CSS

**المبدأ**: تبديل الفئات لتغيير متغيّرات CSS، وترك محرّك CSS في المتصفح يتولّى الانتقال.

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**الآثار**:

- انتقالات CSS مسرَّعة بـGPU
- لا حاجة إلى حلقة رسوم متحركة بـJavaScript
- حِمل أداء ضئيل جداً

## أمثلة الاستخدام

### مثال 1: الانبثاق والتلاشي (نمط متغيّرات CSS)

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

### مثال 2: تتبّع المؤشّر (نمط القيم الديناميكية)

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

### مثال 3: تدرّج دوّار (نمط الآلة ذات الحالات)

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

### مثال 4: الجمع بين الـBuilders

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

## الخلاصة

يقدّم التنسيق بين الـBuilders الثلاثة في نظام الرسوم المتحركة في Hikari:

1. **فصل المسؤوليات**: كل Builder يملك نطاقاً محدداً
2. **أمان الأنواع**: فحص وقت الترجمة بلا أي حِمل وقت التشغيل
3. **تحسينات الأداء**: الـthrottling والتخزين المؤقت ومتغيّرات CSS
4. **المرونة**: تغطية كاملة من الانتقالات البسيطة إلى الآلات المعقّدة ذات الحالات

تُبقي هذه البنية الشيفرة موجزة مع توفير تحكّم دقيق بمستوى GSAP، فتجعلها حلاً أنيقاً للرسوم المتحركة الحديثة في الواجهات الأمامية.
