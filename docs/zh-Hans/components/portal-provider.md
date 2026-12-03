---
title: PortalProvider 传送门宿主
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider 传送门宿主

`PortalProvider` 是 Rust 的传送门层：它掌管把浮动条目（下拉、轻提示、文字提示）堆到页面之上的过程，并通过 `PortalRender`——每个条目画一层的那个成员——渲染它们。它是一个早于那些镜像弹层组件的 API 表面的 provider 那一半，也是 `use_portal()` 所读的那块——少数几个较老的控件（搜索建议下拉就在其中）经由它抵达 overlay 根。

`PortalRender` 没有自己的页面：它是 `PortalProvider` 在自己输出末尾挂载的那个渲染器，而宿主直接构造它的唯一方式，是给一个显式的 `Signal<Vec<PortalEntry>>`（见下面「渲染条目」）。

- 只从**旧件** Rust 表面用它——那种自己的弹层代码已经在调 `use_portal()` 的表面。新的弹层代码应当用镜像组件（[Popover](./popover.md)、[Menu](./menu.md)、[Tooltip](./tooltip.md)），它们自带分层。
- provider 是层的**宿主**：它发布 context、打开那个固定根、渲染被推进去的东西。它自己不给下拉定位、不摆放文字提示、也不给卡片上样式——那是 `PortalRender` 的条目渲染器的事。
- 模态形状的表面**不再**是传送门条目：旧件的 `PortalEntry::Modal` / `Popover` 变体已随镜像的 `Modal` / `Popover` 家族退役。还剩三种条目：`Dropdown`、`Toast`、`Tooltip`。

## 导入

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

**这一侧没有 Vue 组件**：`packages/vue/src` 不发布 `HkPortalProvider`。在 Vue 里传送门是运行时自己的活（每个气泡、轻提示或文字提示把自己传送进 overlay 根——`ensureOverlayRoot()`——并用 `usePopupManager()` 注册自己的分带）；没有 provider 组件可挂载，所以本页是仅 Rust 的。

`PortalRender` 可以经 `hikari_components::portal::render::PortalRender` 以及根入口的 `use hikari_components::*` 抵达（它住在一个 `pub mod render` 里），而 prelude **不**携带它；`PortalContext` 从 `hikari_components::portal` 显式再导出。

## provider 做什么

它创建一张条目列表（`Signal<Vec<PortalEntry>>`），把它发布成 `PortalContext`——`entries`、`add_entry`、`remove_entry`、`clear_all`——并渲染自己的子节点，后面跟着一个绑定到同一张列表的 `PortalRender`。`use_portal()` 读那个 context 并克隆句柄，所以控件可以推入一个条目（`portal.add_entry.call(entry)`——调的是 `Callback` 字段，不是那个结构体）、丢掉一个（`portal.remove_entry.call(id)`），或清空整层（`portal.clear_all.call(())`）。

条目顺序就是渲染顺序，也是层叠顺序：`PortalRender` 在一个 `z-index: 9999` 的固定根里给条目编号 `10000 + index`。`remove_entry` 保留 id 与给定值不同的一切；`clear_all` 清空列表。

> **源码缺陷——两个 provider 符号都无法从 `rsx!` 抵达。** `PortalProvider` 声明为 `pub fn PortalProvider(children: Element) -> Element`——一个**没有** `#[define_props]` props 结构体的组件——而 `PortalRender` 收的是行内 `#[props(default)]` 参数，而不是有名字的 props 类型。在 `rsx!` 块里两者都失败，各自报同一个宏错误：

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

两个都在这个文档工作区的一个实况示例里试过，两个都在编译期失败（没有产出二进制）：`rsx!` 会去找宏本该生成的 `<Name>Props` 结构体，而这两个函数都没有声明它。`PortalProvider` 也不能直接调用——它的参数是裸 `Element`，而宏把可调用的形状改成了一个并不存在的 props 结构体，所以 `PortalProvider(children_element)` 报类型不匹配、`PortalProvider(PortalProviderProps { … })` 报找不到结构体。`PortalRender` 是唯一有直接调用形状的那个：在 `rsx!` 块之外 `PortalRender(Some(signal))` 可以编译。两者都立不住当围栏的主体，所以本页没有活的 Rust 示例；下面的片断请当作调用形状看待。

## 渲染条目

`PortalRender` 收 `entries: Option<Signal<Vec<PortalEntry>>>`（默认 `None`，那会什么都不渲染——没有根，没有 `div`），并把每个条目映射到三个渲染器之一：

- **`Dropdown`**——一个覆盖视口的 `position: fixed` 遮罩，`pointer-events: auto`，带样式表压暗或透明的遮罩面（`mask_mode`），然后是按条目的 `strategy` 摆放的下拉表面：`Fixed(x, y)` 把它丢在那些坐标上，`TriggerBased { placement }` 从 `trigger_rect` 计算，`MouseBased` 也落到 `TriggerBased` 那条路。点遮罩就关闭该条目；带 `close_on_select` 时，点里面某个 `.hk-menu-item` 也会关闭它。
- **`Toast` 条目**——一个 `position: fixed` 的盒子（`hk-toast`），按 `position`（`TopLeft` … `BottomRight`，默认 `BottomRight`）钉在六个位置之一，距视口边 16 px。
- **`Tooltip` 条目**——一个按 `trigger_rect` 与 `placement`（全部 12 个方向）摆放的泡泡，在视口内夹紧 8 px，可带一个箭头元素。

条目分两段动画——`Appearing` → `Visible` 经一次 request-animation-frame，以及 `Disappearing` → 200 ms 后移除——所以一块带动作地打开与关闭的表面不会被粗暴移除。在非 wasm 宿主上，动画分支被编译掉，条目直接以目标状态渲染；`use_animated_portal_entry` 还会记录每个阶段，这也是别处的镜像不使用这一层的原因。

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## 条目类型

`PortalEntry` 是输入契约；三个变体携带每个渲染器所需的东西。

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }`——`trigger_rect` 是视口坐标里的 `(x, y, width, height)`，`children: Element`。
- `Toast { id, position, children }`——`position: ToastPosition`，`children: Element`。
- `Tooltip { id, trigger_rect, placement, content, arrow }`——`content` 是 **`String`**，所以经由这一层的文字提示从构造成分上就是纯文本。

`PortalContext` 只持有 `entries`、`add_entry`、`remove_entry` 与 `clear_all`——**没有** `add_toast` / `add_dropdown` / `add_tooltip` 这类辅助函数。每次推入都由调用方构造成三种 `PortalEntry` 变体之一。

`generate_portal_id()` 从 `PORTAL_ID_COUNTER` 分发出进程内唯一的 id（`portal-0`、`portal-1`、……），所以推入条目的宿主不必自己发明键。

<!-- api:start -->
## API

### Rust

**属性** — `PortalProvider`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**属性** — `PortalRender`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 传送门根是一个固定的 `div`，`pointer-events: none`，`z-index: 9999`；它不加角色、不加地标、不加名称，所以里面没有任何东西因为它是传送门而被以不同方式播报。
- 焦点不受管理。推入一个下拉或轻提示条目不会移动焦点、不困住它、也不在移除时归还——需要焦点循环的宿主（一个「从这里打开、关闭回到那里」的契约）必须在条目周围自己实现。
- `Dropdown` 的遮罩点击即关，但它不是对话框：没有 `role="dialog"`、没有 `aria-modal`、没有 Escape 处理。所以传送门下拉不会向辅助技术自称为模态。
- 文字提示条目摆一个泡泡，但不给触发器挂 `aria-describedby`，也不给内容 `role="tooltip"`；屏幕阅读器用户从中什么都听不到。当那段文本承载关键信息时，请通过真正的 [Tooltip](./tooltip.md) 传同一句话。
- 轻提示条目的渲染器是私有的 `ToastPortalEntry`（它的盒子是 `div.hk-toast`）；它不是公开组件，所以没有宿主会直接组合它，活动区域必须来自它里面的轻提示内容。
- Escape、滚动锁定与焦点归还全都归宿主：这一层从不读取键盘输入。

## 相关组件

- [Popover](./popover.md)——新代码该用的镜像锚定层。
- [Tooltip](./tooltip.md)——自带分层的锚定悬停泡泡。
- [Menu](./menu.md)——`Dropdown` 条目早于它而存在的那个下拉家族。
- [Toast](./toast.md)——轻提示故事组件一侧的角落栈。
