---
title: ProtocolModal حوار بروتوكول
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal حوار بروتوكول

`HkProtocolModal` حوار الشروط / اتفاقية ترخيص المستخدم النهائي / الخصوصية: متن markdown يجب قراءته، مع فعلي رفض وقبول في الأسفل. وهو تركيب رقيق فوق [Modal](./modal.md) — فالإطار والخلفية ومسارات الإغلاق تنتمي إلى الحوار — وعقده الخاص يتعلق بما يعنيه "القبول" لسطح متنه مستند.

- فاستخدمه عندما يجب أن يوافق المستخدم على شيء قبل المتابعة: رخصة التشغيل الأول، أو إشعار معالجة البيانات، أو إعادة الموافقة بعد تغيير سياسة.
- واستخدم [ConfirmDialog](./confirm-dialog.md) عندما يكون السؤال جملة واحدة ولا قراءة مطلوبة؛ فبروتوكول نصه فقرة مكانه هناك لا هنا.
- والمتن دائماً markdown (`content`)، لا فتحة: فالتنفيذان يرسمانه براسمين مختلفين، وذلك الفرق موثَّق أدناه لا مخفيّ.

## الاستيراد

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `ProtocolModal(ProtocolModalProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية؛ ومع `open: false` (الافتراضية) لا يرسم شيئاً إطلاقاً.

## الفتح المتحكَّم به وأفعال التذييل الثلاثة

`modelValue` (في Rust: `open`) حالة المستدعي. وإغلاق الإطار — ✕، أو ضغطة خلفية، أو Escape — لا يُطلق إلا `update:modelValue` بـ `false`؛ وهل يُحتسب ذلك رفضاً قرار المستدعي، وهو بالضبط مقصود البروتوكول: فالإغلاق ليس رفضاً.

والقبول والرفض إطلاقان منفصلان (`accept` / `decline`، وفي Rust `on_accept` / `on_decline`)، و**المكوّن لا يُغلق نفسه بعد أي منهما** — فالمستدعي يقرّر ما يعنيه القبول (سجّل الموافقة ثم أغلق؛ أو سجّل الرفض ثم أغلق بنتيجة مختلفة). والمساعدات البارزة في Rust دوال خالصة على القاعدة نفسها: `protocol_modal_actions(content, accept_label, decline_label)` تعيد الأفعال الثلاثة بترتيب Vue وبأعلام التمكين نفسها، و`protocol_modal_can_accept(content)` هي البوابة.

وترتيب التذييل نسخ ثم رفض ثم قبول، بأصوات ثانوية وثانوية وأساسية. والترتيب وأعلام التعطيل ليست تجميلاً: فالنسخ والقبول مبوَّبان على `content` غير فارغة، فحوار فشل تحميل مستنده لا يمكن قبوله — والسلسلة الفارغة القيمة الوحيدة التي تُبوِّب، والفراغ محتوى.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

البطاقتان ترسمان المستند مفتوحاً: إطار 48rem، وصف العنوان بـ ✕، وmarkdown المرسوم، والأفعال الثلاثة. وأفعال بطاقة TSX تُطلق ولا تُغلق؛ وأفعال بطاقة Rust موصولة بالطريقة نفسها، لكن اللقطة لا تُشغّل معالجاً.

## العرض وقاعدة شريط التمرير الواحد والشاشات الضيّقة

تأخذ `width` إعداداً مسبقاً (`xs` … `xl`) أو أي قيمة `max-width` في CSS، وافتراضيتها `48rem` — أعرض من حوار نموذج لأن المتن نثر بمقاس مقروء. `[D]` وشكل Vue يكتب الخاصية بنوع `ModalWidth` (الإعدادات المسمّاة)؛ وأي طول CSS آخر يعمل وقت التشغيل، لكن شكل Rust يأخذ `String` عادية والفرق صرامة في فحص الأنواع لا في السلوك.

وثمّة شريط تمرير واحد بالضبط لكل نافذة: فالمتن ينمو بمحتواه وممرّر متن [Modal](./modal.md) الممرّر الوحيد. وخاصية `bodyHeight` القديمة — منطقة تمرير محدودة الارتفاع متداخلة داخل ممرّر الحوار نفسه، أي التمرير المزدوج الذي وُجدت هذه المكتبة لإزالته — تقاعدت كـ API ميت؛ فلم يمرّرها أي مستهلك في العائلة أبداً. وغلاف `.s-protocol-modal` صنف خطّاف هيكلي لا سطحاً مرسوماً: فكل ما هو بصري يأتي من ورقة الحوار نفسها.

وعلى الهواتف يرسو الحوار كورقة سفلية، ويتبعها الممرّر الواحد نفسه؛ فيُعاد تدفّق النثر إلى عرض الورقة، ويبقى نطاق التذييل مثبَّتاً تحت المتن.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

تفتح بطاقة TSX نافذة حقيقية أضيق ببروتوكول من فقرة واحدة؛ وبطاقة Rust تعلن إطار 36rem نفسه في حالتها المفتوحة. وبفقرة واحدة لا شريط تمرير يُذكر — فقاعدة التمرير الواحد لا تصير مرئية إلا عندما يكون المستند طويلاً، وهو القسم التالي.

## markdown وفعل النسخ والراسمان

**الراسمان مختلفان.** فـ Vue ترسم عبر `HMarkdownRenderer` (مسار `marked`، منقَّى بـ DOMPurify في المتصفح). ونظير Rust يرسم عبر `MarkdownRenderer` الخاص به، راسم واحد حتمي يهرّب المصدر ولا يحقن HTML مضيفاً خاماً أبداً. وصنف الغلاف متطابق بايتاً، فتبدو البطاقتان واحدة للعناوين والقوائم والتأكيد والاقتباسات العادية — لكنهما ليستا المحرّك نفسه، وبروتوكول يعتمد على HTML خام سيُرسم مختلفاً.

**وفعل النسخ عند المضيف على جانب Rust.** فنسخ Vue يشغّل خدمة الحافظة بتنبيهاً؛ ولا حافظة في wasip2 ولا مضيف تنبيه في هذا الإصدار، فيُبلِّغ نظير Rust بالضغط عبر `on_copy` والمضيف ينفّذ النسخ (وأي تأكيد). والزر ما زال مبوَّباً على المحتوى، فلا يكون حيّاً بلا شيء يُنسخ.

**[D]** ويرسم شكل Rust أفعاله عبر فتحة `footer` في الحوار لا عبر قائمة `footer_actions`. فـ `ModalAction` في النظير تحمل `on_click` فعلاً، لكنها `EventHandler<()>` — حمولة وحدة — بينما تحتاج هذه الأفعال الثلاثة بوابة المحتوى وهوية الفعل داخل المعالج؛ والفتحة تتيح بناء كل زر بهما، فالDOM هو نطاق `.hk-modal-footer` نفسه بالأزرار الصغيرة الثلاثة نفسها بالترتيب نفسه، وكل معالج حيّ.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
    />
  </div>
);
```

## التفاعل

يحفظ المثال التفاعلي عَلَم الفتح في `ref` ويعامل القبول قراراً تملكه الصفحة: فالقبول يسجّل الموافقة ثم يُغلق، والرفض يسجّل الرفض ثم يُغلق. والمكوّن نفسه لا يكتب `modelValue` أبداً بعد فعل. وجانب Rust من هذه البطاقة هو الشكل التصريحي أعلاه؛ فاللقطة لا معالج فيها لتشغيله.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**الخصائص** — `ProtocolModal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## إمكانية الوصول

- الإطار حوار [Modal](./modal.md): `role="dialog"`، و`aria-modal="true"`، و`aria-label` من العنوان (والـ "Agreement" المترجمة عند عدم تمرير عنوان، وعنوان صريح فارغ يبقى فارغاً — فـ `??` في Vue خالية).
- والمتن ناتج markdown عادي — فالعناوين والقوائم والتأكيد تحفظ دلالاتها الأصلية، فيستطيع مستخدم قارئ الشاشة تصفّح المستند بالعناوين. فأبقِ عناوين حقيقية في البروتوكول (`##`) لا فقرات عريضة.
- والأفعال أزرار حقيقية في نطاق التذييل، بترتيب القراءة. فرفض يسبق قبولاً بصرياً وفي ترتيب التبويب؛ والفعل الأساسي آخراً.
- والقبول المعطَّل زر `disabled` أصلي: يُعلَن غير متاح وغير قابل للتركيز. ولأن فشل تحميل المستند السبب المعتاد، ينبغي أن تقول الصفحة المحيطة إن المستند فشل بدل ترك المستخدم يخمّن في فعل ميت.
- و✕ يُغلق دون إجابة. وذلك بالقصد، وهو سبب ألا يحتسب المكوّن الإغلاق رفضاً.
- ويتبع Rust السمات نفسها؛ ومصيدة التركيز وإزالة تكرار Escape واستعادة التركيز تأتي من `role` / `tabindex` في نظير الحوار وحدهما — فمضيف Rust يضع التركيز ويستعيده بنفسه.

## المكوّنات ذات الصلة

- [Modal](./modal.md) — الإطار والممرّر وعقد الإغلاق الذي تُبنى عليه هذه الصفحة.
- [ConfirmDialog](./confirm-dialog.md) — القرار ذو الجملة الواحدة، عندما لا مستند يُقرأ.
- [MessageBox](./message-box.md) — التوأم الأمرِيّ، لموافقة تُرفع من موضع استدعاء.
- [Drawer](./drawer.md) — اللوحة الجانبية، عندما يكون المستند رفيقاً للصفحة لا بوابة.
