---
title: IconChip 图标芯片
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip 图标芯片

`HkIconChip` 是标准的行首图标芯片：一个圆角小方块，底色是某个色调颜色 12% 的浅染，图标本身则用同一色调作墨色。它正是过去在名单行、卡片标题和指标条里被复制粘贴成内联样式的那套结构——现在是一个组件、一套色板。按契约它是纯装饰：根元素带 `aria-hidden="true"`，图标表达的含义必须由旁边的文字承载。

- 色调色板与指标卡共用（`primary` / `info` / `success` / `warning` / `error` / `muted`），所以放在指标卡里的芯片永远和那张卡自己的健康色一致。
- 当图标本身就是动作时，控件是 [HkIconButton](./icon-button.md)；芯片不可聚焦，也不触发任何事件。
- 需要自带无障碍名称的图形应放进有标签的控件，而不是芯片：芯片是被有意排除在辅助技术之外的。

## 导入

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 色调

六种色调，默认 `primary`。色调同时驱动两个通道：背景是该色调 12% 的浅染，图标也用该色调绘制，所以芯片永远不会读成「灰底上的彩色标记」。Vue 的 `icon` 属性接收一个组件（lucide 的导出）；Rust 的属性是带类型的 `MdiIcon`。

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## 尺寸

两档方框：`md`（默认）是 28px 方块配 15px 图标，`sm` 是 24px 方块配 13px 图标——正好能塞进密集的表格行。图标尺寸由组件按档位换算，不由调用方调，因此两档始终保持比例。

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**属性** — `IconChip`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## 无障碍

- 芯片根元素带 `aria-hidden="true"`，图形不会作为无名的图片进入无障碍树。旁边的文字——行标题、卡片标签——才是为这个东西命名的依据。
- 芯片里没有任何可聚焦元素，它也不派发事件，所以它不会给 Tab 顺序增加停留点，也不会抢走所在行的点击。
- 色调只是颜色通道：它不为辅助技术编码任何文字。状态必须被播报时，把话写进旁边的文字，而不是写进芯片的墨色。

## 相关组件

- [HkIconButton](./icon-button.md) —— 当图标本身就是动作时的可点击对应物。
- [HkStatusRow](./status-row.md) —— 在前置插槽里挂载芯片、并用行自身色调给芯片上色的那一行。
- [HkStatusPill](./status-pill.md) —— 当状态需要圆点加文字而不是图标时的紧凑健康读数。
