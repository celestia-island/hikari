---
title: 太阳能位置设置
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting 太阳能位置设置

`HkSolarLocationSetting` 是日照位置卡片：一张标准卡片，主体点名太阳时钟当前遵循的策略，带一行实时摘要与一个仅图标的 Edit 按钮，后者打开 [SolarLocationEditor](./solar-location-editor.md)。它属于 theme-toggle 组合件，因为 hikari 的太阳驱动主题通过一个用户看得见、也改得了的策略来解析地理定位。

策略梯有三档，卡片点名在哪一档：**timezone**（默认，完全离线——经度从设备的 IANA 时区推导，不发请求、不弹权限提示）、**ip**（经典 web 级联：已授权的浏览器地理定位 → IP 查询 → 时区估算），以及 **manual**（显式挑的 IANA 时区加一个半球）。

### 何时使用

- 宿主想让太阳时钟可见可编辑时，把它放在设置页底部；卡片加编辑器模态框覆盖了整个交互。
- 宿主想让入口搭在模式条上——主题面板用的形态——就给 [ThemePanelContent](./theme-panel-content.md) 传 `solarEditor`，跳过这张卡片。
- 它是通用业务部件，不是表单控件：Vue 里它自己读主题状态，所以把它放在模式开关下方不需要任何接线。

## 导入

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Rust 组件在 crate 根，与它的值类型在一起——这是 theme-toggle 组合件里唯一不需要 `theme::` 导入的页面，因为 `SolarLocationSetting` 住在 `layout` 里，不在 `theme` 里。`SolarLocationSettingProps` 也在 prelude 里，所以上面两行都是普通那两行。

宿主直接点名的四个枚举是 `SolarLocationStrategy`（`Timezone` / `Ip` / `Manual`）、`SolarHemisphere`（`North` / `South`）、`SolarManualLocation` 与 `SolarGeo`；每个策略还有一个 `token()` 返回 Vue 存储的联合字符串（`"timezone"`、`"ip"`、`"manual"`），它也是卡片写的 `data-strategy` 属性。

## 摘要行与策略图标

主体是一行：一个字形、摘要文本，与 Edit 动作。字形跟随策略——timezone 是时钟、IP 是地球、manual 是地图钉——并且带 `aria-hidden`，因为摘要文本已经说了同样的话。

摘要形状固定，读起来一致：`Auto · By time zone`、`Auto · IP location` 或 `Manual · {zone} · {hemisphere}`。只有 manual 这一档在行里钉住一个具体时区；timezone 档的设备时区住在编辑器的检测值读数里，所以卡片不重复它。

`title` 覆盖卡片页头；**空字符串**完全隐藏页头，供在卡片上方放自己分区标签的宿主使用。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## Edit 可供性与自动模式闸门

Edit 是尺寸 28 的标准幽灵图标按钮，带铅笔字形——不是文本药丸。它受自动模式把门：太阳时钟只在模式为 `system` 时驱动主题，所以在手动浅色或深色模式下按钮被禁用并置灰。

这道门还被刻意解释两次。包裹拥有原生 `title`，因为被禁用的按钮收不到指针事件，永远不会显示提示；而同一句话（"Switch to Auto mode to change the daylight location"）搭在一个视觉隐藏的 span 上，按钮通过 `aria-describedby` 引用它，因为原生禁用的控件不可获焦，键盘用户否则永远不知道为什么。

`[D]` Vue 自己从 `useTheme().currentMode` 推导这道门，所以卡片不需要接线。Rust 镜像没有主题引擎，把 `editor_disabled` 当 prop 收下；喂它 `current_mode != System` 的宿主精确复现 Vue 的行为。

`[D]` 原因 span 的 id 在 Rust 侧是静态的（`hk-solar-edit-reason`），而 Vue 分配逐实例的计数 id，好让有两张卡片的页面不冲突。挂载多张卡片的 Rust 宿主得自己限定 id 的作用域。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## 它打开的编辑器，以及引擎边界

按 Edit 会把 [SolarLocationEditor](./solar-location-editor.md) 作为一个小模态框打开。它在每次打开时从引擎重新播种草稿，所以两边都保持挂载的宿主每次访问都得到新草稿。应用时编辑器调用引擎的 setter、刷新主题时钟、关闭并发出 `applied`——这张卡片再把它发出去。独立编辑器不带自动模式闸门：给*可供性*把门是宿主的决定，而这张卡片就是那个把门的宿主。

`[D]` 引擎完全没有被镜像。Rust 卡片把策略、已存储的手动定位与系统时区 id 当 props 收下，编辑器的检测值读数作为 `detected` prop 已经成型地抵达；IP 探测与它的重试归宿主。有一个后果值得点名：`detected` 为 `Some` 时，crate 为**任何**草稿策略都渲染读数块，包括 manual——而 Vue 在那里总是隐藏它。模仿 Vue 的宿主对 manual 草稿应传 `None`。

`[D]` 应用时 Vue 还调用 `refreshThemeClock()`。Rust 侧没有这样的调用可做；宿主通过 `on_apply` 应用草拟的策略并刷新自己的时钟。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**属性** — `SolarLocationSetting`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## 无障碍

- Edit 控件是真正的 `<button>`，无障碍名称 "Edit"；它的禁用态是原生的（`disabled`），所以它也被移出 Tab 顺序——这正是解释必须存在于别处的原因。
- 那条解释经两条通道可得：给指针用户的包裹 span 上的 `title`，以及给键盘与辅助技术用户的、由 `aria-describedby` 引用的视觉隐藏文本节点。第二条通道才是重要的；重设卡片样式的宿主必须把被引用的节点留在 DOM 里。
- 摘要字形是 `aria-hidden` 的，所以这一行只宣告一次策略词，而不是又作为一张无名图像宣告一次。
- 显示时卡片页头是真正的卡片标题（卡片页头里的 `h3`）；`title=""` 时完全没有标题，周围分区自己的标签成为唯一标题——那正是那个 prop 的预期用法。
- 它打开的模态框是带 Cancel / Apply 页脚的带名称对话框；它自己的无障碍事实（分段策略条、可复制的检测徽标、探测状态区域）属于 [SolarLocationEditor](./solar-location-editor.md)。那一页记录的是仅 Vue 一侧；本卡片的 Rust 镜像内嵌一个镜像模态框，其焦点行为属于外框，没有陷阱。

## 相关组件

- [SolarLocationEditor](./solar-location-editor.md) — 这张卡片打开的策略模态框，也是宿主拥有自己入口点时应直接挂载的表面。
