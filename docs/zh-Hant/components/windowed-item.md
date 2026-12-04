---
title: WindowedItem 視窗化項目
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem 視窗化項目

`HkWindowedItem` 是虛擬化清單的一個項目：一個包裝，項目在捲動視窗內時渲染它的內容，在外時保留項目的**空間**而不渲染內容。那個保留盒就是整個把戲——內容離開視窗時捲動長度永不塌陷，所以使用者拖曳時捲動條不抖、頁面不重排——而包裝兩種情況都不可見，所以它能配任何項目標記。

- 包裝渲染**一個**項目。清單、它的捲動根與哪些項目存在歸宿主；這個元件只回答「這個項目現在該不該畫它的子節點」。
- 在 Vue 裡答案來自捲動視窗 context 與項目自己的幾何。在 Rust 裡答案是你傳的 `in_window` prop，同樣的算術以純函式匯出。那個不對稱是第三節的主題。
- 使用者到達底部時**長大**的清單是 [InfiniteTail](./infinite-tail.md)，不是這個：尾部附加真列而永不交換內容。視窗化清單有捲動條可信賴的固定長度。
- 在 Vue 裡發布捲動視窗 context 的容器是 [ScrollContainer](./scroll-container.md) 的 `windowed` 模式。

## 匯入

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

Rust 形態是普通函式 `WindowedItem(WindowedItemProps { … })`；在 `rsx!` 裡元素形式是 `WindowedItem { … }`，而除了 `children`（它自己的 `Default` 是空元素）每個 prop 都可以省略。Vue 的 `as` 在 Rust 拼作 `tag`——`as` 是 Rust 關鍵字，與其他鏡像所套的同樣改名——而 `itemKey`、`estimatedHeight`、`overscanScreens` 變成 `item_key`、`estimated_height`、`overscan_screens`。

## 兩支：真內容與保留盒

根元素永遠帶兩個 data 屬性：`data-state`（`"real"` 或 `"placeholder"`）與 `data-windowed-key`（項目的身分，宿主沒給時缺席）。真那支渲染預設插槽且**不帶**行內樣式。佔位那支渲染插槽的*缺席*：完全沒有子節點、`aria-hidden="true"`、以及一條保留高度的行內宣告——宿主量過項目時是 `measuredHeight`，在那之前是 `estimatedHeight`（預設 96）。

樣式表讓那個盒子無作用且透明：`pointer-events: none` 與透明背景，所以它既不接收按壓也不畫在表面之上。它在版面裡仍是真盒子，那正是讓捲動長度穩定的東西。

`as`（Rust `tag`）選元素——預設 `div`、`ul` 裡是 `li`、文章清單是 `article`。包裝除 `display: block` 與 `break-inside: avoid` 之外不加外觀，所以項目自己的標記擁有全部視覺結構。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

捲動視窗 context 之外包裝永遠取真那支——Vue 把缺少 context 當成「沒有東西可判斷」，而 Rust 鏡像的 `in_window: None` 意義相同——所以單獨的裸 `HkWindowedItem` 是純包裝。那就是為什麼第一個範例渲染得就像沒有包裝的項目。

## 誰決定視窗

Vue 裡包裝自己決定——但只在捲動視窗 context 裡，那是頁面把清單放進 `windowed` 捲動容器所發布的。掛載時它讀那個 context（捲動根與預設 overscan），以繪製矩形對 `clientHeight` 判斷項目是否在根的一個 overscan 螢幕內——以根的繪製縮放縮放緩衝，因為縮放或縮放過的根讓矩形比排版高度更大——然後用 `IntersectionObserver` 保持答案活著，其 `root` 是捲動根、其 `rootMargin` 是 overscan——作為根自身盒子上下的百分比 `Math.round(overscan * 100)%`，好讓它隨容器縮放而不是假設螢幕高度。項目重新進入時它重新量高度，讓保留盒跟隨真盒。

overscan 解析順序是項目上的 `overscanScreens`，然後 context 的值，然後一個螢幕。縮放算術與 margin 字串由 Rust 鏡像匯出為 `windowed_item_overscan_scale` / `windowed_item_in_buffer` 與 `windowed_item_root_margin`，所以跑自己觀察器的宿主能精確重現判定。

Rust 鏡像兩半都跑不了——vdom 沒有 DOM 生命週期——所以成員資格是**受控 prop**：`in_window: Some(true)` 渲染真那支、`Some(false)` 保留盒、`None` 無條件渲染真那支（Vue 的無 context 情形）。`measured_height` 同樣是持宿主最後一次正讀數的 prop；鏡像不夾限它，因為夾限會默默與盒子所保留的高度不一致。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` 是鏡像唯一永不到達 DOM 的 prop：它是宿主自己的觀察器——與 `windowed_item_in_buffer`——所消費的數字。在 Vue 裡它改為到達觀察器的 margin。上面兩個範例都解析到真那支（鏡像預設 `in_window: None`），因為那是靜態渲染展示得了的那一支。

## 靜止帧

視窗化清單由運動定義：使用者捲動時列離開視窗而它們的盒子留下。快照沒有捲動、沒有相對尾端的視窗區、也沒有觀察器，所以**本頁每個範例都渲染真那支**——佔位那支是靜態渲染唯一展示不了的東西。要在快照裡讀保留盒，請在 Rust 明確驅動 `in_window: Some(false)`（或掛載 Vue 元件但不放進 `windowed` 捲動容器並接受真那支）；屬性是 `data-state="placeholder"`、`aria-hidden="true"` 與單一條 `height:` 宣告。

**[D]** 有兩個僅限鏡像的 props 正是為此存在：`offset_top` 在保留高度旁蓋上 `top:{V}px`，給絕對定位視窗化列的宿主——Vue 把定位完全留給宿主的流，而這個檔案無法發明一個。`offset_top: None` 時 style 屬性與 Vue 逐位元相同。而 `class` 是鏡像對 Vue 自動合併進根的類別的拼法，接在 `hk-windowed-item` 之後。

視窗化清單的項目是宿主關注：這個元件渲染一個項目，而迴圈、keys 與總長是頁面的。Vue 一側的捲動視窗提供者（由 [ScrollContainer](./scroll-container.md) 的 `windowed` 模式發布）沒有 Rust 對應件：那裡捲動根歸宿主，而 overscan 以每個項目的 prop 到達。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**屬性** — `WindowedItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 真那支是沒有自己角色的普通內容，所以項目的語意來自 `as` 所命名的元素與宿主放進去的東西。`as="li"` 包裝的 `ul` 是真清單；它們的 `div` 堆疊不是。
- 佔位那支是 `aria-hidden="true"` 且對指標無作用：螢幕閱讀器永不會遇到空盒，指標也永不按到一個。保留高度只是版面——輔助技術得不到使用者往下多遠的任何資訊，那是正確的，因為那裡沒有內容。
- 這裡沒有東西管理焦點。把項目捲出視窗會把它的內容從 DOM 移除，所以持有聚焦元素的項目不得被允許離開——請讓聚焦項目留在 overscan 內，或在視窗移過它之前把焦點移到穩定的控制項。
- 佔位沒有無障礙名稱也沒有即時區域角色；想播報「顯示第 21 到 40 列」的清單用它自己的狀態文字說，而不是經由這些包裝。
- 因為佔位盡可能保留實測高度而不是估計高度，鍵盤或螢幕閱讀器使用者所移動的捲動條保持穩定——偏很遠的估計把捲動變成跳動，那先是可用性問題才是視覺問題。

## 相關元件

- [InfiniteTail](./infinite-tail.md) —— 以真列長大的清單，帶骨架佔位與結束註記。
- [ScrollContainer](./scroll-container.md) —— 在 Vue 裡發布捲動視窗 context 的容器；它的 `mode="windowed"` 與 `overscanScreens` 是這個包裝所讀的。
- [CardList](./card-list.md) —— 非虛擬化的清單表面，用於短到能整份交付的清單。
- [Skeleton](./skeleton.md) —— 佔位原子，當保留應該看起來像載入而不是像空空間時。
- [Table](./table.md) —— 表格手足，當視窗化資料是欄而不是一欄項目時。
