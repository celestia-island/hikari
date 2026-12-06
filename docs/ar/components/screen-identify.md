---
title: مضيف تعريف الشاشة
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost مضيف تعريف الشاشة

`HkScreenIdentifyHost` هو الصمغ الذي يجيب عن "أي شاشة هذه؟": ركّبه مرة واحدة لكل نافذة، فيستطيع أي جزء من التطبيق أن يطلب بطاقة كبيرة مرقَّمة تتوهّج في زاوية العرض، فوق كل شيء، لثوانٍ. وهو لا يملك ترقيماً ولا نقل بيانات — فالتطبيق يقرّر كيف تجد الشاشات بعضها وما الرقم الذي تحمله كل واحدة؛ وhikari يملك مدة البقاء والعدّاد والطبقة والبطاقة.

- فركّبه مرة واحدة، بجانب مظهر الصدفة — لا لكل صفحة ولا لكل مسار. فمضيف ثانٍ يرسم بطاقة ثانية.
- والبطاقة التي يرسمها `HkScreenIdentifyCard`، وهي عرضية ويمكن تركيبها مباشرةً عندما يملك المستدعي الحمولة والطبقة أصلاً. وأطلق التوهّج من أي مكان عبر سياق تعريف الشاشة لا عبر هذا المكوّن.
- والطبقة التي يرسو عليها هي HUD المحيطة، النطاق نفسه الذي يملكه `AmbientLayer`؛ والمضيف لا يختار شيئاً في الطبقة يتجاوز الزاوية.

## الاستيراد

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

جانب Vue مكوّن حقيقي في البرميل مع قطع نصف الحالة الثلاث — `useScreenIdentify` للوصول التفاعلي، و`showScreenIdentify` / `dismissScreenIdentify` للنداء الأمرِيّ الذي يستطيع أي موديول إجراؤه. وجانب Rust يختلف في النوع: فـ `ScreenIdentifyHost` و`ScreenIdentifyCard` مكوّنان عند جذر الـ crate (بلا حاجة إلى مسار `theme::`)، ونصف الحالة مجموعة دوال حرّة — `show_screen_identify`، و`dismiss_screen_identify`، و`use_screen_identify` — مسنودة بإشارة `thread_local!` لا بمفرد موديول، لأن صفحة واحدة نافذة واحدة.

والشيء الوحيد الذي يجدر معرفته قبل كتابة سياج: المضيف يقرأ تلك الإشارة وقت العرض، فصفحة لم تُمسّ ترسم **لا شيء**. ويمكن للمثال الساكن أن يُظهر البطاقة بتركيب `ScreenIdentifyCard` مباشرةً بحمولة، وهو ما يفعله القسم الثاني أدناه.

## التركيب مرة واحدة، والنصفان اللذان يجمعهما

عمل المضيف كله سطر واحد في العرض: إن كانت الحالة غير نشطة فأعد vnode فارغاً؛ وإلا فارسم `ScreenIdentifyCard` داخل `AmbientLayer`. وهو لا يقرّر سياسة — لا نقل بيانات ولا ترقيماً ولا قواعد تطبيق.

و`placement` الزاوية التي ترسو فيها البطاقة: `bottom-left` (المقعد الافتراضي)، و`bottom-right`، و`top-left`، و`top-right`. والقيمة *منطقية*، ففي لغة من اليمين إلى اليسار ينعكس زوج اليسار/اليمين وتبقى الحافتان العليا والسفلى في مكانهما — فـ "bottom-left" تعني الزاوية التي تبدأ منها القراءة لا الزاوية المادية. و`label` تجاوز للاسم الذي يمكن الوصول إليه يُمرَّر إلى البطاقة؛ فاتركها فتركّب البطاقة اسمها المترجم من الرقم واسم الشاشة الاختياري.

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

البطاقة تُرسم فارغة لأنه لا توهّج جارٍ في عملية جديدة — وتلك حالة الراحة الصحيحة لا مثالاً مكسوراً. فكل ذراع من العقد (خامل ← عرض ← نبضة ← إزالة) دالة خالصة على `ScreenIdentifyState`، فيستطيع المضيف اختبار توصيله وحده بلا متصفح.

## الحمولة: الرقم والاسم ومدة البقاء

الطلب يحمل `number` على مستوى الأسطول (سلسلة على جانب Rust — وVue تقبل رقماً أو سلسلة وتطبع أياً منهما)، و`name` ثابتاً اختيارياً للسطر تحت الرقم، و`duration_ms` اختيارية. و`None` تأخذ مدة البقاء الافتراضية ثلاث ثوانٍ؛ و`Some(0)` تُبقي البطاقة مفتوحة إلى أن تُزال — نمط "لا عدّاد، سأغلقها بنفسي" الذي يريده المضيف عندما تكون البطاقة طلب تأكيد لا توهّجاً.

ومدد البقاء تُطبع **بثوانٍ صحيحة** عبر الرقم المتدحرج المشترك، فقيمة فوق تسع ثوانٍ تقتطع رقم عشراتها: فالتعريف مقصوده لمحة، والمُنسِّق يفترض باقياً من رقم واحد. و`show` ثانية والتوهّج جارٍ لا تمدّد الموعد القديم — بل تعيد تشغيل التوهّج بالحمولة الجديدة وترفع عدّاد جيل، فتدرك سلسلة المؤقّتات الجارية التفاوت وتتوقف بدل أن تنازع الجديدة.

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## البطاقة نفسها، ووقت التشغيل الذي يحمله المضيف

`HkScreenIdentifyCard` القواعد البصرية التي يتشاركها كل مضيف: مربّع كبير مقيَّد بمنفذ العرض بسطح فاتح ثابت ورقم أسود، فيُقرأ التعريف من عبر الغرفة ويبدو واحداً في كل سمة؛ والرقم العنصر الصاخب الوحيد، واسم الشاشة الاختياري والعدّاد المتدحرج شارتا زاوية. و`seconds_left` فوق الصفر تركّب العدّاد؛ والصفر يخفي الشارة كلياً. و`placement` و`label` تتصرّفان كما في المضيف، لأن المضيف يمرّرهما ببساطة.

**[D]** نصف الحالة هو حيث يفترق النظير عن Vue، والافتراقات هي ما على مضيف Rust التصرّف به. فـ Vue تجدول `setTimeout` + `setInterval`؛ ولا خطّاف مؤقّت على نطاق المكوّن في tairitsu، فيجدول النظير سلسلة `platform::set_timeout` واحدة عبر عدّاد جيل، والنبضة التي تتجاوز الموعد هي التي تُنهي التوهّج. وخللان في Vue يُصلحان لا يُعكسان: يمكن لنبضة أن تمسح مؤقّت البقاء وتترك التوهّج نشطاً إلى الأبد، ويمكن لنبضة أن ترسم باقياً صفراً قبل إطار. والتوهّجات المحفوظة مفتوحة (`duration_ms: 0`) لا تجدول سلسلة في أي تنفيذ. والاسم الذي يمكن الوصول إليه مركَّب من مفاتيح `hikari-i18n` لا من سياق i18n في Vue، ويكشف النظير `screen_identify_host_content` كقرار المضيف كله دالةً خالصة — فالخمول لا يرسم شيئاً، والنشاط يرسم البطاقة على الطبقة المحيطة.

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**الخصائص** — `ScreenIdentifyHost`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

هذه البطاقة التي يرسمها المضيف ما دام التوهّج حيّاً: الرقم، والاسم الثابت تحته، وثلاث ثوانٍ على الشارة. و`countdown_key` هوية خاصة بالنظير لسجل القلب المشترك — فالمضيف يركّب الرقم مع جيل التوهّج ليبدأ إعادة توهّج الرقم نفسه من خانة راحة؛ والقيمة الفارغة ترجع إلى الرقم وحده، تماماً كما هنا.

والطبقة المحيطة تحت البطاقة هي ما يجعل العلامة تعيش: فهي تركب نطاق HUD، الذي يرسم فوق كل منبثقة بما فيها خلفية الحوار، وتُبقي أحداث مؤشرها مطفأة فلا تحجب البطاقة نقرة. والبطاقة تحمل `role="status"` والاسم الذي يمكن الوصول إليه؛ والطبقة بلا تسمية بالقصد، لأن علامة معمارية ثانية لمضيف زخرفي لا تضيف إلا ضجيجاً.

## إمكانية الوصول

- البطاقة `role="status"` بـ `aria-label` مركَّب من الرقم والاسم الاختياري — "Screen 3" أو "Screen 3, Studio left" — أو من خاصية `label` الصريحة عند تمريرها. وspan الرقم وspan الاسم نص عادي داخل تلك المنطقة المسمّاة.
- وشارة العدّاد `aria-hidden`: فالثواني إشارة إيقاع بصرية لا معلومة يحتاجها قارئ الشاشة، وإعلان رقم متغيّر على منطقة حالة ضجيج. فمدة البقاء تُحسّ لا تُقرأ.
- ولا شيء في البطاقة قابل للتركيز والطبقة المحيطة فوقها خاملة للمؤشر، فالتوهّج لا يسرق التركيز ولا يعترض ضغطة أبداً. ولهذا توجد `dismissScreenIdentify` مساراً برمجياً لا زراً.
- ولأن المضيف لا يرسم شيئاً وهو خامل، تظهر منطقة حالة في شجرة إمكانية الوصول فقط ما دام توهّج حيّاً — سلوك الإعلان المؤدَّب الذي تُقصد له عقدة `role="status"` بدل منطقة فارغة دائمة.
- وقيمة التوضيع منطقية، فتنعكس في لغة من اليمين إلى اليسار؛ والحافتان العليا والسفلى لا تتحرّكان. ومضيف يوضّع مظهراً آخر قرب الزاوية نفسها ينبغي أن يستخدم المقعد المنطقي نفسه.

## المكوّنات ذات الصلة

- [AmbientLayer](./ambient-layer.md) — نطاق HUD الذي يرسو عليه المضيف البطاقة، والمكوّن الذي يملك الرسم فوق كل منبثقة، بما فيها خلفية الحوار.
