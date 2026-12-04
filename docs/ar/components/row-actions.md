---
title: RowActions إجراءات الصف
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions إجراءات الصف

`HkRowActions` هو `⋯` المعتمد في المكتبة عند الحافة الختامية لصف بيانات. وهو زر أيقونة شبح واحد عند درجة السجل باسم مترجم يمكن الوصول إليه، ويأتي بنمطين: **مشغّل** يُبلِّغ بالضغط وحده (`open`، يحمل الزر نفسه ليستطيع نافذة استعادة التركيز إليه عند الإغلاق)، و**قائمة** تستضيف منبثقة `HkMenu` فوق العناصر التي تسلّمها وتُبلِّغ بالاختيار. فالمكوّن موجود لأن `HkIconButton` نفسه مع `MoreHorizontal` كان يُلفّ يدوياً في عرض بعد عرض؛ وما يوحّده هو الرمز ودرجة الحجم والتسمية وعزل النقر.

- فاستخدمه عندما يجب أن تُفتح قائمة خيارات صف بجانب صفها: صفوف الجداول، وصفوف اللوحات، وأي قائمة ليست قائمة بطاقات.
- وهو يملك الأداة لا الوجهة أبداً. ففي نمط المشغّل يقرّر المستهلك ما يُفتح؛ وفي نمط القائمة المنبثقة من المكتبة نفسها، فالصف الذي يحتاج نافذة بدل قائمة يريد نمط المشغّل.
- ويُوقف الضغط من بلوغ الأسلاف، فمشغّل موضوع في خلية أو صف قابل للنقر يفتح نفسه وحده. وهو العقد نفسه الذي تتبعه [CopyBadge](./copy-badge.md)، وسبب أن نفاذ الصف لا يُطلق مرتين أبداً.
- **في Vue وحدها.** فلا شكل في Rust: فـ `packages/components/src` لا يشحن `RowActions`، وصفوف قائمة البطاقات في النظير تعبّر عن أدواتها لكل صف عبر مصفوفة `actions` في [ListRow](./list-row.md). وصفحة Rust ترسم زر `⋯` وقائمتها بنفسها.

## الاستيراد

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

المكوّن تصدير افتراضي واحد من الـ barrel، فمسار استيراد واحد يغطي المكوّن ونوع العنصر الذي تأخذه خاصية `items`.

## النمطان

`label` الاسم الذي يمكن الوصول إليه للمشغّل، وفي نمط القائمة عنوان المنبثقة. ومحذوفةً ترجع إلى "Row actions" المترجمة في المكتبة (`hikari::table.rowActions`)، فلا يبلغ كبابٌ بلا اسم الصفحة أبداً.

تختار `size` درجة من سلّم `HkIconButton` — `16 | 24 | 28 | 32 | 36 | 40`، والافتراضية `28`، درجة السجل التي استقرّ عليها نمط إدارة الصفوف. ويتبع الرمز الصندوق: 14 وحدة حتى `28`، و16 من `32`، فالمشغّل الكبير ليس كباباً صغيراً في حلقة كبيرة. ويعتّم `disabled` المشغّل ويبتلع الضغط ويمنعه من قلب القائمة فتحاً.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

`opened` في ذلك المثال هو مقصود نمط المشغّل: فحمولة `open` هي عنصر `<button>` للمشغّل نفسه، فيستطيع المستدعي تسليمها إلى نافذة إدارة كالعنصر الذي يُستعاد إليه التركيز عند إغلاق النافذة. وهي ليست `null` أبداً — فالمكوّن يرجع إلى العنصر المنقور إن لم يكن مرجعه قد وصل.

## نمط القائمة

مرّر `items` فيصير الزر نفسه مرساة القائمة: يظهر `aria-haspopup="menu"` و`aria-expanded` على المشغّل، والضغط يقلب المنبثقة، والصف المنتقى يُطلق `select` بـ `HkMenuItem` كاملة (بعد أن تُغلق المنبثقة نفسها). وكل حقل في `HkMenuItem` متاح — `key`، و`label`، و`icon`، و`danger`، و`disabled`، و`checked`، و`badge`، و`children` المتداخلة — لأن المنبثقة `HkMenu` الحقيقية لا نسخة مختزلة منها.

## إمكانية الوصول

- المشغّل `<button type="button">` حقيقي من `HkIconButton` بـ `aria-label` من `label` (أو "Row actions" المترجمة)، فـ `⋯` بلا نص مرئي ما زال له اسم. وأعطه تسمية لكل صف ("Actions for api-prod-01") عندما تكون صفوف عدة على الشاشة: فـ "Row actions" مكرَّرة عشرين مرة لا تسمّي شيئاً.
- وفي نمط القائمة يحمل المشغّل `aria-haspopup="menu"` و`aria-expanded` حيّة، فتُعلَن حالة الفتح وتُعرَّف المنبثقة قبل أن تُفتح. والمنبثقة نفسها مسمّاة بـ `label` (ترويسة الورقة على الهاتف، وتسمية اللوحة الخارجة على الحاسوب)، وصفوفها أزرار عادية يُوصل إليها بـ Tab لا بنية `role="menu"` — والعقد كامله في [Menu](./menu.md).
- و`disabled` تضع سمة `disabled` الأصلية على `<button>` الخاص بالمشغّل (عبر `HkIconButton`)، فيُعلَن غير متاح ويتجاوز التنشيط بدل ابتلاع الضغط بصمت. فاستخدم `disabled` الخاصة بالقائمة لكل عنصر عندما يجب أن يبقى المشغّل قابلاً للوصول ولا يكون بعض المداخل متاحاً وحده.
- ويوقف المشغّل انتشار نقره، فيمنع إجراء على مستوى الصف من إطلاق تنقّل على مستوى الصف أيضاً. ولا يوقف أحداث لوحة المفاتيح: فالصف الذي يستمع إلى Enter في معالجه سيرى المفتاح رغم ذلك — فأعطِ ذلك الصف فحص الهدف الذي توثّقه [ListRow](./list-row.md).
- والرمز زخرفة داخل زر مسمّى؛ لا شيء يُعلَن عنه، ولا حالة تركب شكل الرمز.

## المكوّنات ذات الصلة

- [ListRow](./list-row.md) — صف قائمة البطاقات، الذي تكون مصفوفة `actions` فيه النسخة القائمية من هذه الأداة.
- [Table](./table.md) — الحاوية التي يكون فيها مشغّل `RowActions` الخلية الختامية المعتادة.
- [Menu](./menu.md) — المنبثقة التي يركّبها نمط القائمة، بعناصرها وتوضعيها وعقد لوحة مفاتيحها.
- [IconButton](./icon-button.md) — الزر الذي يركّبه هذا المكوّن؛ فاستخدمه مباشرةً عندما لا يكون عنصر تحكم الصف `⋯`.
- [CopyBadge](./copy-badge.md) — العنصر التفاعلي الآخر الذي يتبع قاعدة "أوقف الضغط" نفسها داخل خلية.

يُوضّع `placement` اللوحة الخارجة على الحاسوب: وقيمتها الافتراضية `bottom-end`، لأن الصفوف تجلس عند حافة الجدول الختامية ولوحة `bottom-start` كانت ستتدلّى خارج الشاشة. وتحت نقطة الانكسار 768px في المكتبة ترسو المنبثقة نفسها كورقة سفلية محمولة على سطح اللوحة المشترك، ولا ينطبق التوضيع بعدها.

والضغط الثاني على `⋯` نفسها يُغلق القائمة. وذلك بالقصد: فأزواج الكباب مع القائمة المكتوبة يدوياً التي يستبدلها هذا المكوّن كانت تقلب بإعادة النقر، واحتواء الإصابة للمرساة داخل المنبثقة كان سيبتلع الضغط في غير ذلك.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

