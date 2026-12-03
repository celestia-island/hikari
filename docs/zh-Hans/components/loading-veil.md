---
title: LoadingVeil 加载遮罩
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil 加载遮罩

`HkLoadingVeil` 是阻塞式等待：压暗、模糊的背板盖住整个视口，中间一个指示器加一行文字，吞掉所有指针事件，直到工作结束。

- 列表、卡片或表单字段里的指示器是 [HkSpinner](./spinner.md)——界面其余部分仍然可用，局部刷新本就该如此。
- 需要答案、取消按钮或焦点陷阱的等待是对话框，遮罩一样都不管。
- 份额可测量的工作，用 [HkProgressBar](./progress-bar.md) 或 [HkProgressRing](./progress-ring.md) 读起来比一个无从解释的指示器更好。

## 导入

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## 绘制与阻塞

`active` 就是整个控件：为 `true` 时遮罩盖在所有东西之上（包括通知条），并吞掉全部指针事件——不能连点、不能滚动、不能与底下任何东西交互。转为 `false` 时遮罩离开节点树。只在一次面向用户的操作期间保持激活：比请求活得更久的遮罩，会把页面变成一扇锁死的窗。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## 文案

`label` 是指示器下方的那一行，由调用方自行本地化。点名操作——"Signing in"、"Preparing the export"——正是「有目的的等待」与「看起来卡住了」之间的区别。没有文案时遮罩仍带无障碍名（"loading"），依旧可被播报，但屏幕上没有任何东西解释发生了什么。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## 无障碍

- 根节点是一块 `status` 实时区域，配 `aria-live="polite"`，遮罩出现时文案会被播报——指示器本身是 `aria-hidden`。
- 遮罩不是模态框：不困住焦点、不锁定滚动、不响应 Escape。等待期间不该够得着的东西，必须由调用方禁用或移出，遮罩只挡指针。
- 文案保持简短具体，因为它是读屏用户关于这次等待唯一听到的内容。
- 工作结束要在别处告知——撤掉遮罩是在告知视力用户，但「文案离开节点树」才是辅助技术从这个组件里得到的唯一事件。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**属性** — `LoadingVeil`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## 相关组件

- [HkSpinner](./spinner.md)——区域级的非阻塞指示器。
- [HkProgressBar](./progress-bar.md)——能说明走了多远的等待。
- [HkSkeleton](./skeleton.md)——布局先于数据已知时的占位形状。
- [HkEmptyState](./empty-state.md)——加载完成却为空时界面显示的内容。
- [HkModal](./modal.md)——真正掌管焦点与 Escape 的对话框。
