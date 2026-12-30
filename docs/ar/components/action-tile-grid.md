---
title: شبكة بلاطات الإجراء
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` هي شبكة بلاطات إجراء: أزرار قابلة للضغط بأيقونة فوق التسمية ووصف اختياري، تُستخدم للإجراءات البعيدة المنفردة مثل «تبديل الاتجاه» و«عرض كل النوافذ» و«إظهار سطح المكتب». لا تحتفظ بحالة تحديد — كل ضغطة تصدر `action(item)` ويتولّى المضيف العمل.

- استخدمها لمجموعة أوامر منفردة على سطح بعيد، مرتبة في شبكة CSS ثابتة أو متكيفة.
- ليست شبكة تحديد: لا تبقى أي بلاطة محددة ولا تُرسم خانة علامة. لاختيار قيمة من مجموعة استخدم `HkSelectionGrid`؛ ولإضافة العناصر أو إسقاطها استخدم [AddTile](./add-tile.md).
- هذا المكوّن **لـ Vue فقط** — لا يوجد له نظير Rust.

## الاستيراد

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

يأخذ `HkActionTileGrid` الخصائص `items` (مطلوبة) و`label` (مطلوبة) و`columns` (`2` أو `3` أو `4`، الافتراضي `2`) و`minItemWidth` و`dense` (الافتراضي `false`) ويصدر `action(item)`.

## مثال حي

تبلّغ كل بلاطة عن عنصرها عند ضغطها؛ ويقرّر المضيف إن كان ذلك قفل اتجاه أو إجراء عقدة أو شيئًا آخر.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

بلاطة **Lock screen** المعطّلة مرئية لكنها لا تُضغط، بينما بلاطة **Show desktop** بنغمة danger تصدر كأي بلاطة أخرى.

## التخطيط والسلوك

كل بلاطة هي `button.hk-action-tile` بعرض كامل مع الأيقونة فوق التسمية والوصف الاختياري تحتها. تضبط `columns` شبكة CSS ثابتة من `2` أو `3` أو `4` مسارات متساوية؛ وتعيين `minItemWidth` يبدّل إلى مسارات متكيفة لا يقل أي منها عن هذا العرض (بسقف عرض الحاوية) ويتقدّم على `columns`. و`dense` يشدّ الحشوة والفراغ. تحت 640px تنكمش الشبكات الثابتة ذات 3 و4 أعمدة إلى عمودين، وتحت 420px تنكمش كل شبكة ثابتة إلى عمود واحد.

تُمرَّر `disabled` العنصر إلى سمة الزر الأصلية وتمنع `action`. يرسم `tone: "danger"` البلاطة برموز danger القائمة دون إضافة ألوان جديدة؛ ويقبل حقل `icon` مكوّنًا أو VNode من Vue ويُعرض بـ `aria-hidden`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## إمكانية الوصول

- الجذر `role="group"` يُسمّى بـ `label` المطلوبة؛ يقوم المضيف بترجمة تلك السلسلة.
- كل بلاطة هي `<button type="button">` أصلية واسمها الميسّر هو التسمية، لذا يأتي التركيز وترتيب Tab والتنشيط بـ Enter/Space من المنصّة.
- غلاف الأيقونة `aria-hidden`، لذا تقرأ التقنيات المساعدة التسمية مرة واحدة ولا تقرأ اسم أيقونة مكرّرًا.
- لا تعرض الشبكة `aria-pressed` أو حالة تحديد: هذه إجراءات لا مفاتيح تبديل. البلاطة المعطّلة تستخدم السمة الأصلية `disabled` ولا تصدر `action`.

## المكوّنات ذات الصلة

- [ShortcutBar](./shortcut-bar.md) — شريط رقائق الاختصارات فوق لوحة المفاتيح البعيدة.
- [AddTile](./add-tile.md) — بلاطة الإضافة/الإسقاط المنقّطة لتكبير قائمة.
- [SectionCard](./section-card.md) — غلاف القسم الذي يجمع عادةً صفًا من بلاطات الإجراء.
