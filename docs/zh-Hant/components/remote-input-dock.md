---
title: 遠端輸入撥號盤
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock 遠端輸入撥號盤

`HkRemoteInputDock` 是遠端控制撥號盤：一顆釘在遠端工作階段表面一角上方的浮動按鈕，展開成遠端輸入控制卡——指標模式開關（直接觸控或虛擬滑鼠）、左／中／右長按鍵盤、滾輪上與滾輪下輕觸，以及宿主自有檢視控制的插槽。

它是一個互動的手機與桌機答案：一隻拇指按住鍵盤按鈕，另一隻操作畫布。撥號盤不擁有指標狀態，也不擁有傳輸——它把按鈕位元與滾輪格數回報進宿主提供的 `actions` 物件，由宿主決定它們意味著什麼。

- 當撥號盤下方的表面是由工作階段驅動的遠端螢幕時用它：遠端桌面、節點主控台、帶指標的媒體面板。
- 撥號盤是控制表面，不是工作階段本身：這裡沒有任何東西開啟連線或渲染一帧。
- 這個元件**僅限 Vue**——Rust crate 沒有遠端輸入表面。
- 同一個元件還穿第二種形態——Dock 列：傳入 `items`，浮動撥號盤就變成底部的一列圖示座席，每個座席開啟一個錨定彈出層，內容是具名插槽。傳入 `collapsed`，任一種形態都會收成宿主底邊的細把手——遠端接管後的狀態。

## 匯入

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock` 取八個 props 與三個 v-model：

- `mode`（`"direct"` 或 `"virtual"`，預設 `"direct"`）是 `v-model:mode`——元件發出 `update:mode`，自己從不改變它；
- `actions`（`RemoteButtonActions | null`，預設 `null`）是宿主的傳輸閉包。它不在時鍵盤渲染成**停用**；
- `hidden`（預設 `false`）藏起整個撥號盤，例如沒有活工作階段時。
- `items`（`HkRemoteDockItem[]`，預設 `[]`）是 Dock 列的座席清單。空清單保持撥號盤形態，所以既有的呼叫端不受影響；
- `collapsed`（預設 `false`）是 `v-model:collapsed`——收起狀態。從把手展開會送出 `false`；Escape 或外部 pointerdown 會送出 `true`；
- `sheetOnMobile`（預設 `false`）會轉發給每個座席的 `HkPopover`：在行動裝置寬度（<768px）下，開啟的座席面板會停靠為底部面板——可點擊遮罩、`aria-modal` 面板、帶關閉按鈕的標題列——而不是錨定彈出層。桌面寬度與 v1 撥號盤卡片維持不變。
- `open`（預設 `undefined`）是 `v-model:open`——由宿主擁有的開啟座席鍵。省略時 Dock 維持內部的單一開啟座席狀態；傳入時（包含 `null`）Dock 跟隨該 prop，使用者操作會送出 `update:open` 而不是直接變更狀態，因此宿主可在連線時自動開啟鍵盤之類的座席；
- `popPadding`（預設 `undefined`）會向每個座席的 `HkPopover`（`padding`）轉發共享容器內距等級。不設定時精確維持彈出層自己的內距；任一 `HkPad` 等級（`"none"`、`"xs"`、`"sm"`、`"md"`、`"lg"`）就給面板主體該標準內容邊框，無需宿主 CSS 覆寫。

預設插槽是宿主自己的檢視控制（貼合／填滿、橫向鎖定），在卡片內鍵盤下方渲染成一列——在 Dock 列形態裡則渲染成橫條的前導座席。

## 傳輸契約

`RemoteButtonActions` 正好兩個方法，而兩者都刻意很單純：

- `setButtons(padHeldMask)` 在每次轉換時收到**鍵盤自己按住的位元**——鍵盤此刻正按著什麼的絕對遮罩。它*不是*全域按下的集合。宿主必須先與每個其他持有者（虛擬指標自己的按住狀態、另一個表面的長按）聯集，再送出一帧；原樣轉發會放掉共居持有者的位元。
- `wheel(units)` 在宿主當前指標位置收到垂直格數；正值向上捲，遠離操作者。

遮罩慣例是節點主控台畫布已經在說的 UI 遮罩：bit 0 左、bit 1 **中**、bit 2 右——匯出為 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`。它刻意*不是* VNC 遮罩（那裡 bit 1 是右）；搭 VNC 形狀傳輸的宿主在自己的邊界重新對映。

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

範例畫出一個深色、刻意沒有尺寸的「工作階段表面」，因為撥號盤對它的包含塊 `absolute` 定位：帶 `position: relative` 的盒子才是它錨定的對象，沒有它就會飛到最近的定位祖先。

## 長按語意：鍵盤、滾輪與關閉

三個鍵盤按鈕僅限指標：`pointerdown` 按下，而 `pointerup`、`pointerleave` 與 `pointercancel` 全都釋放。每次轉換都把鍵盤當前按住的遮罩經由 `setButtons` 送出，所以拖出按鈕就釋放它——遠端永不因為指標離開元素而把按鈕卡住。

按住鍵盤讓卡片保持開啟：任何鍵盤位元被按住期間，外部 `pointerdown` 關閉**退位**。那是旗艦手機流程——一隻拇指按住，另一隻操作畫布——也是為什麼關閉不是普通的 `click`-outside 處理器。

每條拆卸路徑都強制釋放：Escape、卡片開著時 `hidden` 翻成 true，以及卸載，都會把按住位元歸零並送出 `setButtons(0)`。所以被移除的按鈕永不可能讓遠端卡住。`actions` 物件在手勢中途消失（工作階段掉了）也會釋放，因為停用的鍵盤否則會吞掉結束長按的那個 `pointerup`。

滾輪按鈕是普通點擊：`↑` 送出 `wheel(1)`，`↓` 送出 `wheel(-1)`。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

掉工作階段把 `actions` 設為 null；鍵盤變停用，任何長按都以日誌裡最後一次 `buttons 0` 釋放。那是活工作階段的失敗路徑，看得見。

## 模式、隱藏撥號與宿主插槽

模式開關是真正的 `radiogroup`：兩個 `role="radio"` 按鈕、`aria-checked`、漫遊 tabindex（只有作用中的是 Tab 停靠點）與方向鍵處理——Left 與 Right 在兩種模式之間切換並呼叫 `update:mode`。元件從不儲存選擇，所以宿主的 `v-model` 才是真相。

`hidden` 完全不渲染（元件回傳 `null`），而卡片開著時把它翻成 true 會先關閉卡片——釋放每個按住的位元並讓文件監聽器退位，所以看不見的撥號盤無法繼續為整個應用吞掉 Escape。

`Escape` 與外部 `pointerdown` 監聽器在 `document` 的**捕獲**階段上，那讓撥號盤能在祖先模態反應之前關閉；撥號盤開著且未隱藏時，Escape 呼叫 `preventDefault` 與 `stopPropagation`。

預設插槽渲染在卡片自己的列裡、鍵盤下方——那是貼合／填滿、橫向鎖定或擁有表面加入的任何其他檢視控制的位置。

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## Dock 列（`items`）與收起把手（`collapsed`）

Dock 列的座席是宿主的詞彙——Dock 知道如何成為 Dock，卻不知道座席做什麼：

- `key`——座席的穩定識別；
- `icon`——一個元件（lucide-vue-next 提供整組）；
- `label`——座席的可存取名稱與彈出層標題（由宿主在地化）；
- `disabled`——選用；座席無法開啟彈出層；
- `popover`——Dock 在該座席彈出層裡渲染的**插槽名稱**。
- `active`——選用；持續選取高亮（開啟的座席也算啟用）；
- `badge`——選用角落計數徽章 `{ count, max?, label? }`，由 `HkCornerBadge` 渲染；除非宿主提供 `label`，否則屬裝飾性。

Dock 為每個座席渲染一個 `HkPopover`，錨定在按鈕上方（`placement="top"`），而且同時只開一個。元件不帶任何面板：模式選擇器、剪貼簿歷史、檔案瀏覽器——每個面板都是宿主內容，而這些彈出層裡模式選擇器的標準做法是 `HkTabs variant="segmented"`（分段單選群組），絕不要新造控制項。
每個座位都是包在標準 `HkTooltip` 裡的 `HkIconButton`，tooltip 文字就是座位的 `label`；v1 撥號盤也帶同一個 tooltip 作為無障礙名稱。打開的面板內容在 popover 內部受限（`max-height: min(60dvh, 32rem)`、`overflow-y: auto`、`overscroll-behavior: contain`），因此高面板——開了額外鍵區的虛擬鍵盤、一條很長的歷史——會在內部捲動，而不會蓋住整個螢幕；`HkPopover` 自己的面板對其它使用方保持不變。

`collapsed` 會把任一種形態收成宿主底邊約 6px 的細條，整寬，標籤為 “Show remote tools”。按壓細條（滑鼠、觸控筆、手指皆可）會展開 Dock 並送出 `update:collapsed(false)`；懸停只會讓細條變亮（遠端機器的工具列佔用同一條底邊，懸停展開會蓋住畫面）；Escape 或外部 pointerdown 會把這次抓取重新收起並送出 `update:collapsed(true)`。收起的 Dock 絕不會因為無關互動而展開——底邊把手才是打開它的入口；把鍵盤焦點放到把手上是文件記載的第二條打開路徑，並把焦點移到第一個控制項。只有按鍵瞄準 Dock 或它打開的座席面板時，Dock 才會吞下 Escape；焦點在別處時按鍵繼續傳遞，所以抓取不會偷走遠端的 Esc。

下面的範例就是新形態的端到端用法：兩個座席各自帶插槽面板，以及一個可由讀者手動展開的收起把手。

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## 座席狀態：active、badge 與受控 open

`active` 會把座席標示為持續選取，主要按鈕變體會跟隨該旗標或已開啟的彈出層——座席面板開啟時即算啟用，面板關閉後仍保留高亮（宿主設定 `active` 時）。啟用的座席會渲染 `data-active="true"` 與 `aria-current="true"`，因為座席開啟的是面板，使用目前目的地語意正好合適。

`badge` 透過 `HkCornerBadge` 基礎元件渲染標準角落計數標記：超過 `max` 時顯示「9+」，為零時隱藏。除非宿主提供 `label` 為計數命名，否則標記維持裝飾性（aria-hidden）。

`open` 是 `v-model:open`：不傳時 Dock 維持內部的單一開啟座席狀態，綁定 `open` 後則跟隨該 prop，而按下座席、Escape 與外部關閉會送出 `update:open`（關閉送出 `null`）。`popPadding` 會把共享容器內距等級（`none`、`xs`、`sm`、`md` 或 `lg`）轉發給每個座席彈出層，而在手機寬度（<768px）下，Dock 列維持單列、32px 緊湊座席、水平捲動與隱藏捲軸。

## 無障礙

- 撥號盤是帶 `aria-expanded` 與無障礙名稱「Remote input」的 `<button>`。模式按鈕只帶 `aria-checked`（`role="radio"` 契約），所以所選模式的名稱經由 radiogroup（「Pointer mode」）到達輔助技術，而不是經由另一個狀態行。
- 模式 radiogroup 宣傳 Left / Right 方向鍵行為，但除了交換之外不實作 Home / End，也沒有繞回鍵處理；兩個鍵都只是翻轉當前模式。
- 鍵盤按鈕**僅限指標**：它們回應 `pointerdown` / `pointerup`，不回應 `click` 或鍵盤按壓。鍵盤使用者能聚焦它們（它們是真按鈕），但啟動什麼都不做，那是長按手勢的誠實限制而不是疏漏。滾輪按鈕反之是普通 `onClick` 處理器，從鍵盤確實有效。
- 鍵盤與模式群組是卡片內兩個具名 `group`，所以卡片宣告「Remote input controls」與它的兩個簇各自的名稱。
- `actions` 不在時鍵盤按鈕是 `disabled`，那把它們移出 Tab 順序並播報為不可用——撥號盤不只是看起來無作用。
- 每個僅圖示的座位與撥號盤都包在標準 `HkTooltip` 裡（`HkIconButtonGroup` 的做法），所以座位的無障礙 `label` 同時也是懸停提示；座位自身的 `aria-label` 仍是無障礙名稱。
- Escape 關閉卡片，並在背景監聽器上膛時呼叫 `preventDefault` + `stopPropagation`；隱藏的撥號盤什麼都不吞。焦點路徑是瀏覽器預設：沒有東西被鎖住，也沒有東西被還原。
- 撥號盤是 `position: absolute` 且 z-index 3，在工作階段表面之上、也在虛擬游標之上——它是表面之上的外觀，所以它接住本來會驅動它自己區域下方工作階段的指標事件。

## 相關元件

- [DockBar](./dock-bar.md) —— 工作階段表面的通用浮動工具列，當控制不是遠端輸入鍵盤時。
- [VirtualKeyboard](./virtual-keyboard.md)——Dock 座席通常在其彈出層裡開啟螢幕鍵盤。
- [VirtualMousePad](./virtual-mouse-pad.md)——其 planar 按鈕座席放在這個 Dock 列裡的指標面板。
- [Fab](./fab.md) —— 這個撥號盤所遵循的浮動動作按鈕文法。
