---
title: أدوات النافذة
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls أدوات النافذة

`HkWindowControls` مجموعة التصغير / التكبير / الإغلاق للمضيف الذي يملك مظهر نافذته أصلاً. وهي ترسم ثلاثة أزرار أيقونة بلا إطار داخل `div` واحد `.hk-window-controls`، وتطلب من الهيكل تنفيذ الإجراء، وتعيد قراءة حالة التكبير في الهيكل ليتبع الرمز الأوسط النافذة الحقيقية لا تخميناً محلياً.

والنمط **صريح بالقصد**: فـ `variant` خاصية مطلوبة بلا قيمة افتراضية، بإحدى قيمتين بالضبط. `standard` ثلاثة أزرار شبح عند درجة حجم مظهر الترويسة، لترويسات بارتفاع المحتوى — ويحتفظ المضيف بالإزاحة المعتمدة عند الحافة اليمنى. و`flush` مربّعات تركب الحافة وتملأ ارتفاع المضيف، لتعليقات رقيقة حقيقية يجب أن يلامس زر إغلاقها الإطار. وأغمض المتغيّر فلا يُرسم شيء.

- و**شريط التعليق** بعنوان وعنوان فرعي وهذه الأزرار في شريط واحد هو [TitleBar](./title-bar.md)؛ والاثنان شقيقان ولا يركّب أحدهما الآخر.
- والمجموعة تفترض هيكل سطح مكتب. فـ `resolveWindowApi()` يجد واجهة نافذة Tauri في `__TAURI__` أو سطح IPC في `__TAURI_INTERNALS__`؛ وبلا هيكل، أو على منصّات Apple، أو بمتغيّر غير صالح يرسم المكوّن `null`.
- وشكل Rust، `WindowControls`، يحفظ بوابتين من الثلاث كخاصية ويعلن الفرق صريحاً — انظر "الاختلافات".

## الاستيراد

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` هي التصدير الافتراضي لوحدتها وتُصدَّر أيضاً من الـ barrel، مع `isApplePlatform` (فحص Apple الذي تبوّب عليه الرسم) واسم النوع `WindowControlsVariant`. وشكل Rust دالة عادية، `WindowControls(WindowControlsProps { … })`، و`WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` أسماء في جذر الـ crate **ليست** في الـ prelude — استوردها من `hikari_components::*`.

## النمطان

يرسم `standard` ثلاثة `button.hk-window-controls__btn` برموز Lucide بمقاس 16px (ورمز الاستعادة أصغر، 14px)، بفراغات مريحة وغسيل أحمر مستدير صغير عند تحويم زر الإغلاق. وتضيف `flush` المُعدِّل `hk-window-controls--flush`، وتُسقط الاستدارة، وتمدّ كل زر إلى ارتفاع المضيف، وتُقلّص الرموز إلى 14 / 12 / 14px. ولا يُنتج صنف مُعدِّل إلا `flush` — فلا وجود لـ `--standard`. غسيل الإنهاء نفسه مُعدِّل معياري يمكن لشريط عنوان المضيف وضعه على `HkIconButton`: `hk-window-close--exit`، إلى جانب الصنف المشترك `hk-window-close`، يرسم الأرضية الحمراء ورمزًا أبيض من زوج الرموز الوحيد `--hk-window-close-exit-*` الذي تقرأه هذا العنقود وزر إغلاق شريط العنوان أيضًا.

ويحمل الجذر `data-tauri-drag-region="false"`، وهو ما يمنع ابتلاع نقرات المجموعة نفسها كسحبات نافذة بواسطة شريط التعليق المحيط.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

هذه هي البطاقة الوحيدة في الصفحة بلا توأم مرئي في Rust، والسبب حقيقة لا إغفال: **فمكوّن Vue لا يستطيع الرسم في تبويب متصفح.** فبوابة رسمه `isApplePlatform()` ← `resolveWindowApi()` ← فحص المتغيّر، وفي صفحة عادية لا يعيد `resolveWindowApi()` شيئاً، فمثال TSX سيركّب `null`. أما نظير Rust فلا مسبار له — بل يرسم ما يصفه المضيف — فتعرض بطاقته الحالات الثلاث كلها: `standard`، ومجموعة `flush` مكبَّرة، و`variant: None` الصريحة التي لا ترسم شيئاً (الخانة الثالثة الفارغة في الإطار).

وذلك التفاوت أهم شيء في هذه الصفحة: **فمكوّن Vue تكامل مع الهيكل، ومكوّن Rust رسم لحالة الهيكل.** فالمضيف الذي يعاين الصفحات في متصفح لا يحصل على أدوات من Vue، وعلى مجموعة كاملة من Rust.

## حالة التكبير والتوصيل

`maximized` حيث يتخذ التنفيذان طريقين متعاكسين. فـ Vue تملكها: تُغذّى `ref` محلية بـ `watchMaximizedState(win, …)` — المساعد المشترك وقت التشغيل الذي يقرأ الهيكل مرة، ويعيد القراءة في كل حدث تحجيم، ويرجع إلى استقصاء محدود فقط عندما لا ينشر الهيكل أحداثاً. وذلك المراقب مسار القراءة الوحيد، وتعيد `toggleMaximize` قراءة `isMaximized()` بعد النداء فلا يكذب الرمز أبداً حتى لو أطلق الهيكل تحجيماً متقادماً. والنسخة المطابقة تأخذ `maximized` كخاصية وتُبلِّغ بالنيّات الثلاث عبر `on_minimize` / `on_toggle_maximize` / `on_close`، لأن tairitsu لا واجهة نافذة لها ولا حالة إشارة.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**الخصائص** — `WindowControls`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

اقرأ مجموعتي Rust كقاعدة اشتقاق التعطيل مُظهرةً للعيان (تحقّقت بعرضهما: فالترميز الملتقط يحمل `disabled=""` على زر الإغلاق في المجموعة الأولى بالضبط، وعلى التصغير والتكبير في الثانية). **[D]** في النسخة المطابقة يُعطَّل الزر الذي نداؤه `None` — فالمجموعة الأولى تصغيرٌ حيّ وتكبيرٌ حيّ و**إغلاق `disabled`**؛ والثانية إغلاق حيّ وتصغير وتكبير معطَّلان. وهذا هو الإضافة السلوكية الوحيدة في النسخة المطابقة، وهي موجودة لأن مصدر Vue نفسه يقول إن نداء هيكل مرفوضاً "يجب ألا يبدو زراً عاملاً": فالرمز بلا توصيل يحفظ شكله لكن يجب ألا يُقرأ حيّاً. أما Vue فتُعلن دائماً ثلاثة معالجات حيّة وتبتلع الرفض في `ignore(pending)` — فالنداء المرفوض يترك الزر مفعّلاً والرمز كما كان.

والمجموعة الموصولة كاملة متطابقة بايتاً ببايت بين الاثنين: فبوجود النداءات الثلاثة لا تُصدر النسخة المطابقة سمة `disabled` إطلاقاً، وأحجام الرموز و`aria-label`s وأزواج الأصناف هي ترميز Lucide نفسه.

وبطاقة TSX أعلاه هي الشكل الأمين الأقصر — مجموعة `flush` واحدة، في هيكل سترسم فيه.

## الاختلافات

- **[D] اشتقاق التعطيل** (أعلاه) هو الفرق السلوكي الوحيد.
- **[D] التسميات تُقرأ من i18n.** فـ Vue تُثبّت النصوص الإنجليزية `Minimize` / `Maximize` / `Restore` / `Close`؛ والنسخة المطابقة تحلّ `components.hk.windowControls.{minimize,maximize,restore,close}` بتلك الكلمات الإنجليزية نفسها كبدائل، فيتطابق DOM الإنجليزي ويُترجم المجموعة حزمة تحمل المفاتيح الأربعة.
- **[D] `class`** تُلحَق أخيراً في النسخة المطابقة؛ أما Vue فتدمج صنف التمرير بنفسها.
- والحقائق الثلاث من المضيف — منصّة Apple، ومتغيّر غير صالح، ولا هيكل — تنطوي في النسخة المطابقة في خاصية واحدة: `variant: Option<WindowControlsVariant>`، حيث يعيد `None` عقدة فارغة. فمرّر `None` على macOS (فالنظام يملك إشارات المرور) وفي أي معاينة بلا هيكل.
- وتكشف النسخة المطابقة دوال القرار الخالصة التي قد يريد المضيف محاكاتها: `window_controls_button_disabled`، و`window_controls_label`، و`window_controls_buttons`، و`window_controls_root_classes`. ويحفظ جانب Vue المعرفة نفسها داخل دالة العرض، إلا `isApplePlatform()` فهي مصدَّرة.

## إمكانية الوصول

- كل عنصر تحكم `<button type="button">` بـ `aria-label` — "Minimize"، و"Maximize" / "Restore"، و"Close" — والرمز داخله `aria-hidden="true"`، فالاسم هو التسمية ولا شيء غيرها. وفي وقت تشغيل بحزمة لغة تكون أسماء النسخة المطابقة ترجمات تلك الحزمة لا الإنجليزية.
- واسم الزر الأوسط يتغيّر مع الحالة المتحكَّم بها: فنافذة مكبَّرة تُعلَن "Restore" لا "Maximize". والتنفيذان يثبّتان ذلك على الخاصية نفسها، فالمضيف الذي ينسى قلب `maximized` يترك التسمية خاطئة أيضاً — فالتسمية هي التقرير الأمين لما تقوله الخاصية.
- وعنصر التحكم `disabled` (الحالة المشتقة في النسخة المطابقة) يتخطّاه ترتيب التبويب ويُعلَن `button` غير متاح؛ ويحتفظ باسمه، فيسمع مستخدم قارئ الشاشة أن الإغلاق موجود لكنه غير متاح بدل ألا يجد شيئاً.
- ولا رمز مكشوف: فالمجموعة تُسهم بثلاثة أسماء ولا شيء آخر في شجرة إمكانية الوصول. ولا دور مجموعة ولا `aria-label` على الجذر، فلا تُعلَن الأزرار الثلاثة مجموعةً — وسياق شريط التعليق المحيط هو ما يجعلها تُقرأ كمظهر نافذة.
- وترتيب التركيز من اليسار إلى اليمين بترتيب الرسم (تصغير، وتكبير/استعادة، وإغلاق)، فيأتي الإغلاق آخراً — وهو عرف النظام. ولا يضيف المكوّن فهرس تبويب متجولاً ولا فخّ لوحة مفاتيح.
- ويحمل الجذر `data-tauri-drag-region="false"`، فضغطة في أي مكان من زر ضغطةٌ ولا سحب نافذة أبداً؛ وذلك يهمّ للمس ولمن ينقر حافة الإطار ذاتها.

## المكوّنات ذات الصلة

- [TitleBar](./title-bar.md) — شريط التعليق الذي يرسم أزراره الثلاثة وعنواناً بنفسه، عندما لا يكون للمضيف صف تعليق أصلاً.
