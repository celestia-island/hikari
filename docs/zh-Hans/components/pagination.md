---
title: 分页
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination 分页

`HkPagination` 是页码条：上一页/下一页箭头、折叠后的页码序列（首页、围绕当前页的窗口、末页、以及每处被折叠页段的省略号），加上可选的总数读数与每页条数选择器。它的存在，是为了让生产端已知页数的分页列表不再借用「加载更多」尾巴，也让每个列表页展示同一种页码形态。

- 这是**受控**组件且不存储任何东西：`page` 进、每次请求原样经 `update:page`（与 `change` 事件）发出——不夹取、不留本地副本。页码由宿主拥有；忽略请求的宿主保持自己的页。
- `pageCount` 是宿主自己的除法，绝不在此推导：知道窗口大小与总数的生产端自己算好页数再下发。条渲染它被告知的值。
- 列表长度确实未知（信息流、持续增长的尾巴）时改用 [LoadMore](./load-more.md)——页码条需要权威的页数。

## 导入

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

Rust 形式是普通函数 `Pagination(PaginationProps { … })`；在 `rsx!` 里元素形式是 `Pagination { … }`，除 `page` / `page_count` 外每个属性都可省略。Vue 的 `update:page` + `change` 对应那里的单个 `on_page_change`，`size` 字符串则是 `PaginationSize` 枚举——`Small`、`Medium`（默认）、`Large`。

## 折叠的页码序列

序列显示第 1 页、围绕当前页的 `siblings` 宽窗口、第 `pageCount` 页，以及每处未列出页段被折叠位置的一个 `…` 标记。锚点始终承担两端：窗口里的页若就是端点，它就是锚点本身，方块绝不渲染两次。`siblings` 默认 `1`，让长序列保持五颗方块加两支箭头——用户一眼能数的形态。退化的 `pageCount`（`<= 1`）只渲染首页那一颗方块，没有省略号。

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## 总数读数与每页条数

`showTotal` 渲染本地化的「起–止 / 总数」一行，同时需要 `total` 与 `pageSize`——缺任何一个就不渲染，而不是印一个靠猜的分母。`showSizer` 渲染每页条数的 `<select>`，选项是既有默认列表（`10 / 20 / 50 / 100`），宿主用了列表之外的值时按序并入；一次选择发出 `update:pageSize` + `sizeChange`，由**宿主**重新推导 `pageCount`（条绝不重新做除法或夹取）。

## 把它接到页面上

条报告意图，页面拥有数据：把 `page` 放进 ref（或 surface 的数据模型），在 `change` 时重新查询，渲染查询返回的窗口。`disabled` 拒绝条上的每一个控件——箭头、方块、选择器——用于一份不许翻页的快照。

## 无障碍

- 条是带 `aria-label`（「分页」）的 `<nav>` 地标，读屏器叫得出它的名字，用户可以在长文档的多个页码条之间跳转。
- 当前方块携带 `aria-current="page"`——状态由按钮自己宣告，不靠外层包装。
- 两支箭头是带本地化 `aria-label`（「上一页」/「下一页」）的真按钮，在两端渲染 `disabled`；禁用的箭头从 Tab 序里跳过，而不是被当成损坏来宣告。
- `…` 标记是 `aria-hidden` 的 span：被折叠的页不是可触达的控件，省略号不是按钮——宣告它等于暗示一个不存在的能力。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**属性** — `Pagination`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## 相关组件
