---
title: 状态栏
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar 状态栏

`HkStatusBar` 是页脚带上的状态药丸：一个红黄绿灯点、所服务面板的版本以及（可选）引擎版本，按需展开一张详情卡，列出链路状态与延迟，并在毫秒数下面一行注明协议层级、网络区域与 AS 号，外加重试进度与宿主添加的任何额外行。它就是那条告诉控制台操作员：眼前这个东西是否还在和后端说话。

- 把它当作 [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) 的 `footer` 插槽——一条预留在外框底部的固定带——或者当作宿主自己拥有的一条带里的裸药丸（`standalone={false}`）。
- `compact` 把它塌成只有那个点，用于手机与窄页脚；状态这时乘在无障碍名称上，而详情行移进卡片。
- 只陈述一条*链路*、没有任何版本行的药丸是 `StatusPill`；单行键/值对是 `StatusRow`。

## 导入

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` 以自身名字与 `HStatusBar` 出现在 Vue barrel 里；这条栏直接读页面的数据新鲜度裁定与状态消息存储，所以大多数宿主除了版本与连接状态之外什么都不传。Rust 侧 `StatusBar` 是 **crate 根**组件、props 在 prelude 里；`StatusBarConnection`（六种状态）与额外详情的形状也在 crate 根。

## 药丸、版本与连接状态

`version` 是面板自己的版本行，默认 `0.1.0`。`engine_version` 添加第二个带标签的单元格，缺席时隐藏；`panel_build_hash` 与 `engine_build_hash` 通过家族的基于集合的规则合并进各自的行——版本行的每个空白分隔 token、然后是构建戳都被加上键，重复的被丢弃，所以任何一对输入都不会把同一个身份打印两次，而*不同的*提交永远保持可见（那种漂移正是值得看见的陈旧嵌入信号）。

`connection_status` 是 `connected`、`degraded`、`reconnecting`、`connecting`、`disconnected`（默认）或 `idle` 之一，它是那个点画的东西：健康链路为绿、劣化链路为**黄**、重连或连接中为琥珀、断开为红、`idle` 为中性灰。`idle` 是外壳活着但没有会话时登录页所戴的静止灯。

`degraded` 是一等公民的"链路仍能工作，但质量很差"状态：回退通道赢下了竞速，或往返时延很差。红色只留给"没有任何通道可用"——过去一条缓慢但仍能工作的链路也被画成红色，读起来像是操作者无法修复的故障。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

第一张卡片是健康的形状——两个版本单元格加一个绿点。第二张正在重连中，卡片会显示带尝试预算与滚动倒计时的重试行。镜像用蛇形命名拼同样的字段并直接取合并后的值，因为 `connectionInfo` 在那边被摊平了。

## 劣化灯

劣化的链路会被说出来，而不是被藏起来。药丸变成**黄**色，状态词读作"连接劣化"，详情卡不再在该词下方加任何说明行（斜体提示行已于 2026-12-29 退役：标题词本身就承载裁决）。这盏灯故意**不**在点击时重试（没有什么可重试的：通道已经应答了），它也不会长出重试阶梯或"点击重试"那一行，而恢复闪烁依然只属于绿灯——从劣化回到健康是一次真实的恢复，会闪一下；组件生命期内的第一次连接仍然保持安静。

裁定来自探测，两个运行时用同一种方式折叠它。Vue 在探测状态为 `degraded`、已连接的探测标出 `degraded: true`（回退通道赢了竞速）、或推导出的质量为 `poor` 时画劣化；`useConnectionInfo` 对 `HkConnectionInfo.state` 做同样的折叠。镜像带着同样的三个状态（`StatusBarConnection::Degraded`、`ConnectionStateInput::Degraded`、`ConnectionInfoState::Degraded`）以及同样的两个探测裁定作为 props（`degraded: bool`、`quality: Option<String>`）。只认识毫秒往返时延的宿主不必自己分类：共享的延迟阶梯会做——`<= 120ms` 极佳、`<= 350ms` 良好、`<= 900ms` 一般，再差就很差——它也正是指延迟小胶囊着色所乘的同一把梯子。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

上面这张卡片就是黄色的形状：一颗药丸、一次 640ms 的往返、任何地方都没有重试。

## 详情卡：状态、延迟备注与重试

卡片只在宿主要求时打开：`popup_open` 在镜像是受控的、在 Vue 是由内部拥有的，而按药丸在两侧都是同一个"请求打开，并在模式允许时重试"的语义。里面，标题永远是一个确定的状态——绝不是"抓取中"占位——版本行先出现，而依赖探测的部分（重试、延迟下方的传输行、额外详情）只在它们的事实存在之后才加入。

`transport_tier` 现在是延迟小胶囊下方摘要行里的协议标签，不再是独立一行。哨兵值 `none`（以及 `unknown`）会压掉整条传输行，这正是桌面外壳在"已连接"只意味着本地面活着、没有可描述的传输时所传的值。`region`、`asn` 与 `is_localhost` 的事实在第二行按 `region · AS<n> · Local` 保留；网络区域仍由调用方依据自治域（ASN）数据源分析后传入——本次只移动显示位置，不改区域判定，也不改数据来源。`attempt_number` / `max_retries` / `countdown` 填重试行。`extra_details` 在版本行之后追加宿主行（一个网关端点、一个注册表）。

元数据列上限为 `min(200px, 45vw)` 并右对齐；协议标签保持自身宽度，网络区域单元格用省略号截断，完整句子仍可通过 `title` 读取。连接中时协议标签读作 `Probing...`，并佩戴警告色。来到 `none`/`unknown` 哨兵时整条传输行照旧被压掉；若有延迟小胶囊，它仍会单独显示。

延迟小胶囊的着色乘的是劣化裁定所用的同一把梯子：`<= 120ms` 与 `<= 350ms` 读作健康，`<= 900ms` 戴警告色，只有更慢的往返才转红——一条 100ms 的面板跑在慢上行链路上并不是故障。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

上面那张卡片是"事实正在抵达"的形状：一个延迟及其下方的协议摘要、带倒计时的重试预算，以及一行宿主提供的行。连接行永远是标题；别的一切都随它的事实出现。

## 独立带、紧凑与差异

`standalone`（默认 `true`）把药丸包进外壳自己的 `footer.s-status-bar` 带，固定在视口底部、拿工具栏 z-index——那是外壳 `footer` 插槽想要的形状。`standalone={false}` 只返回药丸，好让拥有自己页脚的宿主把它放进自己的条里。

`compact` 把药丸塌成那个点：没有内联状态文本（既定方向——状态改乘无障碍名称），版本行移进卡片。`inline_versions` 即便在紧凑时也重新显示版本行，用于与居中切换器共享这条带的宽页脚；样式表在 1024px 以下又把它们折回去，那里切换器的宽度说了算。

**[D]** 镜像的差异，按其自己的文件头所述：`connectionInfo` 被摊平成宿主合并的 props；**没有悬停开关计时器、没有触摸引擎**——镜像在 `click` 上保留点击语义，让宿主从自己的指针事件驱动 `popup_open`；恢复闪烁是 `status_bar_recover_flash` 算出的受控 `recovered` 标志，而不是 1200ms 的内部定时器；重试倒计时用镜像的数字组件，但版本单元格没有跑马灯镜像，所以长的分支身份是被裁掉而不是滚动；区域名先经 i18n 键再经原始代码解析；而 Vue 的 lucide 字形映射到 `MdiIcon` 名字所画的、打包进来的 lucide 成员。Vue 还自己读状态消息存储，而镜像把 `actions` 当元素插槽收下。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

Vue 卡片是紧凑但内联的形状，带一个数据陈旧裁定——黄灯与重跑动作属于 Vue 的新鲜度通道，镜像不带它（它没有 lane props）。Rust 卡片是同一个不带带的药丸，显示两行保持内联。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**属性** — `StatusBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## 无障碍

- 药丸是带 `tabindex="0"` 与描述链路状态的 `aria-label` 的 `role="button"` 元素；紧凑模式下那个标签也是状态文本所在处，所以那个点永远不是意义的唯一载体。那个名字也会说出劣化词（"连接劣化 · 0.12.3"）：只有黄点会让读屏用户拿到一个颜色而没有裁定。
- 版本单元格带完整文本的 `title` 属性，所以被裁掉的分支身份在悬停时仍然可读，读 title 的读屏也读得到，即便跑马灯本来会滚它。
- 重试行里的倒计时是共享滚动数字，与 screen-identify 倒计时一样是装饰性的——重试预算在它旁边用文字陈述。
- 详情卡是锚定在药丸上的弹层表面，不是模态框：它不陷阱焦点、不阻塞页面。在点击上打开它的宿也应让外部点击关闭工作，因为镜像自己不携带悬停关闭计时器。
- 这条带是 `position: fixed` 在底部、带工具栏 z-index；通过外壳预留它的高度（填上 `footer` 插槽或 `footer_height`）才是让最后几行内容不从它下面溜走的东西。
- 页面数据裁定（宿主提供时）不压过任何东西：断开的链路就是红的、连接中的就是琥珀的，无关裁定如何；而陈旧裁定只会出现在其它方面健康的灯上，所以灯从不为了报告陈旧数据而对链路说谎。劣化链路出于同样的理由保留劣化裁定：页面的数据通道不能把一条能工作但缓慢的链路重新变绿。

## 相关组件

- [AdminShell](./admin-shell.md) — `footer` 插槽承载这条带的外框，也是在滚动主体下方预留带高的组件。
