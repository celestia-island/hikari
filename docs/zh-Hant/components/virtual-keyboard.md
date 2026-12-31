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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` 接收五個 prop、兩個事件，並暴露一個方法：

- `layout`（`"native"`、`"virtual"` 或 `"gaming"`，預設 `"native"`）選擇鍵盤形態；
- `disabled`（預設 `false`）靜音所有按鍵；
- `key` 以 DOM `code` 名稱回報 `(code: string, down: boolean)`——`KeyW`、`ShiftLeft`、`Digit1`、`Numpad7` 等。
- `native` 版面會附加第三個參數——隱藏輸入框上報的 `KeyboardEvent.key`：系統軟鍵盤的 Shift/Caps 與所有非美式版面都只體現在 `key` 裡，從不在 `code` 裡；因此把可列印文字翻譯出去的宿主（X11 keysym 車道、文字框）必須優先用它，並在按鈕版面回退到 `code`（按鈕版面只發兩個參數）。
- `openSystemKeyboard()`（透過元件 ref 暴露）會聚焦隱藏的 `<input>`，並在 Virtual Keyboard API 存在時呼叫 `navigator.virtualKeyboard.show()`。`disabled` 時為空操作。元件本身不繪製喚起按鈕：宿主在自己的底欄渲染觸發按鈕（`HkIconButton` 是標準控制項），並在 `layout` 為 `native` 時呼叫此方法。

還有三個 prop 與一個事件設定平台與組合鍵輸入：`platform` 選擇修飾鍵鍵帽名稱，`chordMode` 選擇修飾鍵是鎖存還是按住，`zones` 控制哪些附加鍵區開啟（v-model:zones），`update:zones` 在鍵區切換時上報下一個鍵區清單。下文各節說明確切行為；原有 prop 與事件維持原義。

## 三種版面

**native** 只有一個視覺隱藏的 `<input>`——行動瀏覽器在顯示系統鍵盤前都需要它。宿主自己的底欄按鈕呼叫 `openSystemKeyboard()` 聚焦它。輸入到該 input 的按鍵和其他按鍵一樣透過 `key` 上報，所以無論哪種版面宿主都只消費一條事件流。

**virtual** 是標準的 ANSI 風格螢幕鍵盤。五條基礎列（數字列、QWERTY 列、主列、Shift 列、底列）始終可見並遵循實體鍵盤排布；額外區域——功能鍵列（`Esc` + `F1`–`F12`）、導覽鍵區（`Ins`/`Home`/`PgUp`、`Del`/`End`/`PgDn` 與方向鍵）和數字小鍵盤——由帶標準 tooltip 的 `HkIconButtonGroup` 圖示按鈕組切換，預設關閉。功能鍵列渲染在基礎列之上；導覽鍵區和數字小鍵盤渲染在基礎列之下，彈層夠寬時並排、窄時上下堆疊。每一列和每個區塊都是可收縮的 flex/grid 軌道，所以鍵盤能適配手機寬度的彈層而不會橫向捲動。修飾鍵（`Shift`/`Ctrl`/`Alt`/`Meta`；`Caps Lock` 仍是一次性點按）遵循按住/鎖存狀態機：`pointerdown` 立即發出 `down` 並捕獲指標（手指滑出按鍵也不會遺失按住）；`pointerup`/`pointercancel` 結束它；按住修飾鍵時點按另一鍵構成**組合鍵**，其他鍵的 `down`/`up` 跟在已發出的修飾鍵 `down` 之後，修飾鍵自己的 `up` 在其指標釋放時發出且不會鎖存；沒有其他按鍵的短點按會**鎖存**修飾鍵（`aria-pressed="true"`、`data-latched`），直到下一個非修飾鍵完成——該鍵的 `up` 先發出，隨後所有已鎖存修飾鍵按鎖存逆序釋放；再次點按同一修飾鍵解除鎖存；`pointercancel` 和遺失捕獲會取消按住且不鎖存。

**gaming** 是遊戲需要的按鍵板：左手下的 WASD、拇指下的寬空格、旁邊的 Shift 與 Ctrl，以及上方的數字 1–6。它的修飾鍵在按住時**保持**，而不是鎖定，因為遊戲消費的是按住的 shift——放開按鍵即放開修飾鍵。 gaming 版面僅為相容而保留。

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

每個鍵都是真正的 `<button>`：可聚焦、有按鍵自己的可存取名稱，鍵盤使用者也能啟用。每個鍵顯示實體鍵帽上的標識（`Shift`、`Ctrl`、`Esc`、`Space` 等），可存取名稱則使用在地化鍵名。瞬時鍵（字母、數字、空格、方向鍵）在 `pointerdown` 按下、在 `pointerup`、`pointercancel` 和遺失指標捕獲時釋放；按下時會捕獲指標，因此手指滑出按鍵仍保持按住直到釋放。按住同一鍵時的重複按下不會重複上報——down/up 始終配對。

修飾鍵在該狀態機生效時遵循 `virtual` 中的按住/鎖存狀態機：在鎖存狀態機下（`virtual` 版面的預設行為，或 `chordMode=true`），短點按鎖存；按住它以與下一鍵構成組合鍵；再次點按解除鎖存；下一個完成的非修飾鍵在該鍵 `up` 之後釋放所有鎖存；`chordMode=false` 時修飾鍵只按住而從不鎖存。`aria-pressed` 表示鎖存狀態，便於輔助技術將鎖存修飾鍵讀作開關；按住中的修飾鍵不是開關，不會暴露該屬性。

`disabled` 會靜音整個鍵盤：所有按鍵被拒絕，元件不發出任何 `key` 事件，區域切換仍然可用——切換絕不發出 `key`，但會發出攜帶下一個清單的 `update:zones`（無論受控或非受控模式，甚至在 `disabled` 期間）。開啟 `disabled`、改變 `layout` 或卸載元件都會釋放所有按住或鎖存的狀態——包括原生輸入框中透過焦點移動追蹤的按鍵——因為被移除的鍵盤絕不能讓遠端修飾鍵卡住。切換版面還會關閉額外區域：非受控清單靜默重設為空，受控宿主會收到攜帶空清單的 `update:zones`。


宿主負責翻譯這些事件。RDP 類宿主把 `code` 直接映射為掃描碼並忽略字形。主控台通道（X11 keysym）的宿主優先使用 native 版面附加的字形——已經是上檔、版面正確的字元——只在按鈕版面（不帶字形，按鈕只是物理位置）才自行映射可列印 `code`。僅當字形恰好是一個可列印字元時才把它當文字：native 輸入還會報告 `Dead`、`Unidentified`、`Process` 以及 `Enter` 這類多字元值，宿主不得翻譯它們。native 版面會轉發系統鍵盤報告的一切，包括固定研究之外的 code；宿主應忽略不認識的 code。

## 平台修飾鍵

`platform` 只改變修飾鍵鍵帽及其可存取名稱："windows"（預設）顯示 Ctrl / Alt / Win，"macos" 顯示 Control / Option / Command，"linux" 顯示 Ctrl / Alt / Super。送出的 DOM `code` 在所有平台上完全相同——ControlLeft、AltLeft、MetaLeft 等——所以宿主的按鍵對應永不依賴所選平台。

## 組合鍵模式與鍵區

`chordMode` 選擇修飾鍵狀態機：未設定時維持版面預設（virtual 版面鎖存、gaming 版面按住），`true` 讓任意版面中的修飾鍵短按為組合鍵輸入而鎖存，`false` 讓修飾鍵始終為按住語意——按下送 down、放開送 up，不鎖存也不暴露 `aria-pressed`。按住期間改變 `chordMode` 會像切換版面一樣釋放鍵盤目前持有的一切。

`zones` 把附加鍵區清單變成受控的 `v-model:zones` 值：宿主傳入已開啟的鍵區名稱——`function`、`navigation` 與 `numpad`——並在工具列變化時收到攜帶下一個清單的 `update:zones`。未設定 `zones` 時由元件自己持有清單並從全部關閉開始，因此現有宿主無需改動。切換 `layout` 會關閉附加鍵區：非受控清單重設為空且不發出 `update:zones`，受控宿主會收到攜帶空清單的 `update:zones`。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## 無障礙

- 整個鍵盤是一個帶標籤的 `group`（"Virtual keyboard"）；額外區域是帶標籤的 `group`，區域切換組是 `HkIconButtonGroup`（multiple 模式），其圖示按鈕帶有標準 tooltip 和 `aria-pressed`。
- 按鍵都是帶可存取名稱的按鈕：單字元鍵使用鍵帽字元，具名鍵使用在地化名稱（`Escape`、`Page Up`、`Num Lock` 等）。
- 鎖存的修飾鍵暴露 `aria-pressed`；按住的按鍵或按住的修飾鍵不會暴露它，因為按住不是開關。
- native 版面的隱藏輸入框是喚起系統鍵盤的唯一目標；它視覺隱藏且不在 Tab 順序中（`tabindex="-1"`，仍可透過 `openSystemKeyboard()` 程式聚焦）。宿主自己的底欄按鈕是可見控制項；元件本身不渲染按鈕。
- 誠實的限制：virtual 與 gaming 形態中沒有死鍵、沒有組合序列、也沒有國際版面——鍵盤送出純 DOM code，由遠端自己的版面決定它們輸出什麼。

## 相關元件

- [RemoteInputDock](./remote-input-dock.md) —— 通常在彈出層中承載這個鍵盤的 Dock 列。
- [VirtualMousePad](./virtual-mouse-pad.md) —— 同一遠端控制表面的指標部分。
