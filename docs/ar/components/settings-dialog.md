---
title: حوار الإعدادات
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog حوار الإعدادات

`HkSettingsDialog` هو نافذة الإعدادات الكلاسيكية: [Modal](./modal.md) متنه سكة يسرى بمداخل الأقسام ولوحة يمنى تعرض محتوى القسم النشط، بارتفاع هيكل ثابت فلا تنافس شريط تمرير الحوار شريط اللوحة. وهو غلاف رقيق فوق `SettingsBody` — فالمتن قابل للتركيب في صفحة، والحوار المتن نفسه داخل نافذة — والذرّتان المحتويتان اللتان تدخلان اللوحة `SettingsGroup` و`SettingsSub`، مع `SettingsHint` لسطر الشرح الخفيض تحت عنصر تحكم.

- فاستخدمه عندما يكون الإعداد أكثر من قسم ويحتاج المستخدم إلى التنقل بينها دون فقدان الصفحة تحته. النموذج الواحد حوار عادي؛ و*سطح* الإعدادات هذا.
- وتحت 768px ينقلب الهيكل نفسه إلى شريط أعلى من تبويبات الأقسام فوق اللوحة؛ والمضيف الذي يريد **صفحة** إعدادات على الهواتف يرسم `SettingsBody` في مساره الخاص ولا يركّب هذا الحوار هناك أبداً.
- ونظير Rust مكوّن في `theme::`: فـ `SettingsDialog` و`SettingsBody` و`SettingsGroup` و`SettingsSub` و`SettingsHint` كلها أعضاء في `hikari_components::theme`، وقسم الاستيراد يشرح بالضبط كلفة ذلك في سياج.

## الاستيراد

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

يصدّر برميل Vue العائلة كلها وشكل `HkSettingsSection`. وجانب Rust هو حيث تهمّ الكتابة: فالأسماء في الـ prelude أنواع **الخصائص** (`SettingsDialogProps`، و`SettingsBodyProps`، و`SettingsGroupProps`، …)، بينما المكوّنات نفسها تعيش في `theme::` ولا يُوصل إليها إلا بمسار مؤهَّل كاملاً. وترجمة البدائل على هذه الشجرة:

- `rsx! { SettingsDialog { … } }` بعد `use hikari_components::theme::SettingsDialog;` ← `error: could not find SettingsDialog in this scope`؛ فالماكرو يحلّ كتل المكوّنات عبر الـ prelude، الذي ينشر `SettingsDialogProps` ولا شيء باسم `SettingsDialog`.
- `rsx! { theme::SettingsDialog { … } }` و`use hikari_components::theme as th;` + `th::SettingsDialog` ← `error: unexpected token` عند `::`؛ فالكتل تأخذ معرّفات عارية.
- و`use` لاحقة لا تفوز على `use hikari_components::*;` الشاملة التي يفتح بها كل مثال، فلا اسم بديل ولا إعادة استيراد تصلح ذلك.

والشكل القابل للترجمة هو النداء: `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`، مستدعىً داخل مساعد يعيد `VNode`، والمساعد مضغوط كابن `{expr}` لعنصر. و`SettingsSection` بنية بيانات عادية في إعادة تصدير جذر الـ crate ولا تحتاج مساراً.

## النافذة والسكة وارتفاع الإطار

`open` متحكَّم بها بقيمة افتراضية `false` وترسم vnode فارغاً وهي مغلقة؛ ويعود ✕ وضغطة التراكب عبر `on_open_change(false)`. وقيمة `width` الافتراضية `58rem` القياسية للإعدادات، و`height` تصف **الهيكل الثابت** الذي تتمرّر اللوحة داخله — وقيمته الافتراضية `calc(70vh - 6.5rem)` تحسب شريط عنوان وتباعدات، ويكتبها الحوار كخاصية مخصّصة `--hk-settings-height` على جذر المتن. ولأن ارتفاع الإطار ثابت يبقى ممرّر متن الحوار خاملاً واللوحة شريط التمرير الوحيد.

و`sections` السكة، بالترتيب: فكل مدخل يحمل `key` (وهي الهوية التي يُتتبّع بها القسم النشط)، و`label`، و`icon` اختيارية، وعلم `disabled`. والافتراضي عند الهبوط **أول قسم صالح**، لا معطَّلاً أبداً، ومفتاح معطَّل أو مجهول لا يُنشَّط — فرابط عميق إلى لوحة مقفلة يهبط على أول قسم صالح بدل أن يفتح لوحة ميتة. ومحتوى اللوحة فتحة واحدة: فـ Vue ترسم `slots[activeKey]`، فيوفّر المضيف عارضاً واحداً لكل مفتاح قسم؛ ونظير Rust يأخذ عنصر `children` واحداً ويبدّله المضيف، لأن المفتاح النشط خاصية متحكَّم بها هناك.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

وبلا `section` مربوطة يحلّ النظير المفتاح النشط في كل عرض: فـ `appearance` هنا، لأن `tokens` معطَّل و`network` ثانٍ فقط. والمدخل المعطَّل ما زال يُرسم في السكة، حاملاً `disabled` و`aria-disabled`، وضغطه لا يفعل شيئاً.

## حالة القسم وشريط الهاتف والاختلافات

الاختيار متحكَّم به عبر `section` + `on_section_change` في النظير و`v-model:section` في Vue. وضغطة السكة تُطلق المفتاح ويكتبه المضيف عائدةً؛ والحارس مطبَّق على الجانبين، فمدخل معطَّل لا يُختار حتى بضغطة انزلقت عبر الزر. وفكّ ربط المفتاح هو نمط "الحالة الداخلية" في Vue؛ وفي النظير تُحلّ `section` غير المربوطة من جديد إلى أول مفتاح صالح في كل عرض.

و`phone` فرع تخطيط الهيكل. فـ Vue تشتقّه من `useBreakpoint` (`window.innerWidth < 768`) وتقلبه حيّاً عند التحجيم؛ والنظير بلا خطاف نقطة انكسار ويأخذ الجواب من المضيف — و`settings_phone_layout(viewport_width)` هي القاعدة الخالصة التي تُستدعى. وعلى الهاتف تصير السكة على الحاسوب شريطاً أعلى ويأخذ الجذر سمة `data-phone`، وهي ما تعتمد عليها لتخطيط العمود في الورقة؛ وعلى الحاسوب تغيب السمة كلياً.

**[D]** اختلافات النظير، كلها متفرّعة عن "لا حالة لكل نسخة، ولا مؤقّتات" في هذه الموجة: فلا نظير لـ `HkScrollContainer`، فالسكة واللوحة تحملان إيقاع منفذ العرض في الورقة سطرياً وتتمرّران بالشريط الأصلي؛ وتبديل اللوحة يقتطع حاداً بدل التحوّل (فلا `HkTransitionContainer`)، ولا تعيد اللوحة ضبط تمريرها عند التبديل؛ وشريط الهاتف نطاق أزرار موسَّط عادي لأن `HTabs` بلا نظير؛ وعنصر `children` واحد يحلّ محل قناة فتحة Vue لكل قسم. والحوار نفسه يحفظ التفويض ذاته: فالعنوان و`width` و`contentClass="hk-settings-host"` تُسلَّم إلى `Modal` المنعكسة.

```hikari rust
fn settings_window_phone() -> VNode {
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

بطاقة الهاتف تثبّت القسم على `network` (مفتاح مربوط وصالح، فيفوز على افتراضي أول صالح)، وتسمّي التنقّل للتقنيات المساعِدة، وتطلب هيكلاً أطول. ولا شيء آخر في الحوار يتغيّر — فالفرع قرار مضيف لا استعلام وسائط.

## ذرّات المحتوى: Group وSub وHint

المكوّنات الثلاثة للمفردات غبية بالقصد: فـ `SettingsGroup` هو `section` بعنوان `h3` اختياري وهو البطاقة التي تعيش فيها مجموعة عناصر تحكم؛ و`SettingsSub` هو `div` بعنوان `h4` اختياري لكتلة معنونة داخل تلك البطاقة؛ و`SettingsHint` هو `p` للجملة الخفيضة الواحدة تحت عنصر تحكم. وعناوينها اختيارية نصاً: فـ Vue تتجاوز عقدة العنوان عندما يكون العنوان زائفاً، والنظير يتجاوزها عندما تكون السلسلة فارغة — والسلسلة الفارغة ترسم **لا** عنواناً في الاثنين.

ولا أحد منها يخزّن شيئاً أو يقرأ سياقاً، فتُستعمل في أي لوحة، أو في صفحة عادية، أو متداخلة بعضها في بعض بأي ترتيب يحتاجه النص. والحوار لا يشترطها — فهو يرسم ما تنتجه فتحة اللوحة — لكن استعمالها هو ما يُبقي سطح الإعدادات سطح إعدادات لا كومة نموذج.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**الخصائص** — `SettingsDialog`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

البطاقة هي المحتوى نفسه الذي تحمله خاصية `children` إلى النافذة أعلاه: مجموعة عنوانها "Network"، وكتلة فرعية عنوانها "Proxy"، والتلميح تحتها. والتداخل بـ `VNode::Fragment`، لأن كل واحدة من الثلاث تأخذ `children: Element` ولا صيغة فتحات في النظير لكومة أشقّاء.

## إمكانية الوصول

- النافذة `Modal` المنعكسة: `role="dialog"`، و`aria-modal="true"`، و`aria-label` من العنوان. وقيمة `title` الافتراضية السلسلة الفارغة هنا، فمرّر عنواناً — فنافذة إعدادات بلا عنوان بلا اسم يمكن الوصول إليه.
- والسكة على الحاسوب `<nav>` وتأخذ اسمها الذي يمكن الوصول إليه من `nav_label` (خاصية لا سلسلة مثبَّتة)، فيعلنها قارئ الشاشة "Settings sections" لا منطقة تنقّل مجهولة. وبلا التسمية تبقى علامة معمارية لكن بلا اسم.
- ومداخل السكة `<button type="button">` حقيقية. والنشط يحمل `aria-current="true"`؛ والمعطَّل يحمل `disabled`، و`aria-disabled="true"`، ومعالج ضغط يعود مبكراً، فيُعلَن وموجود ولا يمكن تنشيطه. والتسمية نص الزر، والأيقونة في span `aria-hidden`.
- والافتراضي عند الهبوط أول قسم *صالح*، فاللوحة التي يصل إليها مستخدم لوحة المفاتيح ليست ميتة أبداً؛ والرابط العميق إلى مفتاح معطَّل أو مجهول يُحلّ إلى أول قسم صالح نفسه بدل إظهار لوحة مقفلة.
- وعلى الهواتف يصير التنقّل شريطاً من الأزرار نفسها فوق اللوحة؛ ويُعلَن الفرع بالمكان وباللوحة التي تتبعه، وسمة `data-phone` عرضية فقط.
- والذرّات المحتويتان الثلاث ترسم `section > h3`، و`div > h4`، و`p`. فتضفي على اللوحة مخطط عناوين، وهذا ما يجعل لوحة إعدادات طويلة قابلة للتنقّل — فأبقِ العناوين ولا تسطّحها نصاً منسَّقاً.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — إطار النافذة الذي يفوّض إليه هذا الحوار العرض و✕ وضغطة التراكب وEscape وآلة التركيز.
