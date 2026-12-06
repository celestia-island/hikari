---
title: 除錯浮窗
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat 除錯浮窗

`HkDebugFloat` 是除錯讀數的上游、與面板無關的家——FPS、tick 計數器、快取統計——這些讀數否則會漏進產品外觀裡。它是一個視窗區固定的視窗，宿主掛載**一次**，並經由預設插槽餵入任意內容，直接 teleport 到 `<body>`。

那個 teleport 目標是刻意的：視窗去 `document.body`，**不是** `#hk-overlay-root`。除錯覆蓋層不是功能彈出層——它不得加入 popup manager 的 z 帶、滾動鎖或圍欄層疊空間——所以它以 `--hk-z-debug-float`（預設 80000）繪出，高於每一階內容外觀，並嚴格低於 90000 的覆蓋根。使用者開啟的每個對話框、輕提示與提示仍然勝過它。

- **DebugFloat 僅限 Vue。** 沒有 Rust 對應件：`packages/components/src` 沒有 `DebugFloat` 的 `#[component]`，prelude 也沒有 `DebugFloatProps`。想要除錯 HUD 的 wasip2 宿主自己建固定面板——這個元件的重點正是伺服器端快照無法表達的指標與視窗區行為（拖曳、懸停讓位、點擊穿透）。
- 應該帶角色、麵包屑與滾動鎖的**功能**彈出層是 `Popover` / `Modal`；那些屬於 `#hk-overlay-root`。
- 屬於產品外觀、停在頁面或畫布上的停靠列是 `DockBar`；除錯讀數必須能整個消失。
- 長篇日誌屬於 [LogWindow](./log-window.md)；這個視窗是給少數幾個即時數字用的。

## 匯入

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

barrel 把元件匯出為 `HkDebugFloat`，外加它消費的三個型別：`HkDebugFloatCorner`（錨定角落）、`HkDebugFloatSection`（`{ key, label }`）與 `HkDebugFloatPersisted`（localStorage 記錄）。本頁沒有 `rust` 列，因為 Rust 一側沒有東西可匯入。

## 外觀、角落與寬度

`chrome` 選擇視窗的皮膚。`"header"`（預設）是經典標題列：一個帶標題 span 的拖曳把手，以及除非 `closable={false}` 的關閉 ×。`"none"` 是裸 HUD——完全沒有標題列，整個內容體都是拖曳把手，而關閉控制項與分區晶片移到一個釘在視窗角落、懸停才顯現的覆蓋層裡。

`position` 把視窗錨在視窗區的一個角落（預設 `bottom-right`），`offset` 像素的呼吸空間；`width` 要嘛是像素數（預設 280），要嘛是字串 `"auto"`，後者以 `max-content` 把視窗尺寸配到內容，並帶視窗區護欄，好讓長的等寬行——GPU 適配器字串、完整的百分位列——永遠不會被座位裁掉。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

視窗被 teleport 到 `<body>`，所以預覽顯示它釘在*預覽框架*視窗區的角落，而不是行內在卡片裡——那是元件照設計運作，不是版面壞掉。關掉它，如果設了 `persistKey`，它會連同它的持久記錄一起消失。

## 懸停讓位、拖曳與點擊穿透鎖

懸停視窗會把它淡到 `hoverOpacity`（預設 0.45，約 150ms 的純不透明度過渡），好讓它底下的頁面仍可讀；離開時恢復全不透明度。拖曳時它保持不透明——在抓取中途淡掉會藏起手裡握著的東西。淡出住在內層 `[data-el="fade"]` 卡片上，不在根上，所以那個子樹之外的懸停外觀在內容變暗時仍清晰可讀。

拖曳是指標捕獲的，並夾限在視窗區內（`clampDebugFloatPosition`），而按在 `button`、`a`、`input`、`select` 或 `textarea` 上的按壓永遠不會開始拖曳。抓取到的位置會存進視窗自己的樣式，並完全覆寫角落錨點。

`interactive={false}` 是點擊穿透鎖：視窗暫停**所有**自己的指標可負擔性——懸停讓位、拖曳、關閉、覆蓋顯現——並畫 `pointer-events: none`，所以指標會穿透到它所量測的頁面。宿主標上 `data-hk-debug-float-pointer` 的子樹保持 `pointer-events: auto`，那正是鎖住的 HUD 裡恰好有一個解鎖控制項仍活著的方式。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

上面那個無標題的 HUD 展示了鎖這套慣用法的兩半：視窗本身是裸內容體（沒有標題列，任何地方都能拖），而唯一標了 `data-hk-debug-float-pointer` 的 `<button>`，是宿主之後從自己狀態把 `interactive` 翻成 false 時仍可點的控制項。`width="auto"` 把座位尺寸配到最長的那一行。

## 分區、持久化與關閉

傳 `sections`（`{ key, label }[]`）會把內容體從預設插槽切換成每個分區一個同 key 的插槽，並在懸停外觀裡給每個分區一個帶 `aria-pressed` 的切換晶片。插槽缺席的分區完全不渲染——連空包裝都沒有——所以晶片清單與渲染清單可能不同。可見性可由 `visibleSections`（**可見** key 的清單）加上 `update:visibleSections` 控制；不受控時，內部狀態記的是**隱藏**的 key，而切換時依分區順序重寫，好讓持久化保持確定。

有了 `persistKey`，開啟狀態、拖曳後的位置與隱藏的分區會經由 `localStorage` 在 `hk-debug-float:<persistKey>` 下往返，並在重新掛載時還原。持久記錄刻意存隱藏的 key，好讓之後加入 `sections` 的分區預設可見。`open` 可以用 `v-model:open`；使用 `defaultOpen` 時，持久值勝出。

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

這裡 `visibleSections` 是受控的，且起始為 `["perf"]`，所以只有 Perf 晶片是按下的、只有它的插槽會畫；按「Cache」發出的是下一個推導出的清單，而不是改動 prop。拿掉 `v-model`，同樣的切換就改以 `hk-debug-float:docs-example` 持久化。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## 無障礙

- 視窗是 `role="group"`，由 `aria-label` 命名——那是 `title` prop 或本地化的「DEBUG」回落。護欄在 `aria-label` 上，不在角色上：空的 `title` 仍讓元素帶 `role="group"`，所以視窗變成一個**無名群組**。群組不是地標，也不增加 Tab 停靠點，所以實際代價很小——但請還是傳一個標題；「DEBUG」是很好的預設，而空名稱永遠不會更好。
- 分區晶片是真正的 `<button type="button">` 元素，帶 `aria-pressed={on}`；按下狀態*不會*也寫進文字，所以輔助技術播報「Perf, toggle button, pressed」，宿主不必在標籤裡重複狀態。
- 關閉控制項是 `HIconButton`，它唯一的名稱來自 i18n key `hikari::alert.close`（「Close」）的 `aria-label`，而字形是 `aria-hidden`。有標題與無標題的關閉共用那個名稱，所以兩個關閉永遠不會同時出現，也永遠不會相撞。
- 懸停外觀——分區晶片與無標題的關閉——在懸停、拖曳中、以及**鍵盤 focus-within** 時顯現。最後那種情況正是讓無標題 HUD 不必指標也到得了的原因：Tab 進視窗會帶起覆蓋層，而裡面的控制項變成可見且可聚焦。
- 卡片本身不是滾動區、地標或即時區域。會變的數字（tick 計數器）只有在宿主標記它時才會被播報；元件任何地方都不加 `aria-live`。
- 拖曳是純指標的。視窗沒有鍵盤移動或縮放，而持久化的位置意味著鍵盤使用者從上一次指標拖曳留下的地方開始——把除錯 HUD 當成一等表面出貨的宿主，應該也在內容體裡提供重設或「貼回角落」控制項。
- `interactive={false}` 時整個視窗離開指標的觸及範圍，但不離開鍵盤的：標了 `data-hk-debug-float-pointer` 的子樹仍可 Tab 到達。那是預期的解鎖路徑，也是為什麼鎖標記該放在真控制項上而不是包裝上。

## 相關元件

- [LogWindow](./log-window.md) —— 帶標籤頁的日誌檢視器，當除錯資料長過少數幾個即時數字、變成追加的行時。
