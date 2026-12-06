---
title: دليل الخطوات
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide دليل الخطوات

`HStepGuide` هي قائمة الخطوات المصوَّرة برسوم كبيرة — سطح "ماذا أفعل بيدي الآن؟" للتدفّقات الملاصقة للعتاد. فكل خطوة بطاقة مستديرة: رسمُها كبيراً على وجه البطاقة، وعنوان أمري قصير، ووصف من سطر تحته، والترتيبى مثبَّت على زاوية البطاقة الخارجية. ومرّر معرّف خطوة في `doneIds` فيُستبدل ترتيبها بعلامة صحّ وتأخذ البطاقة حافة نجاح، فيكون الدليل قائمة مهامّ في الوقت نفسه بينما يتقدّم التدفّق.

- استخدمه عندما تحتاج الخطوة *صورة*: توصيل كبل، أو إمساك زر، أو الإشارة إلى منفذ. وللتدفّق بلا رسوم، فـ `HkSteps` و`HkStepper` أسطح أصغر.
- والاتجاه يتبع **العرض المتاح** لا منفذ العرض: فالدليل جذر استعلام حاويات خاص به، فالمضيف الواسع يصفّ البطاقات جنباً إلى جنب بسهم جالب بين الخطوات المتتالية، ولا يكدّسها إلا عندما ينفد العرض. أما `layout="grid"` فتلتفّ كشبكة تعبئة تلقائية.
- والخطوات الموثَّقة بيانات لا معالجاً: فلا شيء يتقدّم من نفسه ولا فخّ تركيز.

## الاستيراد

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

شكل Rust دالة عادية، `StepGuide(StepGuideProps { … })`. ولاحظ الكتابة على جانب Vue: فالبرميل يصدّر هذا المكوّن باسم **`HStepGuide`** لا `HkStepGuide` — فـ `import { HkStepGuide }` هو `TS2724` اليوم، والملف وراءه `HStepGuide.tsx`. ويرسم الجانبان **لا شيء إطلاقاً** لقائمة `items` فارغة — فـ Vue ترجع `null`، والنظير يعيد vnode فارغاً — فدليل غير جاهز لا يترك فجوة في الصفحة. وداخل `rsx!` يجوز حذف كل خاصية وتأخذ الافتراضي كما تفعل خصائص Vue.

## الخطوات والرسوم والترتيبى

الخطوة `{ id, title, description?, icon?, image?, alt? }`. و`id` المفتاح الثابت؛ و`title` السطر الأمري؛ و`description` اختيارية و**السلسلة الفارغة لا ترسم سطراً إطلاقاً** على الجانبين (صدق JavaScript، منعكساً بالقصد). و`icon` تغلب `image` عندما تُعطى الاثنتان.

ومسار الرسوم متسامح بالقصد: فـ `icon` مكوّن (رمز lucide أو مكوّن SVG خاص بك)، و`image` عنوان صورة نقطية أو لقطة شاشة، وبلا أيهما يكون صندوق الرسوم `aria-hidden`. ودليل بخطوات نصية عادية صالح — يُقرأ فقط كقائمة مرقَّمة من بطاقات.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

**[D]** الـ `title` في Rust من النوع `Option<String>` والنظير يرفض أيضاً عنواناً فارغاً، فنفس الشيء ترسمه `title: Some("")` و`None` — وهو حارس `props.title &&` في Vue، بأمانة. و`alt` تتبع القاعدة نفسها: فـ `None` ترجع إلى عنوان الخطوة، بينما `Some("")` تبقى alt فارغة.

## الإكمال وقراءة قائمة المهامّ

`doneIds` قائمة معرّفات لا علماً لكل خطوة: فالخطوة منتهية عندما يكون معرّفها فيها، ورمز الصحّ `<svg>` متطابق بايتاً ببايت على الجانبين. والبطاقة المنتهية تحفظ وصفها ورسومها — لا يتغيّر إلا الترتيبى وتضيف الورقة حافة النجاح — فالتدفّق المنتهي ما زال يُقرأ سجلاً لما فُعل.

ولا عدّاد تقدّم ولا حالة "خطوة حالية": فالدليل عرض لقائمة مع مجموعة من المعرّفات المنتهية. والتدفّق الذي يحتاج تنسيق "أنت هنا" يفعل ذلك في المضيف بإعطاء `description` للخطوة الحالية نصاً مختلفاً أو بإعمال `title` الدليل.

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## التخطيط، وما تتركه النسخة المطابقة للمضيف

`layout` هي `list` (الافتراضية: بطاقات مستجيبة للعرض بسهم بين الخطوات المتتالية) أو `grid` (شبكة تعبئة تلقائية، لورقة مرجعية لا لتسلسل). ويُكتب الاختيار `data-layout` وكل ما هو بصري فيه CSS، فتحمل الازدواج السمة نفسها وتتولّى الورقتان الباقي.

والفرق البنيوي الوحيد فتحة الرسوم. فـ Vue تستدعي `h(item.icon, { class: "hk-step-guide-art-svg" })`، فأي مكوّن يُمرَّر `icon` يستقبل صنف المقاس 68% من الورقة مجاناً. أما Rust فتأخذ **vnode مبنيّاً سلفاً** في `item.icon: Option<Element>`، وvnode لا يمكن إعطاؤه صنفاً محقوناً — فمضيف Rust الذي يريد ذلك المقاس يبني رمزه بالصنف نفسه (`Icon` أو مضيف inner-html هما الشكلان المقصودان). ويبقى خطاف `.hk-step-guide-art-svg` CSS خالصة؛ ولا يضيف النظير صندوق غلاف لم تشحنه Vue.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**الخصائص** — `StepGuide`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

بطاقة Rust لا تشحن رموزاً بالقصد: فمجموعة `MdiIcon` ليس فيها مدخل تنزيل أو كبل، ومدخل مُختلق كان سيكون صورة مختلفة عن ثلاثي lucide أعلاه. وفرق `data-layout` مرئي تماماً بلا رسوم — فالقائمة تلتفّ بالأسهم، والشبكة تملأ صفوفاً.

## إمكانية الوصول

- الخطوات `<ol>` حقيقية، فيعلن قارئ الشاشة "3 items" وموضع كل بطاقة. والترتيبى بصري بمعنى أنه يكرّر موضع القائمة؛ وعلامة `data-done` تستبدلها برمز `aria-hidden`، فالخطوة المكتملة **لا** يُعلَن اكتمالها من الترميز وحده.
- ورمز الصحّ `aria-hidden="true"` على الجانبين. فإن وجب نقل "منتهية"، فقلها في نص الخطوة نفسه أو في كلمة حالة شقيقة.
- وصندوق الرسوم `aria-hidden="true"` فقط عندما لا تكون للخطوة رسوم إطلاقاً؛ و`<img>` يحمل `alt` (`alt ?? title` افتراضياً)، وأيقونة المكوّن تُرسم كما هي، فينبغي أن تكون زخرفية أو مسمّاة بنفسها.
- وعنوان `title` من نوع `h4`، وهو يفترض أن الدليل يجلس في صفحة لها `h1`–`h3` أعلاه أصلاً. ودليل في أعلى الصفحة يريد عنواناً خاصاً به قبله.

- ولا شيء في الدليل تفاعلي ولا شيء يأخذ التركيز، فأداة "mark done" زر المضيف (انظر القسم الثاني) — والبطاقات ليست هي.

## المكوّنات ذات الصلة

- [UserGuide (legacy)](./user-guide.md) — تراكب الجولة الإرشادية الأقدم في crate الخاص بـ Rust؛ مكوّن مختلف بمهمة مختلفة، محفوظ لترحيل الصفحات.
