---
title: MenuPanel لوحة القائمة
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel لوحة القائمة

`HkMenuPanel` حاوية القائمة القابلة للفصل: `div` واحد يرتّب صفوفه في عمود ويملك قيد التخطيط الوحيد الذي يظلّ يتكرّر خطؤه في قوائم الصفوف. فدرج إداري يتداخل فيه ثلاثة حشوات (متن الدرج، ولوحة الشريط الجانبي، وصفّ التنقّل)، فكانت قائمة تذييل مبنية يدوياً تحتاج CSS لكل تطبيق لتصطفّ حافّتها اليسرى مع عناصر التنقّل فوقها. فتملك اللوحة ذلك بدلاً منها: فتحشو بالحشوة المضمّنة نفسها لعناصر التنقّل، وتحمل صفوفها حشوة صفّ التنقّل نفسها، فتقع صفوف القائمة على حافّة نصّ التنقّل حيثما وُضعت اللوحة.

- صيغة Vue صدفة محضة: لا تبعية على درج أو منبثقة، ولا حالة، ولا أحداث مُطلَقة. فأسقطها في تذييل درج، أو متن نافذة منبثقة، أو قائمة منسدلة، أو أي مضيف آخر كقائمة الصفوف الرأسية.
- الصفوف مكوّنات أخرى: [MenuActionItem](./menu-action-item.md) لإجراء، و[MenuIdentityItem](./menu-identity-item.md) لترويسة شخص أو مساحة عمل، و[MenuSection](./menu-section.md) لتتابع معلَّق.
- لقائمة تنفتح من مُشغّل وتتتالى استعمل [HkMenu](./menu.md) — فهي ترسم صفوفها ولا تستعمل هذه اللوحة. والقائمة المضمّنة الأقدم في crate Rust هي [Menu (legacy)](./menu-legacy.md).

## الاستيراد

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

الصيغة في Rust دالة عادية هي `MenuPanel(MenuPanelProps { … })`. وداخل `rsx!` يجوز حذف كل خاصية: فـ `label` افتراضياً `None` (بلا سمة `aria-label` إطلاقاً، مطابقةً لـ `undefined` في Vue) و`children` هي العقدة الفارغة. والصيغتان تشحنان ورقة الأنماط نفسها، فأسماء الأصناف حرفية ومتطابقة: `.hk-menu-list` على الجانبين.

## الصدفة وما تملكه ورقة الأنماط

تُصيّر الصيغتان ثلاثتها نفسها ولا شيء غيرها: `div` بالصنف `hk-menu-list`، و`role="menu"`، و`aria-label` — مكتوبة فقط حين لا تكون `label` غائبة — حول الصفوف التي يمرّرها المضيف.

وكل ما هو مرئي يأتي من الورقة:

- اللوحة عمود flex بفجوة 4px، فيتكدّس الصفوف بإحكام دون أن يضيف المضيف تباعداً؛
- وحشوتها المضمّنة `--hk-menu-panel-inset` (12px افتراضياً، و8px رأسياً)، وهي الحشوة المضمّنة لمتن شريط التنقّل الجانبي نفسه — فتجاوز الرمز لإعادة ارتكاز اللوحة على حاوية مختلفة؛
- وتعيد اللوحة نشر `--hk-menu-section-gap` بإيقاعها الصفّي البالغ 4px، فـ [MenuSection](./menu-section.md) المنقولة إلى اللوحة تتطابق مع الصفوف حولها بدلاً من استعمال الافتراضي الأصغر في تركيب الأقسام.

و`label` الفارغة **تُحفظ** ولا تُسقَط: فـ Vue تكتب `aria-label=""` لـ `""`، وصيغة Rust تفعل ذلك لـ `Some("")` — و`None` وحدها تُسقط السمة.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## الصفوف: من يوفّر نظيراً ومن لا يوفّر

سطح اللوحة نفسه متطابق على الجانبين؛ أما الصفوف فلا.

- `MenuIdentityItem` و`MenuSection` لهما نظيران في Rust في هذه الـ crate، يشتركان في هذه الورق، فمثال Rust أعلاه يستعملهما مباشرةً والمعاينتان ترسمان صفّ الترويسة نفسه والنطاقات المعلَّقة نفسها.
- `MenuActionItem` **بلا** نظير في Rust. فصفّ الإجراء في لوحة Rust ترميز المضيف: `button` يحمل أصناف صفّ الإجراء، وهو ما يكتبه السياج أعلاه. وهذه ليست ثغرة تستطيع اللوحة سدّها — فاللوحة ترتّب الصفوف فحسب، ولا ترسمها أبداً.
- صفّ Vue يُطلق `click` ويتعامل مع `disabled` الخاصة به؛ أما صفّ Rust فهو أي عنصر وضعه المضيف هناك، فصفّ إجراء معطَّل هناك يعني سمة `disabled` (أو معالجاً محذوفاً) على زرّ المضيف نفسه.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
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
| `label` | `String` | `undefined` | — |

### Rust

**الخصائص** — `MenuPanel`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

أوجه `active` / `danger` / `disabled` هي سمات `[data-active]` / `[data-danger]` / `disabled` الأصلية في تركيب عنصر القائمة المشترك — وهي في Rust على المضيف وسمها، ولهذا يكتبها السياج بيده.

## إمكانية الوصول

- اللوحة سطح القائمة: `role="menu"`، تسمّيها `label` حين تُعطى. فاللوحة بلا اسم قائمة بلا اسم — فمرّر تسمية («Account menu» أو «Row actions») ليميّز قارئ الشاشة بين عدة قوائم في صفحة واحدة.
- ويأتي الدور بعقد لوحة مفاتيح لا تنفّذه الصدفة: لا تنقّل بمفاتيح الأسهم، ولا إدارة `tabindex`، ولا `aria-activedescendant`. فصفوف المضيف توفّر ما يوجد من سلوك لوحة المفاتيح، ولهذا ينبغي أن يكون صفّ الإجراء `button` حقيقياً لا `div`.
- `label` الفارغة تكتب `aria-label=""` رغم ذلك، فتسمّي القائمة بالنصّ الفارغ بدلاً من تركها بلا اسم — فاحذف الخاصية بدلاً من تمرير `""` حين لا يكون هناك ما يُقال.
- وعلى جانب Rust تُصيّر الصدفة السمات نفسها بالضبط، فالنقاط الثلاث نفسها تنطبق؛ والصفوف هناك ترميز المضيف وتحمل أدوارها.

## المكوّنات ذات الصلة

- [MenuActionItem](./menu-action-item.md) — صفّ الإجراء الذي تُملأ به اللوحة عادةً.
- [MenuIdentityItem](./menu-identity-item.md) — صفّ ترويسة الهوية، وله نظير في Rust.
- [MenuSection](./menu-section.md) — التتابع المعلَّق من الصفوف، الذي يلتقط `--hk-menu-section-gap` الخاصة باللوحة.
- [HkMenu](./menu.md) — القائمة المتتالية المدفوعة بمُشغّل؛ وهي غير مبنية على هذه اللوحة.
