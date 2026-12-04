---
title: PersistentToastGroup 常駐提示組
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup 常駐提示組

`HkPersistentToastGroup` 是外觀列上那一排 [PersistentToast](./persistent-toast.md) 晶片：它依呼叫方順序渲染前 `maxVisible` 個子節點，並把其餘收合成被動的「+N」計數。它不擁有自己的狀態或計時器——每個晶片保有它的細節卡與自己的生命。

- 當一條列只放得下一兩個狀態晶片、而頁面同時承載更多條件時用它（三個任務載入中、幾個上游故障）。
- 溢出計數器是**被動文字**：它不是按鈕，也不開啟任何東西。想讓被藏起來的晶片可達的宿主，得把它們放到別處（一個狀態彈出層、一個詳情頁）——這一組不會做。
- 一個晶片、沒有溢出，就是單純的 [PersistentToast](./persistent-toast.md)；這個包裝只有在計數可能超過預算時才值得存在。

## 匯入

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

Vue 元件以 `HkPersistentToastGroup` 以及 `HPersistentToastGroup` 匯出。Rust 形態是 `PersistentToastGroup(PersistentToastGroupProps { … })`。

群組裡帶 `detail` 卡的晶片，在 `PortalProvider` 之外會 panic：卡片的開啟路徑呼叫 `use_portal()`，而它對提供者的 context 做 `expect()`。這裡的圍欄展示沒有卡的晶片。請給互動晶片一個提供者祖先：真正的宿主在根上掛一次真實的 `PortalProvider` 提供者，所以真實程式碼裡任何之下的晶片都繼承那個 context。那個提供者沒有可在這裡的圍欄裡寫出的 props 結構（見 [PortalProvider](./portal-provider.md)）。

## 切片與計數器

`maxVisible` 預設 `3`。切分就是那行算術：`visible = children.slice(0, Math.max(0, props.maxVisible))`、`extra = children.length - visible.length`，而計數器只在 `extra > 0` 時渲染。預算 `0` 藏起每個晶片並把它們全數計入。被藏起來的子節點是**卸載**的，不只是隱藏：它們的懸停卡與計時器是自己的狀態、隨 vnode 死去，所以重新進入視窗的晶片從頭開始。

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

三個晶片、預算兩個：兩張卡片都顯示載入中晶片、警告晶片與 **+1**。第三個晶片不在文件裡——它的卡永不可能開啟，所以也沒有東西可懸停。

## 鏡像抄不了什麼

> **Rust 差異，於原始碼中宣告。** Vue 取預設插槽的 vnode；Rust 元件沒有插槽，所以晶片以 `items: Vec<Element>` 到達。那個改變在兩處看得見：群組搆不進子節點去讀或改寫它，而空項目仍**計入**溢出——Vue 在切片之前濾掉註解 vnode，所以請只傳真晶片。「卸載」的另一半（拆掉被藏晶片的實例）也消失，因為這裡切片就是全部的淘汰。

Rust 一側也把算術匯出為 `persistent_toast_group_split(total, max_visible) -> (usize, usize)`，並把預設預算匯出為 `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`，所以自己的版面需要同樣數字的宿主可以問，而不必重新推導。Vue 的預設只從 prop 宣告讀取。

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

預設預算三個裡的兩個晶片：沒有計數器，只有圖示與標籤。Rust 卡片是 Vue 卡片所渲染的同一張靜止圖——這一組除了 `span.hk-persistent-toast-group` 之外不加自己的外觀。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**屬性** — `PersistentToastGroup`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 群組本身不帶角色，也不帶即時區域：它是版面 `span`。每個晶片保有自己的 `role="status"` + `aria-live="polite"`，所以可見晶片上的標籤變更仍只播報一次。
- 「+N」計數器是純文字，且**不**作為更新被播報——晶片消失在溢出裡會默默改變計數。若計數要緊，請把它放進列自己的文字或宿主擁有的即時區域。
- 隱藏晶片把它們從無障礙樹與 Tab 順序兩處移除，因為它們是卸載而不是視覺裁切。
- 群組不加 Tab 停靠點；裡面唯一可聚焦的東西就是互動晶片本身。

## 相關元件

- [PersistentToast](./persistent-toast.md) —— 這一列所排列的晶片。
- [Toast](./toast.md) —— 瞬時角落堆疊，當狀態不屬於某條列時。
- [BlockingToast](./blocking-toast.md) —— 等待回答的提示。
