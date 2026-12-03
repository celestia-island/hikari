---
title: PersistentToastGroup 常驻提示组
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup 常驻提示组

`HkPersistentToastGroup` 是 [PersistentToast](./persistent-toast.md) 芯片在控件条上的一排：它按调用方顺序渲染前 `maxVisible` 个子节点，把其余折进一个被动的「+N」计数器。它自己没有状态、也没有自己的定时器——每个芯片保留自己的详情卡片与自己的生命。

- 当一根条只放得下一两个状态芯片、而页面同时可能带着更多条件时用它（三个任务在加载、若干上游故障）。
- 溢出计数器是**被动文本**：它不是按钮，也什么都不打开。想让被藏起的芯片可达的宿主，把它们放到别处（一个状态气泡、一个详情页）——这个组不会替你这么做。
- 一个芯片、没有溢出，那就是普通的 [PersistentToast](./persistent-toast.md)；只有当数量可能超出预算，这个包装层才挣得自己的位置。

## 导入

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

Vue 组件既导出为 `HkPersistentToastGroup` 也导出为 `HPersistentToastGroup`。Rust 形态是 `PersistentToastGroup(PersistentToastGroupProps { … })`。

组里带 `detail` 卡片的芯片，在没有 `PortalProvider` 的情况下会 panic：卡片的打开路径调用 `use_portal()`，它会 `expect()` provider 的 context。这里的围栏展示的是不带卡片的芯片；真实代码里请给可交互芯片一个 provider 祖先。那个 provider 在这里的围栏中没有可写出的 props 结构体（见 [PortalProvider](./portal-provider.md)）。

## 切片与计数器

`maxVisible` 默认 `3`。切分就是一行的算术：`visible = children.slice(0, Math.max(0, props.maxVisible))`、`extra = children.length - visible.length`，计数器只在 `extra > 0` 时渲染。预算为 `0` 会藏起每个芯片并把它们都算进计数。被藏起的子节点是**卸载**，不只是隐藏：它们的悬停卡片与定时器是自己的状态、随 vnode 一起死掉，所以重新进入窗口的芯片从崭新状态开始。

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```
```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

三个芯片、预算为二：两张卡片都显示加载芯片、警告芯片和 **+1**。第三个芯片不在文档里——它的卡片永远打不开，所以没有什么可悬停。

## 镜像复刻不了什么

> **Rust 差异，源码里写明的。** Vue 收默认插槽的 vnode；Rust 组件没有插槽，所以芯片以 `items: Vec<Element>` 到达。这处变化在两处可见：组无法伸手进子节点去读取或改写它，而一个空条目也仍然**计入**溢出——Vue 在切片前会滤掉注释 vnode，所以只传真正的芯片。「卸载」的另一半（拆掉被藏芯片的实例）也随之消失，因为这里的驱逐就是整个切片本身。

Rust 一侧还把这段算术导出为 `persistent_toast_group_split(total, max_visible) -> (usize, usize)`，把默认预算导出为 `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`，所以为自己的布局需要同样数字的宿主可以直接问，不必重新推导。Vue 的默认值只从 prop 声明里读取。

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

默认预算三之内的两个芯片：没有计数器，只有图标与标签。Rust 卡片就是 Vue 卡片所渲染的同一帧定格——除了 `span.hk-persistent-toast-group`，这个组不加任何自己的控件。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**属性** — `PersistentToastGroup`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 组本身不带角色、也不带活动区域：它是一个布局用 `span`。每个芯片保留自己的 `role="status"` + `aria-live="polite"`，所以可见芯片上的标签变化仍会播报一次。
- 「+N」计数器是纯文本，**不会**作为一次更新被播报——一个芯片滑进溢出时计数器悄悄变化。如果计数要紧，就把它放进条自己的文本里，或宿主拥有的活动区域里。
- 隐藏芯片会把它们同时从无障碍树和 Tab 序列里移除，因为它们是卸载掉的，而不是在视觉上裁剪的。
- 组不加 Tab 停靠点；里面唯一可聚焦的东西就是那些可交互芯片本身。

## 相关组件

- [PersistentToast](./persistent-toast.md)——这一排所安排的芯片。
- [Toast](./toast.md)——瞬态角落栈，当状态不属于控件条时。
- [BlockingToast](./blocking-toast.md)——等待答案的询问。
