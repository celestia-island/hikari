---
title: FloatingLayer طبقة عائمة
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer طبقة عائمة

`HkFloatingLayer` هو كروم مثبَّت في منفذ العرض يعيش أطول من كومة النوافذ: زاوية من الشاشة (رصيف إجراءات سريعة، أو قرص تاريخ منفصل) تبقى بلوغة حين يُفتح حوار أو درج فوق الصفحة. وهو لا يملك أي تفاعل خاص به — إنه شريط ذو إحداثيات محدّدة وشفاف للمؤشر — وكل ما داخله فتحة المضيف.

- لجأ إليه في **الكروم الذي ينتمي إلى الصفحة لا إلى نافذة**: رصيف الإجراءات السريعة في الصدَف، أو قرص حوار منفصل، أو أي شيء يجب أن ينجو من "فتح أحدهم حواراً". أما إجراءات التذييل الخاصة بحوار فمكانها الحوار؛ وزر أيقونة في شريط أدوات هو [IconButton](./icon-button.md).
- إنه أسفل كومة هذه الموجة: فـ[Popover](./popover.md) و[Tooltip](./tooltip.md) سطوح مرتكزة تحتاج زناداً، بينما تحتاج هذه الطبقة زاوية فقط. وليس أيٌّ منهما مبنياً عليها — فالمفردات المشتركة هي فكرة *الشريط* (انظر القسم أدناه) لا الوراثة.
- وفي جانب Vue يستهلكها [Fab](./fab.md) مباشرةً: `layer="top"` يلفّ الزر في `HkFloatingLayer` ويسلّم خصائص الزاوية/الإزاحة إليها. أما `Fab` في Rust فلا متغيّر كهذا لديه بعد.

## الاستيراد

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

الصيغة في Rust هي `FloatingLayer(FloatingLayerProps { … })`. ومحتواها حقل `children: Element` — نظير الفتحة الافتراضية. وداخل `rsx!` يجوز حذف كل خاصية: فـ`open` تؤول افتراضياً إلى **`true`** (فهذا السطح كروم، معروض إلا أن يخفيه المضيف)، و`corner` إلى أسفل اليمين، والإزاحتان و`z_index` إلى "غير مكتوبة"، و`aria_label` إلى `""`.

## الشكل الهندسي: الورقة تملك حساب الزاوية

الزاوية خاصية `data-corner` واحدة على `div.hk-floating-layer`، مع الخاصيتين المخصّصتين الاختياريتين `--hk-float-offset-x` / `--hk-float-offset-y`. والإزاحات نفسها (`max(var(--space-14), env(safe-area-inset-*))` مع إزاحة المضيف) تسكن في ورقة الأنماط — فكلا وقتي التشغيل يترجمان **الورقة نفسها** `HkFloatingLayer.scss`، فتحلّ الزاوية حلّاً متطابقاً. ودالة Rust المساعدة `floating_layer_geometry(corner)` تعلن ذلك التعاقد دون إعادة اشتقاقه: أي حافة من منفذ العرض تشدّ إليها كل محور، وأي متغيّر مساحة آمنة تأخذ إزاحته الحدّ الأقصى مقارنةً به.

والطبقة نفسها شفافة للإيماءات (`pointer-events: none` على الورقة)؛ والأدوات داخلها تلتقط مؤشراتها بنفسها. وقاعدة الورقة `> .hk-fab { position: static }` تعني أن زراً عائماً يسلّم ارتكازه في منفذ العرض لهذه الطبقة، وهو بالضبط ما يعتمد عليه `HkFab layer="top"`.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

تعلن البطاقتان الطبقة نفسها؛ وأما *أين تحلّ* فيختلف بالبناء. فبطاقة TSX تنقلها بـteleport إلى `<body>` وتثبّتها في منفذ العرض الحيّ، فتهرب من المسرح المتقطّع كلياً. وبطاقة Rust تحفظ تعاقد DOM نفسه — `div.hk-floating-layer[data-corner="bottom-right"]` يحمل `role="group"` و`aria-label="Page tools"`، مع `--hk-float-offset-x:12px;--hk-float-offset-y:12px` سطرياً — لكنها تصيّرها **في مكانها**، فصندوق المسرح المتقطّع نفسه هو ما يقصّها في اللقطة.

> **ثغرة Rust — لا Teleport.** تنقل Vue الطبقة بـteleport إلى `document.body`، فلا يستطيع سلف محوَّل أو حامل لـ`contain` أن يعيد ارتكاز الطبقة المثبَّتة أو يقصّها. أما صيغة Rust فلا مفصل Teleport لها: إنها تصيّر حيث كُتبت وتترك `position: fixed` في الورقة تتولّى الرفع. أبقها خارج السلفات المحوَّلة (وهو الاختلاف نفسه الذي توثّقه مرايا `Modal` و`Drawer`).

## الشريط: z والتنحّي والزوايا الأربع

في Vue يأتي `z-index` للطبقة من مدير المنبثقات الحيّ: فهي تسجّل بالنوع `"tooltip"` — غير حاجب، وبلا عنوان، وبلا قفل تمرير، وبلا قناة إغلاق خارجي — فالشريط مشتقّ من السجل لا من ثابت سحري، وطبقتان في زاوية واحدة تتراصّان بترتيب الفتح. وداخل ذلك الشريط، تلميح مسجَّل لاحقاً يرسم فوق هذا الكروم؛ والمكتبة لا "تصلح" ذلك بـz سحري، والشيفرة تقول ذلك.

وصيغة Rust لا مدير لها. وثلاث نتائج، كل واحدة اختلاف مقصود:

- `z_index` هي تجاوز الشريط. وتركها يعرف احتياط الورقة `var(--hk-overlay-z-popup, 200)`؛ وضبطها يكتب `--hk-float-z`.
- `yield_to_windows` تقرأ راية **مملوكة للمضيف**: فVue تسأل المدير `hasLiveWindow`، والنظير يأخذ `windows_open` من المضيف ويبوّب عبر `floating_layer_visible(open, yield_to_windows, windows_open)` النقية — `open && !(yield && windows_open)`.
- الطبقة المخفيّة أو المتنحّية تصيّر **لا شيء البتة** (`empty_vnode()`)، تماماً كـ`return null` في Vue.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `FloatingLayer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

البطاقتان هما الزاويتان نفسيهما. وبطاقة Rust تمرّر `z_index: Some(1200)` لأن المضيف الذي لا مدير منبثقات لديه هو من يقرّر الشريط؛ وبطاقة TSX تتركه للسجل. ووقت تشغيل Vue وحده يعرف هل نافذة مفتوحة، فلا يمكن عرض `yieldToWindows` في أي من البطاقتين الساكنتين: فبطاقة TSX تبدأ ظاهرة وتتنحّى في اللحظة التي يُفتح فيها حوار؛ وبطاقة Rust ستمرّر `yield_to_windows: true, windows_open: true` لترسم *لا شيء* — وهي حالة لا تستطيع اللقطة جعلها ذات معنى، ولهذا ليست إحدى الأمثلة.

`[D]` تسجّل Vue الطبقة عند مدير المنبثقات بالنوع **`"tooltip"`**، أي الشريط نفسه الذي تأخذه فقاعة تحويم. وتضع الطبقة أيضاً في `readHkRuntime("popupManager")`. ونظير Rust لا يسجّل في أي مكان — فالمضيف يملك الشريط (`z_index`)، وأي قائمة تصحيح يجب أن تسرد الطبقة بنفسها.

> **ملاحظة على الشيفرة (Rust).** حقل `FloatingLayerProps::children` مطلوب بلا افتراضي، فكل موضع نداء في Rust يجب أن يتهجّى `children:` (والمثالان أعلاه يفعلان). ولا شيء يخفيه ذلك — فـ`Popover` و`Tooltip` تعلنان حقلهما بالطريقة نفسها.

## إمكانية الوصول

- `ariaLabel` هي هوية الطبقة المتاحة كلها: فالقيمة غير الفارغة تُصدر `role="group"` **و**`aria-label` على الـdiv اللفّاف؛ والقيمة الفارغة (الافتراضية) لا تُصدر أيّهما. سمِّ دائماً طبقة تحمل أكثر من عنصر تحكم واحد؛ والطبقة الزخرفية الخالصة يجب أن تبقى بلا اسم.
- الغلاف `pointer-events: none`، فلا يعترض أبداً نقرة موجّهة إلى الصفحة تحته. وهذا يعني أيضاً أن أداة داخله لا تُبلَغ إلا عبر منطقة إصابتها الخاصة — لا تعتمد على الممر حولها.
- **ما دام حوار مفتوحاً يبقى هذا الكروم بلوغاً بالمؤشر لا بلوحة المفاتيح** (في Vue): فحبس التركيز الخاص بالحوار يملك Tab. وهذا هو المقايضة القائمة في الكروم العائم، ومرحّل التركيز خارج النطاق صراحةً في شيفرة Vue. فإن احتاجت الصفحة تشغيل القرص تحت حوار، فعلى الحوار — لا على الطبقة — أن يعرضه. وطبقة Rust لا إدارة تركيز فيها البتة، فمضيفها يملك ترتيب التبويب في كل حال.
- وحين تكون `yieldToWindows` مفتوحة، فطبقة تزول ونافذة مفتوحة تأخذ عناصر تحكمها من ترتيب التبويب معها. فعلى كل إجراء يصير غير بلوغ بتلك الطريقة أن يكون بلوغاً من داخل النافذة أيضاً — وقل ذلك في واجهة النافذة نفسها لا في الطبقة.
- `[D]` تسجّل Vue الطبقة عند مدير المنبثقات مدخلاً في *شريط التلميحات*، وهذا يضعها أيضاً في `readHkRuntime("popupManager")`. أما نظير Rust فلا يسجّل في أي مكان؛ وعلى المضيف الذي يسرد الأسطح المفتوحة للتصحيح أن يسرد هذه الطبقة بنفسه.
- `[D]` تحتفظ طبقة Vue بخانة شريطها وهي متنحّية، ولا تطلقها إلا عند `open: false`؛ وتُستشار `hasLiveWindow` عند التصيير. أما نظير Rust فلا خانة يحتفظ بها — فـ`floating_layer_visible(open, yield_to_windows, windows_open)` محمول نقي يستطيع المضيف نداءه من أي مكان، بما فيه خارج المكوّن، ليسأل السؤال نفسه.

## المكوّنات ذات الصلة

- [Fab](./fab.md) — الزر الذي يستهلك هذه الطبقة عبر `layer="top"` في جانب Vue.
- [Modal](./modal.md) — النافذة التي صُمّمت هذه الطبقة لتعيش أطول منها.
- [Drawer](./drawer.md) — المشكلة نفسها على حافة جانبية؛ وهو لا يطفو فوق الكومة.
- [Popover](./popover.md) — سطح مرتكز، لمحتوى ينتمي إلى زناد لا إلى الصفحة.
