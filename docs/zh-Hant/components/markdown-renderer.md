---
title: Markdown 渲染器
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer Markdown 渲染器

`HkMarkdownRenderer` 把 markdown 字串變成畫出來的散文：標題、段落、清單、引用、表格、圍欄代碼與連結，都在到達 DOM 之前消毒。它是 markdown 家族的唯讀一半，也是 [MarkdownEditor](./markdown-editor.md) 的預覽窗格；它屬於那個複合元件。

它也是串流渲染器：一次一個區塊到達的回覆會合併它的解析，所以逐 token 成長的內容不會每個區塊都付一次完整解析。聊天記錄、代理追蹤與正在組成的報告都用同一個元件。

### 何時使用

- 當宿主有 markdown 文字並想要渲染結果時用它——訊息內容、文件檢視器、留言串。
- 編輯的那一半是 [MarkdownEditor](./markdown-editor.md)；本頁只有渲染。
- 宿主註冊引擎時，` ```mermaid ` 圍欄經由 [MermaidDiagram](./mermaid-diagram.md) 變成活的圖表；沒有引擎時它渲染成普通代碼區塊。

## 匯入

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` 是必填的，也是唯一驅動輸出的輸入。`[D]` 兩側**不**共用解析器。Vue 惰性載入 `marked`（GFM 開、`breaks: true`）、覆寫它的代碼與表格渲染器，並以 DOMPurify 加上一道針對危險 `href` / `src` 值的消毒後掃描來消毒結果。Rust crate 不得加依賴，所以鏡像附自己的確定性 GFM **子集**分詞器與渲染器——第二節說明它究竟涵蓋哪些構造。

## Vue 渲染器能處理什麼

Vue 渲染完整 GFM：標題、段落、巢狀清單、表格、引用、圍欄代碼與行內強調，並帶 `breaks: true`，所以單一換行變成 `<br>`。圍欄代碼在消費者把 `highlight.js` 安裝為全域時得到宿主的語法高亮——與 mermaid 引擎所用的同一慣例——否則得到轉義過的 `<pre>` 區塊。

`marked` 之上還坐著兩個覆寫。目標是危險 scheme 的連結渲染成完全不帶 `href` 的無作用 `<span>`，所以沒有東西可攔截、也沒有東西可開；而消毒之後，第二道掃描走過最終 HTML 裡每個錨點 `href` 與圖片 `src`，因為直接寫進 markdown 的原始 HTML 永不經過連結 token 覆寫。內容裡渲染的一切都經由同一個連結協調器啟動，而 webview 本身永不導覽。

`linkContext` 是每個表面攜帶的不透明標籤，附在每次連結啟動上——宿主的協調器用它界定解析。hikari 從不詮釋它。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` 是隨每次連結啟用攜帶的不透明表面標籤——宿主的連結協調器用它界定解析範圍；hikari 從不解釋它。

### 圖片與媒體連結

正文裡的圖片，或目標依副檔名讀作媒體檔的連結（png/jpg/gif/webp/avif/svg/bmp、mp4/webm/mov/m4v/mkv、mp3/wav/ogg/m4a/aac/flac、pdf/docx/doc/pptx/ppt/xlsx/xls），在宿主監聽時觸發 `mediaActivate`，載荷 `{ kind, src }`——報告媒體入口據此在檢視器 / 附件視窗或宿主決定的任何地方開啟它。無監聽器時什麼都不變：裸圖片沒有預設行為，連結內的圖片與媒體連結回落到普通連結路徑，普通連結始終經協調器。類型只依副檔名判斷；渲染器從不請求目標。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## Rust 子集，以及它留下什麼

鏡像支援的區塊是 ATX 標題 `#`…`######`，帶 info 字串的圍欄代碼（`` ``` `` 或 `~~~`），帶表頭與分隔列的 GFM 表格，`-` / `*` / `+` 清單與 `1.` 有序清單，`>` 引用、三種規則線形式與段落。支援的行內是 `**strong**`、`*em*`、`~~strike~~`、`` `code` ``、`[text](href)`、`![alt](src)` 與裸換行作為 `<br>`。

它刻意不做的事：底線強調（從不猜測，所以 `snake_case` 保持字面）、清單項目內的巢狀區塊（縮排標記開出兄弟項）、setext 標題、參考式連結、腳註、任務清單、HTML 透傳（轉義，從不解析）與 highlight.js 上色（沒有文法引擎——`hljs` 類別仍會發出，好讓宿主 CSS 能上色）。表格對齊標記會被解析但不發出。

安全性的差異在機制，不在意圖：鏡像不跑消毒器，因為它從不發出呼叫方可控的標記——每個呼叫方字串都過 `md_escape`、圍欄語言以 Vue 自己的 `[a-zA-Z0-9+#._-]{1,32}` 規則白名單、而每個連結與圖片目標都過 `markdown_sanitize_url`，它在折疊空白與大小寫之後拒絕作用中 scheme（`javascript:`、`vbscript:`、`data:`、`file:`、`blob:`）。被拒絕的目標渲染成字面文字，永不渲染成錨點。

若你寫的 Rust 快照依賴該子集之外的構造，兩個預覽不會相合；上面的表就是要對照的清單。

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## 串流、載入與純文字模式

成塊到達的內容是串流情況，而那是 Vue 元件不是薄薄一層 `innerHTML` 的地方。每個區塊以前都會跑完整管線——解析、消毒、URL 掃描、innerHTML 替換、完整的 mermaid 重新掛載——對 O(L) 可見文字是 O(n·L) 的工作。落在 50 ms 視窗內的區塊現在收合成一次對最新 props 的解析：渲染器閒置時前緣立即渲染，視窗內的變更延到視窗結束，而後緣保證最後一個區塊一定會渲染。較新的解析永遠勝過晚到的舊解析。

Mermaid 圖表靠**重用**而不是重建來活過重新解析：文字未變的圍欄把它活的已掛載圖表交給新的內容體，所以之後長出段落的內容體不會讓上方每個圖表重新排版。

`loading` 在內容體上放一層轉圈遮罩。`plain` 完全跳過 markdown，把整份原始碼轉義成一個 `<pre>`——那是日誌或原始負載該用的模式。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**屬性** — `MarkdownRenderer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 輸出是區塊元素裡的普通散文——標題仍是標題、清單仍是清單、表格仍是表格——所以螢幕閱讀器使用者以標題與表格導覽渲染內容，不是以位置。
- 連結協調器攔截每個錨點啟動，包括帶修飾鍵的點擊；錨點保留它們的 `href`，所以輔助技術仍把它們播報為連結並提供「在新分頁開啟」，而實際去哪裡由協調器決定。
- 危險目標根本不是錨點：它是帶連結文字與「this link was removed」`title` 的 span，所以文字沒丟，而不安全的動作也沒有被提供。
- 代碼區塊與表格捲動器使用屋規格覆蓋捲動條，它們不偷 Tab 順序；寬表格在自己的框架內捲動，而不是把頁面推向側邊。
- `loading` 在內容體上渲染轉圈遮罩，而內容仍留在 DOM，所以文字不會在區塊之間閃掉；`[D]` Rust 鏡像渲染同樣的遮罩，但它的內容是單一確定性趟，所以沒有東西可串流。
- 沒有註冊引擎的 mermaid 圍欄——以及 Rust 鏡像下的每個圍欄——是普通 `<pre><code>`，被播報為代碼，那是誠實的回落而不是空框架。

## 相關元件

- [MarkdownEditor](./markdown-editor.md) —— 其預覽窗格掛載這個渲染器的雙窗格編輯器。
