---
title: أدوات التكبير
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls` في Vue و`ZoomControls` في Rust هما المكوّن نفسه على جانبي حدود الـcrate: عنقود التكبير الأقدم — زر تصغير، وقراءة نسبة مئوية اختيارية، وزر تكبير، وزر إعادة تعيين، مصفوفة على صف واحد مضمّن. بخلاف [ZoomToolbar](./zoom-toolbar.md) الحالي، يملك مستوى التكبير **بنفسه**، مبذورًا مرة من prop الـ`zoom`. إنه مرآة إرث بمواءمة: وُجد ليَرسم صفحة Rust وصفحة Vue العنقود نفسه، لا لتخيّره الأسطح الجديدة.

- الاثنان **ليسا** المكوّن نفسه بجلد آخر. `ZoomToolbar` عديم الحالة: كل نية حدث، والكاميرا ملك المضيف. `ZoomControls` ذو حالة: يغيّر إشارته الخاصة، ويقصّ النتيجة بنفسه، ويبلّغ المستوى الجديد عبر `on_zoom_change` / `onZoomChange`. لو ركّبت `ZoomControls` وعارضًا يملك كاميرا أيضًا فستحصل على مصدرَي حقيقة متنافسَين.
- عائلات الرموز تختلف أيضًا. ورقة هذا العنقود مكتوبة بـ`--hi-*` (`--hi-color-bg-elevated` و`--hi-text-secondary` و`--hi-surface`)، بينما الشريط يعكس عائلة `--color-*` / `--space-*` في ورقة Vue. مضيف يوضوع عائلة واحدة فقط يحصل على الأخرى بلا أنماط.
- سطح تحريك-وتكبير يقل كاميرته الخاصة هو [ImagePreview](./image-preview.md) أو [NodeCanvas](./node-canvas.md).

## الاستيراد

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

النصفان يأخذان السطح الميداني نفسه بثمانية حقول؛ صيغة Vue تكتبه `zoom` و`minZoom` و`maxZoom` و`step` و`showPercentage` و`showSlider` و`class` و`onZoomChange`، ولكل خاصية قيمة افتراضية، فيمكن للمضيف أن يتركها كلها.

## المستوى والخطوة والحدود

`zoom` **نسبة صحيحة مئوية** (`100` مستوى السكون والقيمة الافتراضية). `step` (`25`) يُضاف عند التكبير ويُطرح عند التصغير، وتُقصّ النتيجة: التكبير يأخذ سقف `max_zoom` والتصغير يفرش أرضية `min_zoom`، فلا يخرج أي اتجاه عن الشريط. `min_zoom` الافتراضي `25` و`max_zoom` الافتراضي `400`.

حالة disabled الأزرار تُشتق من **قيمة الإشارة الحالية** لا من الخاصية: التكبير متاح ما دام المستوى دون `max_zoom`، والتصغير ما دام فوق `min_zoom` — فعنقودٌ بُذر خارج شريطه يصيّر مع ذلك الأنصاف المعطَّلة الصحيحة. زر إعادة التعيين لا يُعطَّل أبدًا — يُصيَّر دائمًا، وضغطه يكتب `100` بصرف النظر عن الشريط، فمضيفٌ يضع `min_zoom` فوق `100` يحصل على إعادة تعيين تهبط تحت أرضيته الخاصة.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

العنقود الأول جالس على 100% وزرا الخطوة كلاهما حيّان. الثاني مسمّر على سقف `max_zoom` فيصيَّر زر تكبيره معطَّلًا. الثالث على الأرضية فيعطّل التصغير. حالة الـdisabled هي خاصية `disabled` والصنف `hk-zoom-controls-button-disabled` معًا.

## القراءة وعلم المنزلق

`show_percentage` (`true`) يصيّر `div.hk-zoom-controls-percentage` بالقيمة الحالية: عدد صحيح عاري و`%`. هو بأرقام جدولية، متمركز، وممنوح عرضًا أدنى 50px حتى لا يرتجف العنقود عند تغيّر الأرقام.

`show_slider` **مُعلَن لكنه غير مصيَّر** في النصفين. الورقة تحمل قاعدة `.hk-zoom-controls-slider` وسطح الخصائص يفضح العلم، لكن دالة التصيير لا تُبثّ أي عنصر منزلق، فجعله `true` لا يغيّر شيئًا في الـDOM. اعتبره وزنًا ميتًا: مضيف يريد منزلقًا يرسمه بنفسه بجوار العنقود.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## الإبلاغ عن تغيير، و`class`

`on_zoom_change` هو `Option<EventHandler<u32>>` في Rust و`onZoomChange` في Vue، ويُطلق **بعد** كتابة القيمة الداخلية، مع المستوى الجديد المقصوص. يُستدعى من المعالجات الثلاثة كلها، وهو ما يمكّن المضيف من عكس المستوى في نموذجه الخاص. المكوّن يظل يحتفظ بنسخته الخاصة — الخاصية بذرة لا قيمة محكومة — فمضيف يكتب في `zoom` عائدًا عليه أن يتوقع أن الإشارة الداخلية ستغلب حتى يعاد ركب المكوّن.

شقّ توطيني واحد: تلميح زر إعادة التعيين يقرأ مفتاح الفهرس `hikari::zoomControls.reset` في Vue ويتبع لغة الصفحة؛ وRust يكتب الحرفي `title="Reset to 100%"`. الـ`class` يُلحق بقائمة أصناف الحاوية بعد `hk-zoom-controls` (نصف Vue يُسقط السلسلة الفارغة بدل إلحاقها، ونصف Rust يلحقها مع فراغها اللاحق، ولا فرق بينهما يُرى). لا توجد خاصية `style`.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## ملاحظات المصدر: ما يجب ألا يرثه الإرث

- **خاصية بذرة بلا مسار كتابة عائد.** `zoom` يبذر الإشارة الداخلية مرة واحدة؛ لا شيء يعيد المزامنة عندما تتغير الخاصية. مضيف يملك كاميرا لا يستطيع أن يجعل هذا المكوّن يتبعها — تلك هي البنيوية التي كتب بها البديل عديم الحالة.
- **إعادة التعيين تتجاهل الشريط.** معالج إعادة التعيين يكتب `100` دون شرط، حتى مع `min_zoom > 100` أو `max_zoom < 100`، فتُعاد التعيين وقد هبطت خارج المدى الذي يفرضه زرا الخطوة.
- **`show_slider` لا يفعل شيئًا**، كما وُصف أعلاه.

واحدة من هذه ليست عللًا تُدارك في الشيفرة الجديدة؛ هي أسباب تفضيل [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**الخصائص** — `ZoomControls`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## إمكانية الوصول

- الأزرار الثلاثة عناصر button أصلية. زرا التصغير والتكبير **بلا اسم يمكن الوصول إليه** — لا يحملان إلا أيقونة، والنص الوحيد على زر إعادة التعيين هو `title="Reset to 100%"` (مفتاح الفهرس في Vue، والحرفي في Rust)، الذي يستعمله المتصفح اسمًا احتياطيًا. مستخدم قارئ الشاشة يسمع «زر، زر، Reset to 100%»؛ فضع `aria-label` على غلاف العنقود، أو اغلف كل زر بتحكم موسوم من صنعك.
- الأيقونات رموز بحجم 18px — ناقص، وتكبير بزائد، ومكبرة؛ Rust يحمل طقم MDI الخاص بالـcrate وVue يحمل lucide. ليست موسومة `aria-hidden`، فقد يقف قارئ الشاشة على الـSVG المضمّن؛ وطقم الأيقونات لا يضيف نص عنوان من نفسه.
- القراءة تتغير في صمت. لا `role="status"` ولا منطقة live: مستخدم لوحة مفاتيح يضغط التكبير مرتين لا يسمع شيئًا — المستوى الجديد مرئي فقط.
- الـ`disabled` أصلي، فالحد يستبعد الزر من ترتيب الجدولة لا يشيّه في مكانه.

## المكوّنات ذات الصلة

- [ZoomToolbar](./zoom-toolbar.md) — انعكاس عديم الحالة لعنقود Vue القانوني؛ البديل لهذا المكوّن على الأسطح الجديدة.
