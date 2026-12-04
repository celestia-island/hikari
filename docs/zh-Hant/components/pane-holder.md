---
title: PaneHolder 面板保持器
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder 面板保持器

`HkPaneHolder` 是**保持掛載**的面板槽：每個面板都留在樹裡，而保持器切換的是可達性而不是交換內容。非作用中的面板是 `display: none`——離開版面、無作用、輔助技術讀不到——但它的元件實例、它的狀態與它的 watcher 全都活著；作用中那個帶著一次性不透明度顯現回到流裡。

- 對帶 key 的溶解原語服務不了的內容用它：未保存的編輯器狀態住在元件裡的**草稿 store**、重建太貴的畫布或 WebGL 舞台、不能拔掉的 socket。[Crossfade](./crossfade.md) 與 [TransitionContainer](./transition-container.md) 靠改 key 交換，所以離開的那一代在交換完成時**卸載**——對上述任何一種都正好是錯的。
- `active` 是**布林，不是 key**：一個保持器就是一個面板。標籤頁表面為每個持續面板渲染一個保持器，就在它已有的普通面板插槽旁邊。
- 顯現是 `--duration-normal` 的純不透明度，與溶解語言相符——永不位移——而且**沒有離開動畫**：出去的面板就直接隱藏，因為它通常正被進來的普通面板蓋住，而那個面板自己的溶解才是看得見的交換。

## 匯入

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` 是普通函式 `PaneHolder(PaneHolderProps { … })`；在 `rsx!` 裡每個 prop 都可以省略——`active` 預設 `false`，所以沒有 props 的保持器渲染隱藏的面板，那正是非作用中面板的保持器該有的樣子。Vue 的 `active` 沒有預設：它是必填 Boolean，所以沒有它的 `<HkPaneHolder>` 是型別錯誤而不是隱藏的面板。`PaneHolderTag` 在 `hikari_components`，不在 prelude。

## 作用中、非作用中，以及什麼保持存活

元件在插槽周圍渲染 `<Tag class="hk-pane-holder" data-active={active || undefined}>`。那個屬性是**存在**標記，不是布林旗標：作用中時它被寫出（`data-active`——鏡像是 `"true"`，Vue 是裸屬性），非作用中時完全不被寫出，因為樣式表的規則是鍵在 `[data-active]` 上，而 `data-active="false"` 會配到它們並顯示面板。

其餘交給樣式表：`.hk-pane-holder` 是 `display: none`，而 `[data-active]` 把它切到 `display: block` 並加上一次性的 `hk-pane-holder-in` 不透明度動畫。兩個分支都不卸載任何東西——鏡像明確聲明它**不**擁有任何狀態（沒有本機 signal、沒有註冊表、沒有 DOM 寫入），因為保持存活的不可變式完全在宿主的樹加上樣式表那兩條規則裡。

`tag` 選宿主元素。Vue 自己的型別允許 `"div"` 與 `"section"`（預設 `div`）；鏡像把那變成封閉列舉 `PaneHolderTag::Div` / `::Section`，所以任意的元素名永不意外被渲染。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**快照展示兩個分支，那就是整個契約。** 第一個保持器帶 `data-active` 並讀作可見；第二個沒有 `data-active` 且是 `display: none`——但它的標記、它的內容、因而它已掛載的實例全都還在。不透明度顯現是快照唯一帶不了的部分：那是樣式表在作用中保持器上的動畫，在屬性落下時由執行環境驅動，而靜止幀就是它安定的狀態。

## 切換，以及樣式表的兩個退出

顯現是**樣式表裡宣告的動畫**，不是行內時長——所以與 [TransitionContainer](./transition-container.md) 的形變不同，媒體查詢與全域開關都能到達它，而兩者都不需要在元件裡寫任何程式碼：

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` 整個移除動畫；
- `prefers-reduced-motion: reduce` 把它縮短到 `--duration-fast`（0.15 秒）。

所以鏡像完全不帶 reduced-motion prop：樣式表在兩種形態是同一個檔案，而在宿主文件上同樣兩項事實下行為完全相同。

兩個較小的不對稱，都在 Rust 上是加法的：`class` 是接在 `.hk-pane-holder` 之後的明確 prop（Vue 經由屬性穿透合併它，順序相同），而兩種形態都沒有 `style` prop。標籤列舉取代 Vue 的字串轉型，所以 `PaneHolderTag::from_name` 回傳 `Option`，而從設定讀標籤的宿主必須處理 `None` 而不是信任字串。

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

`class` 落在元件自己的類別**之後**（`hk-pane-holder draft-pane`），所以宿主規則能重新瞄準一個實例而不必分叉樣式表；在 Rust 那是明確的 `class` prop，在 Vue 那是穿透到根的普通屬性。

## 它不是什麼

- **不是延遲掛載。** 兩種語言都渲染兩個分支：非作用中的保持器仍會建出它插槽的元素樹。*建構*很贵（不只是版面很贵）的面板，應該由宿主延遲掛載並在備妥後交給保持器。
- **不是捲動容器。** 保持器自己不捲動也不保存捲動位置；`display: none` 會丟掉它裡面任何東西的捲動偏移，所以必須記住讀者位置的用得自己儲存並還原。
- **不是展開控制。** 沒有觸發器、沒有展開狀態、也沒有與控制項的關聯——宿主的標籤條（例如關掉 `renderPanels` 的 [Tabs](./tabs.md)，或它自己的按鈕）擁有那個選擇並設定 `active`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**屬性** — `PaneHolder`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 非作用中的面板**離開無障礙樹**——`display: none` 把它從盒樹、因而從 a11y 樹移除——而它的狀態存活。那正是溶解原語給不了的組合：對讀者隱藏，對應用存活。
- 面板變成作用中時什麼都不被播報：沒有即時區域、沒有 `aria-selected`、沒有螢幕閱讀器會說出的狀態屬性。切換它的標籤條或按鈕擁有那個工作，而面板自己的標題該說出讀者現在在看什麼。
- 焦點**不**移動，也**不**被鎖：非作用中面板裡的焦點隨隱藏的子樹一起丟失，所以從面板裡面切換的宿主應該先移出焦點——溶解家族出於同樣理由所要求的同樣小心。
- 傳到宿主的 `class` 或其他屬性落在可見容器上；宿主不該對之後打算啟用的保持器放 `aria-hidden`，因為樣式表的 `display: none` 已經移除它，而明確的 `aria-hidden="false"` 也無法撤銷那件事。
- 減少動態與全域動畫開關完全在樣式表裡處理（顯現是 `@keyframes` 動畫，不是行內時長），所以保持器對選擇退出的讀者永不動畫，兩種語言皆然。

## 相關元件

- [Crossfade](./crossfade.md) —— 帶 key 的溶解，用於離開舞台時*應該*卸載的面板。
- [TransitionContainer](./transition-container.md) —— 量測形變，當交換改變容器盒子時。
- [DirectionalSwap](./directional-swap.md) —— 方向性面板位移，也帶 key，因此也卸載。
- [Tabs](./tabs.md) —— 通常選擇哪個保持器作用中的條。
- [ListTransition](./list-transition.md) —— 許多帶 key 的列而不是少數持續面板。
