---
title: Typography 文字排版
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography 文字排版

`Typography` 是僅限 Rust 的文字原子：一組類別對（`hk-typography` 加一個 `hi-typography-{variant}` 級）包住子節點，十一個變體涵蓋標題、內文、說明、行內代碼、低調文字與上標行。它是 crate 為字體尺度命名的唯一地方，所以用 Rust 排散文的宿主用它而不是手寫類別清單。

本頁記載一個**舊版遷移表面**。`Typography` 是在元件頁存在之前落腳在 Rust crate 裡的元件之一，而設計系統沒有它的 Vue 雙胞胎——`packages/vue/src` 不附 `HkTypography`，所以 Vue barrel 裡沒有任何東西匯出它，而其他頁所描述的共用樣式表鏡像在這裡沒有對應件。記載這個元件是為了讓 Rust 宿主繼續用它，也讓最終的替代品有明確的契約可遷移；請把它的形狀當成已凍結，而不是新散文的屋規格模式。

- 最近的替代品是宿主自己散文裡的普通排版：把文件的基底字體設一次，讓真標記承載結構，而不是在每一行上噴文字外殼。
- 變體之間只有類別清單與元素標籤不同；字體尺度本身來自 `--hi-*` 變數家族（`1rem` 基底、`0.75rem`–`1.25rem` 級距加顯示尺寸的 `1.5rem`，以及兩個最大標題的 `1.5rem`–`1.875rem`），而這裡沒有東西把區塊綁到主題提供者：在只接 `--color-*` 家族的宿主上，文字保持它的尺寸但不從周圍主題取墨色。
- 鍵帽不是文字變體：那是 [HkKbd](./kbd.md)。被引用的散文段落是 [HkQuote](./quote.md)。

## 匯入

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` 是普通函式 `Typography(TypographyProps { … })`；在 `rsx!` 裡元素形式是 `Typography { … }`，而 `variant`、`class` 與 `style` 都可以省略。預設插槽是 `children` 欄位，它自己沒有預設值——沒有子節點的區塊渲染空元素。

## 字體尺度

每個變體是一個類別，而類別只差尺寸、字重與行高。`Body` 是基底級；`H1`…`H6` 沿尺度下降，前三者帶底部邊距；`Muted` 與 `Caption` 是安靜級；`Overline` 加上字距並把文字轉大寫；`Code` 切到等寬家族並畫一個安靜的行內晶片。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## 標籤與散文形狀

標籤跟隨變體，不是呼叫方：`Code` 渲染 `<code>` 元素，六個標題變體渲染 `<div>`；其他一切渲染 `<span>`。那意味著沒有變體產生標題元素——`H1` 是標題的*尺寸*，不是它的角色。當區塊需要為頁面大綱成為真標題時，請把 `Typography` 區塊放進宿主所寫的標題元素裡，好讓大綱與字體尺度保持分開的決定。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## 變體與逃生口

每個變體都與 `class` 和 `style` 配對：`class` 接在元件自己的兩個類別之後，而 `style` 寫到同一個元素上，所以宿主能調整一個區塊而不必分叉樣式表。那一對是到達尺度沒提供的尺寸的預期方式。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Typography`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 區塊不加自己的角色或名稱：螢幕閱讀器播報的是標籤與文字所說的，而尺度只是視覺的。
- `H1`…`H6` 渲染 `<div>`，所以它們不加可聚焦目標，也不加大綱條目。標題語意來自宿主在區塊周圍所寫的元素；把這些變體*當成*真標題用的頁面，會讀成一段無差別的連續文字。
- `Code` 是 `<code>` 元素，所以輔助技術已把它播報為代碼；請把字面文字作為子節點傳，讓樣式表畫那個晶片——元件不加 `aria-label`。
- `caption`、`muted` 與 `overline` 只靠顏色與尺寸與 `Body` 不同。當那個區別承載意義（一行警告、一個必要尺度級），請也在文字裡說出來；樣式表的墨色不是語意提示。
- `style` 與 `class` 是唯一的旋鈕：把尺寸覆寫到尺度之外的宿主也應該檢查結果的對比，因為墨色仍來自主題的文字槽。

## 相關元件

- [HkQuote](./quote.md) —— 帶強調條的引用散文區塊，用於有話要說的段落。
- [HkKbd](./kbd.md) —— 鍵帽原子，用於散文裡命名的快捷鍵。
- [Comment](./comment.md) —— 評論區塊，其內容體就是這個原子所排的散文。
