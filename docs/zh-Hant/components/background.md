---
title: Background 背景
icon: paintbrush-vertical
component:
  layer: layer2
  group: motion
  order: 210
  rust: Background
---

# Background 背景

`Background` 是 Rust crate 的滿視窗區漸層層：一個固定在視窗背後、位於所有內容之後的 `div.hk-background`，畫出中心會漂移、兩個顏色會呼吸的徑向漸層。在瀏覽器裡，一個動畫迴圈每一幀改寫漸層的自訂屬性；在瀏覽器之外，它渲染帶樣式表回落漸層的空固定層。

本頁記載的是一個**舊版遷移表面**。`Background` 在元件頁存在之前就落腳在 Rust crate 裡，而設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkBackground`，所以 Vue barrel 裡沒有任何東西匯出它。記載它是為了讓已經掛載它的宿主繼續運作，也為了讓替代品有一個已言明的契約；請把它的形狀當成已凍結，而不是頁面外觀的既定樣式。

- 它**完全沒有視覺 props**——唯一的欄位是 `children`，而它把子節點渲染在固定層**裡面**，而不是放在它們後面。所有視覺都來自主題與瀏覽器動畫迴圈。
- 它是環境背景，不是卡片或面板：裡面沒有任何東西可互動，它坐在 `z-index: -1` 且 `pointer-events: none`，所以它永遠接不到點擊。
- 另一個僅限 Rust 的環境效果是 [Glow](./glow.md)——環繞單一子節點的聚光燈，而不是整頁的場。

## 匯入

```rust
use hikari_components::*;          // Background, BackgroundComponent
use hikari_components::prelude::*; // BackgroundProps, rsx!, VNode
```

`Background` 是普通函式 `Background(BackgroundProps { … })`；在 `rsx!` 裡唯一的欄位可以省略（`children` 預設為空元素）。`BackgroundProps` 在 prelude 裡，所以結構名與元素形式就是頁面所需的全部。

## 這一層與它的子節點

元件只建一個節點：裡面放 `children` 的 `div.hk-background`。兩種建置的渲染就這些——僅瀏覽器的部分是副作用，不是標記。

`children` 值得自己的警告。樣式表把這一層設成四邊 `position: fixed`、`z-index: -1` 且 `pointer-events: none`，所以當成子節點傳進去的任何東西，都畫在**一個可穿透、在所有東西之後的盒子裡**：放進去的真控制項在瀏覽器裡點不到，儘管在快照裡渲染得完美。實務上這個場要嘛空著用，要嘛只用本該無作用的裝飾。

靜態漸層是樣式表自己的回落——一個以 `--bg-center-x` / `--bg-center-y`（預設 `50%` / `50%`）為中心的徑向漸層，顏色在 `--bg-color-1`（預設淺灰）與 `--bg-color-2`（預設淡粉）之間，`background` 上有 `0.1s` 的 ease-out 過渡。

```hikari rust
rsx! {
    Background {
        children: rsx! {
            div { style: "position:relative;z-index:1;padding:24px",
                h1 { "Celestia" }
                p { "Content in front of the fixed gradient layer." }
            }
        },
    }
}
```

快照是樣式表的**回落**狀態：沒有行內自訂屬性的固定層，因為寫入它們的動畫迴圈只存在於瀏覽器。那是誠實的靜止幀——讀者在任何一幀執行之前看到的漸層，也是宿主在沒有時鐘的目標上看到的同一個漸層。

## 瀏覽器建置每一幀做什麼

在 `wasm32-unknown-unknown` 上，元件註冊一個效果，啟動 `requestAnimationFrame` 迴圈，而迴圈每一幀改寫這一層上的四個自訂屬性：

- `--bg-center-x` / `--bg-center-y` —— 漸層的中心，繞著中點半徑 20% 的圓移動，**週期 60 秒**；
- `--bg-color-1` / `--bg-color-2` —— 兩個顏色，其飽和度與明度由正弦在 **4 秒**週期內調變（±5%），這就是「呼吸」。

兩個顏色從頁面主題中挑選，讀取最近 `.hk-theme-provider` 上的 `data-theme`；沒有提供者（或沒有屬性）時用預設調色板——預設主題用淺色調，`tairitsu` 用深色墨與靛藍的一對。漸層顏色刻意在迴圈裡行內定義，所以元件不依賴任何選擇啟用的顏色集合。

這個迴圈有兩個性質對宿主有關係：

- **它是用類別、不是用手柄找這一層的。** 迴圈在文件裡查詢 `.<background class>`，並動畫**第一個**符合的。所以一頁上的兩個 `Background` 實例，驅動與動畫的是同一個元素，不是兩個。
- **迴圈是按掛載的，而它的清理沒有被保留。** 效果建了一個停止閉包，幀回呼在每幀開頭檢查它，但卸載時沒有任何東西呼叫它，所以迴圈會一直跑到它找到的那一層離開文件為止。
- **顏色繞過了主題註冊表。** `BackgroundComponent` 與其他每個鏡像一樣實作 `StyledComponent`，但迴圈從不經過主題 context——它每幀從 DOM 重讀 `data-theme`，找不到時回落到預設調色板。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Background {}
        div { style: "position:relative;z-index:1;padding:16px",
            p { "The layer above carries no content; the loop paints it." }
        }
    }
}
```

**空的** `Background` 才是正常呼叫，而靜止幀正好顯示它貢獻了什麼：`hk-background` 類別、固定盒與回落漸層。中心的漂移與顏色的呼吸是逐幀的寫入，快照不會執行——快照是靜止的，而這個元件整個可見行為就是動態。

## 為什麼它是舊版，以及該用什麼取代

- **視覺住在 JavaScript 裡。** 顏色、位置與呼吸全是僅 wasm 迴圈的逐幀行內寫入；伺服器渲染、原生目標或快照只得到回落漸層。替代品應該只用 CSS 得到同樣效果（自訂屬性上幾個 `@keyframes`），好讓每個目標一致。
- **它擁有整份文件。** `z-index: -1` 的 `position: fixed` 是頁面層級的決定，不是元件層級的，而對已經畫自己背景的宿主是不可見的。若頁面外殼擁有背景，就不要再在它底下加第二層。
- **這個動態沒有退出。** 樣式表裡沒有 `prefers-reduced-motion` 規則，也沒有動畫開關規則，而迴圈在瀏覽器裡無條件執行；見無障礙一節。
- **若只要靜態背景**，用頁面外殼自己的表面色，或宿主樣式表裡的 CSS 漸層。這個元件買不到三行 CSS 買不到的東西，還得付出每幀一個計時器的代價。

<!-- api:start -->
## API

### Rust

**屬性** — `Background`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 這一層**不**以任何有意義的方式存在於無障礙樹裡：它沒有自己的文字、沒有角色、沒有名稱，唯一的內容就是宿主放進 `children` 的東西。不要往裡面放任何資訊。
- `pointer-events: none` 與 `z-index: -1` 讓它不擋任何控制項的路，所以它不增加自己的指標目標。這帶來兩個警告：子內容繼承可穿透，除非它自己重新啟用 `pointer-events`；而子節點即使坐在頁面背後，仍保留它們的 Tab 停靠點——所以放進 `children` 的控制項哪裡都點不到，卻仍可聚焦，兩頭都糟。
- **這個漸層是持續動態，沒有 reduced-motion 退出。** 樣式表沒有宣告 `prefers-reduced-motion` 規則，而迴圈不管偏好都會執行，所以要求減少動態的讀者仍會得到漂移的中心與呼吸的顏色。若在你出貨的表面上這件事要緊，請在宿主樣式表裡放一條 `@media (prefers-reduced-motion: reduce)` 規則把 `--bg-center-x` / `--bg-center-y` 釘住（並接受迴圈仍會一直寫它們），或者不要掛載這個元件。
- 顏色是背景唯一貢獻的通道，而它不帶狀態——沒有任何東西被播報，也沒有任何東西被色調暗示。

## 相關元件

- [Glow](./glow.md) —— 另一個僅限 Rust 的環境效果，環繞單一子節點的聚光燈。
- [Crossfade](./crossfade.md) —— Rust 鏡像的不透明度交換，用於內容變更而不是背景。
- [PaneHolder](./pane-holder.md) —— 保持掛載、帶樣式表宣告顯現的面板，是持續背景的鏡像樣式。
- [ListTransition](./list-transition.md) —— 鏡像的清單編排，若看起來像氛圍的東西其實是列在變。
