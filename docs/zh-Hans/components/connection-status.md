---
title: 连接状态
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus 连接状态

`HkConnectionStatus` 是开箱即用的连接页脚：一颗陈述链路的状态药丸、一颗可选的后端第二信号灯，以及后台状态栏的三条带（左、中、右）。它组合了 `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar`，好让宿主不必在每一个界面里手工拼装同一个页脚。

要紧的性质是它**不**做什么：它从不触碰网络。探测器是注入的。当父级提供了 `HK_CONNECTION_PROBE` 时，那个探测器——连同它的 `retryNow`——被原样使用；没有注入时，外壳渲染一个惰性的未知状态，绝不发出任何请求。引擎健康那一半是同样的形状：宿主通过 `HK_ENGINE_HEALTH` 提供一个装着 `/api/health` 信封的 ref。

- 没有版本号、没有探测器、也没有带的状态灯是 `StatusPill`；单行键值对是 `StatusRow`。
- 一排页面动作是 [ActionBar](./action-bar.md)；本组件是页脚，不是工具栏。
- Rust 形态 `ConnectionStatus` 是同一个外壳，只是注入被**摊平成 prop**——这是它头号的差异，文档在下面。

## 导入

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

Vue 的 barrel 导出这个组件（另有 `HConnectionStatus`）与两个注入键，所以宿主可以提供探测器来源。Rust 一侧需要那行来自 `theme::` 的块级 `use`，组件才能在 `rsx!` 里写出来：`ConnectionStatus` 不在 crate 根，它的探测器枚举 `ConnectionStateInput` 也不在 prelude 里——**两者**都来自 `hikari_components::theme`。`ConnectionStatusProps` 与 `ConnectionBackendStatus` 则确实来自 crate 根。

## 三条带与后端信号灯

`standalone`（默认 `true`）把三条带裹进外壳自己的 `footer.s-status-bar`；`standalone={false}` 返回裸片段，当你要把页脚组合进宿主已经拥有的带里时，这正是你要的。在内部，左带装着来自 `HkStatusBar` 的状态药丸（传的是 `standalone={false}`），然后是可选的后端标签 `backendStatus`，然后是 `left` 插槽。中带永远存在、永远为空——它是样式表格要用的弹簧。右带装着 `right` 插槽。

`backendStatus` 是 `{ label, state }`，`state` 取 `ok` / `warn` / `error` / `unknown` 之一。它渲染一个 `.s-status-bar-tag`，带一颗颜色来自状态的圆点、那个标签，以及状态词；状态词来自 `hikari::statusBar.backend.<state>`（OK / Degraded / Error / Unknown），所以本地化的宿主不必自己传。

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

把两张卡片放在一起读，本页的核心差异立刻可见。TSX 卡片**没有探测器**——在预览里没有任何东西提供 `HK_CONNECTION_PROBE`——所以药丸是惰性的，显示中性/未知的静息状态；旁边的后端标签仍然渲染，因为那一半是普通 prop。Rust 卡片被告诉了探测器本来会说什么（`probe_state: ConnectionStateInput::Connected`、`latency_ms: Some(12.0)`），因此画出连接中的灯与延迟那一行。**同一个组件，相反的作者**：Vue 从注入的探测器读状态，Rust 把它当作十三个显式 prop 接收。

## 状态推导与 idle 覆盖

两边把同样的六个原始探测器状态（`connected`、`degraded`、`disconnected`、`connecting`、`reconnecting`、`failed`）折叠成药丸的四种（`connected`、`degraded`、`reconnecting`、`disconnected`），而且都给 `idle` 最后发言权。`degraded` 是自成一类的裁决，而不是 `disconnected` 的一个变种：链路仍然应答，所以药丸是黄色（"连接劣化"）而不是红色——红色只留给"没有任何通道可用"。`idle` 把灯与状态行钉在中性灰的静息态——「外壳活着，还没有会话」——**无论探测器报什么**，因为那是对外壳的陈述，不是对链路的裁决。无会话的鉴权表面会设它；登录后的表面从不设。其他一切——版本、信息行、动作——保持同一套接线。

连接*信息*（层级、质量、延迟、区域、重试计数）在 Vue 一侧是推导的、不是传进来的：`useConnectionInfo` 折叠状态，回落到一个能识别 localhost 的传输层级（`?? (isLocalhostUrl() ? "local" : "ws")`），推导质量（探测自己的裁决优先，然后是共享的延迟阶梯，最后是层级表）与劣化裁决（探测的标志、状态本身，或一个很差的质量），用 `?? 0` / `?? 3` / `?? null` 给计数取默认，并且总是报一个 null 的 `asn`。镜像把这些步骤移植为纯函数——`connection_info`、`connection_tier`、`connection_quality`、`connection_quality_from_latency`、`connection_quality_derived`、`connection_is_degraded`、`connection_info_state`、`connection_status` / `connection_status_with_probe`、`connection_is_localhost`、`connection_detect_region`——所以 Rust 宿主能精确复现其中任何一步。

劣化裁决值得多这一句，因为它是操作者最常看到的状态，也是探测器本不该自己分类的那一个：探测状态为 `degraded`、已连接的探测标出 `degraded: true`（回退通道赢了竞速）、或推导出的质量为 `poor` 时，外壳就画劣化。只认识往返时延的探测器把两个裁决都留空，共享的阶梯会回答——`<= 120ms` 极佳、`<= 350ms` 良好、`<= 900ms` 一般，再差就很差——与状态栏延迟小胶囊所乘的梯子相同。

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // 轮询通道应答了；推送通道没有
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // 被共享阶梯判为 "fair"
    quality: "fair",        // 可选：探测自己的裁决直接胜出
    degraded: true,         // 可选：回退通道赢了竞速
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

镜像把同样的三个事实当作 prop 收下——`probe_state: ConnectionStateInput::Degraded`、`degraded: bool`、`quality: Option<String>`——并用 `connection_status_with_probe` 折叠它们，所以 Rust 宿主不需要自己的探测器对象就能复现那盏黄灯。
引擎健康浮层是服务器唯一压过本地猜测的地方：一个非空且不是后端 `"XX"` 未知哨兵的 `region` 会顶替探测到的区域，一个非 null 的 `asn` 会顶替本地的那个。那就是镜像里的 `merge_engine_network` 与 Vue 里的 `mergedInfo` computed。

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

这一对证明了那条覆盖。Rust 卡片被给了一个*重连中*的探测器与一个活着的重试倒计时——而它画出的正是 TSX 卡片所示的中性 idle 灯，因为两边 `idle` 都压过探测器。把镜像里的 `idle` 设成 `false`，那些重试计数就会浮出来；就是这一个布尔值区分了「可以登录了」与「我们正在重试」。

## 差异

- **注入 → prop。** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` 在镜像上变成显式 prop（`probe_state`、`transport_tier`、`latency_ms`、`degraded`、`quality`、`attempt_number`、`retry_total`、`countdown`、`engine_version`、`engine_build_hash`、`engine_region`、`engine_asn`、`locale`、`localhost`、`on_retry`），它们的默认值就是那个惰性探测器本身。没有上下文查找，永远不取数。
- **照原样保留的一个怪癖。** Vue 外壳把 `attemptNumber` 同时当作信息 hook 的 `retryCount` 传进去（`ProbeResult.retryCount` 是已废弃的别名）。镜像复现了这条接线——`retry_count: Some(props.attempt_number)`——所以读重试计数的宿主在两边看到同一个数字。
- **两条宿主事实变成 prop。** `detectRegion()` 在 Vue 里读 `navigator.language`，`isLocalhostUrl()` 读 `window.location.hostname`；wasip2 宿主两者都没有，所以镜像收 `locale`（默认 `"en"`）与 `localhost`（默认 `false`）。
- **网络浮层的形状。** 健康信封带 `network` 对象时 Vue 会合并它；镜像把 `engine_region` / `engine_asn` 当作两个可选 prop 收，任一个存在就意味着那个网络对象存在。一个两个字段都没有的网络对象反正什么都不合并，所以结果一致。
- **[D] `inlineVersions` 仅限 Vue。** `HkStatusBar` 有一个紧凑模式选项，让版本行在 1024px 以下保持内联；`HkConnectionStatus` 转发了它，但镜像的 `ConnectionStatusProps` 没有这个字段，它对 `StatusBar` 的调用也不传。所以紧凑模式下的 Rust 页脚会像默认那样折叠版本，不管宿主想要什么。
- **[D] i18n 键。** 后端状态词在 Rust 里读 `components.hk.statusBar.backend.{ok,warn,error,unknown}`，而 Vue 读 `hikari::statusBar.backend.*`，英文回落相同（OK / Degraded / Error / Unknown）。
- **陈旧度。** Vue 外壳读页面的数据新鲜度存储（`useDataFreshness`）并转发 `dataStatus` 与陈旧的通道，所以某条轮询通道落后时药丸可以变黄。镜像没有存储，也不建模这一块——Rust 页脚报的是链路，不是页面的数据。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**属性** — `ConnectionStatus`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## 无障碍

- 状态药丸是真正的控件，不是装饰：标签是一个 `<span role="button" tabindex="0">`，打开详情弹层。它自己处理回车与空格（带 `preventDefault`），所以整颗药丸都能用键盘到达与操作。
- 在 `compact` 模式下药丸收成那颗圆点，并拿到一个把状态与两个版本都念出来的 `aria-label`；完整模式下标签是可见文字，所以不加 `aria-label`，名字来自内容。这个划分正是让折叠形态不会变成一个无名按钮的原因。那个名字与可见状态行用的是同一个词，所以劣化链路被播报为「连接劣化」——既不会被说成已连接，也不会被说成已断开。
- 后端圆点把它的状态放在**只有颜色**里——圆点 span 没有 `aria-hidden`，但它也没有文字，而状态词就在它旁边的 `.s-status-bar-tag-value` 里，所以播报读作 "Backend, Degraded"，而不是依赖色相。请让 `label` 保持简短，让状态词干活。
- 中带是一个没有角色、没有内容的空 `<div>`；它纯粹是网格弹簧，对无障碍树不贡献任何东西。
- `left`、`right` 与 `actions` 插槽按原样转发——名字、角色与焦点顺序都来自宿主放进去的东西。`actions` 插槽坐在状态行的右缘，它是带标签的重试按钮退役之后、弹层里唯一的恢复可供性。
- 当轮询断开而宿主没有接线任何动作时，弹层渲染一行带 `role="button" tabindex="0"` 的 "Click to retry"，处理回车与空格——所以即便没有宿主插槽，重试路径也存在。
- idle 覆盖改变的是播报、不只是涂色：一个 idle 外壳即便探测器正在重连也说它是 idle，这正是这个 prop 的意义，而且对屏幕阅读器用户读起来是对的。

## 相关组件

- [ActionBar](./action-bar.md)——这一层上另一个 `theme::` 容器：一排动作，而不是一条陈述状态的页脚。
