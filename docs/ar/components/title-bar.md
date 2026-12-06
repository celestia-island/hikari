---
title: شريط العنوان
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar شريط العنوان

`HkTitleBar` هو شريط التعليق في نافذة هيكل هجين — شريط عنوان مخصّص في Tauri أو إطار بلا حدود في Electron. يرسم أيقونة تطبيق وعنواناً وعنواناً فرعياً على اليسار، ومباعداً، وعنقوداً من أزرار التعليق على اليمين (إجراءات مخصّصة اختيارية، ثم تصغير، وتكبير / استعادة، وإغلاق)، و**يُطلق** النيّات الثلاث بدل لمس واجهة هيكل. فتبقى hikari بلا تبعيات: المضيف يوصّل `minimize` / `toggle-maximize` / `close` بنافذته.

والسحب CSS خالصة — `app-region: drag` على الشريط — بالإضافة إلى سمة `data-tauri-drag-region` التي يعتمد عليها المعالج المحقون في Tauri. ويعلّم الشريط نفسه بمنطقة السحب العميقة في hikari فيُسحب السطح كله ويُكبَّر بالنقر المزدوج، بينما يحتفظ الأبناء التفاعليون بدلالات مؤشرهم.

- وعنقود عارٍ من الأزرار الثلاثة، بلا عنوان، هو [WindowControls](./window-controls.md) — فالاثنان شقيقان لا مركَّب: هذا المكوّن يرسم أزراره بنفسه ولا يركّب ذاك.
- والترويسة داخل الصفحة هي `AdminHeader` / `PageHeader`؛ وشريط العنوان مظهر نافذة ولا ينطبق إلا حيث يملك المضيف الإطار.
- وشكل Rust، `TitleBar`، يعكس DOM نفسه والتعليقات الثلاث نفسها؛ واختلافاته الموثَّقة موضوع القسم الأخير.

## الاستيراد

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` هو التصدير الافتراضي للبرميل (والاسم البديل القديم `HTitleBar` يشير إلى الوحدة نفسها)؛ ونصوص التعليق تُحلّ عبر سياق i18n في المكتبة لا عبر خصائص. و`TitleBar` دالة عادية في جذر الـ crate — `TitleBar(TitleBarProps { … })` — و`TitleBarAction` (سجل الإجراء المخصّص) في جذر الـ crate أيضاً، **لا** في الـ prelude، بينما `TitleBarProps` فيه.

## العنوان والعنوان الفرعي والأيقونة والفتحات

`title` و`subtitle` spanان نصيان في الكتلة اليسرى؛ و`subtitle` يُرسم فقط وهي صادقة. و`icon` **عنوان `<img src>`** لا عقدة: فيرسم `.hk-titlebar-icon` بـ `alt=""` — فالأيقونة زخرفة، والاسم يأتي من النص المجاور. و`icon` الفارغة لا ترسم `<img>` إطلاقاً.

وفتحة `left` **تستبدل** كتلة العنوان الافتراضية كلها بدل أن تضيف إليها — وهو مخرج النجاة لمضيف يريد فتات مسار أو ضوء حالة في التعليق. وتُرسم فتحة `actions` داخل `.hk-titlebar-actions` **قبل** أزرار الإجراء المخصّص والتعليقات، فيجلس عنصر التحكم الذي يوفّره المضيف يسار أزرار النافذة الثلاثة.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

البطاقتان هما الأشرطة الثلاثة نفسها، وتُظهر اللقطة بالضبط ما يَعِده عقد الترميز: فالشريط الثاني يحمل `data-maximized="true"` وزرّه الثاني يقرأ `aria-label="Restore"` برمز المستطيلين المكدَّسين؛ والثالث يحمل التصغير والإغلاق وحدهما. ولاحظ أن **تسمية زر التكبير تتبع `maximized`** في الشكلين — فالحالة خاصية متحكَّم بها على كل جانب، فيقلبها المضيف عندما يُبلِّغ الهيكل بتحجيم.

## أزرار التعليق والإجراءات المخصّصة

`showMinimize` / `showMaximize` / `showClose` ثلاثة منطقيات مستقلة، وكلها `true` افتراضياً؛ وترتيب الرسم هو الإجراءات المخصّصة، والتصغير، والتكبير/الاستعادة، والإغلاق، ولا يعيد الترتيب أبداً — فاستدارة زاوية `:last-child` في الورقة تعتمد على أن الإغلاق أخير. ولا يحمل الزر الإغلاق وحده الصنف الإضافي `hk-titlebar-btn-close` (زاوية النافذة المربّعة).

و`customActions` مصفوفة من `{ id, label, icon? }`: فكل منها يرسم `button.hk-titlebar-btn` **يسار التصغير**، بـ `label` تُستعمل `title` و`aria-label` معاً، والضغط يُطلق `action` بذلك `id`. والأيقونة تُرسم عقدةً، فيمرّر المضيف الرمز الذي يريده. وكل زر يستدعي `stopPropagation` قبل الإطلاق، فضغطة التعليق لا تبلغ إيماءات الشريط نفسه أبداً.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**الخصائص** — `TitleBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

الإجراء المخصّص حيث يختلف الشكلان ظاهراً: فـ Vue ترسم `a.icon` عقدةً داخل الزر، ويأخذ النظير `Option<Element>` ويمرّر هنا `None`، فالزر في Rust فارغ إلا من `aria-label`. ولا تنفيذ يشحن رمزاً افتراضياً لإجراء مخصّص — فوفّر واحداً، أو يكون الزر مستطيلاً يبدو بلا تسمية بتلميح.

**[D] اختلافان مقصودان.** أولاً، تلميحات التعليق: تقرأ Vue مفاتيح `hikari::titleBar.*` من حزمة إعداداتها؛ ويقرأ النظير `components.hk.titleBar.{minimize,maximize,restore,close}` عبر `hikari_i18n::t` بكلمات Vue الإنجليزية كبدائل. وإلى أن تحمل حزمة لغة تلك المفاتيح الأربعة ترسم كل لغة التعليقات الإنجليزية، وهي الكلمات التي تعرضها Vue — فيتطابق DOM الإنجليزي ويُترجم النظير في حزمة تضيف المفاتيح. ثانياً، يُلحق النظير `class` الخاص بالمضيف بعد `hk-titlebar` حيث تدمج Vue صنف التمرير بنفسها؛ وتنتهي قائمة الأصناف المرسومة إلى الشيء نفسه.

واختلاف آخر يجدر قوله صريحاً، لأنه يبدو خللاً في لقطة: **التعليق الذي لا نداء له يُرسم مفعّلاً ولا يفعل شيئاً** في الشكلين. وهو `emit` في Vue بلا مستمع، وينسخه النظير بالقصد — والإخفاء عمل خصائص `show_*`. (وشقيقه [WindowControls](./window-controls.md) يتخذ القرار المعاكس ويُعطّل ما لا يستطيع توصيله.)

## إمكانية الوصول

- كل تعليق `<button type="button">` حقيقي يحمل `title` و`aria-label` بالسلسلة نفسها، فلا يتناقض التلميح والاسم الذي يمكن الوصول إليه أبداً: "Minimize"، و"Maximize" أو "Restore"، و"Close". والتسمية تتبع الخاصية المتحكَّم بها `maximized`، فالزر الأوسط في نافذة مكبَّرة يُعلن "Restore".
- والرموز زخرفة: تُحقَن كترميز ثابت موثوق على مضيف `style="display:contents"` مع `aria-hidden="true"` على `<svg>`، فلا تضيف شيئاً إلى الاسم ولا تأخذ صندوقاً في التخطيط.
- وأيقونة التطبيق `<img alt="">` — زخرفية صراحةً. والنافذة التي لا هوية لها إلا الأيقونة تحتاج خاصية `title`، أو فتحة `left` بنصّ حقيقي.
- واسم الإجراء المخصّص `label` الخاص به، تُستعمل لـ `title` و`aria-label` معاً. و`label` الفارغة تترك الزر بلا اسم، وحالة `icon: None` في النظير تتركه بلا محتوى مرئي أيضاً.
- وجذر الشريط `<div>` بلا دور: فليس شريط أدوات ولا يدير التركيز. وترتيب التبويب يجري في الأزرار بترتيب الرسم (الإجراءات المخصّصة، والتصغير، والتكبير، والإغلاق)، وزر الإغلاق آخر محطة قبل المنطقة التالية في الصفحة — وهو ما يتوقّعه المستخدم عند الزاوية العلوية اليمنى.
- وتقول تعليقات المصدر في الشريط إن تحديد النص معطَّل على السطح كله (فالتعليقات مظهر لا محتوى)، فلا تعتمد على تحديد نص التعليق؛ وينسخ النظير القاعدة نفسها عبر الورقة المشتركة.

- والسحب إيماءة مؤشر بلا مقابل لوحي؛ واختصارات صدفة المضيف (والأزرار الثلاثة) هي مسار لوحة المفاتيح. ويرسم النظير علامة `data-drag-region` نفسها لكنه لا يضيف منطق سحب JS — فمنطقة السحب في CSS للمنصة هي الآلية كلها على الجانبين.

## المكوّنات ذات الصلة

- [WindowControls](./window-controls.md) — عنقود التصغير / التكبير / الإغلاق المستقل للمضيفين الذين لديهم صف تعليق أصلاً.
