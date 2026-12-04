---
title: DockBar شريط رصيف
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar شريط رصيف

`HkDockBar` هو حاوية الرصيف الواحدة: كل سطح عائم يلتصق بحافة من الصفحة أو بزاوية منها — رصيف إبحار في الوسط الأسفل، أو مُنقِّل خطوات في زاوية، أو شريط محادثة عائم، أو حبّة لوحة اسم — يركّب محتواه داخل هذه الحاوية، والصفحة لا توفّر إلا الفتحة. فهيكل واحد (سطح، وتعتيم خلفي، وحدّ، واستدارة) يعني ألا يعيد أي رصيف إعلان خلفيته أو ظلّه أو فجوة حافته.

- الرصيف الذي يعيش **داخل** منطقة تمرير يخصّ فتحات الرصيف في حاوية التمرير — `dockTop` / `dockBottom` في [HkScrollContainer](./scroll-container.md) — لا هذا المكوّن؛ فهذا يحمل الأرصفة التي تطفو فوق صفحة أو لوحة رسم.
- فجوة الحافة عائلة واحدة من خصائص CSS المخصّصة، فالمضيف الذي يريد فجوة أكبر يمرّر `gap` (Vue) أو يضبط `--hk-dock-gap` / `--hk-dock-gap-<edge>` على سلف (في الصيغتين)؛ ولا شيء في JS يقرأ طولاً من CSS أبداً.
- المحتوى داخل الرصيف ترميز عادي — صفّ [HkButton](./button.md)، أو عنقود [HkIconButton](./icon-button.md)، أو [HkFab](./fab.md) حين يجب أن يطفو الإجراء لا أن يرصف.

## الاستيراد

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

صيغة Rust دالة عادية، `DockBar(DockBarProps { … })`. ويمكن حذف كل خاصية داخل `rsx!`؛ فـ `anchor` المحذوفة هي `Page` و`surface` المحذوفة هي `Glass`، وهما بالضبط افتراضيا Vue. ولنظير Rust اختلاف موثق واحد: لا يأخذ خاصية `gap`، فالمضيف الذي يحتاج فجوة غير افتراضية يضبط الخاصية المخصّصة على غلاف سلف بدلاً من ذلك (انظر أدناه).

## الارتكاز

`anchor` يختار المستوى الذي يحمل الرصيف. والاتجاهات الأربعة واحدة على الجانبين: `page` (الافتراضي، الحافة الجنوبية) و`bottom` هندسة متطابقة، و`top` الحافة الشمالية، و`left` / `right` منتصفا الحافة العمودية، والزوايا الأربع تلتصق بالحافتين، و`plane` هو الشاذّ — فهو **في التدفّق**، لمضيف يملك التموضع أصلاً (شريط تذييل مثبّت) ولا يريد إلا أن يُمركز السطح ويُرفع بفجوة الأسفل.

والصيغ المرتكِزة `position: absolute` مقابل أقرب سلف موضَّع، وصندوق الارتكاز نفسه شفاف لأحداث المؤشر (`pointer-events: none`) فيحتفظ القماش تحته بإيماءاته؛ أما `.hk-dock-bar-surface` الداخلي فيلتقطها. أعطِ المسرح صندوقاً موضَّعاً بمقاس — وإلا هرب رصيف مطلق إلى الصفحة وهبط عند حافة المنفذ.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## السطح

`surface` هو تشطيب اللوحة: `glass` (الافتراضي) سطح شبه شفاف بتعتيم خلفي، و`solid` معتِم بلا تعتيم، ووُجد للوحات الرسم المتحرّكة — فمشهد WebGL تحت الرصيف سيعيد أخذ عيّنة من الخلفية في كل إطار لولا ذلك. والرمز يهبط على الجذر كـ `data-surface`، والورقة هي المصدر الوحيد للحقيقة لكل من التشطيبين.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## الحجم وفجوة الحافة

`width` و`maxWidth` و`maxHeight` و`padding` سلاسل قيم CSS تُكتب على السطح كخصائص مخصّصة `--dock-width` و`--dock-max-width` و`--dock-max-height` و`--dock-padding`؛ وبلا أي منها يلتفّ السطح على محتواه. و`gap` هو الإزاحة المستقرة من الحافة التي يلتصق بها الرصيف، مكتوبة مضمَّنة كـ `--hk-dock-gap`؛ وهي تُحلّ لكل حافة عبر `--hk-dock-gap-<edge>` ← `--hk-dock-inset` ← الافتراضي الأساسي 16px، فتركها غير مضبوطة يرث إيقاع المضيف ببساطة.

ارتكاز `plane` هو المكان الطبيعي لرؤية خصائص الحجم، لأن السطح هو الشيء الوحيد الذي تموضعه الحاوية. ونظير Rust يحمل خصائص الحجم الأربع نفسها ولا `gap` له، فالعيّنة أدناه تعطي الفجوة للعنصر الملفوف.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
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
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**الخصائص** — `DockBar`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## إمكانية الوصول

- الرصيف `<section>` عارٍ على الجانبين: فلا دور علامة أرضية خاص به ولا `role` ولا `aria-*`. ولا يصير `<section>` علامة أرضية من نوع `region` إلا حين يسمّيه المضيف، فأعطِ الرصيف `aria-label` (في Vue: سمة عادية على جذر المكوّن؛ وفي Rust: `aria-label` على العنصر الذي يلفّه المضيف) إن كان يجب الوصول إليه من قائمة العلامات الأرضية — فابتكار عنوان سيضع في الشجرة اسماً لا تملكه الصيغة الأخرى.
- الأجزاء التفاعلية هي المحتوى لا الرصيف: فالأزرار في الفتحة تحتفظ بأسمائها وترتيب تركيزها، والرصيف الذي يحمل سطر حالة فقط لا يضيف وقفة تركيز.
- صندوق الارتكاز `pointer-events: none` والسطح auto، فلا يستطيع مستخدم المؤشر "النقر عبر" الرصيف؛ أما مستخدم لوحة المفاتيح فيصل إلى المحتوى مباشرةً، بترتيب المستند.
- تضيف الصيغتان إزاحة المنطقة الآمنة إلى مسافة الاستقرار، فيحتفظ الرصيف على جهاز ذي شقّ بالفجوة بدل أن ينزلق تحت شريط النظام.

## المكوّنات ذات الصلة

- [HkScrollContainer](./scroll-container.md) — يملك الأرصفة التي تعيش داخل منطقة تمرير، عبر فتحتيه `dockTop` / `dockBottom`.
- [Fab](./fab.md) — الإجراء المرتكِز الواحد، حين يكون السطح زراً لا شريطاً.
- [Button](./button.md) — المحتوى المعتاد لفتحة الرصيف.
- [IconButton](./icon-button.md) — الصفّ المدمج الذي يُبنى منه العنقود اللاحق في الرصيف.
