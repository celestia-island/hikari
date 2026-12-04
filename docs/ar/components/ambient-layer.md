---
title: AmbientLayer طبقة محيطة
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer طبقة محيطة

`HkAmbientLayer` هو مضيف مشترك لـ**تعليقات** دائمة الظهور يجب أن تُرسم فوق كل منبثقة — بما فيها غلاف الحوار. وهو أصغر مكوّن في هذه المجموعة وأصرّها على مهمته: غلاف واحد يمتد على مساحة العرض، وشريط مستندي ثابت، وأحداث المؤشر معطّلة افتراضياً، وكل ما هو مرئي هو فتحة المضيف.

- استعمله حين يجب أن يبقى شيء مقروءاً *بينما النوافذ مفتوحة*: رقم تعريف شاشة فوق لوحة، أو علامة تسجيل، أو قراءة وضع العرض الكامل. فهذا تعليق، لا تفاعل.
- ولا تستعمله لأي شيء قابل للنقر افتراضاً، ولا لأي شيء تملكه نافذة. فالزخرفة التفاعلية التي يجب أن تصمد أمام حوار هي [FloatingLayer](./floating-layer.md)؛ والقائمة أو اللوح المرتكز هو [Popover](./popover.md) أو [SelectPanel](./select-panel.md).
- والمكوّن موجود بسبب خلل ملموس (Vue، 2026-11-05): كانت بطاقة تعريف الشاشة تُنقل بـ teleport إلى `<body>` بـ `z-index: 5000` مكتوب يدوياً، فدفنها شجرة الحوار وظهرت البطاقة من خلال الستارة كخلفية معتمة. فاختيار الطبقة قرار **مكتبة** — جذر HUD واحد وشريط واحد — لا رقم لكل مستهلك.

## الاستيراد

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

الشكل الـ Rust هو `AmbientLayer(AmbientLayerProps { … })`. ومحتواه `children: Element` — الفتحة الافتراضية — وعلى خلاف الطبقات الأخرى في هذه المجموعة، أحداث المؤشر **مطبوعة النوع**: `pointer_events: AmbientLayerPointerEvents` (`None` / `Auto`)، وهي تُقابل رمز `data-pointer-events` في الورقة.

## الشريط، بالأرقام

يشحن كلا زمني التشغيل الشريط المستندي نفسه، ووثّقته وحدة Vue جدولاً (القيم من `overlay/hudRoot.ts`):

| z-index | السطح |
| --- | --- |
| 90000 | `#hk-overlay-root` — كل منبثقة، بما فيها غلاف الحوار |
| 90050 | `#hk-hud-root` — الـ HUD المحيط (هذه الطبقة) |
| 95000 | هبوط الخطأ |
| 96000 | استيلاء تنبيه الطوارئ |
| 100001 | شريط عنوان نافذة الصدَف |
| 100002 | `#hk-top-root` — ملحقات شريط التعليق |

والشريط خاصية مخصّصة (`--hk-z-hud`، بديلها `90050`) كي تستطيع ورقة سلّم سمات تحريكه دون مسّ شيفرة المكوّن. و`AMBIENT_LAYER_DOCUMENT_Z` ثابت Rust يحمل البديل نفسه.

ينقل Vue الطبقة بـ teleport إلى `#hk-hud-root` ويمنح الغلاف الترتيب *المحلي* وحده — `style={{ zIndex: String(props.zIndex) }}`، افتراضه `1` — لأن الجذر يجلس أصلاً على الشريط المستندي. ولهذا أيضاً يوجد جذر الـ HUD إطلاقاً: فـ `#hk-overlay-root` هو الموطن المسوَّر لكل طبقة عائمة *تفاعلية*، والـ HUD لا شأن له بحساب z لدى مدير المنبثقات.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

تبني البطاقتان العنصرين نفسيهما: `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]` مع التعليق بداخله. والفرق هو *من أين يأتي الشريط*. فبطاقة TSX تكتب ترتيباً محلياً عارياً وتعتمد على `#hk-hud-root` لمقعد 90050. وبطاقة Rust لا جذر HUD لتنقل إليه، فيحمل الغلاف نفسه الحساب: `z-index:calc(var(--hk-z-hud, 90050) + 0)` للمقعد الافتراضي — أي `band + z_index - 1`، فـ `z_index: 1` هو أرضية الشريط والأرقام الأكبر تتراكم أقرب إلى المستخدم.

> **ثغرة Rust — لا جذر HUD.** لا يوجد `<Teleport>` ولا `#hk-hud-root`: فالطبقة تُرسم في مكانها، و`position: fixed` في الورقة زائد حساب `z-index` المضمّن يضعانها على الشريط المستندي نفسه الذي يحتلّه جذر HUD في Vue. وعلى المضيفين أن يبقوها خارج الأسلاف المحوَّلة أو المحتوية (`contain`) — وهو الاختلاف نفسه الذي توثّقه [FloatingLayer](./floating-layer.md) ونظيرا `Modal` / `Drawer`.

## أحداث المؤشر: الاختيار يستهدف المحتوى وحده

الغلاف يمتد على مساحة العرض. فهو شبح من ثمّ: `pointer-events: none` افتراضاً، و`pointerEvents="auto"` يستعيد أحداث المؤشر على **محتوى الفتحة وحده**. وإعادة تمكينها على الغلاف نفسه كانت ستبتلع كل نقرة خلف HUD "تفاعلي" — وهو إصلاح R2 S2 في مكتبة Vue. فأبقِ بصمة الـ HUD التفاعلي صغيرة كي لا تغطّي أبداً ما تعلّق عليه.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

بطاقة TSX حبّة تعليق بفعل حقيقي — وهي الحالة الوحيدة التي وُجد الاختيار من أجلها. وبطاقة Rust تقول الشيء نفسه بالمعدّد المطبوع النوع: `data-pointer-events="auto"` على الغلاف، ومساحة إصابته هو نفسه تبقى شفافة، والزر بالداخل يلتقط الضغطة. و`z_index: 2` يضعها درجة فوق مقعد المثال الأول، وهو الترتيب الوحيد الذي يفهمه هذا المكوّن — فهو لا يقارن النوافذ أبداً.

`[D]` **التسمية الفارغة ليست متناظرة مع `aria_label` في الطبقات الأخرى.** يربط Vue `aria-label={props.label}` بلا شرط ويضيف `role="region"` فقط حين تكون التسمية غير فارغة، فـ `label: ""` و"لا تسمية" مختلفان: فالسلسلة الفارغة ما زالت تُصدر `aria-label=""`. والنظير الـ Rust يعيد إنتاج ذلك بالضبط — `Option<String>` = `None` يُسقط السمتين، و`Some("")` يُصدر `aria-label=""` بلا دور — و`ambient_layer_landmark(label)` هو المسند المصدَّر الذي يقرّر الدور.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**الخصائص** — `AmbientLayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- `label` اسم معلم الطبقة: فالقيمة غير الفارغة تمنح `role="region"` **و**`aria-label`. سمِّ التعليق الذي يحمل معلومة ("Screen 12"، "Recording")؛ والمضيف الزخرفي المحض ينبغي ألا يحمل تسمية إطلاقاً.
- **لا** تُعِد الإعلان. فالبطاقة بالداخل تحمل عادةً دور حالة خاصاً بها (بطاقة تعريف الشاشة `role="status"` على الجانبين)، وهذا الغلاف يضيف معلماً حولها؛ ومنطقة حيّة ثانية هنا تنتج إعلاناً مزدوجاً.
- مع `pointerEvents="auto"` يكون المحتوى التفاعلي قابلاً للتركيز، لكن الغلاف الذي يجلس فيه ما زال شبحاً بحجم مساحة العرض: فأبقِ عدد مواقف Tab داخل الـ HUD واحداً أو اثنين، ولا تُعشّش أبداً حاوية تفترض أنها تملك لوحة المفاتيح.
- التعليق المرئي دائماً موجود في شجرة إمكانية الوصول أيضاً. وكل ما هو طويل بما يكفي ليُقرأ عند الطلب مكانه خلف منبثقة، لا هنا.
- `[D]` جذر Vue هو `#hk-hud-root` (`pointer-events: none` و`isolation: isolate`)؛ ونظير Rust لا جذر له ويضع الشريط على الغلاف. ولا الجذران بـ `aria-hidden`، وذلك عن قصد: فقد أزال جذر غلاف مخفيّاً كلياً في مراجعة Vue بتاريخ 2026-11-10 (#1206) لأنه دفن كل منبثقة عن التقنيات المساعدة. والقاعدة التي حلّت محلّه تصمد على الجانبين — فالطبقات الزخرفية تُعلّم نفسها `aria-hidden`، والجذور المشتركة لا تفعل أبداً.

## المكوّنات ذات الصلة

- [FloatingLayer](./floating-layer.md) — الشريط الدائم الآخر: زخرفة شفافة المؤشر بالبناء، لأدوات الصفحة لا للتعليقات.
- [Modal](./modal.md) — النافذة التي يجب أن ترسم هذه الطبقة فوق غلافها.
- `HkScreenIdentifyCard` / `ScreenIdentify` — بطاقة الحالة التي وُجدت هذه الطبقة لمنع خللها في 2026-11-05؛ وهي تحمل إعلان `role="status"` الذي لا يضيفه هذا الغلاف عن قصد.
- [Popover](./popover.md) — للمحتوى الذي ينتمي إلى مشغّل ويمكن إغلاقه.
