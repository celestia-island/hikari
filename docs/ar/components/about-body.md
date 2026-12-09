---
title: بطاقة التعريف
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody بطاقة التعريف

`HkAboutBody` هو بطاقة العلامة التجارية داخل [AboutModal](./about-modal.md): شارة الشعار، واسم التطبيق وسطر الإصدار، وجملة حقوق المشاركين، وصفوف إصدارات المكوّنات، ومجموعات الترخيص والروابط، والإيداعات القانونية، وتذييل حقوق النشر. وهو يُصدَّر مستقلاً لأن المضيف الذي يملك إطاراً بالفعل — ولوحة إعدادات سطح المكتب هي المثال القائم — يركّب هذا المتن مباشرة بدل أن يفتح نافذة؛ فيرسم الحوار واللوحة تنفيذاً واحداً بدل تنفيذين ينحرفان.

- ركّبه حين يكون السطح لوحةً أو درجاً أو غطاء وضع العرض الكامل، ولا يُراد إلا *المحتوى*. وأركّب [AboutModal](./about-modal.md) حين يحتاج المضيف إلى النافذة الموسّطة وآلية إغلاقها كذلك.
- لا يحمل المتن أي حالة فتح: فهو يرسم ما يُعطاه، ومهمة المستدعي أن يقرّر أين يعيش ومتى يزول.
- لحبّة إصدار لا تفعل شيئاً سوى فتح الحوار، انظر شريط `footer` في [StatusBar](./status-bar.md) — هذه الصفحة هي البطاقة نفسها.

## الاستيراد

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

يُشحَن `HkAboutBody` في برميل Vue بهذا الاسم وباسم `HAboutBody`، ومع واجهات `HAbout*` التي تأخذها مصفوفاته. وعلى جانب Rust فإن `AboutBody` **عضو في `theme::`**، وهذا الموضع هو كل حكاية الاستيراد: فالـ prelude ينشر نوع الخصائص، ونوع الخصائص وحده. وبتجميع الصيغ المحتملة ضد هذه الشجرة:

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`، مع إشارة المترجم إلى `AboutModalProps` كأقرب اسم، لأن كتلة `rsx!` تُحلّ عبر الـ prelude والـ prelude لا يحوي إلا `AboutBodyProps`.
- `rsx! { theme::AboutBody { … } }` و`use hikari_components::theme as th;` + `th::AboutBody` → `error: unexpected token` عند `::`: فكتلة المكوّن تقبل معرّفاً مجرّداً، لا مساراً.
- أي `use` مكتوب بعد `use hikari_components::*;` الشامل يُحجَب، فلا استيراد متأخر يصلح أيّاً من الصيغتين.

الذي يُترجَم، والذي تستخدمه كل سياج هنا، هو **نداء الدالة بمسار مؤهَّل بالكامل**: `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` داخل دالة مساعدة تُرجع `VNode`، والدالة المساعدة تُضمَّن كطفل `{expr}` لعنصر حقيقي يُبنى بـ `tairitsu_vdom::VElement`. ونوع `AboutBodyProps` نفسه موجود في الـ prelude، فالمضيف الذي يسمّي النوع وحده لا يحتاج إلى المسار.

## كتلة الهوية

تبدأ البطاقة دائماً بالترويسة: شارة الشعار — يرسم `logoSrc` عنصر `img` بـ `src` و`alt=""`، وإلا فرصيف يحمل أول حرف من `app_name` بأحرف كبيرة، والاسم الفارغ يترك الرصيف عارياً — ثم اسم التطبيق كعنصر `h2` وسطر الإصدار. وسطر الإصدار هو الكلمة المترجمة "Version" زائد `version`، و`tagline` إن كان مضبوطاً وغير فارغ ينضم إليه خلف `·` بـ `aria-hidden`.

القيمتان `app_name` و`version` تُؤخذان افتراضياً في النظير كسلسلة فارغة مع أن Vue يعدّهما مطلوبتين، فالمضيف الـ Rust الذي ينساهما يحصل على عنوان فارغ بدل خطأ تجميع — فمرّرهما كليهما. و`description` سطر ثانٍ موسّط تحت كتلة حقوق المشاركين ومستقل عن الترويسة.

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

و`description` وحده يفتح كتلة حقوق المشاركين حتى مع غياب أي مشارك — فالشرط هو `credits.len() > 0 || description is non-empty`، فسلسلة وصف فارغة لا تسهم بشيء بينما غير الفارغة ترسم الكتلة وحدها.

## حقوق المشاركين وصفوف المواصفات والروابط

سطر حقوق المشاركين جملة تُجمَّع من أجزاء كي يصوغها المضيف ويرتّبها لكل لغة: فالجزء إمّا مقطع `text` حرفي أو `name`، و`name` مع `href` يصير رابطاً حقيقياً بـ `face` الخاصة بالجزء، والاسم بلا رابط يُرسم نصاً عادياً بـ `.s-about-modal-credit-name`. والأجزاء التي لا تحمل الحقلين تُسقَط قبل بناء السطر، والسطر الذي لا يبقى له جزء لا يُرسم إطلاقاً.

وبطاقة المواصفات هي `component_versions`: صف لكل مكوّن، تسمية وخانة قيمة. وتحمل خانة القيمة `value` بالخط أحادي العرض، ومعها عند ضبطها حبّة نبرة `meta`؛ و**`value` الفارغة تُسقط الخانة الأحادية**، وهذا هو الشكل المقصود لمكوّن لا يملك إصداراً يُبلّغ عنه — فيُقرأ الصف عندئذٍ كتسمية حبّة النبرة وحدها. و`meta_tone` هي `neutral` (الافتراضية)، أو `positive`، أو `caution`، أو `danger`، ولا تُستنتج من النص أبداً.

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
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
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

البطاقتان تبنيان الجمل نفسها من الأجزاء نفسها. والفرق المرئي الوحيد هو فرق النظير: فالرابط الأيقوني فقط يطبع اسم العلامة كنص (انظر الاختلافات أدناه)، ولهذا أيضاً تكون أسماء حقوق المشاركين أعلاه نصاً عادياً لا حبّات ما لم تطلب `face` ذلك.

## الروابط والإيداعات والخلفية واختلافات النظير

تُرسم كل من `licenses` و`links` كمجموعة حبّات حين تكون قائمتها الخام غير فارغة، مع تطبيق مرشّح الظهور داخل كل مجموعة: فالعنصر الذي لا يحمل `label` ولا `icon` يُسقَط، فلا يمكن أن يُشحَن مرتكز خفيّ لكنه قابل للتركيز باسمه عنوان URL خام. و`face` هو العرض — `chip` (الافتراضية، الوسم الشفاف)، أو `plain` (نص عارٍ)، أو `accent` (نص عارٍ باللون الأساسي) — والاسم الميسَّر يُحسَم بـ `aria_label`، ثم التسمية، ثم اسم العلامة للأيقونة، ثم `href` الخام.

و`footer_links` هي الإيداعات القانونية ولها شكلان: `filings_as_chips` يرسمها كمجموعة حبّات خاصة بها تحمل `data-slot="filings"` (وجه سطح المكتب)، بينما يرسم الوضع الافتراضي صف النص العاري `.s-about-modal-footer-links` (وجه الحوار). وحقوق النشر غير مشروطة: شعار `Badge` باهت يقرأ `© {year} {holder}`، حيث المالك هو `copyright` وإلا `app_name`.

**[D]** حيث يفارق النظير Vue، وذلك بقصد: **لا وجود لرمز العلامة** — فمجموعة lucide المضغوطة لا تحوي علامة GitHub، لذا يعرض الرابط الأيقوني فقط كلمة "GitHub" كنصه بدل علامة؛ و`backdrop` عنصر `Element` (يأخذه Vue مصنعاً) ويُركَّب على طبقة شقيقة مقصوصة ومعطّلة المؤشر بـ `aria-hidden`؛ والسنة تُحسب من `platform::now_timestamp()` عبر محوّل تقويم نقيّ بدل `new Date().getFullYear()`؛ وقواعد الظهور وaria والنبرة تُصدَّر كدوال نقية (`about_visible_links`، `about_link_aria_label`، `about_meta_tone`، …) كي يستطيع المضيف حساب القرارات نفسها مسبقاً. ويجدر التصريح باختلاف آخر بوضوح: `children` (محتوى ذيل المضيف، أي الفتحة الافتراضية في Vue) هي `Option<Element>` في النظير، وتُضاف بعد تذييل حقوق النشر.

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

يطبع العنصر الأيقوني فقط في النظير "GitHub" حيث كان Vue يرسم العلامة؛ وكل ما عداه — وجها الحبّة، ومجموعة حبّات الإيداعات، وتجاوز مالك حقوق النشر — يُرسم بالمثل. و`backdrop` متروك عن قصد خارج البطاقتين: فهو شجرة فرعية زخرفية ولا شيء منه مرئي في لقطة ساكنة.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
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

### Rust

**الخصائص** — `AboutBody`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- تبدأ البطاقة بعنصر `h2` يحمل اسم التطبيق وتنتهي بعنصر `footer` فيه شعار حقوق النشر؛ وسطر الإصدار عنصر `p`. فيستطيع القارئ الانتقال بالعنوان إلى الهوية بدل أن يسمع نثر حقوق المشاركين أولاً.
- كل رابط هو `<a href>` حقيقي بـ `target="_blank"` و`rel="noopener noreferrer"`. والرابط المسمّى يأخذ تسميته اسماً؛ والرابط الأيقوني فقط يأخذ `aria_label` الصريح، وإلا فاسم العلامة للأيقونة؛ والعنصر الذي لا تسمية له ولا أيقونة يُرشَّح خارجاً، فلا يوجد هدف قابل للتركيز اسمه عنوان URL خام وحده.
- `·` قبل `tagline` بـ `aria-hidden`، فيُقرأ سطر الإصدار "Version 0.12.3, The island console". وصورة الشعار `img` تحمل `alt=""`، ورصيف الحرف نص زخرفي.
- بطاقة المواصفات ترميز `span` داخل صفوف `div` — لا جدول ولا قائمة وصف — فلا شيء يعلنها كمجموعة. والمضيف الذي يحتاج إلى تقديم صفوف الإصدارات كمجموعة ينبغي أن يضع عنواناً مسمّى خاصاً به فوق البطاقة بدل الاعتماد على الصفوف.
- حين يُضبط `backdrop` يُرسم بـ `aria-hidden="true"` داخل طبقة مقصوصة ومعطّلة المؤشر، فلا تدخل الزخرفة أبداً شجرة إمكانية الوصول ولا ترتيب التنقّل بالمفتاح.
- المتن نفسه لا يحمل معلمًا ولا دوراً ولا اسماً: فهو محتوى، وكل ما يغلّفه (الحوار، أو لوحة إعدادات) هو الذي يملك المعلم والاسم الميسَّر.

## المكوّنات ذات الصلة

- [AboutModal](./about-modal.md) — النافذة الموسّطة التي تركّب هذا المتن؛ وهي التي تملك العنوان و✕ والضغط على الغلاف والعرض.
