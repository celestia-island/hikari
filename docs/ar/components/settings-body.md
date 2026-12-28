---
title: متن الإعدادات
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody متن الإعدادات

`HkSettingsBody` هو هيكل الإعدادات المقسَّم بلا نافذة: سكة يسرى بمداخل الأقسام ولوحة يمنى تعرض القسم النشط، يستطيع المضيف تركيبها في صفحته أو مساره أو درجه. وهو القطعة التي يغلّفها `HkSettingsDialog` في [Modal](./modal.md)، فالسطح المضمَّن في الصفحة والحوار يشتركان في تنفيذ واحد — والأشكال التي كانت فرق المضيفين تلفّها يدوياً لكل تطبيق ("نافذة الإعدادات الكلاسيكية") صارت مكوّناً واحداً.

- فاستخدمه عندما تستحق الإعدادات صفحتها أو مسارها — شاشة إعدادات هاتف، أو صفحة تفضيلات مساحة عمل — ويكون الحوار حاوية خاطئة. وفي نافذة، ركّب الحوار بدلاً منه؛ ولا تغلّف هذا المتن في حوار من عندك.
- وتشريح الهاتف شيء خاص به: فتحت نقطة انكسار العائلة تنتقل السكة إلى الأعلى شريطاً قابلاً للتمرير أفقياً وتتبعها اللوحة، فمتن مضمَّن في صفحة ينال الهيكل المتجاوب نفسه الذي يناله الحوار.
- وهو عرضيّ بشأن محتواه — لوحة واحدة، بلا تخزين لكل قسم. ومفردات ما يدخل اللوحة `SettingsGroup` / `SettingsSub` / `SettingsHint`.

## الاستيراد

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

يُشحن `HkSettingsBody` من برميل Vue بذلك الاسم وباسم `HSettingsBody`، إلى جانب شكل `HkSettingsSection`. ونظير Rust **عضو `theme::`**: فـ `SettingsBodyProps` و`SettingsSection` ينشرهما الـ prelude، و`SettingsBody` لا. والكتابات التي تفشل، مُترجمةً على هذه الشجرة:

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` ← `error: could not find SettingsBody in this scope`، لأن كتلة المكوّن تُحلّ مقابل مجموعة الخصائص في الـ prelude.
- `rsx! { theme::SettingsBody { … } }`، وموديول باسم بديل (`use hikari_components::theme as th;` + `th::SettingsBody`) ← `error: unexpected token` عند `::`؛ فالكتل تريد معرّفاً عارياً.

والشكل الذي يُترجم — وهو المستخدم في كل سياج في هذه الصفحة — هو نداء الدالة: `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` داخل مساعد يعيد `VNode`، مضغوطاً كابن `{expr}` لعنصر مبنيّ يدوياً. و`use hikari_components::*;` الشاملة التي تفتح كل مثال لا يمكن أن تتقدّم عليها `use` لاحقة، فلا اسم بديل يصلح أي شكل فاشل.

## السكة والأقسام والاختيار

`sections` مطلوبة ومرتَّبة: فكل مدخل `{ key, label, icon?, disabled? }`. و`icon` في Vue مكوّن ويُرسم عند 16px في السكة؛ و`icon` في النظير `Option<Element>` — vnode يبنيه المضيف — لأن الفتحة في tairitsu عنصر لا دالة رسم. والمدخل المعطَّل يُرسم لكن لا يُنشَّط.

والاختيار قناة متحكَّم بها. ففي Vue تكون `section` هي `v-model:section`: اربطها فيسمع المضيف `update:section` في كل ضغطة؛ واتركها غير مربوطة فيحفظ المكوّن الحالة داخلياً. والافتراضي عند الهبوط أول قسم **صالح** — لا معطَّل أبداً — ومراقب Vue فوري، ففاتح يركّب مربوطاً أصلاً بـ `section="network"` يفوز على ذلك الافتراضي. ومفتاح معطَّل أو مجهول لا يُنشَّط أبداً: فرابط عميق إلى أحدهما يهبط على أول قسم صالح بدل لوحة مقفلة.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

تأخذ البطاقتان الباب نفسه: مفتاح مربوط يسمّي اللوحة. وتوفّر Vue عارضاً واحداً لكل مفتاح قسم ويختار المتن `slots[active]`؛ والنظير يأخذ عنصر `children` واحداً، فيبدّل مضيف Rust محتوى اللوحة بنفسه — فهو يملك المفتاح أصلاً، لأن المفتاح خاصية متحكَّم بها هناك.

## اللوحة وعقد التمرير

اللوحة ممرّر المتن الوحيد، وسكة الحاسوب تتمرّر مستقلة. وتنفّذ Vue الاثنتين كـ `HkScrollContainer`s: فمظهر شريط التمرير التراكبي يستبدل الأشرطة الأصلية، والسكة تختار تلميح اختيار (فمدخل نشط يخرج من نطاق السكة يضيء حافة أساسية ريشية)، وتبديل الأقسام يعيد اللوحة إلى الأعلى — فالوصول إلى لوحة نصف متمرّرة يُقرأ صفحة مكسورة. وداخل الحوار يُجعل ممرّر متن الحوار خاملاً رياضياً بقاعدة الارتفاع التي يمرّرها المضيف، فيبقى شريط تمرير واحد بالضبط.

وفرع الهاتف تقوده نقطة انكسار العائلة: فتحتها تصير السكة شريطاً أعلى من تبويبات يتمرّر أفقياً بتلاشيات حواف، ويُبقي التبويب النشط في العرض، ويرسم حالات التعطيل نفسها، بينما تجلس اللوحة تحته بفراغ صغير. ويحمل الجذر `data-phone` في ذلك الفرع وحده، وتخطيط العمود في الورقة يعتمد على وجود السمة.

**[D]** وفي النظير تحمل السكة واللوحة إيقاع منفذ العرض في الورقة سطرياً بدل `HkScrollContainer` (فلا نظير لها في هذه الموجة) وتتمرّران بالشريط الأصلي؛ وتبديل اللوحة يقتطع حاداً بدل التحوّل، ولا تعيد اللوحة ضبط تمريرها عند التبديل؛ وفرع الهاتف يقرّره المضيف عبر خاصية `phone` (`settings_phone_layout(viewport_width)` هي القاعدة الخالصة) بدل قياسه حيّاً؛ وشريط الهاتف نطاق أزرار موسَّط عادي لأن `HTabs` بلا نظير. وتلك الاختلافات الأربعة التي على مضيف Rust التصرّف بها؛ وما عداها — حلّ القسم النشط، وأصناف السكة، وسمتا `aria-current` / `aria-disabled` — معكوس واحداً لواحد.

```hikari rust
fn settings_body_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

البطاقة تسأل المساعد الخالص هل منفذ عرض 390px هاتف، فيظهر في المثال القرار نفسه الذي سيتخذه المضيف عند الفتح أو التحجيم؛ ثم تُحلّ `section` غير المربوطة إلى `general`، أول مفتاح صالح.

## التضمين المستقل مقابل الحوار

المتن قابل للاستعمال بلا نافذة بالقصد. ففي صفحة لا يملك شيئاً خارج نفسه — لا تراكب ولا عقد ارتفاع — فسياق تخطيط المضيف يقرّر كم يجوز أن ينمو؛ و`style` سلسلة حرّة على الجذر في النظير (وفي Vue تمرير سمات، وهو ما يمرّ به الحوار `--hk-settings-height`). ونصيب الحوار ذلك الارتفاع بالضبط: إطار ثابت قيمته الافتراضية `calc(70vh - 6.5rem)` تترك مساحة لشريط العنوان والتباعدات، فلا يتمرّر متن الحوار أبداً ويتمرّر المنفذ دائماً.

وثمّة ميكانيزم آخر في Vue يجدر معرفته قبل التضمين: يمرّر المتن تبديلاً منحلّاً للوحة كحدث بروتوكول الورقة في العائلة (`hk-stepflow-swap`)، ويحوّله `HkModal` إلى إعادة قياس للإطار. وفي صفحة لا مستمع لسلف حوار ولا ينتشر الحدث إلى مكان — غير مؤذٍ، لكنه يشرح لماذا ينمو غلاف الحوار صحيحاً عندما يفتح قسم قصير قسماً طويلاً، ولماذا على مضيف يبني إطاره حول هذا المتن أن يعد قياسه بنفسه.

و`nav_label` الاسم الذي يمكن الوصول إليه للسكة على الحاسوب — فمرّره، للعلامة المعمارية وللشريط الموازي على الهواتف الذي يأخذ السلسلة نفسها.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:section` | `string` |

### Rust

**الخصائص** — `SettingsBody`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## إمكانية الوصول

- سكة الحاسوب `<nav>` مسمّاة بـ `nav_label`؛ وبلا الخاصية تبقى علامة تنقّل لكن بلا اسم، فسطح إعدادات فيه تنقّلات عدة في الصفحة يصير ملتبساً. وعلى الهواتف يأخذ الشريط الاسم نفسه.
- والمداخل `<button type="button">` حقيقية: فالنشط يحمل `aria-current="true"`، والمعطَّل يحمل `disabled` مع `aria-disabled="true"`، ومعالجه يعود قبل الإطلاق. وأيقونات السكة في span `aria-hidden`، فالتسمية هي الاسم.
- ويُحلّ القسم النشط إلى أول مدخل *صالح*، فاللوحة التي يهبط فيها مستخدم لوحة المفاتيح أو قارئ الشاشة ليست مقفلة أبداً، والرابط العميق إلى مفتاح معطَّل أو مجهول يُحلّ إلى ذلك المدخل الصالح نفسه بدل عرض لوحة ميتة.
- واللوحة نفسها بلا دور وبلا اسم؛ وما يرسمه المضيف فيها ينبغي أن يبدأ بعنوان (`h3` في `SettingsGroup` هو المقصود) ليكون للمحتوى بنيته.
- وتعيد Vue ضبط تمرير اللوحة عند تبديل القسم وتُبقي تبويب الهاتف النشط في العرض؛ والنظير لا يفعل أياً منهما، فالمضيف الذي يبدّل اللوحات على سطح Rust ينبغي أن يعيد ضبط موضع تمريره.
- ولا شيء في المتن يعلن تبديل قسم يتجاوز انتقال `aria-current` على الزر؛ والمضيف الذي يريد أن يُنطق التبديل ينبغي أن ينقل التركيز إلى عنوان اللوحة الجديدة.

## المكوّنات ذات الصلة

- [SettingsDialog](./settings-dialog.md) — النافذة التي تغلّف هذا المتن، وحيث يعيش ارتفاع الإطار الثابت وعقد إغلاق الحوار.
