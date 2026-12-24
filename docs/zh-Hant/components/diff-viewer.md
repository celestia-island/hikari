---
title: 差異查看器
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer 差異查看器

`HkDiffViewer` 把 unified diff 渲染成**分組、可折疊的差異塊**。它把 diff 解析成差異塊，把每個差異塊畫成一張可折疊卡片，並把差異塊之間未變更的區段收合成展開列——所以變更永遠是在一個鄰域裡被看見，而不是一整片著色的 `<pre>`。

未變更內容不是 diff 的一部分，所以在 Vue 一側展開是非同步的：傳 `loadContext(start, count)`（1 起算、新側編號），元件就依宿主所用的任何傳輸按需抓取那些隱藏行。沒有它時，展開列渲染成靜態分隔線。失敗會行內渲染，下一次點擊重試。

- 代碼樣本是 [MarkdownRenderer](./markdown-renderer.md)；diff 是一次變更，而這個元件是唯一解析它的。
- 並排檢視不是 Vue 的功能：鏡像把 `diff_split_rows` 作為 Rust 側擴充出貨，它把每一段刪除與取代它的新增配成一對。
- 兩種形態共用同樣的解析器語意（`parse_unified_diff` / `compute_gaps` 是 `diffParse.ts` 的直譯），所以在一種形態解析得出來的 diff，在另一種也解析得出來。

## 匯入

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` 是這個模組在 barrel 的預設匯出。`DiffViewer` 是 crate 根的普通函式 `DiffViewer(DiffViewerProps { … })`；`DiffViewerProps` 在 prelude 裡，而列／行的形狀（`DiffLineKind`、`DiffContextLine`）是 crate 根的名字。

## 差異塊、空隙與原樣回落

diff 文字經過 `parseUnifiedDiff`：跳過檔案標頭、解析差異塊標頭（`@@ -a,b +c,d @@`，區段選填），而每個內容體行被分類為 context、新增（`+`）或刪除（`-`）。舊與新的行號各自獨立追蹤且從 1 起算；零計數的差異塊錨點遵循 unified diff 的慣例；CRLF 被容忍；一個撞到未知行的差異塊在那裡結束，而不是讓整份文件失敗。

從解析出的差異塊，`computeGaps` 推導出它們之間的**未變更區段**，而 `totalLines`（當前、新側的行數）讓最後那個空隙得以存在——沒有它，就沒有尾端區段。每個空隙知道它前面的差異塊、它錨在那個鄰域的開頭還是結尾，以及它容納幾行。

若輸入**完全解析不出差異塊**，元件不會什麼都不渲染：它退化為把 diff 原樣放進 `pre.hk-diff-viewer__raw`，所以無法解析的貼上仍是可讀文字，而不是一個空盒子。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

兩張卡片渲染同樣的差異塊標頭（`@@ -1,3 +1,4 @@` 配 `+2` / `−1` 統計）、同樣五行連同它們的兩個行號槽與 `+` / `−` / 空白符號，以及同樣的尾端 `5 unchanged lines` 分隔線——因為 `total_lines` / `totalLines` 是 `9`，而差異塊涵蓋其中四行。尾端分隔線在這裡是**靜態** `div`（沒有傳展開處理器），那是誠實的預設。

## 折疊、展開與捲動對映

`contextChunk`（預設 40）是一次展開點擊揭露幾行。Vue 一側空隙的狀態機是 `idle` → `loading` → 要嘛揭露更多列（或 `failed`，它行內渲染並讓下一次點擊重試）。差異塊標頭是按鈕：按下去折疊或展開該差異塊的內容體，而標頭是差異塊裡唯一的外觀——它不帶文件範圍。

`scroll-map` 在 Vue 一側發出，正是為了讓 diff 能誠實地驅動捲動容器：對映的文件單位是**新側檔案行**（刪除列不帶，因為它們不存在於當前檔案），它的 DOM 單位是所渲染列的實測像素，而總量是**折疊不變**的，所以展開一個區段會把它的範圍從分隔線那一階移到真實的列上，而不改變文件。把它綁到捲動容器的 `mapSegments`，捲動條就永遠是整份檔案的地圖，不論折疊了什麼。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

渲染出的 Rust 卡片帶兩個差異塊與兩個可互動的空隙分隔線（之間 `37 unchanged lines`，第二個之後 `39 unchanged lines`，由 `total_lines: 80` 讓它存在）——而兩張卡片展示了互動的兩半。Rust 卡片傳 `collapsed: Some(vec![1])`，所以它的**第二個差異塊是折疊的**：只畫標頭、`aria-expanded="false"`，而第一個差異塊保留內容體並帶 `aria-expanded="true"`。它還接了 `on_toggle_hunk` 與 `on_expand_gap`，那正是讓它的空隙分隔線成為帶 `data-state="idle"` 的真 `button` 而不是靜態 div 的原因。TSX 卡片展示非同步的那一半：有 `loadContext` 意味著同樣的分隔線可按、元件按需抓取。

**[D] 折疊狀態在 Rust 是 prop、在 Vue 是 `Set`，而抓取變成清單。** Vue 把 `collapsedHunks` 放在 `ref<Set<number>>` 裡，並擁抱抓取生命週期（`loading` / `failed` 狀態屬於那次往返）。鏡像沒有 signal 狀態，所以 `collapsed: Option<Vec<usize>>` 就是折疊狀態（`None` = 每個差異塊都開著），`on_toggle_hunk` 回報要翻轉的索引，而非同步抓取器與 `contextChunk` 被**受控的 `revealed` 清單**取代：宿主抓取並把行交回為 `DiffContextLine { new_no, text }`，由鏡像依它們的新側行號決定在每個空隙的哪裡渲染。所以空隙分隔線只有兩種狀態——`idle`（可互動，有 `on_expand_gap` 處理器）與 `static`；沒有往返，`loading` 與 `failed` 就沒有意義。宿主已用 `revealed` 行涵蓋其範圍的空隙，會整個失去分隔線，並把那些行渲染成普通 context 列。

**[D] Rust 沒有語法高亮。** `language` 是僅限 Vue 的 prop；鏡像沒有文法引擎，也不建模它，所以行文字是純文字節點（由 tairitsu 轉義，從不用 `innerHTML`）。Vue 經由共用的 `useHighlight` 基礎設施惰性高亮，並在文法載入後重新為列上色，備忘錄以 `(language, text)` 為 key，並在 wasm 模組到達時丟棄。

**[D] Rust 沒有 `scroll-map`。** 那個 emit 是給捲動容器用的*實測像素*對映；沒有版面引擎就沒有東西可量。需要比例捲動條的 Rust 宿主，用 `total_lines` 與各差異塊範圍自己建。

**[D] Rust 側沒有 `annotations`。** 行側徽標是給擁有討論模型的消費者用的互動元素（哪些列有執行緒、幾條、哪些需要注意）；鏡像只渲染 diff，沒有這樣的模型可查。需要它的 Rust 宿主在鏡像之外自行組合徽標。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**屬性** — `DiffViewer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 差異塊標頭是帶 `aria-expanded` 的 `<button>`——內容體開著時是 `"true"`，折疊時是 `"false"`——而它的內容是範圍文字加上 `+n` / `−n` 統計，所以播報出的名稱讀起來像 `@@ -1,3 +1,4 @@ +2 −1`。折疊狀態因此是被陳述的，不只是被畫出來的。
- 雪佛龍跟隨狀態（開著時朝下，折疊時朝右），是裝飾；沒有東西依賴看見它。
- 行號是純 `<span>`，一個給舊側、一個給新側，某一側沒有號碼時就放空 span（刪除沒有新行）。它們依文件順序被讀成文字，所以螢幕閱讀器會為一筆刪除聽到 `2`、*（空）*、`−`、`println!("old");`——符號槽才是承載意義的東西。
- 空隙分隔線可互動時是 `<button>`，靜態時是 `<div>`。標籤是唯一的文字（`5 unchanged lines`），所以可作用的分隔線播報它的計數，卻不說明按下會做什麼；若這個區別要緊，請把周圍的 context（「load more context」）留在宿主。裡面的圖示是裝飾。
- 無法解析輸入的回落是帶原樣 diff 的 `<pre>`——沒有角色、沒有互動元素，作為純文字完全可讀。
- 差異塊標頭、可互動的空隙分隔線以及每個註記徽標都可聚焦；列本身不是停靠點，所以一份長檔案是合理數量的停靠點而不是每列一個。螢幕閱讀器會在列號與符號之間讀到徽標的標籤。
- 捲動對映（Vue）是資料通道，不是無障礙特性：它為明眼使用者改善捲動條的誠實度，對無障礙樹沒有任何增加。

## 相關元件

