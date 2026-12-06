---
title: كتلة إعدادات فرعية
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub كتلة إعدادات فرعية

`HkSettingsSub` كتلة فرعية معنونة داخل بطاقة إعدادات: `div` بعنوان `h4` اختياري يتبعها ما ينتمي إلى ذلك الموضوع الفرعي من عناصر تحكم. وهي تقف مستوى واحداً تحت `HkSettingsGroup` — فالبطاقة تحمل موضوع القسم، والكتلة الفرعية تحمل وجهاً واحداً منه (الوكيل تحت الشبكة، أو إشارات الصوت تحت الإشعارات) — وتنتمي إلى المفردات نفسها مع `SettingsHint` للسطر الخفيض تحت عنصر تحكم.

- فاستخدمها عندما تحمل بطاقة واحدة حقاً مجموعتين من عناصر التحكم بتسميتين مختلفتين. فإن لم يميّز شيئاً بين السلسلتين، فالفقرات العادية داخل البطاقة تكفي والعنوان الإضافي يطيل المخطط وحده.
- وهي ليست بطاقة: فلا ترسم إطاراً خاصاً بها في ورقة الإعدادات، فكتلة فرعية متداخلة في بطاقة تُقرأ كتلة من تلك البطاقة لا صندوقاً ثانياً.
- والقطع المكمّلة هي `SettingsGroup` للبطاقة و`SettingsHint` للسطر التفسيري؛ وصفحتا هذين الاسمين القصيرين ليستا في هذه الدفعة، فاستخدم الاسمين القصيرين.

## الاستيراد

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` في برميل Vue باسمها وباسم `HSettingsSub`. وعلى جانب Rust تكون `SettingsSub` **عضو `theme::`**: ولا شيء في الـ prelude إلا `SettingsSubProps`. ومُترجَمةً على هذه الشجرة، تفشل الكتابات الطبيعية:

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` ← `error: could not find SettingsSub in this scope`؛ فكتلة المكوّن تُحلّ مقابل مجموعة الخصائص في الـ prelude.
- `rsx! { theme::SettingsSub { … } }`، أو اسم موديول بديل مع `th::SettingsSub` ← `error: unexpected token` عند `::`؛ فالكتل لا تقبل إلا معرّفاً عارياً.

والشكل العامل هو النداء بالمسار الكامل: `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` في مساعد يعيد `VNode`، مضغوطاً كأبناء `{expr}` لعنصر. ولأن كل مثال يفتح بـ `use hikari_components::*;` الشاملة، فـ `use` لاحقة للاسم تتظلّل، فلا يمكن إصلاح أي شكل فاشل بإعادة الاستيراد.

## كتلة فرعية معنونة

`title` اختيارية والكتلة تُرسم دائماً. فبعنوان غير فارغ يُصدر المكوّن `h4.hk-settings-sub-title` ثم الأبناء؛ وبعنوان غير مضبوط أو فارغ لا عنوان وتبدأ الكتلة بابنها الأول. وفحص Vue صدق، وفحص النظير سلسلة غير فارغة — والنتيجة نفسها لكل مدخل يستطيع المضيف تمريره واقعياً.

ومستوى العنوان هو مقصود المكوّن. فلوحة إعدادات مؤلَّفة كـ `SettingsGroup` (`h3`) ← `SettingsSub` (`h4`) تعطي التقنيات المساعِدة مخططاً من مستويين تحت عنوان الحوار نفسه، وهو ما يجعل لوحة طويلة قابلة للتنقّل بالعناوين لا بالتبويب.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

بطاقة Rust تكدّس فقرتيها في `VNode::Fragment` لأن `children` عنصر `Element` واحد لا قائمة. وبطاقة Vue تمرّرهما أبناءً عاديين.

## التنديد داخل بطاقة

الاستخدام المعتاد كتلة فرعية داخل مجموعة، والتركيب هو ما تبدو عليه بطاقة إعدادات حقيقية: جملة تمهيد، وعناصر التحكم العامة، ثم سلسلة معنونة لكل وجه، لكل منها أسطر تلميحها. ولا شيء يفرض التنديد — فالكتلة الفرعية `div` عادي — لكن البقاء داخل بطاقة هو ما يُبقي تباعد اللوحة منتظماً، لأن قواعد الورقة مكتوبة لذلك التنديد.

ويمكن استعمال الكتلة الفرعية وحدها في سطح غير إعدادات أيضاً، لأنها `div` مع `h4` اختياري فقط. وهكذا تستطيع لوحة تفضيلات مضمَّنة في صفحة أخرى الحصول على تقسيم معنون دون جلب الحوار كله.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

وجهان تحت موضوع واحد، أحدهما يحمل تلميحاً — وزوج h3/h4 في المخطط هو ما يقفز بينه القارئ. ويبني جانب Rust من الأسفل إلى الأعلى للقراءة؛ والشجرة المرسومة هي التنديد نفسه.

## الكتل العارية واختلافات النظير

بلا عنوان ما زالت الكتلة الفرعية تُصدر غلافها `div.hk-settings-sub`، وهو ما يستخدمه المضيف عندما يريد تباعد الكتلة الفرعية في الورقة بلا تسمية مرئية — سلسلة حقول تنتمي معاً ولا اسمها يستحق الطباعة. وتتجاوز Vue الـ `h4` وحده في تلك الحالة، والغلاف لا تتجاوزه أبداً، والنظير يفعل الشيء نفسه، فنموذج الصندوق ثابت عبر مضيفين يعنونون سلاسلهم وأخرى لا.

**[D]** ويكشف النظير `settings_sub_node(title, children)` راسماً خالصاً بجانب المكوّن، فيستطيع المضيف بناء الكتلة نفسها خارج الشجرة. ولا يحمل ورقة أنماط أيضاً: فقواعد `.hk-settings-sub*` تأتي مع ورقة الإعدادات التي يسجّلها الحوار والمتن، فكتلة فرعية مرسومة في صفحة لا تركّب أياً منهما تبدو `div` بلا تنسيق بعنوان `h4`. وهذه حقيقة تغليف في العائلة لا خلل في هذا المكوّن، لكنها الشيء الوحيد الذي يفاجئ مضيفي مقطع من المفردات وحده.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**الخصائص** — `SettingsSub`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

تُظهر البطاقتان أن "غير مضبوطة" و"سلسلة فارغة" تنطويان إلى العرض نفسه، وهذا يهمّ لمضيف يُدخل عنواناً من متغيّر: فلا يضطر إلى معاملة `""` حالة خاصة أبداً.

## إمكانية الوصول

- بعنوان ترسم الكتلة `h4` حقيقياً، مستوى واحداً تحت `h3` البطاقة، فللوحة مخطط من مستويين حقيقي. وبلا عنوان لا عنوان إطلاقاً — فلا تُسهم الكتلة في المخطط وتُوصل إليها كمحتوى فقط، وهو الاستخدام المقصود لسلسلة بلا اسم.
- ونص العنوان سلسلة `title` حرفياً؛ ولا شيء يترجمها، فعلى واجهة مترجمة أن تترجم في المضيف.
- ولا يضيف المكوّن دوراً ولا علامة معمارية ولا محطة تبويب. وكل ما هو قابل للتركيز داخلها يأتي من الأبناء، والكتلة نفسها لا تأخذ التركيز أبداً ولا تعلن حالة انشغال ولا تعترض دلالات النموذج المحيط.
- ولأن الغلاف `div`، فالكتلة الفرعية ليست علامة معمارية: فلا يستطيع قارئ الشاشة القفز إليها كمنطقة. والعنوان المقبض الوحيد للتنقّل، وهو سبب ضبطه عندما يكون للسلسلة اسم.
- وتنسيق `.hk-settings-sub*` يُشحن مع ورقة الإعدادات لا مع هذا المكوّن، فكتلة فرعية خارج سطح إعدادات تُرسم ترميزاً عادياً — البنية أولاً، واللباس في لوحة إعدادات وحده.

## المكوّنات ذات الصلة

- [SettingsDialog](./settings-dialog.md) — النافذة التي تملأ هذه الكتل لوحتها، والمكوّن الذي يجلب ورقة الإعدادات التي تعتمد عليها أصناف الكتلة.
