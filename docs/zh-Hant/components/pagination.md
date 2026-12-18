---
title: 分頁
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination 分頁

`HkPagination` 是頁碼條：上一頁/下一頁箭頭、摺疊後的頁碼序列（首頁、圍繞當前頁的視窗、末頁、以及每處被摺疊頁段的刪節號），加上可選的總數讀數與每頁筆數選擇器。它的存在，是為了讓生產端已知頁數的分頁列表不再借用「載入更多」尾巴，也讓每個列表頁展示同一種頁碼形態。

- 這是**受控**元件且不儲存任何東西：`page` 進、每次請求原樣經 `update:page`（與 `change` 事件）發出——不夾取、不留本地副本。頁碼由宿主擁有；忽略請求的宿主保持自己的頁。
- `pageCount` 是宿主自己的除法，絕不在此推導：知道視窗大小與總數的生產端自己算好頁數再下發。條渲染它被告知的值。
- 列表長度確實未知（資料流、持續增長的尾巴）時改用 [LoadMore](./load-more.md)——頁碼條需要權威的頁數。

## 匯入

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

Rust 形式是普通函式 `Pagination(PaginationProps { … })`；在 `rsx!` 裡元素形式是 `Pagination { … }`，除 `page` / `page_count` 外每個屬性都可省略。Vue 的 `update:page` + `change` 對應那裡的單個 `on_page_change`，`size` 字串則是 `PaginationSize` 列舉——`Small`、`Medium`（預設）、`Large`。

## 摺疊的頁碼序列

序列顯示第 1 頁、圍繞當前頁的 `siblings` 寬視窗、第 `pageCount` 頁，以及每處未列出頁段被摺疊位置的一個 `…` 標記。錨點始終承擔兩端：視窗裡的頁若就是端點，它就是錨點本身，方塊絕不渲染兩次。`siblings` 預設 `1`，讓長序列保持五顆方塊加兩支箭頭——使用者一眼能數的形態。退化的 `pageCount`（`<= 1`）只渲染首頁那一顆方塊，沒有刪節號。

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

## 總數讀數與每頁筆數

`showTotal` 渲染在地化的「起–止 / 總數」一行，同時需要 `total` 與 `pageSize`——缺任何一個就不渲染，而不是印一個靠猜的分母。`showSizer` 渲染每頁筆數的 `<select>`，選項是既有預設清單（`10 / 20 / 50 / 100`），宿主用了清單之外的值時按序併入；一次選擇發出 `update:pageSize` + `sizeChange`，由**宿主**重新推導 `pageCount`（條絕不重新做除法或夾取）。

## 把它接到頁面上

條報告意圖，頁面擁有資料：把 `page` 放進 ref（或 surface 的資料模型），在 `change` 時重新查詢，渲染查詢回傳的視窗。`disabled` 拒絕條上的每一個控制項——箭頭、方塊、選擇器——用於一份不許翻頁的快照。

## 無障礙

- 條是帶 `aria-label`（「分頁」）的 `<nav>` 地標，讀屏器叫得出它的名字，使用者可以在長文件的多個頁碼條之間跳轉。
- 當前方塊攜帶 `aria-current="page"`——狀態由按鈕自己宣告，不靠外層包裝。
- 兩支箭頭是帶在地化 `aria-label`（「上一頁」/「下一頁」）的真按鈕，在兩端渲染 `disabled`；停用的箭頭從 Tab 序裡跳過，而不是被當成損壞來宣告。
- `…` 標記是 `aria-hidden` 的 span：被摺疊的頁不是可觸達的控制項，刪節號不是按鈕——宣告它等於暗示一個不存在的能力。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

| 事件 | 負載 |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**屬性** — `Pagination`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 相關元件
