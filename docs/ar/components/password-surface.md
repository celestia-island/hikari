---
title: PasswordSurface سطح كلمة المرور
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface سطح كلمة المرور

`PasswordSurface` حقل كلمة المرور المؤطّر في الـ crate الخاص بـ Rust: مرسى قفل، ومصفوفة نقاط، وثلاثة مسارات علوية (النص البديل / تلميح المُدخَل / تلميح المُحدَّد كله)، والـ `<input>` المقنَّع، ونقطة قوة أو عين كشف اختيارية، وزوج تلميحات تحت الصندوق لتغذية قفل الأحرف الكبيرة وعرض الكامل. وهو محرّك الرسم وراء حقل كلمة المرور، وكل ذرّة حالة يعرضها خاصية يملكها المضيف.

- اطلبه حين يجمع نموذج سرّاً ويستطيع المضيف حمل حالة الحقل بنفسه: `value` و`visible` وحزمة `PasswordFeedback`.
- وغلاف الحقل نفسه وتسميته وسطر خطئه وسطر تلميحه ليست جزءاً من هذا السطح — فالمضيف الذي يحتاجها يركّب زخرفته هو حوله.
- والدوال المساعِدة الخالصة التي تُشحن بجانبه (`password_level` و`password_validation` و`password_candidates`) نافعة بحقها وحدها، لقائمة تحقق أو قائمة اقتراحات، بلا سطح يُرسم.

ومصدر Vue لهذا المكوّن يُشحن غير مُصدَّر من برميل الحزمة، فالصفحة توثّق صيغة Rust وحدها.

## الاستيراد

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

الصيغة في Rust دالة عادية، `PasswordSurface(PasswordSurfaceProps { … })`. وداخل `rsx!` يجوز إغفال كل خاصية — والخاصية المُغفَلة تأخذ افتراضها. والأمثلة أدناه تُغفل الاستيرادات التي عرضتها الصفحة للتو.

## الأحجام والحالات والتلميحات

`size` يختار أحد ثلاثة ارتفاعات للصندوق (`PasswordSize::Sm`، و`Md` — الافتراضي — و`Lg`)، و`error` يرسم حبر الخطأ، و`disabled` و`readonly` يبلغان العنصر الأصلي، و`required` يعلّمه. والمسارات العلوية تتبع حزمة `feedback`: فالحقل المركّز يعرض نصّه البديل المركّز، والحقل المملوء غير المركّز يعرض تلميح المُدخَل، و`caps_lock` / `full_width` يرفعان سطرَي التلميح تحت الصندوق.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## الإمكانيات التابعة والكشف

`trailing` يقرّر ما يجلس عند الحافة اليمنى: `PasswordTrailing::Eye` (الافتراضي) يرسم عين الكشف، و`PasswordTrailing::Strength` يرسم نقطة إشارة المرور بتلميح، و`PasswordTrailing::None` لا يرسم أياً منهما. والنقطة لا تظهر إلا ما دام للحقل قيمة، ومستواها يأتي من `host_strength` في المضيف إن مُرِّرت، وإلا من `password_level` المدمجة.

والسطح لا يقلب الكشف بنفسه أبداً: فالضغطة تنشر الحالة المطلوبة عبر `on_visibility_change`، والمضيف يخزّنها في `visible`، وما دام `visible` تتحوّل العين إلى الرمز المشطوب وترسم `data-revealing`. و`reveal_trigger` يقول هل تلك الضغطة إمساك (`PasswordRevealTrigger::Hold`، الافتراضي) أو تبديل. والرموز المكشوفة محتوى المضيف (`reveal_content`)، تُرسم فقط ما دام `visible`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## الفتحات وعقد القيمة

فتحات المتصل تحفظ أسبقية صيغة Vue: فـ `prefix` يغلب `prefix_icon`، وكل منهما يستبدل القفل المدمج؛ و`suffix` يغلب `suffix_icon`، وكل منهما يُنزل العين أو النقطة المدمجة. و`class` و`style` تحلّان على الصندوق نفسه.

والقيمة تُنقّى عند الخروج. فـ `on_value_change` يتلقى ما يجب أن يحمله الحقل بعد التحرير: ما دام `pending_clear` مضبوطاً فكلمة المرور المخزّنة نصٌ بديل وحده، والكتابة فوقه تُبقي الذيل الجديد فقط؛ والحرف عريض العرض (واحداً في المرة، كما في المصدر) يُسقَط ويبلّغ عنه `on_feedback_change` بوصفه `full_width`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `PasswordSurface`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## ملاحظات

- السطح لا يخزّن شيئاً. فكل راية عابرة تعيش في حزمة `PasswordFeedback` (`focused` و`caps_lock` و`full_width` و`all_selected` و`pending_clear`): فالمكوّن يشتق انتقالات الإدخال والتركيز وفقد التركيز وينشرها عبر `on_feedback_change`، والمضيف يمرّر الحزمة عائدة مباشرة.
- وتغذية قفل الأحرف الكبيرة والتحديد الكامل يرصدهما المضيف: فأحداث لوحة المفاتيح في الـ crates لا تحمل حالة معدّلات ولا واجهة تحديد، فترد تلك الرايتان عبر `feedback`.
- ومصفوفة النقاط SVG ساكنة لا لوحة قماشية، فلا تموّج ولا حركة تنفّس ولا اهتزاز لكل إطار. وهي تُرسم بـ `currentColor`.
- والرموز المكشوفة هي `reveal_content` الخاصة بالمضيف؛ والعنصر نفسه لا يحوّل `input` الأصلي إلى `type="text"` أبداً.
- ولا مستمعات على مستوى المستند: فكشف الإمساك ينتهي كذلك عند إفلات الصندوق ومغادرته، فينتهي مبكراً بالسحب خارجه — لا يعلق أبداً، ولا يظهر أطول مما طُلب.
- وإرسال Enter هو `submit_on_enter` ولا يُطلق إلا على Enter بلا معدّل وخارج تركيب IME.
- والدوال الخالصة بجانب السطح تستحق الاستدعاء مباشرة: `password_level` (`Weak` / `Fair` / `Strong`)، و`password_rule_table` / `password_validation` (أول قاعدة فاشلة في زوج كلمة مرور / تأكيد)، و`password_candidates` (مولّد اقتراحات حتمي — البذرة نفسها تُعطي القائمة نفسها).
- ومصدر Vue لهذا المكوّن يُشحن غير مُصدَّر من برميل الحزمة، فليس لهذه الصفحة تبويب Vue.

## إمكانية الوصول

- الصندوق `<input type="password">` حقيقي بـ `autocomplete` (افتراضياً `"off"`) و`data-1p-ignore` و`data-lpignore` كي تبقى مديرو كلمات المرور بعيداً بينما يملك المضيف التدفّق.
- والعين `<button type="button">` بـ `aria-label` مترجمة تتبع وضع المشغّل: "Show password" / "Hide password" لتبديل، و"Hold to show password" لإمساك. وهي قابلة للتشغيل بلوحة المفاتيح بـ Space أو Enter، والتكرار التلقائي للمفتاح الممسوك يُتجاهل.
- ونقطة القوة تحمل `role="img"` و`aria-label` بصيغة "Password strength: Fair"؛ ومصفوفة النقاط نفسها زخرفة `aria-hidden`.
- و`placeholder` يرجع إلى "Enter your password" في الكتالوج؛ والنص البديل تلميح لا اسم — فأعطِ الحقل تسمية مرئية أو برمجية خاصة به.

## المكوّنات ذات الصلة

- [Input](./input.md) — حقل النص العام: التعليق والتلميح وسطر الخطأ وأوضاع textarea والأرقام.
- [SearchInput](./search-input.md) — حقل البحث العاري، برمزه الرائد وإمكانية مسحه الخاصة.
- [NumberInput](./number-input.md) — الحقل الرقمي المؤطّر، بعمود الخطوات.
