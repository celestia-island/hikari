---
title: InputWrapper غلاف الإدخال
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper غلاف الإدخال

`InputWrapper` سطح هجرة قديم: قشرة حقل مؤطَّرة تُرتّب عنصر الإدخال الذي يقدّمه المتصل بين كتلة يسرى وكتلة يمنى من أدوات الأيقونات. وهو لا يملك قيمة ولا عنونة ولا حالة تحقّق — إنما يرسم الصندوق والكتلتين الجانبيتين والتوهّج الذي يتبع حالة الناقل. هذه أسطح هجرة قديمة أُبقيت للصفحات القائمة؛ والشيفرة الجديدة ينبغي أن تفضّل [Input](./input.md)، الذي تغطي صناديقه وعنونته وتلميحه وسطر خطئه وفتحات لواحقه المساحة نفسها بملف الأنماط الحالي.

- استعمله أثناء هجرة صفحة تؤلّف حقلها بهذه الطريقة أصلاً: فالغلاف يأخذ عنصر `input` اعتباطياً وأي مزيج من أزرار الأيقونات والمحارف العادية على أي جانب.
- لحقل كنت ستبنيه اليوم استخدم [Input](./input.md)؛ ولحقل رقم استخدم [NumberInput](./number-input.md)، الذي يحمل عمود الخطوة اللاحق نفسه.
- التوهّج حزمة مُعدّة مسبقاً لا آلة حالة: فـ `glow` و`glow_blur` و`glow_intensity` و`glow_color` مثبتة وقت الرسم.

## الاستيراد

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

صيغة Rust دالة عادية، `InputWrapper(InputWrapperProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية — والخاصية المحذوفة تأخذ قيمتها الافتراضية. وتحذف الأمثلة أدناه الاستيرادات التي عرضتها الصفحة للتو.

## الأحجام والحالة

`size` يضبط درجة الصندوق (`InputWrapperSize::Small`، و`Medium` — الافتراضي — و`Large`) ومعها صندوق أزرار المحارف: 24 و32 و40 بكسل. و`disabled` يضيف علامة التعطيل الخاصة بالغلاف ويبهته ويعطّل كل زر محرف داخله.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## الكتل الجانبية

`left` و`right` قائمتان من `InputWrapperItem`. وكل مدخل واحد مما يلي:

- `InputWrapperItem::icon(icon)` — عرض محرف عادي، يُرسم دائماً كزر أيقونة معطّل بالتوهّج الافتراضي.
- `InputWrapperItem::button(icon, on_click)` — زر أيقونة حيّ؛ و`button_with_color` يضيف حبراً، و`button_disabled` يرسمه ميتاً.
- `InputWrapperItem::custom(element)` — أي عقدة من عندك، كسابقة نصية أو شعار.

تحفظ المدخلات ترتيبها، ولا تُرسم الكتلة إلا إذا كان فيها شيء.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## التوهّج

افتراضياً يحمل الصندوق التوهّج الافتراضي للمضيف (`glow: true`). وضبط `glow: false` يُسقطه ويترك الصندوق المؤطَّر العادي؛ وإلا فـ `glow_blur` و`glow_intensity` و`glow_color` يختارون الإعداد المسبق. و`class` و`style` يستقرّان على الصندوق نفسه، بعد عائلة الأصناف الثابتة.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `InputWrapper`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## ملاحظات

- الغلاف قشرة لا حقل: لا يحمل قيمة، ولا يُطلق تغييراً، ولا يتحقق من شيء. وأي حالة يُظهرها حقلك يجب أن تعيش في العنصر الذي تمرّره كـ `input`.
- كل مدخل يُرسم كزر أيقونة، بما في ذلك مدخلات `icon`، وهي معطّلة دائماً لتُقرأ كمحارف للعرض فقط.
- `disabled` يتسرّب: فالغلاف يعلّم نفسه ويعطّل كل زر محرف يرسمه؛ وأما عنصر `input` الذي تمرّره فتعطيله من شأنك.
- تُدرَج مدخلات `custom` كما هي ولا تشارك في دلالات أزرار الغلاف أو أحجامها.
- تمرّر الأمثلة `<input>` بلا أنماط خاصة بها: فالغلاف لا ينمّق العنصر الذي تسلّمه إياه.

## إمكانية الوصول

- لا يضيف الغلاف دلالات خاصة به؛ والاسم المفيد للحقل يجب أن يأتي من العنصر الذي تمرّره أو من عنونة خارج الغلاف.
- أزرار الأيقونات تحتاج إلى اسم: فهذا السطح يرسم أزرار محارفه بلا `aria-label`، فالمضيف الذي يعتمد على قارئات الشاشة ينبغي أن يغلّف إجراءاته في مدخلات `custom` بتسميات صريحة، أو أن ينتقل إلى فتحات اللواحق في [Input](./input.md).
- مدخلات `icon` أزرار معطّلة — فهي زخرفة بدور زر، فأبعدها عن المعنى: فضّل عنصر `custom` لمحرف غير تفاعلي حقاً.
- `disabled` على الغلاف يبهت الصندوق لكنه لا يبلغ إلا أزرار المحارف؛ وعنصر `input` الممرَّر يحفظ حالته الممكَّنة ما لم تعطّله أنت.

## المكوّنات ذات الصلة

- [Input](./input.md) — حقل النص الحالي: الصندوق والعنونة والتلميح وسطر الخطأ وفتحات اللواحق.
- [NumberInput](./number-input.md) — حقل الرقم بعمود الخطوة اللاحق.
- [SearchInput](./search-input.md) — حقل البحث العاري.
