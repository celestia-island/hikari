---
title: مجموعة إعدادات
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup مجموعة إعدادات

`HkSettingsGroup` هي البطاقة التي تعيش فيها مجموعة عناصر تحكم داخل لوحة إعدادات: عنصر `section` يحمل عنوان `h3` اختيارياً ثم ما يضعه المستدعي فيه. وهي إحدى الذرّات المحتويتة الثلاث لسطح الإعدادات — والآخرتان `SettingsSub` لكتلة معنونة داخل البطاقة و`SettingsHint` للسطر الخفيض تحت عنصر تحكم — وتستخدمها [SettingsDialog](./settings-dialog.md) وكل صفحة تركّب متن إعدادات مباشرةً.

- بطاقة معنونة في لوحة إعداد، أو لوحة تفضيلات، أو متن صفحة لكل قسم. فبطاقة واحدة لكل موضوع ("Network"، و"Appearance"، و"Notifications")، وعناصر التحكم تحتها.
- ولكتلة فرعية مسمّاة داخل بطاقة — "Proxy" تحت "Network" — امتدّ يدك إلى `SettingsSub`؛ وللجملة التي تشرح عنصر تحكم `SettingsHint`. فصفحتا هذين الاسمين القصيرين ليستا جزءاً من هذه الدفعة، فأبقِ الاسمين القصيرين.
- والمجموعة عرضية: لا تحفظ شيئاً، ولا تقرأ سياقاً، ولا تسجّل أنماطاً خاصة بها، ويمكن تداخلها في أي شيء يقبل كتلة على مستوى `div`.

## الاستيراد

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

يُصدَّر `HkSettingsGroup` من برميل Vue باسمه الكامل وباسم `HSettingsGroup` البديل. وعلى جانب Rust تكون `SettingsGroup` **عضو `theme::`**: فالـ prelude ينشر `SettingsGroupProps` لا المكوّن أبداً. ومُترجَمةً على هذه الشجرة، فالكتابة التي تبدو بديهية هي التي تفشل:

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` ← `error: could not find SettingsGroup in this scope` — فالمكوّن يُحلّ عبر الـ prelude، الذي لا يحمل إلا نوع الخصائص.
- `rsx! { theme::SettingsGroup { … } }` (أو اسم بديل `theme as th` ثم `th::SettingsGroup`) ← `error: unexpected token` عند `::`؛ فالكتلة تأخذ معرّفاً عارياً لا مساراً.

والشكل الذي يُترجم هو مسار النداء: `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`، مستدعىً في مساعد يعيد `VNode`، وذلك المساعد مضغوط كابن `{expr}` لعنصر حقيقي. ولاحظ أن `use hikari_components::*;` الشاملة في أعلى كل مثال لا يمكن أن تتقدّم عليها `use` لاحقة، فلا شيء آخر يصلح الكتابتين الفاشلتين.

## بطاقة معنونة

`title` اختيارية. وعندما تُضبط على سلسلة **غير فارغة** ترسم البطاقة `h3.hk-settings-group-title` ثم الأبناء؛ وعندما تكون غير مضبوطة أو فارغة لا توجد عقدة عنوان إطلاقاً — فالصندوق ما زال يُرسم، لكنه يبدأ ببساطته بابنه الأول. وذلك سطح الخاصية كله، وهو بالقصد: فالمكوّن يعطيك البطاقة ومستوى العنوان، لا تخطيط ما بداخلها.

ولأن العنوان `h3`، فلوحة إعدادات مؤلَّفة من مجموعات لها مخطط عناوين حقيقي في المستوى الثالث، وهو ما يتيح لمستخدم قارئ الشاشة القفز بين الموضوعات بدل التنقّل عبر كل عنصر تحكم. ويواصل `SettingsSub` ذلك المخطط عند `h4`.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

البطاقتان `section` نفسها بـ `h3` نفسها وفقرة واحدة داخلها. ويتهجّى جانب Rust الابن كـ `children:` لأن الفتحة في tairitsu `Element` لا قائمة أبناء.

## بطاقة بلا عنوان

ترك `title` غير مضبوطة (أو تمرير سلسلة فارغة) يُسقط العنوان ويحفظ الإطار. وهو الشكل المستخدم عندما تكون اللوحة المحيطة قد حملت عنوان القسم أصلاً — فحوار قسمه النشط "Network" لا يحتاج أن يكرّر كل بطاقة تحته الكلمة — أو عندما تكون البطاقة أداة تجميع لسلسلة صفوف لا موضوعاً معنوناً.

وحالتا السلسلة الفارغة وعدم الضبط النتيجة نفسها في التنفيذين: فـ Vue تفحص صدق العنوان عند تقرير رسم الـ `h3`، والنظير يرشّح على `!text.is_empty()`. فالمضيف الذي يمرّر `Some("")` من متغيّر لا يحصل على عنوان بدل عنوان فارغ، وهو الأكثر قابلية للتوقّع من العقدين المحتملين.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

يُظهر التنديد الهرمية المقصودة: بطاقة بلا عنوان تحمل نص متن مع كتلة فرعية معنونة. وغلاف الشظية طريقة النظير في تكديس شقيقين، لأن `children` عنصر `Element` واحد.

## التركيب في اللوحة واختلافات النظير

المجموعة هي ما تتكوّن منه لوحة الإعدادات. فلوحة عملية تُقرأ: بطاقة لكل موضوع، كل منها بجملة تمهيد قصيرة، وعناصر التحكم، وأسطر `SettingsHint` تحت العناصر التي تحتاج شرحاً؛ وكتل فرعية داخل بطاقة عندما يكون لموضوع واحد جمهوران (إعدادات الوكيل وإعدادات الشهادة، مثلاً). والحوار لا يفرض شيئاً من ذلك — ففتحة لوحته ترسم ما ينتجه المضيف — لكن هذه المفردات هي ما يمنع المضيف من إعادة اختراع الصناديق نفسها بأنماط سطرية.

**[D]** ويختلف النظير عن Vue بثلاث طرق صغيرة موثَّقة. فهناك راسم خالص، `settings_group_node(title, children)`، مصدَّر بجانب المكوّن ليستطيع المضيف بناء البطاقة نفسها خارج الشجرة (لقائمة افتراضية، مثلاً) بدل عبر التركيب وحده. وبوابة العنوان فحص سلسلة فارغة صريح لا فحص صدق، فالمضيف الذي يُدخل سلسلة فارغة في الخاصية لا يحصل على عنوان في أي من اللغتين. والمكوّن لا يحمل ورقة أنماط خاصة به في أي من اللغتين؛ فقواعد `.hk-settings-group*` تأتي من ورقة الإعدادات المرفقة بالحوار، أي أن صفحة تركّب مجموعة **بلا** أن تركّب `SettingsBody` أو `SettingsDialog` قط تحصل على الترميز لا على اللباس.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**الخصائص** — `SettingsGroup`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

بطاقتان بالترتيب الذي تعرضه به سكة، الأولى تحمل كتلة فرعية وتلميحاً. احذف نداءَي `SettingsSub` و`SettingsHint` فيبقى لديك بطاقتان صالحتان — فالمفردات قابلة للتركيب لا إلزامية.

## إمكانية الوصول

- البطاقة `<section>` حقيقية بعنوان `<h3>`، فلوحة إعدادات مبنية من مجموعات لها بنية قابلة للتنقّل لا جدار صفوف. والبطاقة بلا عنوان بلا عنوان، وهذا يعني أيضاً أنها لا تُسهم في المخطط — وذلك استخدام مقصود فقط عندما يسمّي عنوان محيط الموضوع أصلاً.
- ونص العنوان يأتي حرفياً من `title`، ولا اسم آخر يمكن الوصول إليه على القسم، فالعنوان هو ما يعلنه قارئ الشاشة للمنطقة. وترجمته عمل المضيف؛ فشيء في المكوّن لا يترجم السلاسل.
- ولا يضيف المكوّن دوراً ولا علامة معمارية ولا محطة تبويب خاصة به: فهو كتلة عادية، وكل ما يُوصل إليه داخله من الأبناء (`SettingsSub` يواصل المخطط عند `h4`، والتلميح `p`).
- ولأن البطاقة لا تحمل سطحاً تفاعلياً، فلا شيء يُركَّز ولا يُعلَن مشغولاً أو ممدَّداً أو معطَّلاً — فالمضيف الذي يحتاج تلك الحالات يضع عنصر التحكم لا البطاقة.
- وتنسيق `.hk-settings-group*` يصل مع ورقة الإعدادات، فمجموعة مركَّبة خارج سطح إعدادات تبدو `section` بلا تنسيق — وهذا يجدر معرفته قبل الحكم على مظهر مثال بدل ترميزه.

## المكوّنات ذات الصلة

- [SettingsDialog](./settings-dialog.md) — النافذة والسكة اللتان تستضيفان هذه البطاقات، والمكوّن الذي يشحن ورقة الإعدادات التي تعتمد عليها أصناف البطاقة.
