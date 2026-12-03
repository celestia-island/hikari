---
title: Pagination 分页
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination 分页

`Pagination` 是一处旧件迁移面：Rust crate 的页条——一个上一页箭头、页码（七页以内直接平铺，超过则是一个带省略号按钮的窗口）、一个下一页箭头，以及可选的「x–y of n」读数与页尺寸选择器。它不渲染行、也不取任何数据：宿主说有多少条，这根条上报用户请求的是哪一页。

`PaginationButton` 是这根条所由之构成的单页按钮，它没有自己的页面；本页把它与安排它的这根条一起记录。它渲染一个箭头、一个数字或一个省略号，并把结果包在赋予这根条按下高亮的辉光里——而且它是这个家族里唯一一个**无法用任何写法从 `rsx!` 触达**的成员（见下文「PaginationButton」）。

新代码应当经由 `HkCardList` 分页，它掌管整个列表表面——行、总数、空状态与自己的分页器——而不是在手工绘制的表格或列表旁挂一根条。

- 迁移一个把行与分页器分开保存的 Rust 页面时用它；新列表请用 `HkCardList`。
- 这根条自己的页面在本组件之外就是纯文本；每个页面*装着什么*是宿主的事。
- 读滚动位置而不是读页码的是 `ScrollProgressDock`；一条「加载更多」尾巴是 [LoadMore](./load-more.md)。

## 导入

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` 是普通函数 `Pagination(PaginationProps { … })`。在 `rsx!` 里 `current` 默认 `1`，`page_size` 默认 `10`，`show_size_changer` 与 `show_total` 默认 `false`，`page_size_options` 默认 `[10, 20, 50, 100]`，`class` 默认 `""`，两个处理器默认 `None`，`instance_id` 默认 `None`；`total` 是唯一没有声明默认值的字段（由宏填充）。`PaginationProps` 与 `PaginationButtonProps` 都在 prelude 里；`PaginationButtonContent` 不在，所以要指名该枚举的宿主须从 `hikari_components` 取。

## 页码与窗口

页数由 `total` 与 `page_size` 推导——`(total - 1) / page_size + 1`，`0` 条也算一页。七页以内，这根条把每个数字打印为 `button.hk-pagination-item`，当前页额外带 `hk-pagination-active`；超过七页，它打印 `1`、窗口向右移动时的一个跳转省略号、当前页及其两个邻居、右侧仍有页时的一个第二个省略号，以及最后一个数字。

`current` 为这根条播种；之后这根条保留自己的页码信号。上一页箭头在第 1 页时 `disabled`，下一页箭头在最后一页时 `disabled`，两者都是同一个按钮外壳里的 `Arrow` 字形；每颗按钮——包括箭头——都包在 `Glow` 里，好让主色聚光跟随按下。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## 总数、页尺寸与省略号

`show_total` 前置一个 `div.hk-pagination-total`，以文本承载当前窗口；`show_size_changer` 前置一个 `div.hk-pagination-size-selector`，里面是一个 `select.hk-pagination-size-select`，其选项来自 `page_size_options`。改变尺寸会重算页数，并在页码溢出时钳制它，然后通过 `on_size_change` 上报。

**镜像把上面两处当字面文本打印。** `div.hk-pagination-total` 渲染出的字符串是 `{_start}-{_end} of {total_items}`，每个尺寸选项渲染成 `{size} / page`——混合字符串被原样透传而不做插值，所以读者会看到花括号本身。跳转弹层里的 `Page 1 to {total_pages}` 一行同理，而且它只存在于已展开的省略号分支里，因此永远不会出现在快照中。

省略号按钮不是死文本：它打开一个小弹层，里面有一个数字字段、一颗箭头按钮与一行「Page 1 to n」，确认后跳转。两个省略号锚点在每个实例内共享一份跳转状态，这正是 `instance_id` 存在的原因：两根条若用同一个（默认）id，会写出同样的两个 DOM id 并打开同一层——请给每根条自己的 id。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## 一次按下上报什么

`on_change` 是一个 `EventHandler<u32>`，以按下所请求的页码发出（箭头、数字或跳转）；`on_size_change` 是一个 `EventHandler<u32>`，以新的页尺寸发出。这根条先推进自己的信号，所以忽略回调的宿主仍会看到本地页码移动——只在数据到达时才把 `current` 喂回来。快照是声明式的：示例里的标记只来自 `current`。

## PaginationButton

`PaginationButton` 是这根条各控件共享的按钮外壳：一个固定 28px 行内盒的 `div.hk-pagination-item`（`active` 时另加 `hk-pagination-active`），装着来自 `PaginationButtonContent` 的 `Arrow`、`Text` 或字面量「...」，除非 `disabled` 否则包在 `Glow` 里。它的 `glow_blur` / `glow_color` / `glow_intensity` 调那颗辉光。

本页没有它的标记示例，因为**一个 `rsx!` 块根本构不出它**：宏发出的逐字段形式需要 props 结构体上的 `Default`，而 `PaginationButtonProps` 只派生 `Clone, PartialEq, Props`，所以 `PaginationButton { … }` 会失败。在本仓自己的文档工作区里对着 `cargo build` 试过的三种写法，以及各自的结果：

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

直接调用是可用的，在 `rsx!` 之外——`PaginationButton(PaginationButtonProps { … })` 返回该元素——但围栏必须以 `rsx!` 为根结尾，所以文档示例展示不了它。手工迁移这段代码时，那次调用有两点值得知道：`onclick` 是裸的 `EventHandler<MouseEvent>`（不是本家族其他处理器那样的 `Option<…>`），所以写成 `onclick: event_handler(|_event: MouseEvent| ())`；而这根条本身**并不**使用本组件——`Pagination` 构建自己的 `button.hk-pagination-item` 元素，这正是这根条的控件是真正按钮、而本组件的盒子是 `div` 的原因。

<!-- api:start -->
## API

### Rust

**属性** — `Pagination`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**属性** — `PaginationButton`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## 无障碍

- 这根条的页面控件是真正的 `<button>` 元素，所以它们在 Tab 顺序里，Enter / Space 能激活它们；被禁用的箭头是真正禁用的，这会把它们移出 Tab 顺序并告诉屏幕阅读器它们不可用。（独立的 `PaginationButton` 若真被宿主使用，发出的却是一个带点击处理器的 `div`——没有角色，没有 Tab 停靠点。）
- 没有任何东西向辅助技术标明当前页：`hk-pagination-active` 只是一个类，也没有写任何 `aria-current="page"`（或 `aria-pressed`），所以被选中的页面与其他每个数字一样被播报。
- 这根条没有地标、没有列表、没有组角色，箭头也没有可访问名：按钮唯一的内容是一个既没有 `aria-label` 也没有 `title` 的 SVG 字形，所以屏幕阅读器在上一页与下一页处遇到的是无名按钮。
- 省略号按钮是装着点图标的 `<button>` 元素，同样没有名字；它们打开一个弹层，其内容（一个数字字段、一颗提交箭头、一行范围）坐在按钮名称之外。
- 尺寸选择器是原生 `<select>`，选项写成「`<n>` / page」；它没有关联的 `<label>`，所以该控件被播报时，除选项文本之外并不知道自己的用途。
- 总数读数是普通文本、没有标签，所以「51-100 of 250」被读成一串数字，而非某个总数的范围。

## 相关组件

- `HkCardList`——掌管行、总数、空状态与其分页器的 Vue 列表；是挂在零散行旁边那根条的替代品。
- [LoadMore](./load-more.md) 与 [InfiniteTail](./infinite-tail.md)——就地增长列表，而不是分页。
- [Cell](./cell.md) 与 [Table](./table.md)——分页器所驱动的行，以及它们当初为其编写的 Rust 表格。
- `ScrollProgressDock`——你在一个长列表里的位置，而不是你在第几页。
