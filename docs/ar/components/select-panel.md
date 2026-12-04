---
title: SelectPanel لوحة الاختيار
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel لوحة الاختيار

`HkSelectPanel` هي **سطح** القائمة المنسدلة الذي يفتحه منتقٍ، منفصلاً عن مشغّل المنتقي: فأعطها مرساةً ومحتوى صفوف فتصرف تماماً كاللوحة التي كان `HkSelect` سيفتحها — لوحة خارجة على الحاسوب على أحد جانبي المشغّل، وورقة سفلية على الهواتف، بستار ومقبض وعنوان وصفوف.

- استخدمها عندما تريد *مظهر وسلوك* قائمة منسدلة دون أن تكون `<select>`: منبثقات تصفية مرتكزة على أزرار أيقونة، أو منبثقات قائمة مربّعات اختيار، أو منتقٍ بترميز صفوف مخصّص. ولعنصر تحكم بشكل حقل يملك مشغّله أصلاً استخدم [PopupSelect](./popup-select.md)؛ ولقائمة أفعال يستعير [ContextMenuProvider](./context-menu-provider.md) هذه اللوحة؛ ولمحتوى لوحة حرّ بلا نموذج خيارات [Popover](./popover.md).
- وهي طرف **البنية** في السلسلة: فـ [PopupSelect](./popup-select.md) هو المكوّن الذي يضع مشغّلاً أمام قائمة شبيهة بالمنتقي، وعلى جانب Vue يركّب ذاك `HkPopover` لا هذه اللوحة. وما يتشاركانه هو قواعد DOM الجاهزة (`hk-select-popout*`، و`hk-select-sheet*`، و`.hk-select-option`) ومساعد الهندسة — ولهذا تستقرّ قائمة سياق ولوحة خارجة من منتقٍ ولوحة منبثقة في الموضع نفسه إزاء مراسيها.
- ونطاقا محتوى، وهما يهمّان: فالفتحة الافتراضية **تتمرّر**، والترويسة المثبَّتة لا. فضع حقل بحث تصفية حيّاً في `pinnedHeader` فيبقى ثابتاً بينما يمرّ الكتالوج تحته.

## الاستيراد

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

شكل Rust هو `SelectPanel(SelectPanelProps { … })`. ويختلف اسما خاصيتين عن Vue: فالمرساة **مستطيل** (`SelectAnchorRect`، بالشكل نفسه `PopoverAnchorRect`)، و*فتحة* `pinnedHeader` في Vue هي `pinned_header: Option<Element>`. والصفوف نموذج مرمَّز (`Vec<SelectOption>`) لا ترميزاً حرّاً.

## التوضيع وتوازي العرض والسقف

`placement` هي `bottom-start` (وهي الافتراضية في الجانبين)، أو `bottom-center`، أو `bottom-end`، أو `top-start`، أو `top-center`، أو `top-end`. و`offset` الفراغ إلى المرساة (4px في الجانبين) و`matchAnchorWidth` تربط العرض الأدنى للوحة الخارجية بالمشغّل، وهو التوازي الذي تحتاجه كل قائمة منسدلة.

و`maxHeight` تحدّ **اللوحة الخارجة على الحاسوب** ولا شيء غيرها: فهي تُنشر كـ `--hk-select-panel-max-height` على `.hk-select-popout`، والورقة المحمولة تتجاهلها بالقصد (فالورقة تحتضن محتواها إلى سقف العائلة 80% من منفذ العرض). والقيمة المشوّهة لا تُنقَّى — بل تصير غير صالحة وقت حساب القيمة وتُحلّ إلى `max-height: none`، أي بلا سقف.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

تُظهر البطاقتان اللوحة الخارجة المفتوحة تحت مشغّل: `div.hk-select-popout-host[data-side="bottom"][data-align="start"]` يغلّف `div.hk-select-popout[aria-label="Mailbox"]`، والسقف على اللوحة الداخلية. وصفوف Vue ما ترسمه الفتحة؛ وصفوف Rust مولَّدة من `options` بالعلامات الأربع `data-*`. وبطاقة TSX لوحة عاملة — اضغط المشغّل، وانقر منطقة صف، واضغط Escape أو انقر خارجاً؛ وبطاقة Rust ترسم الإطار المعطى، بـ `active_branch` مثبَّتة على `Popout` فلا ينحرف عرض الخادم (الذي يبلّغ عرض سطح مكتب) إلى ذراع الورقة أبداً.

> **ما لا تستطيع اللقطة إظهاره (Rust).** تُرسم اللوحة الخارجة بهندسة سطرية `position: fixed` من `SelectAnchorRect`، ولا ينقلها النظير آنياً؛ فترسم داخل أي صندوق كتبه مضيفها. ولهذا يمرّر كل مثال في هذه الصفحة `anchor` صريحاً ويُبقي اللوحة داخل غلاف محدود. وسمة الدرع `data-hk-outside` **غائبة** في عرض ثابت — فـ `outside_click::arm` تبلّغ "لا صفحة تُستمع عليها" خارج المتصفح — وغيابها هنا ليس فجوة سلوك.

## الشكلان والبيانات المثبَّتة

ترسي `sheetOnMobile` (الافتراضية `true` على الجانبين) اللوحة كورقة سفلية تحت 768px: ستار (نقرة تُغلق)، ولوحة `role="dialog"` + `aria-modal="true"`، ومقبض، وصف عنوان ب✕، ثم القائمة. وفوق نقطة الانكسار تكون اللوحة الخارجة المرتكزة. وتقرّر Vue مرة واحدة عند حافة الفتح، وتحفظ الشكل الذي وُلد فيه (`activeBranch`) فعبور منفذ العرض في أثناء العمل يُغلق بالشكل الذي وُلد فيه؛ ويأخذ نظير Rust ذلك كخاصية متحكَّم بها `active_branch`، أو يعيد التقرير من منفذ العرض الحيّ في كل عرض.

و`pinned_header` / فتحة `pinnedHeader` قرار بنيوي لا تنسيقي: فبها تنمو اللوحة الخارجة مُعدِّل `is-pinned-header`، ورأس `.hk-select-popout-pinned`، ومنطقة تمرير `.hk-select-popout-body-host` ← `.hk-select-popout-body` (وتحصل الورقة على `.hk-select-sheet-pinned` بين صف العنوان والمتن). وبلاها تحفظ اللوحة الخارجة DOM ما قبل الفتحة حرفياً وتتمرّر كصندوق واحد.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

تحمل البطاقتان النطاق: بطاقة TSX عبر فتحة `pinnedHeader` (*وجود* الفتحة هو ما تقرأه `hasPinnedHeader()` في كل عرض)، وبطاقة Rust عبر `pinned_header: Some(...)`. والعمود الناتج هو نفسه — رأس مثبَّت، ومضيف متن، ومتن، وصفوف — والصفوف علامات `.hk-select-option` نفسها. وما زالت `max_height` تستقرّ على اللوحة، لأن اللوحة مع ترويسة مثبَّتة هي العمود المرن المغلق الذي يحصر المتن.

> **فجوة في Rust — لا انتقال، ولا تحوّل حجم، ولا شريط تمرير تراكبي.** فالـ crate لا يشحن انتقالات دخول/خروج (`hk-select-popout-*` / `hk-select-sheet-*` أسماء `<Transition>` في Vue)، ولا آلة سطح، ولا حارس رجوع، ولا `scrollIntoView`، ولا شريط تمرير تراكبياً. وهو يرسم الصناديق نفسها ويترك الشريط الأصلي للورقة، التي تخفيه على المتن كما تخفيه على اللوحة. والنطاق المثبَّت يغيّر *أين* يذهب شريط التمرير، لا أنه موجود.

## المفاتيح والنقرة الخارجية وتقسيم الحالة

تحفظ Vue كاتب `open` في الأب و`highlightedIndex` / `activeBranch` في مراجع محلية؛ وتُمرّر اللوحة `keydown` من سطحها ليستطيع مالك بنموذج خيارات (مثل `HkSelect`) تشغيل تنقّله بالأسهم وEnter. وفي نظير Rust لا يُخزَّن شيء: فـ `open` و`highlighted_index` و`active_branch` خصائص كلها بكتّاب `on_open_change` / `on_highlight_change` / `on_value_change`، وقواعد المفاتيح هي `select_panel_key_action(key)` الخالصة: فالأسهم تدرج المؤشر بالالتفاف، وEnter تُثبّت الصف المظلَّل إلا أن يكون معطَّلاً، وEscape تُغلق **وتستهلك المفتاح مرة واحدة بالضبط** فلا يُغلق حوار يستضيف اللوحة في الضغطة نفسها.

والنقرة الخارجية درع الصفحة في الـ crate على فرع اللوحة الخارجة وحده (فالورقة تُغلق بستارها). ويحتاج محدد المشغّل في `anchor_selector` — وإلا أغلقت نقرة على المشغّل اللوحة قبل أن تجري قلبة المشغّل. و`select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` محمول التقييم المصدَّر الذي يسأله المضيف مباشرة.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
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
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**الخصائص** — `SelectPanel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

التوضيع الصاعد هو المقصود: فعنصر تحكم قريب من أسفل الصفحة يفتح لوحته **فوق** المشغّل، والبطاقتان تقولان ذلك بـ `top-start` (فجهدسة Rust تكتب `bottom` بدل `top`، فلا ارتفاع لوحة مطلوب). وتضيف بطاقة Rust `anchor_selector` لأن المستطيل لا يستطيع الإجابة عن "هل وقعت الضغطة على المشغّل؟" — و`sheet_on_mobile: false` تثبّت اللوحة الخارجة على جانب Rust، وهو ما تحصل عليه بطاقة TSX مجاناً بأن لا تعبر نقطة انكسار سطح المكتب في معاينة أبداً.

`[D]` **لا قلب تلقائي ولا تقييد.** فكلتاهما تحتاج صندوق اللوحة **المقيس** (`offsetWidth` / `offsetHeight`، ومنفذ عرض المنبثقة، وتقييد الهامش) والـ crate لا ازدواج مرجع + قياس لها. فيستخدم نظير Rust الجانب/المحاذاة الموضوعين حرفياً — وهو مسار `autoFlip: false` في Vue بالضبط — فتحمل `data-side` / `data-align` الاتجاه **الموضوع** حيث تكتب Vue **المحلول**.

`[D]` **لا إغلاق تلقائي عند نقطة الانكسار.** فـ Vue تُغلق اللوحة المفتوحة عندما يعبر منفذ العرض 768px. وفرع Rust يعاد تقريره في كل عرض (أو يُثبَّت بـ `active_branch`)؛ ويعيد المضيف التقييم عند التحجيم عبر `select_panel_branch(sheet_on_mobile, viewport_width)` المصدَّرة.

> **خلل في المصدر (Rust).** يُوثَّق `SelectPanelProps::open` بأنه "Vue: `open`، required — متحكَّم به (الأب يملك العلم)" لكنه **لا يحمل `#[default]`** — وجدول API المولَّد أعلاه يُظهر `false` في عمود Default فقط لأن الأداة ترجع إلى افتراضي النوع نفسه. فموضع استدعاء Rust **عليه** أن يتهجّى `open:`، و`..Default::default()` تُنتج بصمت `open: false`. ولا ينكسر شيء؛ والخطر مضيف يبني خصائص بـ `..Default::default()` فيرسم بصمت لا شيء، لأن اللوحة المغلقة تُنتج vnode فارغاً بالقصد ("اللوحة المغلقة لا تركّب سطحاً"). فمرّر `open: true` (أو علم المضيف الحقيقي) صريحاً.

> **خلل في المصدر (Rust).** يُرسم رمز ✕ في ذراع الورقة عند `IconButtonSize::glyph_px` (20px عند الحجم 32) بدل 16 الحرفية في Vue، وهو تباين على مستوى الصف يوثّقه نظير `IconButton` لكل مستدعٍ. وهو تجميلي، لكنه يعني أن زر إغلاق الورقة أكبر بصرياً على جانب Rust منه على جانب Vue.

## إمكانية الوصول

- سمِّ السطح بـ `title`: فتصير `aria-label` للوحة الخارجة، وعلى الورقة هي العنوان والاسم الذي يمكن الوصول إليه معاً. فاللوحة بلا عنوان طبقة بلا اسم.
- وذراع الورقة حوار حقيقي: `role="dialog"`، و`aria-modal="true"`، و`tabindex="-1"`، ومقبض، و✕ مسمّاة بـ "Close" المترجمة. وذراع اللوحة الخارجة لا `role` خاصاً به — فالصفوف يُتوقّع أن تحمل الدلالات. وتمرّر Vue `keydown` إلى المالك ليوفّر نموذج خياراته `aria-selected` وأدوار صندوق القائمة؛ ونظير Rust يرسم علامات `div.hk-select-option` ويترك الأدوار لغلاف المضيف.
- وEscape تُغلق طبقة واحدة وتستهلك المفتاح (`select_panel_key_action` ← `CloseAndConsume`)، فيحتفظ الحوار المستضيف للوحة بـ Escape الخاصة به. والأسهم تلتفّ؛ وEnter تُثبّت صفاً قابلاً للتثبيت وحده؛ وكل مفتاح آخر يُمرَّر.
- ويجب أن تحمل اللوحة التركيز لتصل مفاتيحها، وورقة Vue تركّز نفسها عند الفتح. أما نظير Rust فلا — فالمضيف ينقل التركيز إلى الداخل ويعيده عند الإغلاق.
- والصفوف تعلّم حالتها بسمات **حضور فقط**: فـ `data-highlighted` و`data-checked` و`data-disabled` إما حاضرة (`="true"`) أو غائبة، لا `="false"` أبداً، لأن `"false"` المُسلسَلة ستطابق محدد `[data-*]` رغم ذلك. فاقرأها منطقيات لا سلاسل.
- وضع حقل البحث في `pinnedHeader` لا في المحتوى المتمرّر: وإلا فالمسحة الأولى تمرّر المرشّح (وحلقة تركيزه) خارج الورقة.
- `[D]` تشغّل Vue مرشّح عنوان مكرَّر على الورقة المحمولة (`.hk-sheet-dup-title` تُخفي محتوى يفتح ب تكرار عنوان اللوحة). ونظير Rust يرسم الصفوف وحده ولا يمسح أبداً؛ ويبقى الصنف خطافاً لمضيفين يفتحون ترميزهم.

## المكوّنات ذات الصلة

- [PopupSelect](./popup-select.md) — المكوّن الذي يضع مشغّلاً أمام قائمة شبيهة بالمنتقي، ويستعير هذه اللوحة.
- [Popover](./popover.md) — السطح المرتكز العام لمحتوى لوحة حرّ بلا نموذج خيارات.
- [ContextMenuProvider](./context-menu-provider.md) — قائمة أفعال تستعير لوحة المنتقي والهندسة نفسيهما.
- [Select](./select.md) — المنتقي الكامل الذي يفتح هذه اللوحة بنفسه.
