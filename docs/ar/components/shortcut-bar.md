---
title: شريط الاختصارات
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` هو شريط أزرار الاختصارات الذي يقع فوق لوحة مفاتيح الشاشة في جلسة بعيدة: صف أفقي واحد قابل للتمرير من أزرار الإجراء، يعرض كل زر تسميةً واختصار `HkKbd` اختياريًا. لا يملك حالة لوحة مفاتيح ولا نقلًا — الضغط على زر يصدر `action(item)` ويقوم المضيف بربط العنصر بتسلسل مفاتيح أو بالإجراء الذي يسمّيه.

- استخدمه لشريط الاختصارات الشائعة الخاص بالمضيف فوق لوحة المفاتيح البعيدة (صف «Space / Ctrl+f / الأسهم»): ضغطة واحدة، إجراء واحد للمضيف.
- الأزرار هي أزرار **إجراء** لا رقائق تصفية أو تبديل: لا يبقى أي شيء محددًا. عندما يختار الشريط قيمة أو يبدّل المرشحات فاستخدم [Tabs](./tabs.md) أو [PillToggleGroup](./pill-toggle-group.md).
- هذا المكوّن **لـ Vue فقط** — لا يوجد له نظير Rust.

## الاستيراد

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

يأخذ `HkShortcutBar` الخصائص `items` (مطلوبة) و`ariaLabel` (مطلوبة) و`disabled` (الافتراضي `false`)، ويصدر `action(item)`.

## مثال حي

يبلّغ الشريط عن العنصر المضغوط ويترك معنى الاختصار للمضيف. هنا يسجّل المعالج التسمية والاختصار المستلمين فقط.

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

العنصر المعطّل أو الشريط المعطّل لا يصدران شيئًا؛ يُبقي المثال **Undo** معطّلًا بينما تبقى الأزرار الثلاثة الأخرى فعّالة.

## التخطيط والسلوك

يضع الشريط أزراره في صف واحد بلا التفاف يتمرر أفقيًا عندما يكون أعرض من مساره؛ شريط التمرير مخفي والتمرير الأفقي الزائد محتوى. كل زر `flex: none` لذا يتمرر الشريط الطويل بدل ضغط التسميات. يرسم كل عنصر أيقونة زخرفية اختيارية والتسمية، وعند تعيين `chord` تسلسل مفاتيح `HkKbd`.

تعطيل `disabled` على الشريط يعطّل كل الأزرار، بينما `disabled` على عنصر يلغي ذلك العنصر فقط. تُمرّر الحالتان إلى سمة `disabled` الأصلية ولا يُصدر أي منهما `action`. يقبل حقل `icon` مكوّنًا أو VNode من Vue ويُعرض دائمًا بـ `aria-hidden`.

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## إمكانية الوصول

- الجذر `role="group"` يُسمّى بـ `ariaLabel` المطلوبة؛ يقوم المضيف بترجمة تلك السلسلة.
- كل عنصر هو `<button type="button">` أصلي وتكون التسمية اسمه الميسّر، لذا يأتي ترتيب Tab والتركيز والتنشيط بـ Enter/Space من المنصّة.
- يُرسم الاختصار عبر `HkKbd` وهو `aria-hidden` حسب العقد؛ الاختصار الذي يجب الإعلان عنه ينتمي إلى تسمية العنصر أو وصف المضيف.
- لا يعرض الشريط أبدًا `aria-pressed` أو حالة تحديد: عناصره إجراءات لا مفاتيح تبديل. تستخدم العناصر المعطّلة السمة الأصلية `disabled`.

## المكوّنات ذات الصلة

- [VirtualKeyboard](./virtual-keyboard.md) — لوحة المفاتيح على الشاشة التي يقع فوقها هذا الشريط عادةً.
- [RemoteInputDock](./remote-input-dock.md) — شريط الإرساء الذي يستضيف لوحة المفاتيح.
- [ActionTileGrid](./action-tile-grid.md) — شبكة بلاطات الإجراء لأوامر التحكم البعيد المنفردة.
