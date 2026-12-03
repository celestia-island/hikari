---
title: StatusPill 状态胶囊
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill 状态胶囊

`HkStatusPill` 是紧凑的健康指示器，用于任何有「是否在线」状态的东西：hub 连接、边缘节点、站点。一个胶囊承载一个彩色圆点、旁边可选的一段文字、可选的往返延迟和可选的版本号——仅此而已，所以它能嵌在页眉、表格单元格或节点列表的行内。

- 胶囊回答「它活着吗，离得多远」；当健康状态还需要标题、状态行和尾部动作时，那一行是 [HkStatusRow](./status-row.md)。
- 需要礼貌播报的状态放在胶囊的 `role="status"` 里；如果那个状态其实是一个计数或徽标，它应该属于标签，而不是这里。
- 单独一个圆点对屏幕阅读器什么也没说：只要状态要紧，就给胶囊传 `label`。

## 导入

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## 状态

四种状态，默认 `unknown`：`ok`（在线圆点会脉动）、`warn`、`error` 和 `unknown`。状态只是根元素上的纯 CSS 修饰类——胶囊自己保存任何状态——因此圆点的颜色、脉动和它对减少动效的退让全都由类名决定。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## 延迟与版本读数

`latencyMs` 追加带 `ms` 单位的往返数值；`version` 追加服务版本。两者都以「是否存在」为条件：延迟 `0` 是真实读数，会渲染；没有延迟则什么都不渲染。空的 `label` 或 `version` 同样不渲染对应的 span。

单位来自 i18n 表（Vue 键 `hikari::statusPill.ms`，Rust 键 `components.hk.statusPill.ms`），两者的默认值都带一个前导空格，好让数字和单位共处同一个 span。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**属性** — `StatusPill`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## 无障碍

- 根元素是带 `role="status"` 的 `span`，所以状态变化会作为活动区域更新播报，而不是被当成装饰。
- 圆点是 `aria-hidden="true"`；无障碍内容是按顺序排列的 label、延迟和版本文本。
- 没有 label 的胶囊只能靠这些读数发声。状态本身对屏幕阅读器用户有意义时请传 `label`——圆点的颜色对他们不可用。
- `ok` 的脉动只是动画：减少动效的媒体查询会停下它，状态仍然以静态圆点和文字可读。

## 相关组件

- [HkStatusRow](./status-row.md) —— 完整的状态卡片行：轨道、芯片、标题加状态行，以及可选的动作。
- [HkIconChip](./icon-chip.md) —— 用在行和卡片里的装饰性行首图形。
- [HkTagDotRow](./tag-dot-row.md) —— 同样是紧凑内联的思路，但它是可切换的控件而不是只读。
