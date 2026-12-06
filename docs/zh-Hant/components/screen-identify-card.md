---
title: 螢幕識別卡片
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard 螢幕識別卡片

`HkScreenIdentifyCard` 是回答「這是哪個螢幕？」的大型編號卡：一個帶黑色數字的大方塊、下方選填的螢幕名稱，以及角落一個滾動倒數徽章。它屬於螢幕識別家族，其宿主（[ScreenIdentifyHost](./screen-identify.md)）把它掛在環境 HUD 層上；卡片本身是呈現性的，只畫它被給的東西。

- 只有當呼叫方已經同時擁有宿主通常提供的兩半——payload／倒數狀態與它停靠的層——才直接掛載它。否則掛載一次宿主，並經由螢幕識別 context 觸發閃現。
- 卡片刻意防主題：固定淺色表面加黑數字，所以貼在一面顯示器牆上的數字在每個主題裡讀起來都一樣，而且從房間另一頭就認得出來。
- 陳述連線而不是螢幕身分的小狀態藥丸是 `StatusPill`——不同家族，不同工作。

## 匯入

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` 是 Vue barrel 為這張卡片的預設匯出（連同 `ScreenIdentifyPlacement` 型別）；宿主再匯出同一個模組。在 Rust 一側 `ScreenIdentifyCard` 與 `ScreenIdentifyCardProps` 都是 **crate 根**——沒有 `theme::` 路徑，不需要額外匯入，因為卡片的 props 在 prelude 裡。`rsx!` 區塊拼法對它有效，不像這個批次別處的 `theme::` 鏡像：

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

這裡的範例用明確呼叫形式（`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`），因為它們把卡片包在有尺寸的容器裡，而呼叫形式讓輔助函式的回傳型別明顯。

## 數字、名稱與標籤

`number` 是必填的，也是卡片大聲喊的東西：慣例上是全機隊 1 起算的螢幕編號，不過任何短標籤都行。Rust 鏡像把它當 `String` 取，因為卡片只印它——Vue 接受數字或字串，而兩者印法相同。`name` 是印在下方、穩定的螢幕名稱（視窗標籤、房間名、使用者標題）；空或缺席時那一行不渲染。

`label` 覆寫組出的無障礙名稱。不設定時，卡片從編號、以及名稱存在時從名稱組出：本地化的「Screen {number}」或「Screen {number}, {name}」句子。想要不同措辭的宿主——詞序不同的語言——應該傳 `label`，而不是重新為句子設定樣式。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

同一張卡片的三種形狀：只有編號、編號加名稱，以及組出的句子會笨拙地命名螢幕時所用的明確標籤。中間那張的名稱行讓站在機器前的人讀得懂編號；編號則讓房間另一頭的人讀得懂。

## 倒數徽章與角落

`secondsLeft`（Vue）／`seconds_left`（鏡像）是整個倒數契約：大於零就在角落掛滾動數字徽章，零或缺席整個隱藏它。停留本身沒有 prop——卡片不擁有計時器，它渲染狀態那一半算出的數字。那讓卡片能在靜態快照裡使用，也讓計時不必瀏覽器就可測試。

`placement` 放置卡片：`bottom-left`（預設）、`bottom-right`、`top-left`、`top-right`。那個值是邏輯的而不是實體的，所以由右至左語言會鏡像左右那一對，而上／下邊留在原處；樣式表為水平那一對鍵 `inset-inline-*`、為垂直那一對鍵 `top` / `bottom`。在 Rust 一側 `countdown_key` 是僅限鏡像的 prop：它是共用翻轉註冊表所鍵的身分，所以同一個數字的再次閃現從靜止槽開始，而不是從前一次閃現動畫下來。空值回落到只有編號。

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

四個角落中的兩個，各剩兩秒。每張卡片所帶的 `data-placement` 屬性是樣式表鍵角落幾何的依據，所以值與可見位置不會漂移。

## 依契約純呈現，以及宿主的工作

卡片什麼都不擁有：它畫被交來的編號、名稱與秒數然後結束。所有讓識別*感覺*像識別的東西——停留、滴答、自動關閉、第二次請求時重啟、讓卡片保持在視窗之上的層——都屬於狀態那一半與宿主。那個分割讓同一張卡片能在靜態文件預覽、測試與 live 應用裡使用，而沒有任何行為分支。

**[D]** 鏡像經由 crate 自己的數字元件傳遞倒數，因此以同樣方式命名它生成的 DOM；它無法重現的是 Vue 免費得到的重新掛載——那正是 `countdown_key` 存在的原因。無障礙標籤由 `hikari-i18n` key（`components.hk.screenIdentify.label` / `labelNamed`）組出，並做與 Vue 相同的 `{number}` / `{name}` 替換，而非空的 `label` 在兩個實作都勝出。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

零秒卡片是保持開啟的狀態（請求裡的 `duration_ms: 0`），徽章缺席因為沒有停留可倒數；卡片留到宿主關掉它。兩個實作渲染的正是這個。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**屬性** — `ScreenIdentifyCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## 無障礙

- 卡片是 `role="status"`，由組出的句子命名——「Screen 7」或「Screen 7, Studio left」——或由明確的 `label` 命名。`role="status"` 是禮貌的即時區域，所以編號在卡片出現時被播報，而不是只在有東西被聚焦時。
- 倒數徽章在 `aria-hidden` 的 span 裡：它每次滴答都變，而播報一個滴答的數字會埋掉唯一要緊的那一次播報。停留是要被感覺的，不是被讀的。
- 卡片不暴露任何可聚焦元素或點擊目標。需要它消失的使用者依靠停留結束或宿主的 `dismissScreenIdentify`；刻意沒有關閉按鈕可 Tab 過去。
- 名稱行是具名區域裡的純文字，不是第二個名稱——所以螢幕閱讀器聽到一句話，而不是一個數字後面跟著一個無標籤片段。
- 放置是邏輯的（感知行內起點），所以播報的位置不變，而視覺角落鏡像；在同一角落放置兄弟外觀的宿主，應該用同樣的邏輯值。

## 相關元件

- [ScreenIdentifyHost](./screen-identify.md) —— 把這張卡片掛在環境 HUD 層上、並擁有停留、倒數與觸發通道的元件。
