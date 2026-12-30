---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` هو نصف الدانماكو من تعليق الصور: كل شكل يحمل `note` يحصل على علامة عند نقطة شارته — النقطة نفسها التي يرقّمها المصدِّر — مطويةً إلى نقطة حتى يحوم المستخدم أو ينقر. العلامة المفتوحة تعرض الملاحظة في [Popover](./popover.md): مثبَّتة بجوار النقطة على سطح المكتب، وترتفع كلوحة سفلية على الهاتف، ومتن الملاحظة في حاوية تمرير محدودة الارتفاع. فتحة `editor` هي حيث يركّب المضيف إدخاله؛ والطبقة تملك فقط حالة الفتح وذهاب `update` وعودته.

- العلامات عناصر `<circle>` ببكسلات الصورة داخل فتحة `overlay` للعارض؛ يبقى حجم النقطة ثابتًا على الشاشة عبر `zoom`. الشكل الذي لا `note` له لا علامة له — الملاحظة هي العلامة.
- نقرة أو Enter أو مسافة تبدّل العلامة؛ و`openOnHover` (الافتراضي على سطح المكتب) يفتحها عند الحومان بعد تأخير قصير؛ وEscape أو الخلفية أو نقرة بالخارج تغلقها. النقطة المفتوحة تكبر إلى 18 بكسل شاشة (أو تبقى على `dotSize` إن جعله المضيف أكبر) وتغيّر لونها.
- عنوان المنبثق هو الرقم المطبوع للشكل (ترتيب المصفوفة)، فتُقرأ الملاحظة بالرقم نفسه الذي يحمله الصورة النقطية المصدَّرة.
- يحمل المنبثق حشوة محتوى — `popoverPadding`، خطوة الحشوة المشتركة للحاويات، `sm` (8px) افتراضيًا — لا حشوة القائمة البالغة 4px في المظهر الزجاجي: ففتحة `editor` عادةً صندوق إدخال مؤطَّر، وعند 4px كانت زواياه تصطدم بزوايا اللوحة، بينما قرأت 12px كفرجوي فضفاض حوله (تقرير مستخدم 2026-12-30). والمضيف يعيد ضبط الخطوة لكل نسخة.
- متن الملاحظة يتمرّر داخل `HkScrollContainer` (سطح المكتب: محدود بـ `min(40vh, 14rem)`؛ وشكل اللوحة يحدّه max-height الخاص بالمنبثق). الملاحظات الأطول من `maxNoteLength` تُقتطع مع علامة حذف.
- فتحة `editor` تستقبل `{ shape, note, commit, close }`: استدعِ `commit(text)` لبث `update(id, text)`؛ والملاحظة الفارغة تطلب من المضيف مسحها — تُغلق العلامة بعد أن يعيد المضيف كتابة الملاحظة الفارغة. مصفوفة الأشكال ملك المضيف وهو يطبّق التحديث.
- العلامة التي يختفي شكلها أو يفقد ملاحظته تُغلق تلقائيًا — وكذلك داخل تأخير الحومان؛ وتغيّر أبعاد الصورة (`width` / `height`) يغلق الطبقة. تغيّر التكبير يعيد تثبيت المنبثق المفتوح على موضع نقطته الجديد (لا يرى المضيف زوج إغلاق/فتح).
- الاسم المتاح للمنبثق (وعنوان اللوحة على الهاتف) هو الرقم المطبوع، أو ما ترجعه `markerTitle(index, note)` — الطبقة لا تحمل نصًا خاصًا بها. الاسم المتاح للنقطة هو السطر الأول من الملاحظة مقتطعًا إلى `ariaExcerptLength`.
- عند التركيب بجوار المحرر الشقيق في نفس طبقة العارض، تخلي طبقة العلامات المؤشر ما دام المحرر يملك تحديدًا (`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`)، فتبقى الزاوية التي تحمل نقطة ومقبضًا قابلة للسحب، وتعود العلامة قابلة للنقر بمجرد مسح التحديد. يحتاج محدِّد `:has()` إلى محرك دائم التحديث (Chrome/Edge 105+ وFirefox 121+ وSafari 15.4+)، وهو الحد نفسه الذي تفترضه أوراق hikari الأخرى التي تستخدم `:has()`.
- يكشف المثيل `open(id)` (يثبَّت على نقطة ذلك الشكل؛ يُرفض الشكل الذي لا `note` له وكذلك الشكل الذي لم تُرسم نقطته بعد — نادِه بعد الرسم) و`close()` و`openId` ليقود المضيف الطبقة من شريط أدواته.
- `[D]` Vue فقط: لا توجد مرآة Rust لهذا المكوّن.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## التركيب مع العارض

فتحة overlay تعطي الطبقة إطار فضاء الصورة؛ المضيف يحتفظ بقائمة الأشكال ويكتب الملاحظات مرة أخرى.

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## تحرير الملاحظة في إدخال المضيف

فتحة editor بلا رأي: هنا مساحة نص وزرّان، وفي chest مُؤلِّف المحادثة (بالصوت).

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
