---
title: 折疊面板
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse`（Vue）與 `Collapse`（Rust）是同一個元件的兩半：一個展開控制，把一塊宿主內容折在可點擊的頁首後面。一次呼叫渲染 `div.hk-collapse` → 一個 `div.hk-collapse-header`（一個文字雪佛龍加上內容）→ 一個 `div.hk-collapse-content`，其 `max-height` 與 `opacity` 在 `0` / `1000px` 與 `0` / `1` 之間做動畫。兩半取同樣的五欄位表面（`expanded`、`duration`、`animated`、`class`、`onExpand` / `on_expand`），圍著同樣的子內容，而兩半都對它做同樣兩件令人意外的事——子節點被渲染兩次，開啟旗標則是私有的。它是舊版對等的鏡像：它存在是為了讓 Rust 頁面與 Vue 頁面畫出同樣的折疊，而不是給新表面挑的。

- 新表面該伸手去拿的展開控制是 [HkExpansionPanel](./expansion-panel.md)：真正的按鈕頁首帶 `aria-expanded`、受控或可種下的展開狀態，以及永不裁切的 `grid-template-rows` 動畫。
- 折疊 JSON 負載是 [HkJsonTree](./json-tree.md)，它自己擁有逐列的展開／收合，而不是交給你一個折好的區塊。
- 列會各自打開的樹是 [TreeNode](./tree-node.md)——同一個年代的列級展開控制，自帶箭頭。


## 匯入

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## 頁首、雪佛龍與開啟旗標

頁首是一個 `div`，它的行內樣式讓它看起來可點（`cursor: pointer`、flex 列、8px 間距），而它的按壓會翻轉內部的開啟 signal，然後經由 `onExpand` / `on_expand` 回報**新**值。雪佛龍是 `span.hk-collapse-arrow` 裡的字面文字 `"›"`，關閉時旋轉 `0deg`、開啟時 `90deg`，旋轉時長取自 `duration`。

開啟旗標在兩半都是私有的：`expanded` **種下**它一次（Rust 是 `use_signal(|| props.expanded)`，Vue 是 `ref(props.expanded)`），之後沒有任何東西把 prop 讀回來。所以宿主可以設定初始狀態，卻無法從外面關閉一個群組、除了經由回呼無法知道使用者做了什麼，也無法讓幾個群組同步。想要手風琴的父層自己擁有狀態，而不用這個元件。

`animated: false` 移除過渡字串，但**不**移除開／關的差別：高度與不透明度仍會切換，只是瞬間切換。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

兩個群組都是靜止幀：`expanded: true` 種下開啟狀態，而快照裡沒有任何按壓被執行。

## 子節點，畫兩次

`children`——Vue 裡的預設插槽——在頁首插槽（`span.hk-collapse-header-content`）**以及**內容體（`div.hk-collapse-inner`）裡都會被渲染。只有一個文字子節點時，它碰巧讀得通：同樣的字出現一次作為頁首標題，再一次作為內容體。任何結構化內容都會讓區塊重複——每個控制項兩份、每個標題兩份、兩組 id——而頁首會隨內容體長大與縮小，所以收合的群組會把它的內容體文字當成自己的標題呈現。

兩半都沒有分開的頁首 prop，所以宿主無法傳「這裡一個標題、那裡一個內容體」。鏡像刻意保留這個形狀：改掉它會讓 `HkCollapse` 變成與 `Collapse` 不同的元件，而對等正是這個表面的重點。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

卡片把重複顯示得很明白：兩列的區塊出現一次作為頁首，一次作為內容體。

## 時序、夾制與兩份樣式表

`max-height` 是動畫通道，而開啟時它在兩半都硬寫在 `1000px`。比這更高的內容會被裁掉，而比這短得多的內容會在過渡的大部分時間裡看不見，因為高度在整個 `1000px` 上做動畫，而看得見的工是不透明度的爬升在做。`duration` 同時推動高度過渡、不透明度過渡與雪佛龍的旋轉；沒有緩動 prop，兩半都硬寫 `ease-in-out`。
自 2027-01-01 起（W289/W299），鏡像把披露控件渲染成原生 `<details>/<summary>`：構建出的靜態頁面無需任何執行時即可折疊/展開（含鍵盤），內容隨閉合的 `details` 原生隱藏；執行時宿主裡，summary 的點擊處理器會帶著新的開合狀態發出 `on_expand`。

兩半編譯的是同一份樣式表：Rust 的 `styles()` 消費 `HkCollapse.scss` 的內嵌鏡像——正是 Vue 半邊匯入的那份表——所以頁首內距、雪佛龍尺寸與其餘所有數值都按建構保持一致。舊有的靜態樣式表 `styles/components/collapse.scss` 曾畫出第三份、數值不同（`8px 12px` 內距、懸停與啟用底色、16px 的雪佛龍）的拷貝；它已隨這次接線退役。兩份樣式表都沒有收合類別的規則——關閉的樣子完全來自共用的 `.hk-collapse-content { opacity: 0 }` 基礎規則加上行內 `max-height: 0`，所以兩個狀態類別並不對稱，只有開啟那個會改變任何東西。

`class` 落在最外層的 `hk-collapse` 根上：Vue 在非空時把它接上，Rust 即使為空也連同一個字面空格把它格式化進去，所以宿主的皮膚在兩邊都仍得經由後代選擇器伸進去。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` 與 `duration: 0` 在靜止幀裡看起來一樣，在瀏覽器裡行為不同：前者整個丟掉過渡，後者則是穿過一個長度為零的過渡做動畫。

## 是鏡像，不是新的展開控制

Vue 函式庫曾經有一個 `HCollapse`，後來把它移除了：它的樣式表與 `max-height` 動畫從未達到標準，而 `packages/vue/src/index.ts` 的 barrel 裡仍留著這麼說的墓碑註解——連同「舊拼法不會回來」的決定。所以 `HkCollapse` 不是那個元件的復活：它是 Rust `Collapse` 逐欄位對映出來的鏡像，一個舊版對等表面，**沒有 `HCollapse` 別名**。想要展開控制的頁面應該打開 [HkExpansionPanel](./expansion-panel.md)：一個帶 `aria-expanded` 的 `<button>` 頁首、一個用網格軌而不是猜測的 `max-height` 做動畫的內容體、一個尾端動作插槽，以及一行副標題。

範例把兩者並排放。兩者都是折疊的群組；只有第二個會被播報、可用鍵盤操作，並且對高內容安全。

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## 無障礙

- **頁首是 `div`**，兩半都是，不是 `<button>` 也不是 `<summary>`：不可聚焦、沒有角色，而且完全無法用鍵盤操作。折疊一個群組的唯一方式是按壓指標。
- 沒有任何東西宣告開啟狀態：沒有 `aria-expanded`、沒有 `aria-controls`。雪佛龍是純 span 裡沒有標籤的文字 `›`，所以螢幕閱讀器無法分辨哪些群組是開的，並把那個字形讀成一個孤立的標點符號。
- 關閉群組的內容隨原生 `<details>` 整體退出無障礙樹（先前的 max-height: 0 與 opacity: 0 只是視覺隱藏——那時確實是缺陷）；可見性不再依賴透明度，也就沒有了「看不見卻仍被播報」的問題。
- 因為子節點也渲染在頁首，收合的群組會把它的內容體文字當成頁首標籤播報。
- `duration: 0` 與 `animated: false` 一點都不改變這些：缺少的鍵盤路徑不是時序問題。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

### Rust

**屬性** — `Collapse`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 相關元件

- [HkExpansionPanel](./expansion-panel.md) —— 新表面該用的展開控制。
- [HkJsonTree](./json-tree.md) —— 受支援的折疊檢視器，帶真正的 `role="tree"` 根。
- [TreeNode](./tree-node.md) —— 自帶箭頭的舊版列展開控制。
- [HkTree](./tree.md) —— 受支援的樹，自己擁有開與關，而不需要另外的展開元件。
- [HkSectionCard](./section-card.md) —— 不折疊的具名區段。
