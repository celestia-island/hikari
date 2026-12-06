---
title: 螢幕識別宿主
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost 螢幕識別宿主

`HkScreenIdentifyHost` 是回答「這是哪個螢幕？」的膠水：每個視窗掛載一次，應用任何部分都能要求一張大型編號卡在顯示器某個角落、蓋在所有東西之上閃現幾秒。它不擁有編號，也不擁有傳輸——應用決定螢幕如何彼此找到、每個帶什麼編號；hikari 擁有停留、倒數、層與卡片。

- 掛載一次，就在外殼外觀旁邊——不是每頁、不是每路由。第二個宿主會渲染第二張卡片。
- 它畫的卡片是 `HkScreenIdentifyCard`，那是呈現性的，呼叫方已經擁有負載與層時可直接掛載。請從任何地方經由螢幕識別 context 觸發閃現，而不是經由這個元件。
- 它停靠的層是環境 HUD，也就是 `AmbientLayer` 所擁有同一條帶；除了角落之外，宿主對那個層什麼都不選。

## 匯入

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

Vue 一側是 barrel 裡的真元件，加上狀態那一半的三件——`useScreenIdentify` 用於響應存取，`showScreenIdentify` / `dismissScreenIdentify` 用於任何模組都能做的命令式呼叫。Rust 一側在種類上不同：`ScreenIdentifyHost` 與 `ScreenIdentifyCard` 是 crate 根元件（不需要 `theme::` 路徑），而狀態那一半是一組自由函式——`show_screen_identify`、`dismiss_screen_identify`、`use_screen_identify`——由 `thread_local!` signal 而不是模組單例支撐，因為一頁就是一個視窗。

寫圍欄之前要知道的一件事：宿主在渲染時讀那個 signal，所以未被觸碰的頁面渲染**什麼都沒有**。靜態範例仍可藉由直接以負載掛載 `ScreenIdentifyCard` 來展示卡片，那就是下面第二節所做的。

## 掛載一次，以及它接合的兩半

宿主的整個工作就是渲染裡的一行：狀態不作用中就回傳空 vnode；否則在 `AmbientLayer` 裡渲染 `ScreenIdentifyCard`。它不決定任何政策——沒有傳輸、沒有編號、沒有應用規則。

`placement` 是卡片停靠的角落：`bottom-left`（預設座位）、`bottom-right`、`top-left`、`top-right`。那個值是*邏輯的*，所以在由右至左語言裡左右那一對鏡像，而上／下邊不動——「bottom-left」意指閱讀開始的那個角落，不是實體角落。`label` 是轉發給卡片的無障礙名稱覆寫；不設定時卡片從編號與選填的螢幕名稱組自己的本地化名稱。

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

卡片渲染成空，因為在全新行程裡沒有閃現在飛——那是正確的靜止狀態，不是壞掉的範例。契約的每一支（idle → show → tick → dismiss）都是 `ScreenIdentifyState` 上的純函式，所以宿主可以不必瀏覽器就單元測試自己的接線。

## 負載：編號、名稱與停留

請求帶著全機隊的 `number`（Rust 一側是字串——Vue 接受數字或字串，兩者都印）、選填的穩定 `name` 作為編號下方那一行，以及選填的 `duration_ms`。`None` 取三秒的預設停留；`Some(0)` 保持卡片開啟直到被關掉——那是宿主在卡片是確認提示而不是閃現時所想要的「沒有倒數，我自己關」模式。

停留經由共用的滾動數字印成**整秒**，所以超過九秒的值會裁掉十位：識別意在瞄一眼，而格式化器假設一位數餘數。在飛時再次呼叫 `show` 不會延長舊截止——它以新負載重啟閃現並遞增世代計數，所以在飛的計時器鏈注意到不符並停下，而不是與新的相爭。

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## 卡片本身，以及宿主所攜帶的執行期

`HkScreenIdentifyCard` 是每個宿主共用的視覺文法：一個受限於視窗區的大方塊配固定淺色表面與黑數字，所以標記從房間另一頭可讀、在每個主題裡看起來都一樣；數字是唯一響亮的元素，而選填的螢幕名稱與滾動倒數是角落徽章。大於零的 `seconds_left` 掛載倒數；零整個隱藏徽章。`placement` 與 `label` 的行為與宿主上一模一樣，因為宿主只是轉發它們。

**[D]** 狀態那一半是鏡像偏離 Vue 的地方，而那些偏離是 Rust 宿主必須據以行動的。Vue 排 `setTimeout` + `setInterval`；tairitsu 沒有元件作用域的計時器鉤子，所以鏡像經由世代計數排一條 `platform::set_timeout` 鏈，而跨過截止的那次 tick 就是結束閃現的那一次。Vue 的兩個缺陷是修掉而不是鏡像：一次 tick 可能清掉停留逾時並讓閃現永遠作用中，而一次 tick 可能早一帧畫出零餘數。保持開啟的閃現（`duration_ms: 0`）在兩個實作都不排鏈。無障礙名稱由 `hikari-i18n` key 而不是 Vue 的 i18n context 組出，而鏡像把 `screen_identify_host_content` 作為宿主整個決定的純函式暴露——idle 什麼都不渲染，作用中在環境層上渲染卡片。

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

這是閃現活著時宿主所畫的卡片：編號、下方穩定的名稱，以及徽章上的三秒。`countdown_key` 是共用翻轉註冊表所鍵的僅限鏡像身分——宿主組出編號加閃現世代，所以同一個數字的再次閃現從靜止槽開始；空值回落到只有編號，正如這裡。

卡片底下的環境層是讓標記存活的原因：它搭 HUD 帶，那條帶畫在每個彈出層之上（含對話框遮罩），而它讓自己的指標事件關閉，所以卡片永不擋住點擊。卡片帶 `role="status"` 與無障礙名稱；層刻意不帶標籤，因為一個裝飾性宿主的第二個地標只會增加噪音。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**屬性** — `ScreenIdentifyHost`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## 無障礙

- 卡片是 `role="status"`，`aria-label` 由編號與選填名稱組出——「Screen 3」或「Screen 3, Studio left」——或有傳 `label` prop 時由它。編號 span 與名稱 span 是那個具名狀態區域裡的純文字。
- 倒數徽章是 `aria-hidden`：秒數是視覺節奏提示，不是螢幕閱讀器需要的資訊，而在狀態區域上播報變動中的數字只會是噪音。所以停留是被感覺的，不是被讀的。
- 卡片上沒有東西可聚焦，而它上方的環境層對指標無作用，所以閃現永不搶焦點，也永不攔截按壓。那就是為什麼 `dismissScreenIdentify` 以程式化路徑存在，而不是按鈕。
- 因為宿主在 idle 時什麼都不渲染，狀態區域只在閃現活著時出現在無障礙樹裡——那是 `role="status"` 節點該有的禮貌播報行為，而不是一個永久的空區域。
- 放置值是邏輯的，所以在由右至左語言下鏡像；上／下邊不動。在同一角落附近放置其他外觀的宿主，應該用同樣的邏輯座位。

## 相關元件

- [AmbientLayer](./ambient-layer.md) —— 宿主停靠卡片的 HUD 帶，也是擁有「畫在每個彈出層之上（含對話框遮罩）」的元件。
