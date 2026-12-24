---
title: 終端機
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal 終端機

`HkTerminal` 是函式庫的終端渲染表面：它擁有整個 xterm.js 生命週期——建立、貼合、影像協定解碼、從 hikari 主題通道取得主題與處置——並把**資料**交給你。你經由暴露的 `write` 手柄餵入位元組（`Uint8Array` 透傳保持被切開的 UTF-8 與 APC / SIXEL / kitty 負載完整），並監聽 `data` / `resize` 驅動你的傳輸。它是 `HkMarkdownRenderer` 那一等級的豐富元件，不是薄包裝。

Rust 形態 `Terminal` 不是模擬器：wasm32-wasip2 沒有 xterm.js、沒有畫布、沒有 `ResizeObserver`，所以鏡像把**螢幕**渲染成以行為導向的表面，畫出已提交的行並套用真螢幕會用的同一條緩衝管線。請把兩者當成一套 API 兩種渲染模型——本頁明確說出它們在哪裡分道。

- 已收集日誌行的唯讀檢視器，帶標籤與暫停／複製／清除控制，是 [LogWindow](./log-window.md)。
- 不是互動工作階段的程式碼範例是 [MarkdownRenderer](./markdown-renderer.md)；帶圍欄區塊的 markdown 文件是 `MarkdownRenderer`。
- 這個元件擁有表面（框線、圓角、深色畫布）。不要把它包進第二個帶框盒子——雙框是被回報過的缺陷。

## 匯入

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` 是 barrel 為這個模組的預設匯出（別名 `HTerminal`）。`Terminal` 是 crate 根的普通函式 `Terminal(TerminalProps { … })`，而 `TerminalProps` 在 prelude。Vue 一側另外依賴 xterm 自己的樣式表（`@xterm/xterm/css/xterm.css`），模組自己匯入它——宿主不必載入。

## Props、暴露的手柄與事件

Vue：`cols`（80）與 `rows`（24）是初始網格，`autoFit`（true）經由 `ResizeObserver` 讓網格配合宿主盒，`enableImages`（true）在頻帶內解碼 kitty 圖形 / SIXEL / iTerm2 IIP，`fontSize`（13）與 `fontFamily`（hikari 等寬堆疊）設定字體，`scrollback`（2000）設定緩衝大小，`cursorBlink`（true）設定插入點。`autoFit` 與 `enableImages` 是**僅掛載時**——掛載後翻轉它們沒有效果，所以請在渲染之前設定。

setup 暴露命令式手柄：`write(data: string | Uint8Array)`、`writeln(data)`、`clear()`、`reset()`、`fit()`、`focus()`、`hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()`、`paste(data)` 與 `dimensions` getter（`{ cols, rows } | null`，掛載前是 null）。選取方法讀取 xterm 的即時狀態（無選取時 `hasSelection()` / `getSelection()` / `getSelectionPosition()` 回傳 `false` / `""` / `undefined`），`clearSelection()` 清除選取，`paste(data)` 走 xterm 自己的貼上路徑並由 `data(text)` 送出；元件本身不讀寫瀏覽器剪貼簿。回來兩個事件：`data(text)` 用於按鍵與貼上（xterm 發出的 UTF-8），而 `resize({ cols, rows })` 在網格改變時——來自 `autoFit` 或選項變更。`term.resize()` 已經觸發 xterm 自己的事件時，刻意避免元件再發第二次 `resize`；每次變更你只得到一個。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

TSX 卡片掛載一個**空**終端機——xterm 畫布在掛載時建立並保持空白直到宿主寫入，那是誠實的「這裡是終端機」靜止圖。Rust 卡片被給予兩行已提交的行並把它們畫出，各一個 `div.hk-terminal-line`，插入點在最後一行。它們不是同一張圖，因為它們不是同一台機器：一個是還沒有輸入的活模擬器，另一個是螢幕會顯示什麼的快照。

## 主題，以及畫布顏色從哪來

畫布是終端機，並在**每個應用主題裡都保持深色**。背景與前景預設固定終端調色板（`#14161a` / `#d6dde6`），選取是帶 `88` alpha 後綴的 `#3b4356`，而游標強調色從 hikari `--color-primary` 通道推導。淺色終端被視為網頁窗格，不是終端機。宿主以 `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection` 重調三個表面通道；通道可寫成 `r g b` 三元組或完整顏色，而文件元素的 class 或 style 改變時（應用翻轉淺色／深色所用的機制）元件重新推導調色板。

鏡像無法讀計算樣式，所以同樣四個通道以 props 到達——`background`、`foreground`、`cursor`、`selection`——經由 `terminal_channel_to_hex`（Vue 的 `channelToHex`）解析：`r g b` 三元組變成 `#rrggbb`、已是完整顏色就透傳、其他一切回落。它們以 `.hk-terminal` 自訂屬性出去，而只有插入點從它們繪出，因為 xterm 畫布已不存在。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

Rust 卡片是緩衝管線展現的地方：`lines` 先過 ANSI 剝除，然後 `scrollback` 封頂，然後在 `cols` 硬換行，最後畫出 `rows` 行的跟隨視窗。`scrollback: 5000` 與三行時什麼都不修剪；`rows: 8` 時每行都在視窗內。`foreground: "214 221 230"` 三元組解析成 `#d6dde6`，與 Vue 的 `#d6dde6` 回落所產生的同一個值。

## 鏡像的模型：行而不是 VT

Rust 的 `Terminal` 是**你交行給它的螢幕**，而它的差異清單是那個差異的誠實描述：

- **`lines` 取代命令式 `write`。** 呼叫方餵已提交的行而鏡像畫它們；`terminal_split_chunk` 是持有原始 PTY 區塊的宿主所用的 `write` 純等價物（CR 覆寫、退格、tab、換行、ANSI 剝除），`terminal_trim_scrollback` 是 `scrollback` 選項，`terminal_wrap_line` 是 `cols` 的自動換行，而 `terminal_tail_window` 是 `autoFit` 加跟隨的視窗區。四者都是純函式。
- **`autoFit` 與 `enableImages` 不是 props。** 它們是沒有鏡像等價物的僅掛載 DOM 行為，而什麼都不改的 prop 比缺席的 prop 更糟。跟隨釘改為 `follow: bool`（預設 true）；`autoFit` 變成「把你渲染進去的盒子傳進來」。
- **沒有 `data` 也沒有 `resize` 事件。** 沒有鍵盤：鏡像畫文字且永不收集按鍵，所以需要輸入的 Rust 宿主擁有輸入欄位並附加產生的行。`data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` 改作為宿主 CSS 暴露成屬性。
- **選取與貼上只存在於 Vue。** `hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()` 與 `paste(data)` 只掛在 Vue 手柄上：面向行的 Rust 鏡像沒有選取狀態，也不收集輸入，因此沒有對應物。
- **`aria_label` 是鏡像側的添加。** Vue 沒有這種 prop——xterm 的螢幕不是具名區域——所以鏡像的 `role="log"` 加 `aria_label` 給 Rust 宿主一個 Vue 一側從未有過的名稱（見「無障礙」）。
- **圖示與字形：** 插入點是從解析後主題繪出的 `span.hk-terminal-cursor`；別的沒有畫。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**屬性** — `Terminal`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- **Vue：** xterm 渲染自己的 DOM，包括一個接收焦點與按鍵的隱藏輔助 `<textarea>`——那是終端機根本能被鍵盤操作的方式。螢幕內容由 xterm 自己的無障礙層暴露，元件不覆寫它；它也不加自己的標籤，所以在 Vue 一側除非周圍標記命名它，終端機是**無名的**。
- **Rust：** 根是 `role="log"`——「新資訊以有意義順序加入的即時區域」——並以 `aria_label` 作名稱。`log` 區域在更新時被播報，那對建置日誌是對的，對使用者正逐行閱讀的螢幕是錯的；若內容不是附加的，請考慮 `aria_label` 加一個非即時包裝。
- 插入點 `span.hk-terminal-cursor` 是空且未隱藏的：它不貢獻文字，所以它既不命名也不汙染任何東西，但它是無障礙樹裡沒有角色的元素。它是裝飾，可以在宿主 CSS 裡 `aria-hidden`。
- 在 Rust 一側所畫的視窗**只是尾巴**：`follow: true` 且行數多於 `rows` 時，較早的行完全不在 DOM 裡。所以螢幕閱讀器到不了 Vue 的 xterm 視窗區裡明眼使用者能捲到的捲動緩衝。若完整歷史必須可得，請在元件外渲染它或把 `rows` 設到涵蓋它。
- ANSI 序列被剝除而不是詮釋，所以 PTY 串流裡用顏色編碼的嚴重度對 Rust 使用者以純文字到達——沒有資訊丟失，但也沒有強調存活。
- 焦點：Vue 終端機是真焦點目標（xterm 的輔助 textarea），而 `focus()` 把插入點放進去；Rust 鏡像**完全没有可聚焦元素**，所以它永不出現在 Tab 順序裡，也永不攔截按鍵。

## 相關元件

- [LogWindow](./log-window.md) —— 已收集行的分頁日誌檢視器，當表面只需要被讀而不是被打字時。
