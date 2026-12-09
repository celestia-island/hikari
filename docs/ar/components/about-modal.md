---
title: حوار التعريف
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal حوار التعريف

`HkAboutModal` هو نافذة الإصدار / "About this build" في المكتبة: حوار موسّط بعرض 30rem ومحتواه كله بطاقة العلامة التجارية — رصيف شعار أو صورة، واسم التطبيق وإصداره، وجملة حقوق المشاركين، وبطاقة مواصفات لإصدارات المكوّنات، وصفوف روابط الترخيص والموقع، والإيداعات القانونية، وسطر حقوق النشر. وتلك البطاقة هي `AboutBody`، والحوار ليس شيئاً سوى [Modal](./modal.md) يركّبها، فيرسم حوار التعريف ولوحة إعدادات سطح المكتب متناً واحداً بدل نسختين تنحرفان.

- استعمله من صف "About" في قائمة، أو من حبّة إصدار في التذييل، أو من زر المساعدة الذي تنمو إليه كل وحدة تحكّم في النهاية. والسطح للقراءة فقط: لا نموذج، ومنفذ خروج واحد.
- ركّب `AboutBody` مباشرة حين يملك المضيف إطاراً بالفعل — لوحة إعدادات، غطاء وضع عرض كامل، درج. فزخرفة النافذة ومسارات الإغلاق والعرض كلها ملك لـ [Modal](./modal.md)؛ وهذه الصفحة توثّق خصائص الحوار وعقد البطاقة.
- حبّة الإصدار التي تفتح هذه النافذة ليست هذا المكوّن: بل زر في ترويسة أو شريط، مثل خانة الإصدار في [StatusBar](./status-bar.md).

## الاستيراد

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` في برميل Vue باسمه الكامل وبالاسم البديل `HAboutModal`. ونظير Rust عضو في `theme::`: فهو ليس في جذر الـ crate ولا في الـ prelude، وفاحص السياجات يثبّت ذلك بقوة تستحق الكتابة. وبتجميع الصيغ الثلاث الجلية ضد هذه الشجرة:

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`، مع ملاحظة أن أقرب اسم هو `AboutModalProps`. فـ `rsx!` يحلّ كتل المكوّنات عبر مجموعة خصائص الـ prelude، ولا يوجد في الـ prelude إلا نوع `*Props`.
- `rsx! { theme::AboutModal { … } }`، و`use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token` مشيراً إلى `::`. فكتلة المكوّن تأخذ **معرّفاً** مجرّداً، لا مساراً أبداً.
- ولا `use hikari_components::theme::AboutBody;` متأخر (ولا `AboutModal`) يطرد الـ prelude: فكل مثال يبدأ بـ `use hikari_components::*;` الشامل، وماكرو `rsx!` ما زال يستشير مجموعة خصائص الـ prelude، و`use` ثانٍ بالاسم الطرفي نفسه يحجبه هذا الـ prelude.

فصيغة السياج إذن هي نداء الدالة بالمسار الكامل — `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })` — داخل دالة مساعدة تُرجع `VNode`، مع بناء أي غلاف بـ `tairitsu_vdom::VElement` وتضمين الدالة المساعدة كطفل `{expr}` لعنصر حقيقي. و`AboutModalProps` نفسه *موجود* في الـ prelude، فشكل `AboutModalProps { … }` العادي متاح؛ والمحتاج إلى المسار هو تسمية المكوّن.

## مغلق افتراضياً، وماذا يعني الإغلاق

`open` راية خاضعة للتحكم افتراضها `false`، والحوار المغلق يُرجع vnode فارغاً — فيركّبه المضيف مرة واحدة ويقلب الراية. ولا شيء بالداخل يدير ظهوره، ولا يوجد `show()` أمرِيّ.

وقناة الخروج الوحيدة هي `on_open_change`: فـ ✕ في شريط العنوان والضغط على الغلاف كلاهما يناديها بـ `false`، ويكتب المضيف `open` عائدة. ولا شيء في المتن يُطلق شيئاً، وكل رابط في البطاقة يُفتح في تبويب جديد (`target="_blank"` و`rel="noopener noreferrer"`) بدل أن يتنقّل بالنافذة — فقراءة رابط لا تغلق البطاقة خطأً أبداً. وEscape والضغط على الغلاف ملك الـ `Modal` المنظور؛ انظر [Modal](./modal.md) لعقد الإغلاق والتركيز كاملاً.

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

البطاقة أعلاه هي حالة السكون — `open` غير مضبوطة، فالشظية فارغة والصفحة هي الشيء الوحيد على الشاشة. أما بطاقة Rust التالية فتمرّر `open: true` وتُظهر ما يرسمه المضيف بعد أن يكتب الراية عائدة.

## الهوية وحقوق المشاركين وبطاقة المواصفات

الترويسة ثابتة ومرتّبة: شارة الشعار (`logoSrc` كعنصر `img` بـ `alt=""`، وإلا فرصيف يحمل أول حرف من اسم التطبيق بأحرف كبيرة)، ثم اسم التطبيق كعنصر `h2`، ثم سطر الإصدار المبني من كلمة "Version" المترجمة زائد `version`. و`tagline` ينضم إلى ذلك السطر بعد فاصل `·` بـ `aria-hidden`.

وتُفتح كتلة حقوق المشاركين حين يكون `credits` غير فارغ أو `description` غير فارغ، وتُغلق فيما عدا ذلك. والحق مقطع `text` حرفي أو `name`؛ فـ `name` مع `href` رابط حقيقي، وبلا رابط عنصر `span` عادي بـ `.s-about-modal-credit-name`، والجزء الذي لا يحمل أياً منهما يُسقَط. وبطاقة المواصفات صف تسمية/قيمة لكل مكوّن: `value` يُرسم في الخانة الأحادية، و`meta` حبّة نبرة منفصلة، و**`value` الفارغة تُسقط الخانة الأحادية كلياً** — وهكذا يُقرأ مكوّن لا شيء يبلّغ عنه كتسمية `danger` حمراء واحدة بدل سلسلة إصدار `unknown`.

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
            hikari_components::theme::AboutComponentVersion {
                label: "WebUI".to_string(),
                value: "0.12.3".to_string(),
                meta: Some("production".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
            },
            hikari_components::theme::AboutComponentVersion {
                label: "Node engine".to_string(),
                value: String::new(),
                meta: Some("not wired up".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
            },
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
يظهر هناك فرعا عقد الصف كليهما: إصدار بحبّة بيئة موجبة، ومحرّك غير موصول قيمته الفارغة تزيل الخانة الأحادية. والنبرة قيمة خاضعة للتحكم (`meta_tone`)، ولا تُستنتج من النص أبداً — فالمضيف الذي يمرّر كلمة `"unknown"` يحصل على تلك الكلمة بالخط الأحادي بدل شكل التسمية وحدها.

## الروابط والإيداعات واختلافات الإطار

تتشارك التراخيص والروابط الخارجية الرسّام نفسه. فكل قائمة غير فارغة تصير مجموعة حبّات (`data-slot="licenses"` / `"links"`)، والعنصر الذي لا يحمل `label` ولا `icon` يُرشَّح خارجاً — والمرشّح موجود تحديداً حتى لا يمكن أن يُشحَن مرتكز خفيّ لكنه قابل للتركيز اسمه الوحيد عنوان URL خام — و`face` يختار العرض: `chip` (وسم شفاف هو الافتراضي)، أو `plain` (نص عارٍ)، أو `accent` (نص عارٍ باللون الأساسي). والاسم الميسَّر يُحسَم بترتيب واحد: `aria_label` الصريح، ثم التسمية، ثم اسم علامة العنصر الأيقوني فقط، ثم `href` الخام.

و`filings_as_chips` ينقل الروابط القانونية (`footer_links`) من صف نص التذييل العاري إلى مجموعة حبّات خاصة بها `data-slot="filings"`؛ فوجه سطح المكتب القائم هو الحبّات، وافتراضي الحوار هو الصف العاري. وتذييل حقوق النشر يُرسم دائماً شعار `Badge` باهت يقرأ `© {year} {holder}`، حيث يعود المالك إلى اسم التطبيق عند الغياب.

**[D]** أربعة فروق بين حوار Vue ونظير Rust، وكلها مقصودة:

- **لا رمز علامة.** مجموعة lucide المضغوطة لا تحوي علامة GitHub، فلا تُرسم الأيقونة البادئة أبداً ولا يُصدر `s-about-modal-link-has-icon` أبداً. وعندئذٍ يكون الرابط الأيقوني فقط خفياً لكنه قابل للتركيز، لذا يطبع النظير *اسم* العلامة ("GitHub") كنصه المرئي — وهي السلسلة نفسها التي يستخدمها Vue اسماً ميسَّراً.
- **`backdrop` عنصر `Element`، لا مصنع.** يأخذ Vue دالة `() => unknown` كي تستطيع الطبقة إعادة بناء شجرة حيّة؛ والنظير يأخذ الشجرة نفسها وما زال يملك القص وتعطيل المؤشر وحدهما.
- **السنة محوَّلة من الساعة.** يقرأ Vue `new Date().getFullYear()`؛ ويُمرّر النظير `platform::now_timestamp()` على محوّل تقويم مدنيّ نقيّ، فالقيمة حتمية في الاختبار وحية في المتصفح.
- **عنوان الاحتياط في حزمة i18n.** يقرأ النظير `components.hk.aboutModal.title` عبر `hikari-i18n` بدل سياق Vue؛ والإطار نفسه هو `Modal` المنظور، ولهذا يغيب هنا `content_class` وفتحات الترويسة وفتحة المادة على مستوى النافذة.

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

يطبع العنصر الأيقوني فقط "GitHub" كنص رابطه (وهو اختلاف النظير أعلاه) وهو يحمل `aria-label="Project home"`؛ والعناصر المسمّاة تحتفظ بنصها اسماً ميسَّراً، تماماً كما يحسُمها Vue. وتظهر الإيداعات كمجموعة حبّات `filings` لأن `filings_as_chips` مضبوطة، ويُقرأ سطر حقوق المشاركين جملة واحدة لأن مقطع `text` والأسماء تتصل معاً.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**الخصائص** — `AboutModal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## إمكانية الوصول

- النافذة هي `Modal` المنظور: `role="dialog"` و`aria-modal="true"`، و`aria-label` مأخوذ من العنوان (`title`، أو احتياط "About" المترجم). فحوار بلا عنوان لا اسم ميسَّر له — فاحتفظ بالاحتياط أو مرّر عنواناً.
- تبدأ البطاقة بعنصر `h2` يحمل اسم التطبيق، ويغلقها حقوق النشر في عنصر `footer` يحوي شعاراً. فيستطيع قارئ الشاشة القفز إلى العنوان بدل أن يمشي في نثر حقوق المشاركين.
- كل رابط هو `<a href>` حقيقي بـ `target="_blank"` و`rel="noopener noreferrer"`. والرابط المسمّى يُسمّى بتسميته؛ والرابط الأيقوني فقط يأخذ `aria_label` الصريح، وإلا فاسم العلامة؛ والعنصر الذي لا تسمية له ولا أيقونة يُزال قبل الرسم، فلا يوجد أبداً هدف مجهول قابل للتركيز.
- بطاقة المواصفات ترميز صفوف (`span`)، لا جدول ولا قائمة تعريف، فلا شيء يعلنها مجموعة. والمضيف الذي يحتاج إلى تقديم الإصدارات كمجموعة ينبغي أن يضع عنواناً معنوناً خاصاً به فوق محتوى النافذة.
- فاصل `tagline` بـ `aria-hidden`، فيُقرأ سطر الإصدار "Version 0.12.3, The island console" بدل تهجئة النقطة؛ وصورة الشعار `img` تحمل `alt=""`، واحتياط الحرف نص متن غير مسمّى.
- الإطار المنظور يشحن `role` و`aria-modal` و`tabindex="-1"` لكن **لا مصيدة تركيز ولا استعادة تركيز**: فمضيف Rust يضع التركيز حين تُفتح النافذة، ويعيده إلى فاتحها حين يُطلَق `on_open_change(false)`.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — النافذة التي يغلّفها هذا الحوار، ومالك العرض و✕ والضغط على الغلاف وEscape وآلية التركيز التي يفوّضها الحوار إليها.
