---
title: ImageAnnotator
icon: brush
component:
  layer: layer3
  group: media-viewer
  order: 631
  vue: HkImageAnnotator
---

# ImageAnnotator

`HkImageAnnotator` هو نصف المحرر من زوج تعليق الصور. ركّبه في فتحة `overlay` لدى [ImageViewer](./image-viewer.md) مع `{ width, height, zoom }` الذي تعطيه الفتحة و`v-model` للأشكال: الكاميرا ملك العارض والعلامات ملك المُعلِّق. يرسم ببكسلات الصورة، فالأشكال تتبع الصورة عبر الإزاحة والتكبير والانزلاق المُسلَّح.

- الأشكال `rect` أو `ellipse` أو `arrow` بإحداثيات بكسلات الصورة. ترتيبها في المصفوفة هو الرقم المطبوع 1..N؛ تحمل الشكل `note` اختياريًا يحفظه هذا المكوّن ولا يعرضه — طبقة العلامات تعرض الملاحظات وتحرّرها.
- `tool` يقوده المضيف (`select`، `rect`، `ellipse`، `arrow`)؛ `select` يحرّك الأشكال ويغيّر حجمها من مقابضها ويلغي الاختيار عند الضغط على فراغ. الأدوات الأخرى ترسم شكلًا جديدًا بالسحب.
- مراجع بكسلات الشاشة تُحوَّل عبر `zoom`: `strokeWidth` هو عرض الخط الجديد على الشاشة (يُحفظ في الشكل ببكسلات الصورة)، والمسودة الأقصر من أربع بكسلات شاشة تُهمل، والمقابض تبقى عشر بكسلات شاشة عند أي تكبير.
- ما دامت اللوحة في التركيز: Delete/Backspace يحذف الشكل المحدد، وEscape يلغي مسودة أو يمسح الاختيار، وCtrl/Cmd+Z يتراجع، وShift+Ctrl/Cmd+Z (أو Ctrl+Y) يعيد.
- شريط الأدوات ملك المضيف: قُد `tool`، واستدعِ `undo()` و`redo()` و`deleteSelected()` و`setSelectedColor(color)` و`clearSelection()` المكشوفة، واقرأ `canUndo` / `canRedo` المكشوفتين لحالات التعطيل.
- منتقي اللون تخطيطه من المضيف وتغذيته من hikari: `ANNOTATION_COLOR_PRESETS` هي لوحة اللبشات الستة (أحمر / أخضر / أزرق / أصفر / أسود / أبيض، وبمقدمة `DEFAULT_ANNOTATION_COLOR`)، و`annotationColorSwatch(color)` يرسم لبشة واحدة لخاصية `icon` في مجموعة أزرار الأيقونات، و`setSelectedColor` يعيد تلوين الشكل المحدد كخطوة تراجع واحدة — ويجيب `false` حين لا شيء محدد، فيكتفي المضيف حينها بحفظ اللون افتراضيًا للخطوط الجديدة.
- صدّر بـ `exportAnnotatedImage(src, shapes, options)` (أو `renderAnnotatedImageCanvas(image, shapes, options)` المتزامن): تُرسم الصورة الأصلية أولًا، ثم الأشكال بترتيب المصفوفة، ثم الأرقام أخيرًا عند نقطة شارة كل شكل. الصورة الأصلية لا تُعدَّل أبدًا — أرسل الأصل والنسخة المعلَّقة جنبًا إلى جنب. مرّر `numberOffset` لبدء الشارات من رقم متسلسل عندما يغطي إرسال واحد عدة صور.
- `[D]` Vue فقط: لا توجد مرآة Rust لهذا المكوّن.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## التركيب مع ImageViewer

فتحة overlay تعطي المُعلِّق إطار فضاء الصورة؛ المضيف يحتفظ بقائمة الأشكال والأداة.

```hikari tsx
import { ref } from "vue";
import {
  HkImageAnnotator,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const tool = ref<HkImageAnnotationTool>("rect");

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageAnnotator
            width={width}
            height={height}
            zoom={zoom}
            tool={tool.value}
            modelValue={shapes.value}
            onUpdate:modelValue={(next: HkImageAnnotationShape[]) => {
              shapes.value = next;
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

تحت أداة `select` تكون الصورة الفارغة هي سطح الإمساك الخاص بالعارض نفسه: فمستطيل الإصابة يحمل `data-hk-viewer-pan` (انظر [ImageViewer](./image-viewer.md))، فيحرّك سحب الفراغ الصورة بمؤشر اليد الخاص بالعارض (`grab` مع التكبير، و`grabbing` أثناء التحريك) ويُلغي التحديد مع الضغطة رغم ذلك، بينما تحتفظ الأشكال والمقابض بإيماءاتها. أما أدوات الرسم فتملك السطح كله بدلاً من ذلك (الخط لا يحرّك أبدًا)، والطبقة العلوية `readonly` لا تقدم أي إمساك.

## تصدير الصورة المعلَّمة

المصدِّر يستخدم نفس مساعدات الهندسة التي تستخدمها الطبقة الحية، فتتفق الشاشة والصورة النقطية. الخيارات تغطي اللون وعرض الخط الاحتياطيين، ونصف قطر شارة الرقم وألوانها، و`crossOrigin` للمصادر البعيدة.

```hikari tsx
import { ref } from "vue";
import { exportAnnotatedImage, type HkImageAnnotationShape } from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const annotatedUrl = ref("");

async function exportAnnotatedCopy() {
  const blob = await exportAnnotatedImage(src, shapes.value, { type: "image/png" });
  annotatedUrl.value = URL.createObjectURL(blob);
}

export default {
  setup() {
    return () => (
      <div>
        <button onClick={() => void exportAnnotatedCopy()}>Export annotated copy</button>
        {annotatedUrl.value && <img src={annotatedUrl.value} alt="Annotated copy" />}
      </div>
    );
  },
};
```

## اختيار لون

اللوحة واللبشة وإعادة التلوين كلها من المكتبة؛ والمضيف يوصّلها في `HIconButtonGroup` ويسمّي اللبشات من مفاتيح hikari الستة نفسها.

```hikari tsx
import { ref } from "vue";
import {
  ANNOTATION_COLOR_PRESETS,
  annotationColorSwatch,
  HIconButtonGroup,
  useI18n,
} from "@celestia-island/hikari";

const color = ref<string>(ANNOTATION_COLOR_PRESETS[0]);
const annotator = ref<{ setSelectedColor: (color: string) => boolean } | null>(null);
const { t } = useI18n();

// The six names travel with every hikari bundle; the key order is the palette's.
const NAMES = ["red", "green", "blue", "yellow", "black", "white"];
const palette = ANNOTATION_COLOR_PRESETS.map((hex, index) => ({
  key: hex,
  label: t(`hikari::attachment.annotate.color.${NAMES[index]}`, hex),
  icon: annotationColorSwatch(hex),
}));

// A press recolours the selection when there is one; either way it becomes
// the colour of the next stroke.
function pick(next: string | string[]) {
  const hex = Array.isArray(next) ? next[0] : next;
  if (!hex) return;
  annotator.value?.setSelectedColor(hex);
  color.value = hex;
}

export default () => (
  <HIconButtonGroup mode="single" options={palette} modelValue={color.value} onUpdate:modelValue={pick} size="sm" />
);
```

والمضيف الذي يريد ألوانًا أخرى يمرر قائمته الخاصة — فالإعدادات المسبقة لوحة، لا قيد.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `tool` | `String as PropType<HkImageAnnotationTool>` | `"select"` | — |
| `color` | `String` | `DEFAULT_ANNOTATION_COLOR` | — |
| `strokeWidth` | `Number` | `DEFAULT_ANNOTATION_STROKE_WIDTH` | — |
| `readonly` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
