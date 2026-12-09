---
title: 太阳能位置编辑器
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor 太阳能位置编辑器

`HkSolarLocationEditor` 是日照位置策略模态框，从 [SolarLocationSetting](./solar-location-setting.md) 的主体里抽出来，好让任何宿主都能从自己的可供性打开它。它属于 theme-toggle 组合件：面板的自动选项与设置卡片都在这里收尾。

模态框草拟一个策略——一条分段的 Clock / Globe / MapPin 条——在条下方一行里陈述该策略的原理，并对两个非手动档跟随一个检测值读数。OK 应用草稿、刷新主题时钟、关闭并发出 `applied`。

两半都在：Rust crate 的 `SolarLocationEditor` 是 [SolarLocationSetting](./solar-location-setting.md) 镜像旁的独立入口，而两半包着**同一个**编辑器主体——卡片把它折进自己的模态框，入口则自己挂载同一个 `sm` 模态框。Rust 半是受控的，和这里的每个镜像一样：草稿（策略、时区、半球）、检测值读数与解析坐标都以 prop 到来，而 Vue 的两次 emit 时刻分别以 `on_close`（`update:modelValue(false)`）与 `on_apply`（`applied`，携带草拟的策略）离开。读数由宿主喂，而非推导——IP 探测与 zone→band 映射是引擎的关注点，这个 crate 不携带它们。

### 何时使用

- 从面板的自动选项（[ThemePanelContent](./theme-panel-content.md) 上的 `solarEditor`）或卡片的 Edit 按钮（[SolarLocationSetting](./solar-location-setting.md)）打开它；两个入口都不合适时直接挂载它。
- 与卡片不同，编辑器**不带自动模式闸门**——给可供性把门（置灰还是隐藏）是宿主的决定，因为这个组件本身就是编辑表面。

## 导入

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

可见导出名是 `HkSolarLocationEditor`，barrel 里也把它写成 `HSolarLocationEditor`。`modelValue` 驱动打开状态；`update:modelValue` 上报来自任何路径的关闭，而 `applied` 携带被提交的那个策略。

## 策略条与原理行

条是块模式下的分段 `HkTabs`，三个选项：timezone（时钟字形）、ip（地球字形）与 manual（地图钉字形）。选中它们只改**草稿**——OK 之前什么都不应用。条下方的原理行随草稿切换，所以模态框永远说的是所选策略会做什么，而不是当前策略已经在做什么。

整个模态框是一扇 `sm` 宽、标题为 "太阳钟定位" 的窗口，带 Cancel / Apply 页脚。Cancel 关闭且不应用并丢弃草稿；下一次打开重新播种它。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## 检测值读数

**timezone** 档的读数是设备时区 id，外加——当该时区的整点标准偏移是 24 个轮盘扇区之一时——翻译过的带名与它的示例城市；轮盘之外的时区——`Asia/Kolkata` 这类半小时时区，或 +13 的 `Pacific/Apia` 这类整点时区——回退到精确的 UTC 偏移（`UTC+05:30`、`UTC`），而不是被标成最近的带。那个回退是刻意的正确性选择，不是截断。

**ip** 档在进入标签页时探测引擎，只上报查询实际返回的字段：IP、来源（source）、自治系统、组织、一条区域链以及该 IP 的时区。来源行点明**究竟是哪个已注册的查询来源作了答**——那是扫描时打上的注册表条目 id，而非响应体里的厂商字符串——它会随扫描产出的每一份读数一同出现，因为扫描会把作答题目的那个条目的 id 打上去。只有完全**没有**注册任何查询来源的宿主才看不到这一行：探测直接短路到未配置状态，而不会去构造一份读数。**第一次**探测失败显示失败行；**刷新**失败保留最后已知的值并如此说明，而不是与之矛盾。探测在飞时这一行显示紧凑转圈，待定句子搭在视觉隐藏节点上，所以区域仍然宣告正在发生什么，而文本不会一闪一灭。

每个值都是复制徽标：点击即复制，悬停会说明。技术 id（时区 id、IP、ASN）用等宽字面；长散文值（城市列表、区域链）渲染成软换行的 chip 而不是药丸。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## Rust 入口

Rust 镜像从 prop 挂载同一个表面：`open` 就是 Vue 的 `modelValue`，`draft_strategy` / `draft_time_zone` / `draft_hemisphere` 是播种用的 ref，而 `detected` / `resolved_geo` 携带读数。Cancel 与模态框的 ✕ 发出 `on_close`；Apply 先发出 `on_close`，再以草拟的策略发出 `on_apply`——正是 Vue 自己的顺序（先 `update:modelValue(false)`，后 `applied`）。

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## 手动面板：地球与半球

manual 档把读数换成 IANA 地球选择器——一个旋转、无边框的世界板球体上 24 个等分时区扇区，带常亮的上中读数——外加一个显式的半球分段组。地球惰性加载：只有宿主真的打开手动面板之后，Three.js 地球与它的画板才进入打包图。

**半球从不从时区推断。** 挑时区只移动时区；半球保持用户的显式选择，默认为北半球值。这一对下方是一行由引擎喂太阳时钟的同一个解析器算出的解析坐标，所以用户在这里读到的纬度与经度正是驱动主题的那两个数字。

应用时按固定顺序调用引擎：手动位置只为 manual 档存储，然后设置策略，然后 `refreshThemeClock()` 重新解析，然后模态框关闭并发出 `applied`。setter 会丢掉引擎的记忆，但不会自己重新解析，这就是为什么显式刷新是组件的一部分而不是宿主的职责。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**属性** — `SolarLocationEditor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## 无障碍

- 模态框是带名称的对话框（"太阳钟定位"）；里面的策略条带 `ariaLabel` = 同一个标题，所以 radiogroup 永远不会是带名称弹层里的无名组。
- 条是由带 `aria-checked` 与轮转 tabindex 的 `radio` 按钮组成的 `radiogroup`，所以三个策略是一个 Tab 停靠点、用方向键可达——与库中其他每条分段条相同的契约。
- 探测的在飞行是 `role="status"`，带 `aria-live="polite"`：转圈是装饰，解释它的那句话是视觉隐藏而不是缺席，所以读屏用户先被告知探测在运行，然后被告知结果。
- 失败行是真正 "Retry" 按钮旁边的可见文本，所以恢复路径不必读状态区域就够得到。
- 复制徽标通过自己的悬停文案宣告复制意图，并且是真正的按钮；等宽与换行变体只改字面，不改语义。
- 半球组是带标签的分段条（"Hemisphere"），而解析坐标行是普通散文——它是读数，不是控件，不带 role。
- 地球选择器是交互式三维表面；它是手动面板里的指针仪器，它写入的时区与国际化的时区列表会写入的是同一个值，所以需要纯键盘路径的宿主应提供自己的列表，而不是依赖地球。

## 相关组件

- [SolarLocationSetting](./solar-location-setting.md) — 其 Edit 按钮打开这个模态框的设置卡片，也是不渲染主题面板的宿主唯一的入口。
