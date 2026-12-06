---
title: بطاقة تعريف الشاشة
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard بطاقة تعريف الشاشة

`HkScreenIdentifyCard` البطاقة الكبيرة المرقَّمة التي تجيب عن "أي شاشة هذه؟" — مربّع كبير برقم أسود، واسم شاشة اختياري تحته، وشارة عدّاد متدحرج في الزاوية. وهي تنتمي إلى عائلة تعريف الشاشة التي يركّبها مضيفها ([ScreenIdentifyHost](./screen-identify.md)) على طبقة HUD المحيطة؛ والبطاقة نفسها عرضية وترسم ما تُعطى وحده.

- ولا تركّبها مباشرة إلا عندما يملك المستدعي النصفين اللذين يوفّرهما المضيف عادةً: حالة الحمولة/العدّاد، والطبقة التي ترسو عليها. وإلا فركّب المضيف مرة واحدة وأطلق التوهّجات عبر سياق تعريف الشاشة.
- والبطاقة مقاومة للسمة بالقصد: سطح فاتح ثابت ورقم أسود، فرقم ملصق على جدار شاشات يُقرأ واحداً في كل سمة ويُعرَف من عبر الغرفة.
- وحبّة حالة صغيرة تقول اتصالاً لا هوية شاشة هي `StatusPill` — عائلة أخرى ومهمة أخرى.

## الاستيراد

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` هو التصدير الافتراضي للبطاقة في برميل Vue (مع نوع `ScreenIdentifyPlacement`)؛ ويعيد المضيف تصدير الموديول نفسه. وعلى جانب Rust يكون `ScreenIdentifyCard` و`ScreenIdentifyCardProps` عند **جذر الـ crate** — بلا مسار `theme::` وبلا استيراد إضافي، لأن خصائص البطاقة في الـ prelude. وكتابة كتلة `rsx!` تعمل لها، خلافاً لنظائر `theme::` في أماكن أخرى من هذه الدفعة:

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

تستخدم الأمثلة هنا شكل النداء الصريح (`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`) لأنها تلفّ البطاقة في حاوية بمقاس، وشكل النداء يُبقي نوع عائد المساعد واضحاً.

## الرقم والاسم والتسمية

`number` مطلوبة وهي ما تصرخ به البطاقة: رقم شاشة على مستوى الأسطول يبدأ من واحد بالاصطلاح، وإن صلح أي تسمية قصيرة. ويأخذها نظير Rust `String` لأن البطاقة تطبعها فقط — وVue تقبل رقماً أو سلسلة وتطبع أياً منهما بالطريقة نفسها. و`name` اسم الشاشة الثابت المطبوع تحته (تسمية نافذة، أو اسم غرفة، أو عنوان مستخدم)؛ وفارغاً أو غائباً لا يُرسم السطر.

و`label` تتجاوز الاسم المركَّب الذي يمكن الوصول إليه. ومتروكةً تركّب البطاقة الاسم من الرقم ومن الاسم عند وجوده: جملة "Screen {number}" أو "Screen {number}, {name}" المترجمة. ومضيف يريد صياغة مختلفة — لغة بترتيب كلمات مختلف — ينبغي أن يمرّر `label` بدل إعادة تنسيق الجملة.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```



ثلاثة أشكال للبطاقة نفسها: رقم وحده، ورقم مع اسم، وتسمية صريحة للحالة التي كانت الجملة المركَّبة ستسمّي فيها الشاشة باسم ركيك. وسطر الاسم في البطاقة الوسطى هو ما يجعل الرقم مقروءاً لمن يقف عند الجهاز؛ والرقم هو ما يجعله مقروءاً من عبر الغرفة.

## شارة العدّاد والزوايا

`secondsLeft` (Vue) / `seconds_left` (النظير) عقد العدّاد كله: أكبر من صفر يركّب شارة الرقم المتدحرج في الزاوية، والصفر أو الغياب يخفيها كلياً. ولا خاصية لمدة البقاء نفسها — فالبطاقة لا تملك مؤقّتاً، بل ترسم رقماً حسبه نصف الحالة. وذلك يُبقي البطاقة صالحة في لقطة ساكنة ويُبقي التوقيت قابلاً للاختبار بلا متصفح.

و`placement` توضّع البطاقة: `bottom-left` (الافتراضية)، و`bottom-right`، و`top-left`، و`top-right`. والقيمة منطقية لا مادية، فلغة من اليمين إلى اليسار تنعكس فيها زوج اليسار/اليمين وتبقى الحافتان العليا والسفلى في مكانهما؛ والورقة تعتمد `inset-inline-*` للزوج الأفقي و`top` / `bottom` للعمودي. وعلى جانب Rust تكون `countdown_key` خاصية خاصة بالنظير: هي الهوية التي يعتمد عليها سجل القلب المشترك، فإعادة توهّج الرقم نفسه تبدأ الرقم من خانة راحة بدل التحرّك نزولاً من التوهّج السابق. والقيمة الفارغة ترجع إلى الرقم وحده.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

زاويتان من الأربع، في كل منهما ثانيتان متبقيتان. وسمة `data-placement` التي تحملها كل بطاقة هي ما تعتمد عليه الورقة لهندسة الزاوية، فلا تنحرف القيمة عن الموضع المرئي.

## عرضية بالعقد، وعمل المضيف

البطاقة لا تملك شيئاً: ترسم الرقم والاسم والثواني التي سُلِّمت لها وتعود. وكل ما يجعل التعريف *يُحسّ* تعريفاً — مدة البقاء، والنبضة، والإزالة التلقائية، وإعادة التشغيل عند طلب ثانٍ، والطبقة التي تُبقي البطاقة فوق النوافذ — ينتمي إلى نصف الحالة وإلى المضيف. وذلك التقسيم هو ما يتيح استخدام البطاقة نفسها في معاينة توثيق ساكنة، وفي اختبار، وفي التطبيق الحيّ بلا تفريع سلوكي.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**الخصائص** — `ScreenIdentifyCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

البطاقة ذات الثانية صفر هي حالة الاحتفاظ مفتوحةً (`duration_ms: 0` في طلب)، حيث تغيب الشارة لأنه لا مدة بقاء تُعدّ؛ وتبقى البطاقة إلى أن يزيلها المضيف. والتنفيذان يرسمان هذا بالضبط.

## إمكانية الوصول

- البطاقة `role="status"` مسمّاة بالجملة المركَّبة — "Screen 7" أو "Screen 7, Studio left" — أو بـ `label` الصريحة. و`role="status"` منطقة حيّة مؤدَّبة، فيُعلَن الرقم عند ظهور البطاقة لا عند تركيز شيء وحده.
- وشارة العدّاد داخل span `aria-hidden`: فهي تتغيّر كل نبضة، وإعلان رقم ينبض كان سيدفن الإعلان الوحيد الذي يهمّ. ومدة البقاء يُقصد أن تُحسّ لا أن تُقرأ.
- والبطاقة لا تكشف عنصراً قابلاً للتركيز ولا هدف نقر. ومستخدم يحتاج إزالتها يعتمد على انتهاء مدة البقاء أو على `dismissScreenIdentify` عند المضيف؛ ولا زر إغلاق يُوصل إليه بـ Tab بالقصد.
- وسطر الاسم نص عادي داخل المنطقة المسمّاة، لا اسماً ثانياً — فيسمع قارئ الشاشة جملة واحدة لا رقماً يتبعه مقطع بلا تسمية.

## المكوّنات ذات الصلة

- والتوضيع منطقي (واعٍ بـ inline-start)، فموضع الإعلان لا يتغيّر بينما تنعكس الزاوية المرئية؛ ومضيفون يوضّعون مظهراً شقيقاً في الزاوية نفسها ينبغي أن يستخدموا القيمة المنطقية نفسها.
- [ScreenIdentifyHost](./screen-identify.md) — المكوّن الذي يركّب هذه البطاقة على طبقة HUD المحيطة ويملك مدة البقاء والعدّاد وقناة الإطلاق.
