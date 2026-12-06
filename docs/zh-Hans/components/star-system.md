---
title: 星系
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem 星系

`HkStarSystem` 是一幅现成的三维业务场景：枢纽作为系统恒星坐在原点上与黄金角环上，节点像行星一样绕着它们转，而每个天体都带着一张写有它名字、状态与详情的标签片。它属于 board-3d 组合件，因为它渲染 [Board3D](./board-3d.md) 而不渲染别的——根、画布槽位、标签层与浮层都是画板的。

宿主持有花名册与选中项；组件持有确定性的**布局**：哪颗行星属于哪颗恒星、它的轨道半径、周期与自转。这条分界就是重点——布局从不猜拓扑，它从 id 的稳定哈希推导位置，所以同一份花名册永远画出同一个场景。

### 何时使用

- 页面要展示一个舰队、一个集群，或任何当作一个系统来读比当作图来读更好的中枢辐射拓扑时用它。
- 只要画板加页面自己的对象，是 [Board3D](./board-3d.md)；它停靠的角落小地图是 [Minimap3D](./minimap-3d.md)。
- 二维拓扑是 [Board](./board.md)；本组件是场景，不是图编辑器。

## 导入

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` 在两侧都必填，是布局唯一需要的输入。Vue 侧每个天体是 `{ id, label, role, status, online, endpointCount?, detail? }`，`role` 取 `"star"` 或 `"planet"`；Rust 侧它是带 `role: StarSystemRole` 与同样字段的 `StarSystemBodyInput`，其中 `endpoint_count: u32` 与 `detail: String` 是位置参数。除 id 之外的每个字段都是布局复制到标签片上的数据、不是它解释的东西——除了 `role`，它决定恒星还是行星，以及 `endpoint_count`，它绘制卫星系统。

`minimap_slot` 在 Rust 镜像上必填，挂载宿主的 [Minimap3D](./minimap-3d.md)；`children` 是浮层。

## 布局语法

一个枢纽作为系统恒星坐在原点。多个枢纽走黄金角环——间隙宽到不会有两颗恒星叠在一起。行星按自己 id 的稳定哈希分配给某颗恒星，那只是布局、从不是拓扑；它的轨道半径来自它在那个恒星子嗣中的序位，所以同一系统内的半径不会相撞。周期是开普勒式的（`T ∝ r^1.5`），自转随层级缩放，所以外圈行星可见地比内圈花更久。

哈希逐字节从 Vue 源码移植，包括一个细节：它最后一次乘法是 JavaScript 的双精度乘法，其取整后的乘积决定低位。这很重要：一个"更干净"的整数哈希会把行星分配给与 Vue 场景不同的恒星，两份预览就会对同一份花名册各执一词。

卫星按天体有上限——一个带六十个站点的枢纽绝不能把场景埋进碎石里——而标签片仍然报告真实数量。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 标签、选中与相机

每个天体的标签片显示 `label · status · detail`，以中点连接并跳过空段；花名册的核心标签片默认写 "Core"。这些标签片是画板 CSS2D 标签的 DOM 对应物，所以它们以文本形式坐在页面的无障碍树里，并可点击选中。选中发出 `update:selectedId`；对已选中天体的显式点击仍然重新居中相机，只有**取消选中**是幂等的。选中项的天体离开花名册时被清空并作为 `null` 发出。

相机是画板的，由本组件钉住：`fov` 45、距离窗口 3 … 420、透明背景、初始眼睛在 `[22, -19, 34]`。选中显式时场景会飞过去，但**重新挂载只恢复游标而不飞**——场景 → 列表 → 场景的往返绝不能劫持相机。Vue 还暴露 `focusBody(id)` 与 `frameFleet(ms)`，给想直接驱动那些飞行的宿主。

`[D]` 两侧携带场景的方式不同。Vue 在画板引擎上构建一个 `holographicFleetScene`——多面体、日冕、卫星、轨道环、灯光——并由自己释放每一份 GPU 资源。Rust 镜像组合镜像的画板表面，并把舰队会用的相机加上投影后的标签片交给它；宿主画天体所需的一切都是导出的（`star_system_build_spec`、`star_system_body_position_at`、`star_system_satellite_orbit`、`star_system_fleet_enclosure`、`star_system_focus_flight_pose`、`star_system_apply_follow`）。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 时钟、标签片格式化器与哪些归宿主

Vue 的场景跑在画板的动画循环上，并在 `elapsed` 处摆放每个天体；帧来自渲染器，所以宿主唯一的职责是花名册。`makeLabel` 与 `makeCoreLabel` 让宿主铸自己的标签片元素——本地化、增补、带自己的点击行为——而默认构建一个带拼接文本的 `div.hk-star-system-chip`。

`[D]` Rust 镜像替换了这三者：`t` 是**受控 prop**（自场景开始的秒数），所以投影、锚点与取景都是 `(bodies, t)` 的纯函数；而 `label_formatter` 是 body → string 的回调，因为 WASI 渲染器无法铸 DOM 节点。标签片的装饰（`.hk-star-system-chip[.is-core]`）两侧都来自样式表，且完全相同。

`[D]` 消失选中的 watcher 在 Rust 侧变成纯谓词（`star_system_selected_still_exists`），所以宿主自己的 reducer 不用 watcher 就能应用它。`[D]` Rust 的 `bodies` 列表每次渲染都重新布局——确定性布局让这很便宜——而 Vue 只在花名册引用变化时重建场景。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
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
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**属性** — `StarSystem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## 无障碍

- 场景继承画板的无障碍性：根上**没有 role、没有名称、没有 tabindex**，所有相机交互都仅限指针。标签片是读屏唯一能触及的内容。
- 标签片是真正的 DOM 文本（`label · status · detail`），所以尽管天体本身是三维网格，读者仍能听到每个天体的身份与状态。Vue 的 `makeLabel` 让宿主在那里放更强的形状（一个标题、一个按钮）；Rust 的 `label_formatter` 只返回文本，所以它的标签片无法自带 role。
- 标签片可点击选中，这让它们成为没有键盘路径的指针可供性；需要键盘选中的宿主应在浮层插槽里渲染自己的花名册，并从那里驱动 `selectedId`。
- 没有实时区域宣告选中变化或天体下线——`online` 只改变绘制。报告状态跃迁的宿主应在自己的装饰里、在浮层内部做。
- 画板停靠的小地图在每个按钮上带自己的名称；见 [Minimap3D](./minimap-3d.md)。
- `failed` 时画板换成它的兜底插槽，那由宿主提供；把那个插槽做成真正的消息而不是空元素，因为没有任何东西宣告这次替换。

## 相关组件

- [Board3D](./board-3d.md) — 这个场景渲染其上的三维表面，也是记录相机、标签层与拾取契约的那一页。
