---
title: تلميح إعدادات
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint تلميح إعدادات

`HkSettingsHint` سطر الشرح الصغير الخفيض تحت عنصر تحكم في لوحة إعدادات: عنصر `p` واحد، الجملة التي كان المضيف سيحشوها في تلميح تسمية أو في عنصر نائب. وهي أصغر عضو في مفردات الإعدادات — `SettingsGroup` للبطاقة، و`SettingsSub` لكتلة معنونة — وموجودة ليُقرأ "لماذا يوجد عنصر التحكم هذا" و"ما يحدث عند تغييره" نثراً عادياً داخل اللوحة بدل الاختفاء خلف أيقونة.

- فاستخدمها للنتيجة أو التحفّظ الذي لا ينتمي إلى تسمية عنصر التحكم وهو أطول من سمة تلميح: "Applies to every outgoing request"، أو "Requires a workspace restart".
- ولا تستخدمها قناة خطأ: فالتلميح نص ثابت بلا منطقة حيّة وبلا دور حالة، فرسالة التحقّق تنتمي إلى سطح خطأ الحقل نفسه، لا هنا.
- وهي ليست تلميحاً عابراً ولا منبثقة بالقصد — فلا شيء يُفتح، ولا شيء يُحوَّم عليه، ولا شيء قابل للتركيز.

## الاستيراد

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

يُصدَّر `HkSettingsHint` من برميل Vue باسمه وباسم `HSettingsHint`. وعلى جانب Rust تكون `SettingsHint` **عضو `theme::`** و`SettingsHintProps` وحدها في الـ prelude، فالكتابات المباشرة تفشل عند الترجمة:

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` ← `error: could not find SettingsHint in this scope` — فـ `rsx!` يحلّ كتل المكوّنات مقابل مجموعة الخصائص في الـ prelude، التي لا تحمل إلا نوع الخصائص.
- `rsx! { theme::SettingsHint { … } }`، وصيغة الاسم البديل `use hikari_components::theme as th;` + `th::SettingsHint` ← `error: unexpected token` عند `::`؛ فكتلة المكوّن تأخذ معرّفاً عارياً لا مساراً.

والكتابة القابلة للترجمة في هذه الصفحة هي النداء: `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` داخل مساعد يعيد `VNode`، مضغوطاً كأبناء `{expr}` لعنصر حقيقي. و`use hikari_components::*;` الشاملة التي تفتح كل مثال هي ما يتظلّل به أي إعادة استيراد لاحقة، فلا اسم بديل يصلح الشكلين الفاشلين.

## جملة واحدة تحت عنصر تحكم

يأخذ المكوّن خاصية واحدة وواحدة فقط: `children`. ويرسم `<p class="hk-settings-hint">` بذلك المحتوى داخلها ولا شيء غير ذلك — لا غلاف `div`، ولا أيقونة، ولا عقدة منطقة حيّة مخفية. وذلك سطح الـ API كله، وهو مقصود: فالتلميح نص، وكل قرار عن *أي* نص للمضيف.

ويضع الصنف السطر في المطبوع الخفيض الأصغر في الورقة. وما هو أغنى من جملة — رابط، أو عيّنة شيفرة، أو زوج قيم — ما زال يعمل أبناءً (فالفقرة محتوى تدفّق عادي)، لكن المضيف الذي يجد نفسه يضع كتلاً في تلميح يمدّ يده إلى `SettingsSub` بدلاً منه عادةً.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

البطاقتان الفقرة الواحدة نفسها. ففي Vue النص الفتحة الافتراضية؛ وفي النظير `children`، ولهذا تهجّئ بطاقة Rust حقلاً مسمّى.

## الموضع: تحت حقل أو تحت كتلة

ينتمي التلميح مباشرةً بعد عنصر التحكم الذي يشرحه، داخل الكتلة نفسها، فيكون ترتيب القراءة عنصر تحكم ← نتيجة. وعندما تتجمّع تلميحات عدة تحت سلسلة حقول، فالسلسلة تريد عادةً عنوان `SettingsSub` ليكون لمجموعة الشروح اسم؛ فلوحة بخمسة أسطر مخفتة بلا تسمية أصعب مسحاً من واحدة بسلسلتين معنونتين.

ووضع التلميح *قبل* عنصر التحكم تصريح مختلف — فيصير جملة تمهيد للكتلة لا حاشية للحقل. وكلاهما صالح؛ وما ليس صالحاً أن يصير التلميح الموضع الوحيد الذي يُذكر فيه سلوك مطلوب، لأن النص الخفيض سهل التجاوز.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

يجلس الزوج في سلسلة معنونة واحدة، وكل تلميح مباشرةً تحت تسميته — فترتيب القراءة هو المقصود. وتمرّر بطاقة Rust التسميات عبر خاصية `label` في `Input` — مكوّن الحقل نفسه الذي تركّبها منه نموذج TSX.

## النص والنبرة واختلافات النظير

التلميح أحادي اللون بالقصد. فلا خاصية نبرة ولا خطورة ولا أيقونة: فلون الورقة الخفيض هو الإشارة الوحيدة، وعلى الجملة أن تحمل المعنى. والمضيف الذي يحتاج تحذيراً في اللوحة ينبغي أن يقوله بكلمات ("Changing this restarts the workspace") بدل أن يتوقّع من المكوّن تلوينه — وإن كان التحذير قابلاً للتشغيل فمكانه بجانب الإجراء لا في نص خفيض.

**[D]** اختلافان موثَّقان عن جانب Vue. فالنظير يشحن راسماً خالصاً، `settings_hint_node(children)`، بجانب المكوّن ليستطيع المضيف بناء السطر نفسه خارج الشجرة، ويمرّر vnode الابن كما هو بدل إعادة تغليف النص. وكبقية المفردات، يصل تنسيق `.hk-settings-hint` مع ورقة الإعدادات التي يسجّلها الحوار أو المتن — فتلميح مرسوم في صفحة لا تركّب أياً منهما فقرة عادية.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```
<!-- api:start -->
## API

### Vue

### Rust

**الخصائص** — `SettingsHint`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

تُظهر البطاقتان الطولين الواقعيين: عبارة واحدة، وزوج جمل. وما هو أطول من ذلك يُقرأ نثراً في اللوحة وينتمي غالباً إلى توثيق تربط إليه اللوحة بدلاً منه.

## إمكانية الوصول

- التلميح `<p>` بلا دور، وبلا `aria-live`، وبلا قابلية تركيز. ويُقرأ بترتيب المستند بعد عنصر التحكم الذي يتبعه، ولهذا بالضبط يهمّ الموضع: فتلميح يُقرأ قبل عنصر تحكمه يشرح الشيء الخاطئ.
- وهو غير موصول بعنصر التحكم كوصف — فلا علاقة `aria-describedby` ولا اصطلاح `id`. والمضيف الذي يريد أن يعلن قارئ الشاشة الشرح مع الحقل عليه أن يضبط `aria-describedby` بنفسه وأن يعطي غلاف التلميح `id` بتغليفه، لأن المكوّن لا يرسم `id`.
- ولأن النص خفيض بالتنميق وحده، فالجملة تبقى في شجرة إمكانية الوصول بقوتها الكاملة؛ فالخفوت معالجة بصرية لا قرار تعريض.
- ولا تستخدمه قناة خطأ أو حالة: فلا منطقة حيّة له، فرسالة تُبدَّل فيه لا تُعلَن. وتغذية التحقّق تنتمي إلى سطح خطأ الحقل نفسه.
- وعقد المحتوى الواحد يعني أن المضيف لا يستطيع مصادفةً وضع `<button>` فيه وتوقّع أن يُعلَن إجراءً — فسيكون زراً داخل فقرة. فامدد يدك إلى `SettingsSub` عندما تحتاج الكتلة عناصر تحكم.

## المكوّنات ذات الصلة

- [SettingsDialog](./settings-dialog.md) — نافذة الإعدادات التي تعلق هذه الأسطر على لوحتها، والمكوّن الذي يسجّل ورقة الإعدادات التي تمنح التلميح مطبوعة الخفيض.
