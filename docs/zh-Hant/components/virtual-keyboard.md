---
title: 虛擬鍵盤
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` 是遠端工作階段的螢幕鍵盤：三套版面共用一個按鍵契約，本身不持有傳輸。宿主將它渲染在工作階段表面之下，並把 `key` 事件轉發給把事件送到機器的通道——元件從不擁有連線、工作階段，也不解釋修飾鍵的含義。

- 當操作者的裝置無法用其他方式向機器輸入時使用它：手機、平板、資訊站。
- 它是按鍵**來源**，不是鍵盤模擬器：每個鍵回報一對 DOM `KeyboardEvent.code` 的按下／放開，遠端如何處理由宿主決定。
- 這個元件**僅 Vue 版**——Rust crate 沒有遠端輸入表面。

## 匯入

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` 接受兩個 prop 與一個事件：

- `layout`（`"native"`、`"ergonomic"` 或 `"gaming"`，預設 `"native"`）選擇鍵盤形態；
- `disabled`（預設 `false`）靜音所有按鍵；
- `key` 以 DOM `code` 名稱回報 `(code: string, down: boolean)`——`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` 等。
- `native` 版面會附加第三個參數——隱藏輸入框上報的 `KeyboardEvent.key`：系統軟鍵盤的 Shift/Caps 與所有非美式版面都只體現在 `key` 裡，從不在 `code` 裡；因此把可列印文字翻譯出去的宿主（X11 keysym 車道、文字框）必須優先用它，並在按鈕版面回退到 `code`（按鈕版面只發兩個參數）。

## 三種版面

**native** 只有一列：一個按鈕聚焦隱藏的 `<input>`——這是每個行動瀏覽器在顯示系統鍵盤之前都需要的——並在 Virtual Keyboard API 存在時呼叫 `navigator.virtualKeyboard.show()`。在該輸入框中鍵入的按鍵會像其他按壓一樣透過 `key` 回報，因此無論哪種版面，宿主都消費同一條流。

**ergonomic** 把實體 104 鍵鍵盤拆成五個分區：功能鍵區、左手鍵區、右手鍵區、導覽鍵區與數字小鍵盤。每個分區可獨立折疊；導覽鍵區與數字小鍵盤預設折疊，只開三個主分區時仍能放進手機彈出層。Shift、ctrl、alt、meta 是可鎖定的修飾鍵，鎖定狀態可見（`aria-pressed`）：第一次輕點送出一次 `down`，第二次送出 `up`。本文的鍵盤渲染這塊 104 鍵鍵盤中的 98 個鍵；其中六個（ContextMenu、MetaRight、NumpadEnter、Pause、PrintScreen、ScrollLock）沒有獨立按鍵；導覽鍵區與數字小鍵盤預設折疊，所以初始渲染 72 個。

**gaming** 是遊戲需要的按鍵板：左手下的 WASD、拇指下的寬空格、旁邊的 Shift 與 Ctrl，以及上方的數字 1–6。它的修飾鍵在按住時**保持**，而不是鎖定，因為遊戲消費的是按住的 shift——放開按鍵即放開修飾鍵。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## 按鍵契約

每個鍵都是真正的 `<button>`：可聚焦、以自己的名稱被朗讀，鍵盤使用者也能啟用。瞬時鍵（字母、數字、空格、方向鍵）在 `pointerdown` 按下，在 `pointerup`、`pointerleave` 與 `pointercancel` 上放開，所以從鍵上拖開會放開它而不是把它卡住。同一個鍵在按住期間重複按壓不會回報任何東西——按下／放開是成對的。

可鎖定的修飾鍵是例外：它根本沒有按住路徑。一次輕點送出一次 `down` 並可見地鎖定；第二次輕點送出 `up`。`aria-pressed` 攜帶鎖定狀態，因此輔助科技把它讀成切換開關。

`disabled` 使鍵盤靜音：所有鍵都被拒絕，元件不再送出任何 `key` 事件，而分區標題仍可折疊（折疊分區不送出任何事件）。把 `disabled` 打開、切換 `layout` 或卸載元件，都會放開所有被按住或鎖定的內容——包括原生輸入中按住、能跨焦點移動繼續追蹤的按鍵——因為被移除的鍵盤絕不能讓遠端的修飾鍵卡在按下狀態。


宿主負責翻譯這些事件。RDP 類宿主把 `code` 直接映射為掃描碼並忽略字形。主控台通道（X11 keysym）的宿主優先使用 native 版面附加的字形——已經是上檔、版面正確的字元——只在按鈕版面（不帶字形，按鈕只是物理位置）才自行映射可列印 `code`。僅當字形恰好是一個可列印字元時才把它當文字：native 輸入還會報告 `Dead`、`Unidentified`、`Process` 以及 `Enter` 這類多字元值，宿主不得翻譯它們。native 版面會轉發系統鍵盤報告的一切，包括固定研究之外的 code；宿主應忽略不認識的 code。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## 無障礙

- 整個鍵盤是一個有標籤的 `group`（“Virtual keyboard”）；每個分區是其中另一個有標籤的 `group`，每個分區的標題是帶 `aria-expanded` 的 `<button>`。
- 按鍵都是帶可存取名稱的按鈕：單字元鍵使用鍵帽字元，具名鍵使用在地化名稱（`Escape`、`Page Up`、`Num Lock` 等）。
- 可鎖定的修飾鍵暴露 `aria-pressed`；被按住的鍵不暴露，因為按住不是切換。
- native 版面的隱藏輸入是唯一會喚起系統鍵盤的目標；它在視覺上隱藏並移出 Tab 順序（`tabindex="-1"`，仍可由喚起按鈕以程式方式聚焦）。螢幕閱讀器與鍵盤使用者得到的是有標籤的喚起按鈕，而不是輸入框本身。
- 誠實的限制：ergonomic 與 gaming 形態中沒有死鍵、沒有組合序列、也沒有國際版面——鍵盤送出純 DOM code，由遠端自己的版面決定它們輸出什麼。

## 相關元件

- [RemoteInputDock](./remote-input-dock.md) —— 通常在彈出層中承載這個鍵盤的 Dock 列。
- [VirtualMousePad](./virtual-mouse-pad.md) —— 同一遠端控制表面的指標部分。
