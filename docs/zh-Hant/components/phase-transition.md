---
title: PhaseTransition 相位過渡
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition 相位過渡

`HkPhaseTransition` 是狀態機交換：給它一個帶 `type` 的 `state` 物件，它就在 `mode="out-in"` 的過渡裡渲染以該型別命名的插槽，key 是型別加上狀態其餘部分。它是「這個表面有具名相位、每個相位有自己的標記」的較小、較舊原語——載入、空、錯誤、完成。

- 當相位已是封閉的插槽集合、每個相位的標記獨立撰寫時用它。變更是帶位移的短淡出（`out-in`：舊相位在新相位抵達之前離開），一次一個相位。
- 它**不是** [Crossfade](./crossfade.md) 的同一個工具。那個把兩代留在同一格並以純不透明度溶解；這一個為插槽定 key，並在兩者之間跑淡出加 `translateY` 的離開拍。若不需要裁切任何東西、也不想要空拍，Crossfade 是現代的選擇。
- 它沒有自己的尺寸編排——盒子跟隨相位自己的內容。盒子必須形變的交換是 [TransitionContainer](./transition-container.md)。

## 匯入

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` 是普通函式 `PhaseTransition(PhaseTransitionProps { … })`；在 `rsx!` 裡每個 prop 都可以省略——相位名稱與摘要預設空字串，`content` 也是，那會渲染包著空無的包裝。`phase_transition_key` 是建過渡 key 的公開輔助項，所以宿主可以在元件之外釘住同樣的 key 推導。

## 相位、插槽與 key

`state` 是 `{ type, ... }`。元件查找名為 `state.type` 的插槽並以整個 state 作為它的參數渲染；插槽不存在時它渲染 `null`——沒有包裝，沒有錯誤。渲染出的內容包在 `div.hk-phase-content` 裡，而包裝的 key 是 `state.type` 加上其他欄位的 JSON 摘要，所以相位變更會重新為節點定 key，而同一個相位內不相關欄位的變更也會重新定 key。

因為樹是 `<Transition name="hk-phase" mode="out-in" appear>`，第一個相位在掛載時淡入（這裡 `appear` 是無條件的），變更先跑離開相位的 leave 再跑進來相位的 enter，而樣式表的曲線刻意不對稱：兩個方向都很快（0.15 秒），`hk-phase-enter-from` 在 `translateY(8px)`，`hk-phase-leave-to` 在 `translateY(-8px)`。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**快照是靜止幀：淡出與位移不在其中。** Rust 卡片畫出進來相位在兩拍之間的樣貌——`hk-phase-content` 包裝存在、持有 `key`、並帶相位自己的內容；`hk-phase-*` 類別與它們之間的 `translateY` 屬於正在執行過渡的執行期，而快照不執行。按鈕列在快照裡同樣是無作用裝飾：快照從不執行點擊。

## Rust 鏡像帶什麼與不帶什麼

鏡像是**改編**，而它的檔頭這麼說。三件事依構造不同：

- **沒有具名插槽。** tairitsu rsx 沒有插槽註冊表，所以呼叫方把作用中相位的內容當 `content`（元素）傳入，而不是當幾個插槽之一。相位的名稱仍得到 `phase` prop，因為它是 key 的一部分。
- **key 摘要是呼叫方的。** Vue 在內部算 `type + JSON.stringify(entries)`。鏡像沒有執行期 JSON 反射，所以宿主傳 `detail`——它對同樣的 non-`type` 欄位自己的摘要——而鏡像以 `phase + ":" + detail` 定 key，`detail` 為空時只以 `phase`。那是 `phase_transition_key` 做的事，也是為什麼兩種形態**即使 DOM 完全相同，key 也不是逐位元相同**。
- **沒有過渡驅動器。** `tairitsu` 沒有 `<Transition>` 機制，所以樣式表的 `.hk-phase-enter-active` / `-leave-active` 類別在 Rust 裡沒有自動驅動器：key 變更時包裝就**重新掛載**，而想要淡入的宿主必須自己套那些類別。CSS 在兩種形態仍被編譯並出貨，所以樣式表相符，縱使行為不同。

元件在兩種形態也從不阻擋內容：相位依構造互斥，所以沒有堆疊，也沒有死副本。那是這個較舊原語**比溶解家族簡單**的唯一地方——代价是離開拍。

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

上面兩張卡片就是 key 摘要的重點：同樣的 `type`、不同的其他欄位，因此**兩個不同的 key** 與兩次獨立交換，而不是一個相位被默默編輯。Vue 範例從另一側展示同樣的事——`attempt` 欄位是 state 的一部分，所以每次失敗都重新進入錯誤相位並重播它的淡入。在靜止幀裡兩張 Rust 卡片無法分辨；差別由 `div.hk-phase-content` 裡的 key 承載，不是像素。

## 減少動態與樣式表

樣式表在 `prefers-reduced-motion: reduce` 下保留不透明度交叉淡入，並在兩側丟掉 `translateY` 位移，把兩軌都縮短到 `--duration-fast`。宿主的全域 `html[data-css-animations="0"]` 開關由宿主自己的主題樣式表處理，它像其他每個過渡一樣釘住這些——媒體區塊是為從未接上開關的宿主而存在。在 Rust 形態裡除非宿主套類別，這些都不跑，所以減少動態的 Rust 宿主就是無動態地重新掛載。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**屬性** — `PhaseTransition`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## 無障礙

- 相位互斥而交換是 `out-in`，所以任何時刻樹裡都沒有兩個相位可達：沒有過期副本可讀，也沒有鬼影裡的焦點陷阱。代價是 leave 與 enter 之間的那一拍，期間該區域短暫空著。
- 什麼都不被播報。`div.hk-phase-content` 沒有角色也沒有即時區域行為，所以從 `loading` 到 `error` 的相位變更對螢幕閱讀器不可見，除非錯誤相位自己的標記帶訊息而宿主在旁邊放即時區域。
- 焦點沒有被管理：離開相位裡聚焦的控制項隨它卸載，焦點落到 `body`。若讀者原本在舊相位裡工作，請先把焦點移進進來的相位。
- **缺少插槽什麼都不渲染**——沒有包裝，沒有回落。在 Vue 裡那是沉默的空區域，所以請為狀態機可能產生的每個 `type` 保留插槽，或確保未知相位是刻意的空白。在 Rust 裡沒有插槽可漏：`content` 就是宿主傳的任何東西，省略時是同樣的空白。
- 減少動態下交換是縮短、無位移的淡入；內容仍改變狀態，而僅重新掛載的 Rust 形態立即改變。

## 相關元件

- [Crossfade](./crossfade.md) —— 同位置、純不透明度、沒有離開拍的溶解；這個元件多數用途的現代替代品。
- [TransitionContainer](./transition-container.md) —— 盒子被量測並形變的內容交換。
- [ListTransition](./list-transition.md) —— 帶 key 的列，當「相位」其實是成員會變的清單時。
- [PaneHolder](./pane-holder.md) —— 當相位必須保持掛載而不是被交換時。
