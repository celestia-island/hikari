---
title: Crossfade 交叉淡入
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade 交叉淡入

`HkCrossfade` 是同位置溶解：舊內容淡出、新內容淡入，就地發生。它渲染一個單格網格，每一代都佔用同一格，所以兩者在交換期間以相同幾何堆疊——中間沒有空拍、沒有並排重排，而依內容定尺寸的宿主在離開完成之前，一直跟兩者中較高的那個同高。

- 只要一個 key 命名「舞台上的是什麼」、而變更該讀成一次溶解就用它：檢視或模式切換、認證卡片在畫面之間前進、設定面板。改 `swapKey` 就執行交換；渲染同一個值什麼都不會發生。
- 交換是**純不透明度，從不用 transform**。那是它的消費者所依賴的契約，因此也是 [DirectionalSwap](./directional-swap.md) 作為獨立元件存在、而不是這裡一個 prop 的原因，以及高度變化的交換需要 [TransitionContainer](./transition-container.md)（它包住這個元件並在它周圍編排盒子形變）的原因。
- 若某個面板必須在另一個上屏時**保持掛載**（草稿 store、畫布、socket），溶解就是錯的工具：請改用 [PaneHolder](./pane-holder.md)。

## 匯入

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` 是普通函式 `Crossfade(CrossfadeProps { … })`；在 `rsx!` 裡元素形式是 `Crossfade { … }`，每個 prop 都可以省略。Vue 形態的預設插槽是 Rust 裡必填的 `children` 欄位，而鏡像需要一個 Vue 沒有的欄位——`previous`，凍結的離開世代——因為快照無法像 Vue 的 `<Transition>` 那樣留住自己的子節點來擷取子樹。

## 溶解，以及快照能展示它的哪一部分

一次交換是在預設模式的 `<Transition>` 裡，一個項目身分（`swapKey`）被另一個取代，且**沒有 `mode`**——那個省略就是整個元件：`out-in` 會把一段空的離開放回兩代之間，而 `in-out` 會疊兩份全不透明的副本。項目包裝是單純的 `div.hk-crossfade-item`，帶 `data-crossfade-key`，兩側都以 ease-out 曲線跑 `--duration-normal`，而離開的副本在交換期間也會丟掉指標事件並被標為 `inert` / `aria-hidden`。

`appear` 會對掛載時就在場的項目做溶解；它預設關閉，因為首次繪製——外殼、還原的檢視——永遠不該有動畫。`tag` 選擇宿主元素（預設 `div`），在 Vue 裡原樣套用；鏡像把空字串落回 `div`，所以壞掉的元素名永遠不會被渲染。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**快照是靜止幀，溶解本身不在其中。** 上面的 Rust 圍欄畫出交換的一刻——兩代都在格裡，凍結的那一代在進來的那一代底下——而會把這兩張靜止圖從不透明度 1 帶到 0 與 0 帶到 1 的動畫由宿主執行環境驅動，從不由快照驅動：快照渲染標記，它不執行過渡。`appear` 的掛載溶解，以及下面所述的進入排序，也是同樣道理；Rust 那一欄能釘住的，正好是某一相位下 DOM 裡可觀察到的東西。上面的卡片裡，第一個交叉淡入的第二代停在 `enter-from`（不透明度 0），而被保留的那一代停在 `leave-from`，第二個交叉淡入是 `disabled` 路徑：一個裸項目，沒有鬼影。

## 受控相位（Rust）對上 Transition 鉤子（Vue）

Vue 從它受 rAF 閘控的 `<Transition>` 引擎驅動這個元件：`beforeEnter` / `beforeLeave` 上膛回報過渡視窗與交換停滯看門狗，`afterLeave` 結案它們，而離開的副本在出去的路上被標為 inert。tairitsu 沒有過渡鉤子，所以鏡像把那個生命週期變成**受控的 `phase` prop**，讓宿主當時鐘：

- `enter` —— 剛剛上膛的交換：兩代都停在各自的 `*-from` 狀態。
- `entering` —— 並行溶解正在跑：進來的在 `*-enter-to`，保留的離開在 `*-leave-to`。
- `leaving` —— 交換的尾巴：只有離開的那一代仍在動畫。
- `idle` —— 沒有東西在飛：完全沒有過渡類別。

鏡像對這些狀態的類別表，與 Vue 的 Transition 所寫的 `hk-crossfade-*` 類別是同一組，所以樣式表不需要第二種方言。另外兩個 props 重現 Vue 自己走的路徑：`suppressed` 是宿主的看門狗判決（Vue 內部的 `suppress`），而 `disabled` / `suppressed` 都會**裸**渲染進來的世代——沒有過渡類別、沒有鬼影——那正是 Vue 的降級渲染路徑。

**`previous` 由宿主驅動，那是這個元件最大的差異。** Vue 的 `<Transition>` 讓舊的渲染子樹保持掛載直到 `afterLeave`；鏡像無法快照子樹，所以宿主把凍結的世代作為 `previous` 加上 `previous_key` 傳入，並在離開結案時清掉兩者。鬼影只在相位不是 `idle` 且兩個 key 不同時存在（翻回同一個 key，或空／缺席的 previous key，什麼都不留）——而因為缺席的 `previous` 元素仍會渲染一個**空盒**，溶解幾何在只留了 key 的宿主上也活得住。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

兩張卡片是同一元件相鄰兩個狀態的靜止圖：第一張是已安定的世代，第二張是交換的前幀。Vue 一側的 `appear` 與 Rust 一側掛載時的 `phase: Idle` 是同一句話——「現在在這裡的內容不是以動畫進來的」。鏡像完全沒有 `appear`：受控宿主以從 `Enter` 開始而不是 `Idle` 來表達掛載溶解，這就是為什麼這個 prop 不在它的表裡，而不是被忽略。

## 進入排序與停滯看門狗

`enterDelay`（毫秒，預設 `0`）把**進入**那一側停在不透明度 0 一拍，之後才開始淡入，所以高度變化的交換可以先讓舊內容淡出，等盒子就緒之後再淡入新內容。套用的延遲不是執行期樣式：它以 `--hk-crossfade-enter-delay` 自訂屬性搭在宿主上，樣式表的進入規則在其簡寫 `transition` 之後讀它。這個 prop 本身只**加寬元件自己的預算**——看門狗與回報過渡視窗——以涵蓋最壞情況的保持。[TransitionContainer](./transition-container.md) 才是真正驅動它的元件。

安全故事的另一半是交換停滯看門狗：預算是 `450ms`（`CROSSFADE_WATCHDOG_MS`）加上非負的 `enterDelay`，高於溶解任何健康的完成。若引擎卡住（rAF 凍結，所以離開的項目永遠卸不了載），掃描會剝掉凍結的類別、移除過期的項目，並切換到同步渲染，直到下一次 `swapKey` 重新上膛 Transition。

在移植宿主之前值得知道的兩個不對稱：

- **延遲屬性的設法不同。** Vue 從外部在**祖先**上設 `--hk-crossfade-enter-delay`，而且每次交換之後必須把它重設為 `0ms`，否則插槽裡巢狀的交叉淡入會繼承整整一拍過期值。鏡像在**自己的根上、由 `enter_delay`** 宣告這個屬性——巢狀的交叉淡入接著限定自己的保持，而只有宿主的外層值經由繼承到達它。
- **看門狗是資料，不是計時器。** 在 Rust 裡，`crossfade_watchdog_budget_ms`、`crossfade_watchdog_should_remove`（凍結的離開類別**且**項目 key 已不再是作用中那個）與 `crossfade_retains_previous` 就是預算、掃描判斷與保留規則；跑它們的時鐘歸宿主。

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` 把 `--hk-crossfade-enter-delay:300ms` 寫到鏡像自己的根上，並把它的預算加寬到 `750ms`——靜止幀是**前幀**：進來的內容在格裡，被 `-enter-from` 畫成透明，等保持到期。非有限值的夾限是刻意的：`NaN` / 無限大讀作沒有保持，所以壞掉的數字永遠不會把內容停在畫面外。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**屬性** — `Crossfade`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 離開的世代是死內容，會從 Tab 順序**與**無障礙樹兩邊被拿掉：溶解期間 `inert` 加上 `aria-hidden="true"`。沒有這個，螢幕閱讀器會在整個交換期間走過該面板的過期副本，而一次 Tab 可能落在即將消失的副本裡。
- **代價是焦點。** 在離開項目裡聚焦的控制項，會在 `inert` 落下的那一刻被瀏覽器弄失焦——比卸載早了整整一個 `--duration`。要換掉使用者正在操作的區域的宿主，應該**先**移動焦點，再改 `swapKey`。
- **減少動態保留溶解但縮短它**：在 `prefers-reduced-motion: reduce` 下兩條過渡規則都回落到 `--duration-fast`（0.15 秒）。淡入不帶位移，這就是為什麼交換被保留而不是移除。驅動全域 `html[data-css-animations="0"]` 開關的宿主，會在自己的主題樣式表裡釘住每個過渡；這個元件不為它加變體。
- 宿主元素預設是普通 `<div>`，不帶角色、不帶名稱、不帶即時語意——若讀者依賴聽到它，請自己播報「檢視已變更」。元件裡沒有任何東西可聚焦：Tab 停靠點完全屬於插槽內容。
- `disabled` 與看門狗的 `suppressed` 路徑渲染沒有過渡類別的裸項目，所以不存在內容在等動畫時看不見的狀態。

## 相關元件

- [DirectionalSwap](./directional-swap.md) —— 同樣的單格幾何加上方向感知的位移；僅限 Vue。
- [TransitionContainer](./transition-container.md) —— 包在量測寬高形變裡的這個溶解，用於盒子會變的交換。
- [ListTransition](./list-transition.md) —— 帶 key 的清單手足：列進入、離開並收合空隙。
- [PhaseTransition](./phase-transition.md) —— 較舊的逐狀態插槽交換，帶一個 `out-in` 拍與固定淡入。
- [PaneHolder](./pane-holder.md) —— 面板必須保持掛載而不是交換時的替代方案。
- [Glow](./glow.md) 與 [Background](./background.md) —— 僅限 Rust 的環境效果：活在任何內容交換之外的動態。
