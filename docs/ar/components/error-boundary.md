---
title: حدّ الأخطاء
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary حدّ الأخطاء

`HkErrorBoundary` هو حارس الانهيار المضمّن: يلفّ شجرة فرعية، ويلتقط كل ما يرميه أحد أبنائها أثناء التصيير أو في خطّاف دورة حياة، ويمنع الخطأ من الانتشار أبعد، ويستبدل الشجرة بصفحة الخطأ المشتركة — البطاقة نفسها التي تستخدمها عمليات الاستحواذ على الصفحة كاملة — في صيغتها `inline`، بأيقونة نبرة، واسم الخطأ حبّةً، والرسالة، والاسم والرسالة والتتبّع الخام في لوح تفاصيل ثابت الارتفاع، وزر إعادة محاولة.

و`ErrorBoundary` هو نظير Rust. وهو **ليس** من يلتقط: فالصيغة في Rust فتحة خطأ مُتحكَّم بها، لأن الإطار لا يملك خطّاف التقاط أخطاء.

- استخدمه حول كل شجرة فرعية قد تفشل مستقلةً — لوح إعدادات، أو لوح بيانات، أو أداة طرف ثالث — فيكلّف الانهيار الواحد منطقة واحدة لا الصفحة.
- وللصفحة كلها، الشقيق على مستوى الصفحة هو [ErrorLanding](./error-landing.md) في صيغته `page`؛ وللأخطاء التي لم يلتقطها أحد البتة، ركّب `createErrorReporting` ودع [ErrorReportingOverlay](./error-reporting-overlay.md) يتولّى.
- الحارس يصيّر صفحة الخطأ ولا يصيّر بديلاً مخصّصاً: فمظهر العائلة تصميم واحد، والمضيف الذي يريد بطاقة مختلفة يمرّر `fallback`.

## الاستيراد

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

استيراد Rust طويل بقرار مقصود. فـ`ErrorBoundary` معلن في `theme/error_boundary.rs`، وقائمة إعادة التصدير `pub use theme::{ … }` في جذر الحزمة تسرد **واجهة** السمة (`ThemeProvider` والتدرّجات والسجل) لا هذا المكوّن، فلا يجلبه `use hikari_components::*` ولا `ErrorBoundary { … }` المجرّدة. وقد جُرِّبت صيغتان أمام البوّابة وفشلتا:

- `ErrorBoundary { … }` مجرّدة فوق الشمولات الخاصة بغلاف المثال — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`؛
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — `error: unexpected token` عند اسم المكوّن (فكتلة المكوّن في `rsx!` تقبل معرّفاً لا مساراً).

وما ينجح هو `use hikari_components::theme::ErrorBoundary;` على مستوى الكتلة قبل `rsx!`، وهو ما يفعله كل سياج في هذه الصفحة. والدالة تأخذ بنية خصائصها، فكل سياج يسمّي `ErrorBoundaryProps` أيضاً — وهي في التمهيد، والأمثلة تستوردها بجوار الدالة كي يُقرأ السياج قراءةً واحدة أياً كانت شمولات الغلاف.

وبخلاف وسم مكوّن، يأخذ النظير بنية خصائص حجّةً له، فكل سياج Rust في هذه الصفحة يصيّره تعبيراً ابناً — `{ErrorBoundary(ErrorBoundaryProps { … })}` — لا كتلة `ErrorBoundary { … }`. وصيغة التعبير المحاط بالأقواس تُترجم وترسم البطاقة (متحقَّق منها أمام البوّابة؛ وهو الشكل نفسه الذي يستخدمه `status_bar.rs` و`admin_table_page.rs` داخل الشجرة).

## نموذج الالتقاط: Vue يلتقط وRust يستقبل

في Vue يملك الحارس الالتقاط. يعترض `onErrorCaptured` خطأ تصيير أحد الأبناء، ويسجّله تحت `[ErrorBoundary:<name>]`، ويبقيه في مرجع محلي، ويعيد `false` لإيقاف الانتشار. وما دام المرجع غير `null` يصيّر المكوّن البديل (أو صفحة الخطأ المدمجة) بدل الفتحة؛ و`retry()` تمحو المرجع فتُصيَّر الفتحة من جديد.

`[D]` تحوّل الصيغة في Rust الحارس إلى **فتحة خطأ مُتحكَّم بها**: المضيف يلتقط الخطأ ويحوّله إلى نص ويحقنه عبر `error`، و`error: None` تصيّر الأبناء كما هم — المكافئ التام لفرع "لم يُلتقط خطأ" في Vue. أما `on_retry` فهو فعل إعادة المحاولة: كان `retry()` في Vue يمحو المرجع المحلي، وهنا يمحو المضيف `error` إلى `None` حين يُستدعى الاستدعاء العكسي. وفتات `console.error` في جانب المضيف أيضاً؛ فالنظير يصيّر ولا يسجّل.

و`BoundaryError { name, message, stack }` هو الشكل الملتقَط، و`error_boundary_capture(name, message, stack)` هو تطبيع Vue: فالاسم الفارغ يصير `"Error"`، وهو ما يصل به أي رمي لا يكون `Error`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

بطاقة TSX ترمي أثناء التصيير فيلتقطها الحارس وتُظهر صفحة الخطأ المضمّنة؛ وبطاقة Rust تُظهر البطاقة نفسها من خطأ استورده المضيف. وهذا هو الفرق كله بين الجانبين في صورة واحدة.

## ما يحتويه البديل

من غير خاصية `fallback` تكون صفحة الخطأ المدمجة هي [ErrorLanding](./error-landing.md) في وضع `inline`، وتُغذّى كما يلي:

- `title` — `errorTitle`، أو الافتراضي المترجَم "Something went wrong"؛
- `description` — حقل `message` الخاص بالخطأ؛
- `code` — حقل `name` الخاص بالخطأ، مُصيَّراً حبّةً مطابقة للنبرة؛
- `copyText` — الخطأ المنسَّق، `Name: message` مع سطر فارغ والتتبّع حين يوجد، مُمرَّراً إلى إجراء النسخ المدمج في صفحة الخطأ (ويستطيع وسمه `copyErrorLabel` تجاوزه)؛
- فتحة التفاصيل — شجرة [JsonTree](./json-tree.md) من `{ name, message, stack?, boundary? }`، حيث تظهر `boundary` فقط حين يكون للحارس اسم غير `"unknown"`؛
- صف الإجراءات — زر `Retry` واحد يستطيع وسمه `retryLabel` تجاوزه.

`[D]` رمز زر إعادة المحاولة هو `MdiIcon::Loading`، أي علامة السهم الدائري المضغوطة في MDI — فمجموعة الأيقونات لا تحوي `RefreshCw` من lucide. وإجراء النسخ في صفحة الخطأ لا حافظة لديه في وقت التشغيل هذا: إنه يُطلق `on_copy`، ويؤدي مضيف Rust الكتابة ويملك التغذية الراجعة.

أما `fallback` فتحلّ محل البطاقة كلها. في Vue هي دالة من `(formattedError, retry)` — فإغلاق إعادة المحاولة يُمرَّر، فيستطيع زر المضيف إعادة المحاولة دون أن يمسّ الحارس. `[D]` وفي Rust تأخذ الخطأ المنسَّق وحده: `Option<Rc<dyn Fn(&str) -> Element>>`، وفعل إعادة المحاولة مملوك للمضيف كالالتقاط نفسه.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

البديلان مختلفان في الشكل بقرار مقصود: بديل Vue يتلقّى النص المنسَّق وإغلاق إعادة المحاولة، وبديل Rust يتلقّى النص ويبني البطاقة نفسه. وليس أي منهما خللاً في النظير — فنوع الإغلاق مختلف بقصد.

## السلامة والتعافي وسجل التفاصيل

ما دام الحارس سليماً فإنه يصيّر الفتحة الافتراضية كما هي — لا غلاف ولا عنصر نائب ولا `div` إضافياً. وهذا مهم لـ CSS: فالحارس المطروح بين أب مرن وأبنائه لا يغيّر شيئاً في التنسيق إلى أن يفشل.

التعافي مملوك للمستدعي في اللغتين، لكن الآلية تختلف. في Vue يكون `retry()` داخلياً، والزر المدمج يناديه مباشرة؛ و`fallback` الخاص بالمضيف يتلقّاه حجّةً ثانية. وفي Rust لا يعرف شيء داخل المكوّن الخطأ، فزر إعادة المحاولة المدمج لا ينادي إلا `on_retry`، وعلى المضيف أن يعيد ضبط إشارته. والتفاعلية للمضيف: فالحارس الذي يظل يصيّر `error: Some(…)` يظل يصيّر البطاقة.

سجل التفاصيل نقيّ وقابل للاختبار — `name` و`message` دائماً، و`stack` عند وجوده فقط، و`boundary` عند عدم كون الاسم `"unknown"` فقط. وتلك القاعدة الأخيرة هي سبب أن الاسم الافتراضي يُسقط المفتاح كلياً بدل كتابة `"boundary": "unknown"`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**الخصائص** — `ErrorBoundary`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

بطاقة Rust تصيّر الفرع السليم (فاللقطة مولَّدة بـ`healthy` على `false`)، وهو فرع "الفتحة كما هي" نفسه الذي تسلكه Vue متى محت `retry()` مرجعها.

## إمكانية الوصول

- البديل محتوى لا حوار: فصيغة `inline` في صفحة الخطأ بلا طبقة ولا حبس تركيز ولا `role="alert"`. ولا شيء يعلن الانهيار — فمستخدم قارئ الشاشة يكتشفه بإعادة قراءة المنطقة. وعلى المضيف الذي يجب أن يعلنه أن يلفّ الحارس في منطقة حيّة مؤدّبة.
- أيقونة النبرة زخرفية (`aria-hidden`)، وحبّة اسم الخطأ تُصيَّر نصاً، فيُقرأ الاسم التقني مرة واحدة.
- وسم لوح التفاصيل ("Raw error details") نفسه `aria-hidden`؛ والشجرة داخله توفّر البنية. واللوح ثابت الارتفاع ويتمّرر، فتتبّع طويل بلوغه يستدعي تمريراً داخل البطاقة لا في الصفحة.
- زر Retry زر عادي بوسم حقيقي، بلوغه في ترتيب القراءة بعد الرسالة. ولا شيء يُركَّز عليه عند الفشل — فالانهيار لا ينقل التركيز إلى أي موضع، فيبقى مستخدم لوحة المفاتيح حيث كان، وهو ربما عنصر تحكم لم يبق له وجود.
- في Rust تغيب الشجرة الفرعية كلها ببساطة ما دامت `error` هي `Some`: لا تُصيَّر الأبناء ولا تُخفى، فلا يبقى شيء من الشجرة المنهارة في شجرة إمكانية الوصول.
- مفتاح `boundary` في سجل التفاصيل هو السبيل الوحيد لقول التقرير أين وقع الانهيار؛ والحارس المتروك على اسمه الافتراضي ينتج سجلاً بلا موضع البتة.

## المكوّنات ذات الصلة

- [ErrorLanding](./error-landing.md) — البطاقة التي يصيّرها الحارس، في صيغتها inline.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — صفحة الخطأ نفسها استحواذاً على منفذ العرض كله للأخطاء التي لم يلتقطها أحد.
- [JsonTree](./json-tree.md) — العارض داخل لوح التفاصيل الخام.
