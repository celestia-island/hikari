---
title: نظام نجوم
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem نظام نجوم

`HkStarSystem` مشهد أعمال ثلاثي الأبعاد جاهز: تجلس المحاور في نقطة الأصل وعلى حلقة بالزاوية الذهبية كشموس النظام، وتدور حولها العقد ككواكب، ويحمل كل جسم حبّة تسمية باسمه وحالته وتفصيله. وهو ينتمي إلى المركَّب board-3d لأنه يرسم [Board3D](./board-3d.md) ولا شيء غيرها — فالجذر وفتحة اللوحة وطبقة التسميات والتراكب كلها للوحة.

والمضيف يملك السجل والاختيار؛ والمكوّن يملك **التخطيط** الحتمي: أي نجم ينتمي إليه الكوكب، ونصف قطر مداره، ودورته، ودورانه. وذلك التقسيم هو المقصود — فالتخطيط لا يخمّن الطوبولوجيا أبداً، بل يشتقّ المواضع من تجزئات ثابتة للمعرّفات فيرسم السجل نفسه المشهد نفسه دائماً.

### متى يُستخدم

- استخدمه عندما تعرض صفحة أسطولاً أو عنقوداً أو أي طوبولوجيا محور وأذرع تُقرأ نظاماً أفضل من رسم بياني.
- واللوحة وحدها، بأجسام الصفحة نفسها، هي [Board3D](./board-3d.md)؛ والخريطة المصغّرة التي ترسيها في الزاوية هي [Minimap3D](./minimap-3d.md).
- والتخطيط الثنائي الأبعاد هو [Board](./board.md)؛ وهذا المكوّن مشهد لا محرر رسم بياني.

## الاستيراد

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` مطلوبة على الجانبين وهي المدخل الوحيد الذي يحتاجه التخطيط. وعلى جانب Vue كل جسم `{ id, label, role, status, online, endpointCount?, detail? }` بـ `role` إما `"star"` أو `"planet"`؛ وعلى جانب Rust هو `StarSystemBodyInput` بـ `role: StarSystemRole` والحقول نفسها، مع `endpoint_count: u32` و`detail: String` موضِعيَّين. وكل حقل غير المعرّف بيانات ينسخها التخطيط على الحبّات ولا يفسّرها — إلا `role`، التي تقرّر شمساً أو كوكباً، و`endpoint_count`، التي ترسم نظام الأقمار.

و`minimap_slot` مطلوبة في نظير Rust وتركّب [Minimap3D](./minimap-3d.md) الخاصة بالمضيف؛ و`children` طبقة التراكب.

## قواعد التخطيط

يجلس محور واحد في نقطة الأصل كشمس النظام. وتأخذ المحاور المتعددة حلقة بالزاوية الذهبية — بفجوة واسعة بما يكفي ألا تتراكم شمسان. ويُسنَد الكوكب إلى نجم بتجزئة ثابتة لمعرّفه، وهي تخطيط لا طوبولوجيا أبداً؛ ونصف قطر مداره يأتي من ترتيبه في حضنة ذلك النجم، فلا تتزاحم أنصاف الأقطار داخل نظام واحد. والدورات بطابع كبلري (`T ∝ r^1.5`) والدورانات تُقايس بالطبقة، فيستغرق كوكب خارجي زمناً أطول بمرئي من داخلي.

والتجزئة منسوخة بايتاً ببايت من مصدر Vue، بما في ذلك التفصيل الذي يجعل ضربها الأخير ضربَ double في JavaScript ويقرّر حاصلُه المدوَّر البتات الدنيا. وذلك يهمّ: فتجزئة "أنظف" صحيحةً كانت ستسند الكواكب إلى شموس مختلفة عن مشهد Vue، فتختلف المعاينتان على السجل نفسه.

والأقمار محدودة لكل جسم — فمحور بستين محطة يجب ألا يدفن المشهد حصوات — بينما ما زالت حبّة التسمية تُبلِّغ بالعدد الحقيقي.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## التسميات والاختيار والكاميرا

تُظهر حبّة كل جسم `label · status · detail`، موصولةً بنقطة وسطى وتتجاوز الأجزاء الفارغة؛ وحبّة قلب السجل تقول "Core" افتراضياً. والحبّات النظير في DOM لتسميات CSS2D في اللوحة، فتسكن شجرة إمكانية الوصول في الصفحة نصاً ويمكن نقرها للاختيار. والاختيار يُطلق `update:selectedId`؛ والنقرة الصريحة على الجسم المختار أصلاً ما زالت تعيد توسيط الكاميرا، و**فكّ** الاختيار وحده عديم الأثر. والاختيار الذي يغادر جسمه السجل يُمسح ويُطلق `null`.

والكاميرا كاميرا اللوحة، تثبّتها هذه المكوّنات: `fov` ‏45، ونافذة مسافة 3 … 420، وخلفية شفافة، وعين ابتدائية عند `[22, -19, 34]`. ويطير المشهد عندما يكون الاختيار صريحاً، لكن **إعادة التركيب تستعيد المؤشر بلا طيران** — فرحلة مشهد ← قائمة ← مشهد يجب ألا تخطف الكاميرا. وتكشف Vue أيضاً `focusBody(id)` و`frameFleet(ms)` لمضيف يريد قيادة تلك الطيرانات مباشرة.

`[D]` الجانبان يحملان المشهد بشكل مختلف. فـ Vue تبني `holographicFleetScene` على محرّك اللوحة — مجسّمات متعددة الأوجه، وأكاليل، وأقمار، وحلقات مدارات، وأضواء — وتتخلّص من كل مورد GPU بنفسها. ونظير Rust يركّب سطح اللوحة المنعكس ويسلّمه الكاميرا التي سيستخدمها الأسطول مع الحبّات المسقطة؛ وكل ما يحتاجه مضيف لرسم الأجسام مصدَّر (`star_system_build_spec`، و`star_system_body_position_at`، و`star_system_satellite_orbit`، و`star_system_fleet_enclosure`، و`star_system_focus_flight_pose`، و`star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## الساعة ومنسّق الحبّة وما هو من عمل المضيف

يعمل مشهد Vue على حلقة حركة اللوحة ويضع كل جسم عند `elapsed`؛ والإطارات تأتي من المُصيِّر، فعمل المضيف الوحيد هو السجل. وتتيح `makeLabel` و`makeCoreLabel` للمضيف صكّ عناصر حبّاته — مترجمة، وثرية، بسلوك نقر خاص — بينما الافتراضي يبني `div.hk-star-system-chip` بالنص الموصول.

`[D]` نظير Rust يستبدل الثلاثة: فـ `t` **خاصية متحكَّم بها** (ثوانٍ منذ بدء المشهد)، فالإسقاط والمراسي والتأطير دوالّ خالصة لـ `(bodies, t)`؛ و`label_formatter` نداء body → string، لأن مُصيِّر WASI لا يستطيع صكّ عقد DOM. وظاهر الحبّة (`.hk-star-system-chip[.is-core]`) هو ظاهر الورقة على الجانبين ومتطابق.

`[D]` ومراقب الاختيار المتبدّد يصير تقييماً خالصاً على جانب Rust (`star_system_selected_still_exists`)، فيطبّقه مُخفِّض المضيف نفسه دون مراقب. `[D]` وقائمة `bodies` في Rust تُعاد تخطيطها في كل عرض — والتخطيط الحتمي يجعل ذلك رخيصاً — بينما تعيد Vue بناء المشهد فقط عندما يتغيّر مرجع السجل.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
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
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**الخصائص** — `StarSystem`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## إمكانية الوصول

- يرث المشهد إمكانية وصول اللوحة: **لا دور ولا اسم ولا tabindex** على الجذر، وكل تفاعل الكاميرا بالمؤشر وحده. والحبّات المحتوى الوحيد الذي يبلغه قارئ الشاشة.
- والحبّات نص DOM حقيقي (`label · status · detail`)، فيسمع القارئ هوية كل جسم وحالته رغم أن الأجسام نفسها مجسّمات ثلاثية الأبعاد. وتتيح `makeLabel` في Vue لمضيف وضع شكل أقوى هناك (عنواناً، أو زراً)؛ ويعيد `label_formatter` في Rust نصاً فقط، فحبّاته لا تحمل دوراً خاصاً بها.
- والحبّات قابلة للنقر للاختيار، وهو ما يجعلها أدوات مؤشر بلا مسار لوحة مفاتيح؛ والمضيف الذي يحتاج اختياراً من لوحة المفاتيح ينبغي أن يرسم سجله في فتحة التراكب ويقود `selectedId` منه.
- ولا منطقة حيّة تعلن تغيّر اختيار أو جسم يخرج من الاتصال — فـ `online` لا تغيّر إلا الرسم. والمضيف الذي يُبلِّغ بانتقالات الحالة يفعل ذلك في مظهره داخل التراكب.
- والخريطة المصغّرة التي ترسيها اللوحة تحمل أسماءها على كل زر؛ انظر [Minimap3D](./minimap-3d.md).
- ومع `failed` تنتقل اللوحة إلى فتحتها الاحتياطية التي يوفّرها المضيف؛ فاجعل تلك الفتحة رسالة حقيقية لا عنصراً فارغاً، لأن شيئاً لا يعلن الانتقال.

## المكوّنات ذات الصلة

- [Board3D](./board-3d.md) — السطح الثلاثي الأبعاد الذي يُرسم عليه هذا المشهد، والصفحة التي توثّق الكاميرا وطبقة التسميات وعقد النقر.
