---
title: DirectionalSwap 定向切換
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap 定向切換

`HkDirectionalSwap` 是方向感知的內容交換：面板從一邊滑入，同時朝另一邊交叉淡出，所以動態說的是讀者往**前**還是往**後**去了。它是步驟流程、精靈、新手引導輪播與原始碼／預覽切換所用的詞彙。

- 當切換有*方向*時用它。若內容變更沒有方向，[Crossfade](./crossfade.md) 才是正確的原語——而且是刻意的：它的契約是「純不透明度，從不用 transform」，每個既有消費者都依賴這一點，所以位移住在這第二個元件裡，而不是那一個的某個 prop。
- 與溶解一樣，它把兩代疊在同一個網格格裡，所以整段交換期間那格保持**較高**那一代的高度，表面永遠不會在動畫中途塌掉。不同高度面板之間的切換，仍會在交換開始與結束的那一幀猛跳；選擇啟用的 `animateHeight` 就是答案，見下方。
- 這個元件**僅限 Vue**：`packages/components/src` 沒有 `DirectionalSwap`，所以 Rust 宿主沒有它的鏡像。最接近的 Rust 選項是 [Crossfade](./crossfade.md) 的溶解與 [TransitionContainer](./transition-container.md) 的量測形變。

## 匯入

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` 是元件；`resolveSwapDirection` 與 `SwapDirection` 是它旁邊的具名匯出。`resolveSwapDirection(order, previous, next)` 把宿主自己的序列變成 `"forward"` / `"back"`：比較兩個 key 在 `order` 中的位置，只有當下一個坐得更前面時才回去。任一邊的未知位置解析成**向前**，所以不是步驟的切換（一個標籤頁、一個模式開關）仍得到一個一致、可重複的方向，而不是在兩個方向之間閃爍。

## 方向、軸與位移

`direction` 是資料，不是宿主得記住的類別：向前從尾端邊進來、從起點邊離開，向後則相反，而選擇以 `data-direction` 到達宿主根上的 DOM。`axis`（預設 `horizontal`，堆疊表面用 `vertical`）以 `data-axis` 上去，而幾何由樣式表——不是元件——擁有：每個軸一套規則，所以水平與垂直共用同一對自訂屬性。

RTL 又把水平的詞彙鏡像一次：在 `[dir="rtl"]` 下，向前在螢幕上走另一個方向，那正是「讀者往前走了」在由右至左版面中的意思。

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` 是交換長度，單位毫秒（家族預設 300），`travel` 是位移距離，單位像素（預設 24——刻意很小：是位置的變化，不是整頁滑動）。兩者都以行內自訂屬性寫到宿主上（`--hk-swap-duration`、`--hk-swap-travel`），樣式表的規則與高度補間就是這樣讀同一個時鐘。上面第二個切換展示 `axis="vertical"` 配 `travel={12}`，一個不同軸上的 `back` 切換與較短的位移；方向與軸屬性是預覽以資料展示的部分，而位移本身是預覽留不住的動畫。

## 高度、選擇啟用的高度補間，與 swap 事件

網格保證一件事，而它有代價：那格在整段交換期間保持**較高**那一代，所以不同高度面板之間的切換會猛跳——交換開始那一刻變高，結束那一幀變矮。`animateHeight`（選擇啟用，預設關閉）正好軟化這一點：包裝會凍結在進來的副本插入之前的高度，以與位移相同的時長與緩動補間到進來那代**自己**的高度，並在進入安定且不再有任何離開副本之後釋放回 `auto`。

這個補間對宿主有兩項假設：宿主不在 `.hk-dswap-item` 上釘住 `height` / `min-height`（讀取會把項目拉直，釘住會壞掉它——請給面板、也就是該項目的子節點定尺寸），而宿主是 border-box，沒有自己的內距或框線（讀取是 `getBoundingClientRect` 的數字，寫進 `height`）。機制是圍著兩次寫入的強制版面三明治，**任何地方都沒有動畫幀**——受幀閘控的目標寫入會在背景分頁裡餓死。

交換安定之後觸發 `swap`，帶 `{ key, previous, direction }`，好讓宿主能把它同一套詞彙交給它的捲動器與焦點管理。

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

範例刻意把方向留在宿主一側——那是契約——方法是把前一個 key 記在當前 key 旁邊，並把兩者交給 `resolveSwapDirection`；安定之後的那行顯示 `swap` 負載帶了什麼。**本頁兩個範例都沒有 Rust 圍欄**，也不可能有：`packages/components/src` 沒有 `DirectionalSwap`，所以沒有 Rust 形態可渲染，也沒有靜止幀可畫——Rust 那一欄對這個元件唯一的答案是 [Crossfade](./crossfade.md) 的溶解與 [TransitionContainer](./transition-container.md) 的形變。

## 離開的副本是死內容，而減少動態仍保留淡出

離開的副本在交換期間被標為 `inert` + `aria-hidden`（若離開被取消則還原），所以凍結的面板副本永遠不會留在 Tab 順序或螢幕閱讀器的虛擬游標可及之處，而樣式表為滑鼠讓它 `pointer-events: none`。樣式表也保住網格表達不了的那一件事——`overflow: clip`——所以比縮小中的盒子更高的面板會滑出去，而不是溢出來。

在 `prefers-reduced-motion: reduce` 下，淡出保留而位移被拿掉：元件為該次交換把 `--hk-swap-travel` 歸零，媒體查詢把兩條 `transform` 規則設為 `none`，而高度補間整個跳過（零時長是「猛跳」偏好，不是壞掉的補間）。讀取**每次交換**都發生，所以工作階段中途改變的作業系統設定會在下一次交換被尊重。宿主的全域 `html[data-css-animations="0"]` 開關行為相同。

Vue 受 rAF 閘控的 `<Transition>` 會像圍著 [Crossfade](./crossfade.md) 那樣卡住，所以這個元件帶同樣形狀的停滯看門狗：視窗在凍結的離開項目上過期之後，項目被掃掉、明確的高度（若有補間上膛）被釋放、包裝被丟掉，從此 key 同步套用。`disabled` 是那個逃生口的手動版本。更快的後續切換會中斷正在跑的補間，而不是重啟它：補間停在中間狀態、下一次交換從那裡重新凍結，所以看不到跳動。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## 無障礙

- 交換不由任何東西宣告：讀者到達的是進來面板的內容，但沒有即時區域觸發，也沒有名稱改變。若讀者必須知道「你移動到第三步了」，請在面板自己的標題或宿主的狀態行裡說。
- 焦點**不會**替你移動，而離開的副本是 inert，所以在離開面板裡聚焦的控制項會在屬性落下的那一刻失去焦點。請在改 `swapKey` 之前把焦點移到進來的面板；`swap` 事件是交換已安定的時刻，不是焦點該移動的時刻。
- 減少動態拿掉位移但保留淡出，因為位移是動態敏感讀者要求免除的部分，而淡出仍承載狀態的變更。高度補間在同一個偏好下被跳過：在那裡猛跳**就是** reduced-motion 的契約。
- 宿主元素帶 `data-direction` / `data-axis` 作為資料。沒有任何東西靠它們取得意義；它們是樣式鉤子，不是無障礙描述。
- `disabled` 渲染沒有過渡類別的裸項目，所以交換是同步的，內容永遠不會停在不透明度 0 等一個不會跑的動畫。

## 相關元件

- [Crossfade](./crossfade.md) —— 無位移的同位置溶解，也是這個元件幾何的 Rust 鏡像對應物。
- [TransitionContainer](./transition-container.md) —— 量測盒子形變，當交換改變的是容器尺寸而不只是內容時。
- [ListTransition](./list-transition.md) —— 帶 key 的清單手足，用於列而不是單一面板。
- [PaneHolder](./pane-holder.md) —— 用於必須在另一面上屏時保持掛載的面板，那是這個帶 key 的交換做不到的。
