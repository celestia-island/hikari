---
title: شريط المرفقات
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# شريط المرفقات

`HkAttachmentStrip` هو صف مرفقات المحرر كمكوّن عرض فقط: مربعات إعلامية للصور والفيديو، ورقائق مدمجة لكل ما عداها، وطبقة فوقية لتقدم الرفع، وصف إجراءات مركزي فوق حجاب داكن (عين المعاينة + X الإزالة) يظهر عند التحويم أو تركيز لوحة المفاتيح أو التثبيت بالنقر.

المضيف يملك كل عنصر والرفع نفسه. يرسم الشريط القائمة التي يتلقاها ولا يطلب سوى أمرين عبر الأحداث: `preview` يبلّغ عن ضغط العين (فقط عندما يكون العنصر جاهزًا) و`remove` يبلّغ عن ضغط X (دائمًا). لا يرفع شيئًا ولا يغيّر شيئًا ولا يحذف شيئًا.

- استخدمه حيث يقبل المحرر ملفات ويكون حالة الرفع عند المضيف — الدردشة أو البريد أو نموذج التقرير — كي يبقى صف المربعات والتقدم والإجراءات قطعة قياسية واحدة بدل صف يُرسم يدويًا لكل منتج.
- لصورة واحدة ثابتة بحالتي التحميل والخطأ استخدم [HkImagePreview](./image-preview.md)، ولعارض ملء النافذة الذي تفتحه المعاينة استخدم [HkImageViewer](./image-viewer.md).
- للمكوّنين أنفسهما يعتمد هذا الجزء على [HkIconButton](./icon-button.md) لزوج الإجراءات وعلى [HkProgressRing](./progress-ring.md) لتقدم الرفع.

## الاستيراد

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

الشكل في Rust دالة عادية، `AttachmentStrip(AttachmentStripProps { ... })`. يمكن حذف أي خاصية داخل `rsx!`؛ وقيمة `items` الافتراضية شريط فارغ، لذا يستطيع المضيف رسمه دون أي إعداد.

## البدء

مرّر القائمة من حالة المضيف. العين تبلّغ فقط؛ والمضيف يقرر معنى «المعاينة». وX يبلّغ عن المعرّف، والمضيف الذي يريد الحذف يرشّح قائمته بنفسه.

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

أيًّا كان ترتيب القائمة، يرسم صف الإجراءات جميع المربعات الإعلامية أولًا ثم رقائق الملفات. يبقى شريط الصور ثابتًا وتمتلئ الملفات خلفه.

## المربعات الإعلامية ورقائق الملفات

يشغل العنصر مربعًا إعلاميًا عندما يبدأ `mediaType` بـ `image/` أو `video/` ويملك رابط `preview`. كل ما عدا ذلك — بما فيه نوع MIME إعلامي بلا معاينة — يشغل رقاقة الملف المدمجة.

- المربع الإعلامي إطار 72 في 48 بكسل بحد مستدير وقص للفائض. تُرسم الصور كـ `<img>`، والفيديو كـ `<video muted playsinline preload="metadata">` تحت حجاب أسود مركزي بنسبة 25% يحمل رمز تشغيل بحجم 16px.
- رقاقة الملف سطر واحد: الاسم (يُقص عند 140px) ثم الحجم المنسّق بخط ثابت العرض. ارتفاعها الأدنى 24px هو بالضبط ما تحتاجه درجة الأيقونة 16px لحلقة التركيز.
- تأتي الأحجام من المساعد المشترك `formatBytes`، لذا تُقرأ الرقاقة `1.5 KiB` و`2.5 MiB` و`3.0 GiB` تمامًا كبقية طقم الدردشة.

## التقدم والجاهزية

`progress` من 0 إلى 100؛ والغياب أو 100 يعني الجاهزية. أثناء رفع العنصر:

- يغطي المربع الإعلامي الصورة بحجاب أسود بنسبة 30% وحلقة تقدم مركزية بحجم 20px (سمك 2)؛
- تعرض رقاقة الملف حلقة داخلية بحجم 14px قبل الاسم؛
- تُعطّل العين ولا تصدر `preview` أبدًا؛
- يبقى X الإزالة نشطًا ويستمر في إصدار `remove`.

الجاهزية عتبة بسيطة لا آلة حالات: `(item.progress ?? 100) >= 100`. على المضيف الذي يريد حالة خطأ أن يرسم إشارته الخاصة وألا يخلطها بقواعد عرض صف الإجراءات.

## صف الإجراءات

يحمل كل مربع صف إجراءات واحدًا: طبقة فوقية تغطي المربع كله (`position: absolute` مع `inset: 0`) بحجاب أسود بنسبة 55%، مع زرين في المركز على المحورين وبفاصل نصف rem. الزوج دائمًا هو نفسه:

1. عين المعاينة (زر أيقونة شفاف)، ثم
2. X الإزالة (زر أيقونة شفاف).

تأتي الدرجة من سلّم hikari لا من المقعد: 24 على المربع الإعلامي بارتفاع 48px و16 على رقاقة الملف. ورقة المقعد تستبدل الحبر والغسيل فقط (`--hi-icon-button-icon-color` و`--hi-icon-button-icon-color-active` و`--hi-icon-button-bg-hover` و`--hi-icon-button-bg-active`)، لأن الصف حجاب داكن. يبقى الإطار والرمز وحلقة التركيز لزر الأيقونة القياسي، ولا يتغيّر حجمه داخل المربع أبدًا.

## الإظهار والتثبيت

في السكون يكون الصف عند `opacity: 0` مع `pointer-events: none`. يصبح ظاهرًا وتفاعليًا عند أي من الآتي:

- التحويم على المربع (أجهزة المؤشر)؛
- `:focus-within` (يصل تركيز لوحة المفاتيح إلى زر الإزالة حتى مع شفافية الصف)؛
- النقر المثبّت `.is-revealed` (لا تحويم على الأجهزة اللمسية).

النقر على مربع يثبّته، والنقر الثاني يفكّ التثبيت، والنقر على مربع آخر ينقل التثبيت. النقر في أي مكان خارج المكوّن يمسحه، وخروج العنصر المثبّت من القائمة يمسحه أيضًا. النقر الذي يقع على صف الإجراءات نفسه يجب ألا يرتد إلى تثبيت المربع: الزر المعطّل عند `pointer-events: none`، لذا تصيب ضغطته الصف، ويتجاهل معالج المربع كل ما داخل `.hk-attachment-strip-actions`.

## مرآة Rust

`AttachmentStrip` هي المرآة الساكنة: المربعات نفسها، والترتيب نفسه مع الإعلام أولًا، وزوج الإجراءات نفسه وطبقات التقدم نفسها، بلا رفع ولا حالة. ترسم لقطة السكون افتراضيًا؛ مرّر `force_revealed` لرسم كل مربع بـ `.is-revealed` (اللقطة المكشوفة) للتوثيق ولقطات الشاشة والأسطح اللمسية فقط.

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

الفروق عن Vue (موثّقة وليست عرضية):

- `[D]` لا آلة تثبيت ولا تحويم. تملك Vue `revealedId` ومستمع نقر المستند وتنظيم النقر والنقر الخارجي، وتدع CSS يكشف الصف عند التحويم والتركيز. لا تملك المرآة حالة لكل نسخة، لذا ترسم السكون أو `force_revealed`؛ والمضيف الذي يريد صفًا تفاعليًا يقود حالته بنفسه.
- `[D]` رمز العين ترميز داخلي. لا يملك hikari-icons عضو Eye؛ لذا تركّب المرآة ترميز lucide نفسه للعين عبر `dangerous_inner_html` داخل فتحة زر الأيقونة (سابقة HkPasswordSurface).
- `[D]` أحجام الملفات تتبع سلاسل `formatBytes` في Vue، بما في ذلك أنصاف العشرات: يقرّب النظير النصف بعيدًا عن الصفر مثل `toFixed` في JavaScript (`{:.1}` الأصلي في Rust كان سيقرّبه إلى الزوجي).
- `[D]` لا قيادة لعناصر الوسائط. تكتب المرآة ترميز `<img>` و`<video>` ولا تشترك أبدًا في أحداث التحميل أو البيانات الوصفية: المضيف يملك المصادر والرفع.

## إمكانية الوصول

- يحمل الزرّان اسمين مترجمين: `hikari::attachmentStrip.preview` («معاينة») و`hikari::attachmentStrip.remove` («إزالة»). العين زر `disabled` حقيقي أثناء الرفع، لذا تعلن التقنيات المساعدة أنه غير متاح؛ ويبقى زر الإزالة نشطًا.
- يصل مستخدمو لوحة المفاتيح إلى الزوج عبر `:focus-within` الذي يكشف الصف دون تحويم. تحتفظ الأزرار بحلقة تركيز زر الأيقونة القياسي.
- النص البديل للصورة هو اسم العنصر. إطار الفيديو زينة معاينة، والأسماء تحملها أزرار الزوج، وأي نص ظاهر للمدة أو الحالة يقدّمه المضيف.
- حلقات التقدم تحمل `role="progressbar"` و`aria-valuenow` من `HkProgressRing`، لذا يعلن العنصر الذي يُرفع نسبته بدل حجاب صامت.

## المكونات ذات الصلة

- [HkImagePreview](./image-preview.md) — مربع الصورة الواحد الثابت بحالتي التحميل والخطأ.
- [HkImageViewer](./image-viewer.md) — سطح ملء النافذة الذي يمكن أن تفتح فيه المعاينة.
- [HkIconButton](./icon-button.md) — زر الأيقونة القياسي الذي يعتمده زوج الإجراءات.
- [HkProgressRing](./progress-ring.md) — الحلقة خلف طبقة تقدم الرفع.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**الخصائص** — `AttachmentStrip`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
