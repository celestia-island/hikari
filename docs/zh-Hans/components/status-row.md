---
title: StatusRow 状态行
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow 状态行

`HkStatusRow` 是本家族标准的「一个东西和它的状态」行：左边缘一条 3px 的状态轨道、一个图标芯片、堆叠在正文里的标题与可选状态行，以及可选的尾部动作。同一套结构服务于成员、服务和安装清单条目的每一种列表，所以注册向导的成员列表和桌面服务面板读起来是同一个样子。

- `tone` 是这一行唯一的状态轴——`neutral`、`info`、`success`、`warning`、`error`。宿主把自己的领域状态映射到某个色调；这一行从不替你猜。
- `absent` 是安静的变体：虚线边框加降低的不透明度，用于「本该存在但缺失」的条目。
- 只需要服务的存活状态时，那是 [HkStatusPill](./status-pill.md)；这一行是还需要名字、一段说明、也许还有一个按钮的场合。

## 导入

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 色调

五种色调，默认 `neutral`。轨道、边框和芯片底色都由色调类驱动，所以三个通道永远不会互相矛盾。Vue 的 `HkStatusRow` 只接受这五个字符串并校验；Rust 枚举遇到其它值直接拒绝，而不是强行转换。

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## 正文、extra 插槽与动作

`title` 是标题行，永远渲染；`status` 是它下面的说明行，仅在非空时渲染（只有空白字符的字符串仍然算内容，和 Vue 的真值判断一致）。`extra` 插槽落在正文里状态行之后，`action` 插槽得到自己的尾部盒子——只有你确实传了内容它才出现。

Rust 镜像把三个插槽都作为 `Option<Element>` 属性接收：Vue 以 `action` 插槽是不是产出了节点来决定是否包动作盒子，镜像以属性是否存在来决定——同一个问题，换了个对象发问。

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**属性** — `StatusRow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 无障碍

- 这一行是没有组角色的 `div`：它是一张视觉卡片，阅读顺序就是 DOM 顺序——图标、标题、状态、extra、动作。里面没有任何东西被播报为标题，所以列出多行时，宿主应当在列表上方放一个真正的标题。
- 图标芯片是装饰性的（`aria-hidden`），所以条目由标题命名。默认情况下 `action` 插槽是行里唯一可聚焦的部分——请传入自带无障碍名称的控件。
- 色调只是颜色：屏幕阅读器用户是通过 `status` 里的文字得知状态的。绝不要让色调成为「失败」或「警告」的唯一载体。
- `absent` 只是视觉上的收敛（虚线边框、降低不透明度），它不会把这一行从辅助技术里藏掉，所以 `status` 行要如实说明条目为什么缺失。

## 相关组件

- [HkStatusPill](./status-pill.md) —— 单个服务的一行健康读数。
- [HkIconChip](./icon-chip.md) —— 挂在这一行前置插槽里的芯片。
- [HkIconButton](./icon-button.md) —— 尾部 `action` 插槽里最常见的内容。
